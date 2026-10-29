import {expect,it} from 'vitest';
import * as T from 'three';
import {beginSpeciesDodge,stepSpeciesDodge} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
import {battle} from './helpers/arena-simulation';

it('cuts to opposite sides before returning to the chosen line, with stable travel at different frame rates',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Pikachu',1,0);expect(d).not.toBeNull();let x=0,y=0,min=0,max=0;for(let i=0;i<hz;i++){const step=stepSpeciesDodge(d!,1/hz);x+=step.x;y+=step.y;min=Math.min(min,y);max=Math.max(max,y);}expect(x).toBeCloseTo(125,6);expect(y).toBeCloseTo(0,6);expect(min).toBeLessThan(-15);expect(max).toBeGreaterThan(15);}
});
it('locks the zigzag direction, spends stamina once and exposes the final cut after immunity ends',()=>{
 const s=battle();s.run('b.stun=999;p.dx=1;p.dy=0;dodge();p.dx=0;p.dy=-1');expect(s.run('p.dodgeMotion?.kind')).toBe('zigzag');expect(s.run('p.stamina')).toBe(72);expect(s.run('castAbility(0)')).toBe(false);s.step(12);expect(s.run('p.inv')).toBe(0);expect(s.run('p.dodgeMotion')).toBeTruthy();expect(s.run('p.stamina')).toBe(72);s.step(5);expect(s.run('p.dodgeMotion')).toBe(null);expect(s.run('p.x')).toBeCloseTo(525);expect(s.run('p.y')).toBeCloseTo(370);
});
it.each(['Pikachu','Psyduck','Seviper'])('stops the %s dodge at thin cover instead of tunneling through it',name=>{
 const s=battle();s.run(`selected='${name}';loadout();start(false);multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:415,y:250,w:1,h:250,height:65}],points:[]};p.x=415-p.r-10;p.y=370;p.dx=1;p.dy=0;const origin=p.x;dodge();moveFighter(p,0,0,.2)`);expect(s.run('p.x')).toBeGreaterThan(s.run('origin'));expect(s.run('p.x')).toBeLessThanOrEqual(s.run('415-p.r'));expect(s.run('p.dodgeMotion')).toBe(null);
});
it('keeps Pikachu grounded while leaning into its cuts',()=>{
 const r={name:'Pikachu',root:new T.Group(),pose:new T.Group(),height:1};applySpeciesDodgePose(r,{dodgeMotion:{elapsed:.05,duration:.28}});expect(r.pose.position.y).toBe(0);expect(r.pose.rotation.x).toBeGreaterThan(0);expect(Math.abs(r.pose.rotation.z)).toBeGreaterThan(.1);
});
it('uses the same dodge automatically and allows damage during its vulnerable final cut',()=>{
 const s=battle();s.run("b.stun=999;emitMove(b,moves['Water Gun'],false);shots[0].x=p.x-70;shots[0].y=p.y;shots[0].dx=1;shots[0].dy=0;shots[0].delay=0;autoPilot(1/60,p,b);shots=[];const hp=p.hp,incoming={owner:b,m:moves['Water Gun'],charged:false,dx:1,dy:0};hit(p,incoming)");expect(s.run('p.dodgeMotion?.kind')).toBe('zigzag');expect(s.run('p.stamina')).toBe(72);expect(s.run('p.hp')).toBe(s.run('hp'));s.step(12);s.run('hit(p,incoming)');expect(s.run('p.hp')).toBeLessThan(s.run('hp'));expect(s.run('p.dodgeMotion')).toBeTruthy();
});
