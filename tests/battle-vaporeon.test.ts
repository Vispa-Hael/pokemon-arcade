import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection,dodgeLift} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
function vaporeon(){const s=battle();s.run("selected='Vaporeon';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=750;b.y=370;b.hp=b.max=99999");return s;}
it('ripples to the same endpoint through alternating lateral arcs at different frame rates',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Vaporeon',1,0)!;let x=0,y=0,lo=0,hi=0;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;lo=Math.min(lo,y);hi=Math.max(hi,y);}expect(x).toBeCloseTo(135,6);expect(y).toBeCloseTo(0,6);expect(hi).toBeGreaterThan(34);expect(lo).toBeLessThan(-34);expect(dodgeProtection(d,.05)).toBe(0);expect(dodgeProtection(d,.15)).toBeCloseTo(.13);expect(dodgeProtection(d,.4)).toBe(0);expect(dodgeLift(d,100,.2)).toBe(0);}
});
it('pays for its dive and pool once, freezes on pause and rejects root or exhaustion',()=>{
 const s=vaporeon();s.run('p.stamina=31');expect(s.run('dodge()')).toBe(false);expect(s.run('waterTrails.length')).toBe(0);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(68);expect(s.run('waterTrails.length')).toBe(1);expect(s.run('castAbility(0)')).toBe(false);s.step(10);s.run('pause();const state=JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed,waterTrails[0].life])');s.step(50);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed,waterTrails[0].life])')).toBe(s.run('state'));
});
it('leaves bounded pools that hinder water-vulnerable pursuit without damage and expire',()=>{
 const s=vaporeon();s.run("dodge();b.x=p.x;b.y=p.y;b.type=['Fire'];const hp=b.hp;tickFighter(b,1/60)");expect(s.run('b.waterPace')).toBe(.45);expect(s.run('b.hp')).toBe(s.run('hp'));s.run("b.type=['Water'];tickFighter(b,1/60)");expect(s.run('b.waterPace')).toBe(1);s.step(240);expect(s.run('waterTrails.length')).toBe(0);
});
it('stops the curved dodge at battlefield cover',()=>{
 const s=vaporeon();s.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:450,y:250,w:20,h:300,height:100}],points:[]};dodge()");s.step(50);expect(s.run('p.x')).toBeLessThanOrEqual(s.run('450-p.r'));
});
it('dips and banks the body independently and freezes its owned pose on pause',()=>{
 const a={name:'Vaporeon',root:new T.Group(),pose:new T.Group(),height:2},b={...a,pose:new T.Group()};applySpeciesDodgePose(a,{dodgeMotion:{elapsed:.145,duration:.58}});expect(a.pose.position.y).toBeLessThan(0);expect(a.pose.rotation.z).toBeGreaterThan(.27);expect(b.pose.position.length()).toBe(0);const y=a.pose.position.y;applySpeciesDodgePose(a,{},true);expect(a.pose.position.y).toBe(y);applySpeciesDodgePose(a,{});expect(a.pose.position.length()).toBe(0);
});
it('equips four varied water/ice moves and keeps the ice lance light on the fourth key',()=>{
 const s=vaporeon();expect(s.run('equipped')).toEqual(['Water Gun','Water Pulse','Ice Beam','Hydro Pump']);expect(s.run("species.Vaporeon.movePool.includes('Rest')")).toBe(true);s.run("running=false;rearrangeMove(3,'Ice Beam');running=true;castAbility(3)");expect(s.run('p.inv')).toBe(0);expect(s.run('p.stamina')).toBe(86);
});
it('emits two genuinely spaced water orbs and stalls recovery through the last pulse',()=>{
 const s=vaporeon();s.run('castAbility(1);const spent=p.stamina');s.step(13);expect(s.run('shots.length')).toBe(1);s.step(15);expect(s.run('shots.length')).toBe(2);expect(s.run('p.stamina')).toBe(s.run('spent'));expect(s.run('p.pulses.length')).toBe(0);
});
it('plants a heavy cannon with exactly half-second protection and recoils on release',()=>{
 const s=vaporeon();s.run('p.vx=300;castAbility(3);const x=p.x');expect(s.run('p.inv')).toBe(.5);expect(s.run('p.vx')).toBe(0);s.step(33);expect(s.run('p.x')).toBe(s.run('x'));expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();s.step(15);expect(s.run('p.vx')).toBeLessThan(0);expect(s.run('p.recovery')).toBeGreaterThan(0);
});
it('lands all four moves under Auto including a controlled cannon',()=>{
 const s=vaporeon();s.run("b.stun=0;demo=true;const hits=[],old=hit;hit=function(target,shot){const slow=target.slow,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<2100&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Water Gun','Water Pulse','Ice Beam','Hydro Pump']));expect(s.run("hits.some(h=>h.name==='Hydro Pump'&&h.slow>0)")).toBe(true);
});
it('uses actual ice contacts through Water absorption and creates room before Rest',()=>{
 const s=vaporeon();s.run("b.ability='water-absorb';demo=true;let ice=0;const old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&shot.m.name==='Ice Beam'&&n>0)ice++;return n};for(let i=0;i<900&&running;i++){update(1/60);draw(1/60)}");expect(s.run('ice')).toBeGreaterThan(0);const t=vaporeon();t.run("running=false;rearrangeMove(3,'Rest');running=true;p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(t.run('intent.mx')).toBeLessThan(0);expect(t.run("p.cast?.name==='Rest'")).toBe(false);
});
it('gives the boss a paid ripple dive and real paired-orb/ice/cannon contacts',()=>{
 const s=battle();s.run("selected='Pikachu';$('boss').value='Vaporeon';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion.kind')).toBe('ripple-dive');expect(s.run('b.stamina')).toBe(68);s.step(40);s.run("bossCD=0;b.bossProfile.evade=0;const hits=[],old=hit;hit=function(target,shot){const slow=target.slow,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('b.patternHistory')).toEqual(expect.arrayContaining(['water-gun','water-pulse','ice-beam','hydro-pump']));expect(s.run("hits.some(h=>h.name==='Hydro Pump'&&h.slow>0)")).toBe(true);
});
it('finishes a six-on-Vaporeon raid with finite state',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Vaporeon';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
it('allows late boss cannon interruption and performs one vulnerable recovery when hurt',()=>{
 const s=battle();s.run("$('boss').value='Vaporeon';loadout();start(false);bossCD=999;p.stun=999;p.slow=3;bossAttack();const x=b.x,y=b.y");expect(s.run('b.pattern')).toBe('hydro-pump');s.step(33);expect(s.run('b.x')).toBe(s.run('x'));expect(s.run('b.y')).toBe(s.run('y'));expect(s.run('b.inv')).toBe(0);s.run("hit(b,{owner:p,m:{type:'Normal',power:20,interrupt:true},dx:1,dy:0})");expect(s.run('b.windup')).toBe(0);expect(s.run("zones.some(z=>z.event==='vaporeon-kit')")).toBe(false);
 const t=battle();t.run("$('boss').value='Vaporeon';loadout();start(false);bossCD=999;p.stun=999;b.hp=b.max*.3;const hp=b.hp;bossAttack()");expect(t.run('b.pattern')).toBe('rest');t.step(35);expect(t.run('b.hp')).toBeGreaterThan(t.run('hp'));expect(t.run('b.stun')).toBeGreaterThan(.8);expect(t.run('b.inv')).toBe(0);t.run('b.hp=b.max*.3;bossAttack()');expect(t.run('b.pattern')).not.toBe('rest');
});
