import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
function bee(){const s=battle();s.run("selected='Beedrill';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;b.hp=b.max=99999");return s;}
it('cuts sideways before a diagonal thrust and exposes the final stationary recovery',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Beedrill',1,0);expect(d).not.toBeNull();if(!d)throw Error('missing cut');const first=stepSpeciesDodge(d,.08);expect(first.x).toBe(0);expect(first.y).toBeCloseTo(48);let x=first.x,y=first.y;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;}expect(x).toBeCloseTo(145,6);expect(y).toBeCloseTo(-16,6);expect(dodgeProtection(d,.02)).toBe(0);expect(dodgeProtection(d,.1)).toBeCloseTo(.07);expect(dodgeProtection(d,.32)).toBe(0);}
});
it('pays for the cut, locks attacks, freezes on pause and honors root, exhaustion and cover',()=>{
 const s=bee();s.run('p.stamina=27');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(72);expect(s.run('castAbility(0)')).toBe(false);s.step(6);s.run('pause();const frozen=JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])');s.step(40);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])')).toBe(s.run('frozen'));const t=bee();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:460,y:180,w:20,h:400,height:100}],points:[]};dodge()");t.step(60);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('460-p.r'));
});
it('banks its body without replacing authored wing motion and freezes the owned pose',()=>{
 const rig={name:'Beedrill',height:1,root:new T.Group(),pose:new T.Group()};applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.1,duration:.38}});expect(Math.abs(rig.pose.rotation.z)).toBeGreaterThan(.2);const before=rig.pose.rotation.toArray();applySpeciesDodgePose(rig,{dodgeMotion:null},true);expect(rig.pose.rotation.toArray()).toEqual(before);applySpeciesDodgePose(rig,{dodgeMotion:null});expect(rig.pose.position.length()).toBe(0);
});
it('equips poison setup and two finishers, with optional Roost and old moves retained',()=>{
 const s=bee();expect(s.run('equipped')).toEqual(['Pin Missile','Poison Jab','X-Scissor','Bug Buzz']);expect(s.run("species.Beedrill.movePool.includes('Roost')&&species.Beedrill.movePool.includes('Fury Cutter')")).toBe(true);s.run('castAbility(1)');expect(s.run('p.stamina')).toBe(88);expect(s.run('p.inv')).toBe(0);
});
it('fires three spaced light needles on the fourth key and exposes its late heavy lunge',()=>{
 const s=bee();s.run("running=false;rearrangeMove(3,'Pin Missile');running=true;castAbility(3)");expect(s.run('p.inv')).toBe(0);expect(s.run('shots.length')).toBe(1);s.step(7);expect(s.run('shots.length')).toBe(2);s.step(7);expect(s.run('shots.length')).toBe(3);const t=bee();t.run('p.vx=300;castAbility(2);const x=p.x');expect(t.run('p.inv')).toBe(.5);t.step(32);expect(t.run('p.inv')).toBe(0);expect(t.run('p.x')).toBe(t.run('x'));expect(t.run('p.cast')).toBeTruthy();
});
it('earns poison from real contacts and rewards a poisoned cross-cut without consuming it',()=>{
 const s=bee();s.run("b.type=['Normal'];b.ability='';b.inv=0;const jab={owner:p,m:moveFor(p,'Poison Jab'),dx:1,dy:0};const cross={owner:p,m:moveFor(p,'X-Scissor'),dx:1,dy:0};b.poison=0;const plain=hit(b,cross);hit(b,jab);const poison=b.poison;const prepared=hit(b,cross)");expect(s.run('poison')).toBe(4);expect(s.run('prepared/plain')).toBeCloseTo(1.6,5);expect(s.run('b.poison')).toBe(4);s.run('b.inv=1;b.poison=0;hit(b,jab)');expect(s.run('b.poison')).toBe(0);
});
it('lands all four Auto moves and real poisoned cross-cuts',()=>{
 const s=bee();s.run("demo=true;const hits=[],old=hit;hit=function(target,shot){const poison=target.poison,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,poison,time});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Pin Missile','Poison Jab','X-Scissor','Bug Buzz']));expect(s.run("hits.some(h=>h.name==='X-Scissor'&&h.poison>0)"),s.run('JSON.stringify(hits.filter(h=>h.name!==\'Pin Missile\').slice(-15))')).toBe(true);
});
it('uses Bug contacts when Steel typing prevents poison and moves away before optional Roost',()=>{
 const s=bee();s.run("b.type=['Steel'];demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('b.poison')).toBe(0);expect(s.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Pin Missile','X-Scissor','Bug Buzz']));const t=bee();t.run("running=false;rearrangeMove(3,'Roost');running=true;p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(t.run('intent.mx')).toBeLessThan(0);expect(t.run("p.cast?.name==='Roost'")).toBe(false);
});
it('gives the boss the paid cut and a real poison/needle/cross/buzz cycle',()=>{
 const s=battle();s.run("$('boss').value='Beedrill';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('stinger-cut');expect(s.run('b.stamina')).toBe(72);s.step(40);s.run("b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const poison=target.poison,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,poison});return n};for(let i=0;i<3000&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Pin Missile','Poison Jab','X-Scissor','Bug Buzz']));expect(s.run("hits.some(h=>h.name==='X-Scissor'&&h.poison>0)")).toBe(true);
});
it('finishes a finite six-on-Beedrill raid',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Beedrill';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
it('still closes and lands its cross-cut when a custom kit removes Poison Jab',()=>{
 const s=bee();s.run("running=false;rearrangeMove(1,'Roost');running=true;demo=true;let crosses=0;const old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&shot.m.name==='X-Scissor'&&n>0)crosses++;return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('crosses')).toBeGreaterThan(0);expect(s.run('b.poison')).toBe(0);
});
it.each(['typing','ability'])('keeps actual Bug follow-ups through poison immunity from %s',kind=>{
 const s=bee();s.run(kind==='typing'?"b.type=['Poison'];b.ability=''":"b.type=['Normal'];b.ability='immunity'");s.run("demo=true;let crosses=0;const old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&shot.m.name==='X-Scissor'&&n>0)crosses++;return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('crosses')).toBeGreaterThan(0);expect(s.run('b.poison')).toBe(0);
});
it('exposes late boss heavy preparation and grants only one vulnerable Roost attempt',()=>{
 const s=battle();s.run("$('boss').value='Beedrill';loadout();start(false);p.hp=p.max=99999;p.x=400;p.y=370;b.x=520;b.y=370;b.bossProfile.evade=0;b.stingerCycle=2;beedrillBossAttack();bossCD=999");expect(s.run('b.attackMove')).toBe('X-Scissor');expect(s.run('b.inv')).toBe(.5);s.step(33);expect(s.run('b.inv')).toBe(0);expect(s.run('b.windup')).toBeGreaterThan(0);s.run("hit(b,{owner:p,m:{...moves.Bite,power:1,interrupt:true},dx:1,dy:0})");expect(s.run("zones.some(z=>z.event==='beedrill-kit')")).toBe(false);const t=battle();t.run("$('boss').value='Beedrill';loadout();start(false);p.hp=p.max=99999;b.hp=b.max*.25;b.bossProfile.evade=0;bossCD=0;for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(t.run("b.patternHistory.filter(n=>n==='roost').length")).toBe(1);
});
