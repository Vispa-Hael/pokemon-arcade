import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
import * as T from 'three';
function eevee(){const s=battle();s.run("selected='Eevee';loadout();start(false);bossCD=999;b.stun=999;p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=700;b.y=370;b.hp=b.max=99999");return s;}
it('bounds twice with a vulnerable pause, one stamina payment and a second evade window',()=>{
 const s=eevee();s.run('dodge();const hp=p.hp,shot={owner:b,m:moves[\'Water Gun\'],charged:false,dx:1,dy:0};hit(p,shot)');expect(s.run('p.dodgeMotion?.kind')).toBe('double-bound');expect(s.run('p.stamina')).toBe(66);expect(s.run('p.hp')).toBe(s.run('hp'));s.step(10);expect(s.run('p.x')).toBeCloseTo(450);expect(s.run('p.inv')).toBe(0);s.step(4);expect(s.run('p.inv')).toBeGreaterThan(0);s.run('hit(p,shot)');expect(s.run('p.hp')).toBe(s.run('hp'));s.step(6);expect(s.run('p.inv')).toBe(0);s.run('hit(p,shot)');expect(s.run('p.hp')).toBeLessThan(s.run('hp'));
});
it('can redirect the second bound through normal movement input and locks it once launched',()=>{
 const s=eevee();s.run('dodge()');s.step(10);s.key('keydown','w');s.step(4);s.key('keydown','a');s.step(13);expect(s.run('p.dodgeMotion')).toBe(null);expect(s.run('p.x')).toBeCloseTo(450);expect(s.run('p.y')).toBeCloseTo(305);expect(s.run('p.stamina')).toBe(66);
});
it('loses its second bound when hit during the planted pause',()=>{
 const s=eevee();s.run('dodge()');s.step(10);s.run("const interrupted=p.dodgeMotion;hit(p,{owner:b,m:moves['Water Gun'],charged:false,dx:1,dy:0})");s.step(20);expect(s.run('p.dodgeMotion')).toBe(null);expect(s.run('p.inv')).toBe(0);expect(s.run('interrupted.elapsed')).toBeCloseTo(10/60);expect(s.run('interrupted.secondLocked')).not.toBe(true);
});
it('sets up Quick Attack before its recoil strike and requires a landed opening for the boosted combo',()=>{
 const s=eevee();s.run('b.x=520;autoPilot(1/60,p,b)');expect(s.run('p.lastMoveSlot')).toBe(1);s.run('p.castLock=0;autoPilot(1/60,p,b)');expect(s.run('p.cooldowns[3]')).toBe(0);
 s.run("hit(b,{owner:p,m:moves['Quick Attack'],charged:false,dx:1,dy:0});p.castLock=0;autoPilot(1/60,p,b)");expect(s.run('p.lastMoveSlot')).toBe(3);
});
it('avoids a dangerous recoil commitment at low health while retaining ranged pressure',()=>{
 const s=eevee();s.run('p.hp=5;b.x=520;p.haste=1;autoPilot(1/60,p,b)');expect(s.run('p.cooldowns[3]')).toBe(0);expect(s.run('p.lastMoveSlot')).toBe(0);
});
it('lands the speed-boosted Quick Attack / Double-Edge chain in actual automatic combat',()=>{
 const s=eevee();s.run("demo=true;const hits=[],oldHit=hit;hit=function(target,shot){const boosted=shot.owner.haste>0,damage=oldHit(target,shot);if(shot.owner===p&&damage>0)hits.push({name:shot.m.name,boosted});return damage};for(let i=0;i<1200&&running;i++){update(1/60);draw(1/60)}");expect(s.run("hits.some(h=>h.name==='Quick Attack')")).toBe(true);expect(s.run("hits.some(h=>h.name==='Double-Edge'&&h.boosted)")).toBe(true);
});
it('renews protection before an earlier-processed enemy can catch the second bound',()=>{
 const s=eevee();s.run('dodge()');s.step(13);s.run("const vine=entity('Bulbasaur',420,375,false,1);vine.state='active';vine.dx=1;vine.dy=0;multiMatch.units.unshift(vine);dodge(vine)");s.step();expect(s.run('p.root')).toBe(0);expect(s.run('p.dodgeMotion.elapsed')).toBeGreaterThan(.22);expect(s.run('p.inv')).toBeGreaterThan(0);
});
it('keeps both straight bounds consistent at different simulation rates',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Eevee',1,0)!;let x=0,y=0;for(let i=0;i<hz;i++){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;}expect(x).toBeCloseTo(115,6);expect(y).toBeCloseTo(0,6);}
});
it('expires renewed immunity at its actual window boundary without extending it per substep',()=>{
 const s=eevee();s.run('dodge()');s.step(18);expect(s.run('p.inv')).toBeCloseTo(.01);s.step();expect(s.run('p.inv')).toBe(0);expect(s.run('p.dodgeMotion')).toBeTruthy();
});
it('requires the full dodge stamina and freezes the planted phase while paused',()=>{
 const s=eevee();s.run('p.stamina=33');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=34;dodge()');s.step(10);s.run('pause()');s.step(60);expect(s.run('p.dodgeMotion.elapsed')).toBeCloseTo(10/60);expect(s.run('p.inv')).toBe(0);expect(s.run('p.stamina')).toBe(0);
});
it('uses two separate hop poses with grounded feet between bounds',()=>{
 const r={name:'Eevee',root:new T.Group(),pose:new T.Group(),height:1};applySpeciesDodgePose(r,{dodgeMotion:{elapsed:.07,duration:.44}});expect(r.pose.position.y).toBeGreaterThan(.1);applySpeciesDodgePose(r,{dodgeMotion:{elapsed:.18,duration:.44}});expect(r.pose.position.y).toBe(0);applySpeciesDodgePose(r,{dodgeMotion:{elapsed:.3,duration:.44}});expect(r.pose.position.y).toBeGreaterThan(.15);
});
it('stops a redirected second bound at thin cover',()=>{
 const s=eevee();s.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:430,y:340,w:40,h:1,height:65}],points:[]};dodge()");s.step(10);s.key('keydown','w');s.step(17);expect(s.run('p.dodgeMotion')).toBe(null);expect(s.run('p.y')).toBeGreaterThanOrEqual(346);expect(s.run('p.inv')).toBe(0);
});
it('keeps a standalone recoil strike usable without Quick Attack and respects Normal immunity',()=>{
 const s=eevee();s.run("equipped=['Swift','Shadow Ball','Double-Edge','Rest'];p.kit=[...equipped];b.x=520;autoPilot(1/60,p,b)");expect(s.run('p.lastMoveSlot')).toBe(2);
 const t=eevee();t.run("b.type=['Ghost'];autoPilot(1/60,p,b)");expect(t.run('p.lastMoveSlot')).toBe(2);expect(t.run('p.cooldowns[0]')).toBe(0);expect(t.run('p.cooldowns[1]')).toBe(0);expect(t.run('p.cooldowns[3]')).toBe(0);
});
it('retains the earned opening on its chosen target when one dash also hits another enemy',()=>{
 const s=eevee();s.run("b.x=520;autoPilot(1/60,p,b);const extra=entity('Squirtle',530,380,false,1);extra.state='active';extra.hp=extra.max=99999;multiMatch.units.push(extra);hit(b,{owner:p,m:moves['Quick Attack'],charged:false,dx:1,dy:0});hit(extra,{owner:p,m:moves['Quick Attack'],charged:false,dx:1,dy:0});p.castLock=0;autoPilot(1/60,p,b)");expect(s.run('p.lastMoveSlot')).toBe(3);
});
