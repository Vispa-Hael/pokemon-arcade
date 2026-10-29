import {expect,it} from 'vitest';
import {beginSpeciesDodge,stepSpeciesDodge} from '../games/battle-shared/dodges';
import {battle} from './helpers/arena-simulation';
import * as T from 'three';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';

it('gives Psyduck a short quick hop and Seviper a longer curved slither independent of frame rate',()=>{
 for(const [name,distance]of [['Psyduck',95],['Seviper',145]] as const)for(const hz of [30,60,120]){const d=beginSpeciesDodge(name,1,0)!;let x=0,y=0,side=0;for(let i=0;i<hz;i++){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;side=Math.max(side,Math.abs(y));}expect(x).toBeCloseTo(distance,6);expect(y).toBeCloseTo(0,6);if(name==='Seviper')expect(side).toBeGreaterThan(25);else expect(side).toBe(0);}
});
it('spends species stamina, locks attacks during the dodge and leaves a vulnerable recovery window',()=>{
 const s=battle();s.run("selected='Psyduck';loadout();start(false);b.stun=999;p.dx=1;p.dy=0;dodge()");expect(s.run('p.stamina')).toBe(76);expect(s.run('p.dodgeMotion.kind')).toBe('hop');expect(s.run('castAbility(0)')).toBe(false);s.step(14);expect(s.run('p.inv')).toBe(0);expect(s.run('p.dodgeMotion')).toBeTruthy();expect(s.run('p.stamina')).toBe(76);s.step(8);expect(s.run('p.dodgeMotion')).toBe(null);
});
it('freezes a dodge on pause and rejects rooting and exhausted attempts without starting movement',()=>{
 const s=battle();s.run("selected='Seviper';loadout();start(false);p.root=1");expect(s.run('dodge()')).toBe(false);s.run('p.root=0;p.stamina=29');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;dodge();pause()');s.step(60);expect(s.run('p.dodgeMotion.elapsed')).toBe(0);expect(s.run('p.stamina')).toBe(70);
});

it('automatically dodges an incoming ordinary projectile using the species movement',()=>{
 const s=battle();s.run("selected='Seviper';loadout();start(false);b.stun=999;emitMove(b,moves['Water Gun'],false);shots[0].x=p.x-70;shots[0].y=p.y;shots[0].dx=1;shots[0].dy=0;shots[0].delay=0;autoPilot(1/60,p,b)");expect(s.run('p.dodgeMotion?.kind')).toBe('slither');expect(s.run('p.stamina')).toBe(70);
});

it('poses the hop and slither independently and resets offsets after recovery without disturbing pause',()=>{
 for(const name of ['Psyduck','Seviper']){const r={name,root:new T.Group(),pose:new T.Group(),height:2};applySpeciesDodgePose(r,{dodgeMotion:{elapsed:.1,duration:.4}});if(name==='Psyduck')expect(r.pose.position.y).toBeGreaterThan(0);else expect(r.pose.position.y).toBe(0);const position=r.pose.position.clone(),rotation=r.pose.rotation.clone();applySpeciesDodgePose(r,{},true);expect(r.pose.position.equals(position)).toBe(true);expect(r.pose.rotation.equals(rotation)).toBe(true);r.pose.rotation.set(0,0,0);applySpeciesDodgePose(r,{});expect(r.pose.position.length()).toBe(0);expect(r.pose.rotation.x).toBeCloseTo(0);expect(r.pose.rotation.z).toBeCloseTo(0);}
});

it('protects only the early hop frames and allows a hit during its recovery',()=>{
 const s=battle();s.run("selected='Psyduck';loadout();start(false);b.stun=999;dodge();const shot={owner:b,m:moves['Water Gun'],charged:false,dx:1,dy:0};const before=p.hp;hit(p,shot)");expect(s.run('p.hp')).toBe(s.run('before'));s.step(14);s.run('hit(p,shot)');expect(s.run('p.dodgeMotion')).toBeTruthy();expect(s.run('p.hp')).toBeLessThan(s.run('before'));
});
