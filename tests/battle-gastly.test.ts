import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
function gastly(){const s=battle();s.run("selected='Gastly';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370");return s;}
it('drifts on an analytic curved path with a short protection window and exposed recovery',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Gastly',1,0);if(!d)throw Error('missing drift');let x=0,y=0,peak=0;while(d.elapsed<d.duration){const p=stepSpeciesDodge(d,1/hz);x+=p.x;y+=p.y;peak=Math.max(peak,y);}expect(x).toBeCloseTo(115);expect(y).toBeCloseTo(0);expect(peak).toBeGreaterThan(50);expect(dodgeProtection(d,.05)).toBe(0);expect(dodgeProtection(d,.15)).toBeGreaterThan(0);expect(dodgeProtection(d,.3)).toBe(0);}
});
it('charges stamina, blocks casting, respects root, pause, exhaustion and cover',()=>{
 const s=gastly();s.run('p.stamina=26');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(73);expect(s.run('castAbility(0)')).toBe(false);s.step(8);s.run('pause();const frozen=JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])');s.step(30);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])')).toBe(s.run('frozen'));const t=gastly();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:300,y:410,w:300,h:20,height:100}],points:[]};dodge()");t.step(40);expect(t.run('p.y')).toBeLessThanOrEqual(t.run('410-p.r'));
});
it('animates a visible floating bank, freezes and resets its owned pose',()=>{
 const rig={name:'Gastly',height:1,root:new T.Group(),pose:new T.Group()};applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.21,duration:.6}});expect(rig.pose.rotation.z).toBeGreaterThan(.3);expect(rig.pose.position.y).toBeGreaterThan(0);const z=rig.pose.rotation.z;applySpeciesDodgePose(rig,{dodgeMotion:null},true);expect(rig.pose.rotation.z).toBe(z);applySpeciesDodgePose(rig,{dodgeMotion:null});expect(rig.pose.rotation.z).toBe(0);expect(rig.pose.position.y).toBe(0);
});
it('uses the same paid drift for a boss evading a real incoming shot',()=>{
 const s=battle();s.run("$('boss').value='Gastly';loadout();start(false);p.x=400;p.y=370;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('gas-drift');expect(s.run('b.stamina')).toBe(73);
});

it('uses real poison contacts to prepare an exposed planted shadow orb',()=>{
 const s=gastly();expect(s.run('equipped')).toEqual(['Night Shade','Sludge Bomb','Shadow Ball','Rest']);s.run("b.type=['Psychic'];b.ability='';b.hp=b.max=99999;const orb={owner:p,m:moveFor(p,'Shadow Ball'),dx:1,dy:0};const plain=hit(b,orb);hit(b,{owner:p,m:moveFor(p,'Sludge Bomb'),dx:1,dy:0});const boosted=hit(b,orb);p.vx=300;castAbility(2);const x=p.x");expect(s.run('boosted/plain')).toBeCloseTo(1.6);expect(s.run('p.inv')).toBe(.5);s.step(34);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();expect(s.run('p.x')).toBe(s.run('x'));
});
it('lands all offensive Auto moves including an earned poisoned orb',()=>{
 const s=gastly();s.run("b.type=['Psychic'];b.ability='';b.hp=b.max=99999;demo=true;const hits=[],old=hit;hit=function(target,shot){const poison=target.poison,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,poison});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Night Shade','Sludge Bomb','Shadow Ball']));expect(s.run("hits.some(h=>h.name==='Shadow Ball'&&h.poison>0)")).toBe(true);
});
it('boss lands its real poison setup and orb, and late preparation is interruptible',()=>{
 const s=battle();s.run("$('boss').value='Gastly';loadout();start(false);p.type=['Psychic'];p.ability='';p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const poison=target.poison,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,poison});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Night Shade','Sludge Bomb','Shadow Ball']));expect(s.run("hits.some(h=>h.name==='Shadow Ball'&&h.poison>0)")).toBe(true);const t=battle();t.run("$('boss').value='Gastly';loadout();start(false);p.hp=p.max=99999;b.gasCycle=2;bossAttack();bossCD=999");t.step(34);expect(t.run('b.inv')).toBe(0);expect(t.run("zones.some(z=>z.event==='gastly-kit')")).toBe(true);t.run("hit(b,{owner:p,m:{type:'Dark',power:1,interrupt:true},dx:1,dy:0})");expect(t.run("zones.some(z=>z.event==='gastly-kit')")).toBe(false);
});
