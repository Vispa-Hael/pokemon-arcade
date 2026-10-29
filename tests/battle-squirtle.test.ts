import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
import * as T from 'three';
import {restoreSquirtleBones,resetSquirtleMotion,applySquirtleMotion} from '../games/battle-shared/species-motion';
function squirtle(){const s=battle();s.run("selected='Squirtle';loadout();start(false);b.stun=999;bossCD=999;p.x=400;p.y=370;b.x=700;b.y=370;p.dx=1;p.dy=0");return s;}
it('skids in its shell with an early evade window and a later damage/knockback guard',()=>{
 const raw=squirtle();raw.run("const shot={owner:b,m:moves.Tackle,charged:false,dx:1,dy:0};const damage=hit(p,shot),impulse=p.vx");
 const s=squirtle();s.run("dodge();const hp=p.hp,shot={owner:b,m:moves.Tackle,charged:false,dx:1,dy:0};hit(p,shot)");expect(s.run('p.dodgeMotion?.kind')).toBe('shell-skid');expect(s.run('p.stamina')).toBe(74);expect(s.run('p.hp')).toBe(s.run('hp'));s.step(8);s.run('p.vx=p.vy=0;const damage=hit(p,shot)');expect(s.run('damage')/raw.run('damage')).toBeCloseTo(.55);expect(s.run('p.vx')/raw.run('impulse')).toBeCloseTo(.45);expect(s.run('p.stun')).toBe(0);
 s.run('p.hp=hp;p.guard=1.5;const guarded=hit(p,shot)');expect(s.run('guarded')/raw.run('damage')).toBeCloseTo(.55);
});
it('lets a heavy hit break the skid and removes its shell guard after interruption',()=>{
 const s=squirtle();s.run('dodge()');s.step(8);s.run("hit(p,{owner:b,m:moves['Hydro Pump'],charged:true,dx:1,dy:0})");s.step(8);expect(s.run('p.dodgeMotion')).toBe(null);expect(s.run('p.stun')).toBeGreaterThan(0);
});
it('slows a fresh target before committing Hydro Pump, then uses the slow opening',()=>{
 const s=squirtle();s.run('autoPilot(1/60,p,b)');expect(s.run('p.lastMoveSlot')).toBe(2);expect(s.run('p.cooldowns[3]')).toBe(0);
 s.run('p.castLock=0;b.slow=2;autoPilot(1/60,p,b)');expect(s.run('p.lastMoveSlot')).toBe(3);
});
it('uses Tackle to guard a close threat and can counter a sufficiently long boss warning at range',()=>{
 const s=squirtle();s.run('b.x=470;b.windup=.25;autoPilot(1/60,p,b)');expect(s.run('p.lastMoveSlot')).toBe(1);expect(s.run('p.guard')).toBeGreaterThan(0);
 const t=squirtle();t.run('b.windup=1;b.inv=.5;autoPilot(1/60,p,b)');expect(t.run('p.lastMoveSlot')).toBe(3);
});
it('tucks the head and limbs into the shell without accumulating animation offsets or sharing clone state',()=>{
 const rig=()=>{const root=new T.Group(),pose=new T.Group(),head=new T.Bone(),arm=new T.Bone();head.name='head';arm.name='left_arm_01';head.position.set(.2,.1,0);head.scale.setScalar(1.2);arm.position.set(.1,.1,.1);pose.add(head,arm);root.add(pose);return {name:'Squirtle',root,pose,height:1,head,arm};};
 const a=rig(),b=rig();restoreSquirtleBones(a);applySquirtleMotion(a,{dodgeMotion:{kind:'shell-skid'}},.1);expect(a.head.scale.x).toBeLessThan(.3);expect(a.head.position.length()).toBeLessThan(.03);expect(b.head.scale.x).toBe(1.2);const position=a.pose.position.clone();applySquirtleMotion(a,{},1,true);expect(a.pose.position.equals(position)).toBe(true);
 for(let i=0;i<100;i++){restoreSquirtleBones(a);applySquirtleMotion(a,{},1/60);}expect(a.head.scale.x).toBeCloseTo(1.2);expect(a.head.position.x).toBeCloseTo(.2);expect(a.pose.position.length()).toBe(0);resetSquirtleMotion(a);expect(a.head.position.x).toBe(.2);expect(a.head.scale.x).toBe(1.2);
});
it('finishes a real slowing-shot and cannon sequence without forcing cooldowns',()=>{
 const s=squirtle();s.run("demo=true;b.hp=b.max=99999;const hits=[],originalHit=hit;hit=function(target,shot){const slow=target.slow,damage=originalHit(target,shot);if(shot.owner===p&&damage>0)hits.push({name:shot.m.name,slow});return damage};for(let i=0;i<900&&running;i++){update(1/60);draw(1/60)}");expect(s.run("hits.some(h=>h.name==='Water Pulse')")).toBe(true);expect(s.run("hits.some(h=>h.name==='Hydro Pump'&&h.slow>0)")).toBe(true);
});
it('plants for Hydro Pump even with movement held, then releases with backward recoil',()=>{
 const s=squirtle();s.run('castAbility(3)');s.key('keydown','d');s.step(12);expect(s.run('p.x')).toBe(400);expect(s.run('p.cast')).toBeTruthy();s.step(14);expect(s.run('p.cast')).toBe(null);expect(s.run('p.vx')).toBeLessThan(0);
});
it('requires enough stamina for the shell skid and cannot grant armor on an exhausted attempt',()=>{
 const s=squirtle();s.run('p.stamina=25');expect(s.run('dodge()')).toBe(false);expect(s.run('p.dodgeMotion')).toBeFalsy();expect(s.run('p.inv')).toBe(0);s.run('p.stamina=26');expect(s.run('dodge()')).toBe(true);expect(s.run('p.stamina')).toBe(0);s.run('pause()');s.step(60);expect(s.run('p.dodgeMotion.elapsed')).toBe(0);expect(s.run('p.stamina')).toBe(0);
});
