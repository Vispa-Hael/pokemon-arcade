import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection,dodgeLift} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
function fearow(){const s=battle();s.run("selected='Fearow';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;b.hp=b.max=99999");return s;}
it('dives past the endpoint then pulls into an exposed angled return independently of frame rate',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Fearow',1,0);expect(d).not.toBeNull();if(!d)throw Error('missing feint');const first=stepSpeciesDodge(d,.28);expect(first.x).toBeCloseTo(185);expect(first.y).toBeCloseTo(0);let x=first.x,y=first.y;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;}expect(x).toBeCloseTo(140,6);expect(y).toBeCloseTo(28,6);expect(dodgeProtection(d,.02)).toBe(0);expect(dodgeProtection(d,.1)).toBeCloseTo(.08);expect(dodgeProtection(d,.34)).toBe(0);expect(dodgeLift(d,100,.14)).toBe(0);}
});
it('pays for the feint and honors action locks, pause, root, exhaustion and cover',()=>{
 const s=fearow();s.run('p.stamina=29');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(70);expect(s.run('castAbility(0)')).toBe(false);s.step(10);s.run('pause();const frozen=JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])');s.step(50);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])')).toBe(s.run('frozen'));const t=fearow();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:460,y:180,w:20,h:400,height:100}],points:[]};dodge()");t.step(60);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('460-p.r'));
});
it('shows a low beak-first pitch, freezes the pose and recovers its owned offset',()=>{
 const rig={name:'Fearow',height:1,root:new T.Group(),pose:new T.Group()};applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.14,duration:.5}});expect(rig.pose.rotation.x).toBeGreaterThan(.3);expect(rig.pose.position.y).toBeLessThan(0);const pitch=rig.pose.rotation.x;applySpeciesDodgePose(rig,{dodgeMotion:null},true);expect(rig.pose.rotation.x).toBe(pitch);applySpeciesDodgePose(rig,{dodgeMotion:null});expect(rig.pose.position.length()).toBe(0);
});
it('equips seekers, a light flyby, a heavy peck and a long-recovery beam',()=>{
 const s=fearow();expect(s.run('equipped')).toEqual(['Swift','Aerial Ace','Drill Peck','Hyper Beam']);expect(s.run("species.Fearow.movePool.includes('Roost')&&species.Fearow.movePool.includes('Double-Edge')")).toBe(true);s.run("running=false;rearrangeMove(3,'Aerial Ace');running=true;castAbility(3)");expect(s.run('p.stamina')).toBe(88);expect(s.run('p.inv')).toBe(0);
});
it('plants the heavy beam, exposes its late preparation and rests after real release',()=>{
 const s=fearow();s.run('p.vx=300;castAbility(3);const x=p.x');expect(s.run('p.inv')).toBe(.5);s.step(34);expect(s.run('p.x')).toBe(s.run('x'));expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();s.step(19);expect(s.run("shots.some(s=>s.m.name==='Hyper Beam')")).toBe(true);expect(s.run('p.recovery')).toBeGreaterThan(.9);
});
it('rewards actual controlled pecks and starts its withdrawal only from positive contact',()=>{
 const s=fearow();s.run("b.type=['Normal'];b.ability='';b.inv=1;const shot={owner:p,m:moveFor(p,'Drill Peck'),dx:1,dy:0};hit(b,shot)");expect(s.run('p.beakExitUntil')).toBeUndefined();s.run('b.inv=0;b.slow=0;const plain=hit(b,shot);const exit=p.beakExitUntil;b.slow=3;const prepared=hit(b,shot)');expect(s.run('prepared/plain')).toBeCloseTo(1.25,5);expect(s.run('exit-time')).toBeCloseTo(1.1);s.run("p.x=400;p.y=370;b.x=530;b.y=370;const intent=autoPilot(1/60,p,b)");expect(s.run('intent.mx')).toBeLessThan(0);
});
it('lands the full Auto kit, a controlled peck and a real hit-triggered withdrawal',()=>{
 const s=fearow();s.run("demo=true;const hits=[],old=hit;let exits=0;hit=function(target,shot){const slow=target.slow,n=old(target,shot);if(shot.owner===p&&n>0){hits.push({name:shot.m.name,slow});if(p.beakExitUntil>time)exits++}return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Swift','Aerial Ace','Drill Peck','Hyper Beam']));expect(s.run("hits.some(h=>h.name==='Drill Peck'&&h.slow>0)")).toBe(true);expect(s.run('exits')).toBeGreaterThan(0);
});
it('uses actual Flying contacts through Ghost immunity and creates room before optional Roost',()=>{
 const s=fearow();s.run("b.type=['Ghost'];demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Aerial Ace','Drill Peck']));expect(s.run("hits.includes('Swift')||hits.includes('Hyper Beam')")).toBe(false);const t=fearow();t.run("running=false;rearrangeMove(3,'Roost');running=true;p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(t.run('intent.mx')).toBeLessThan(0);expect(t.run("p.cast?.name==='Roost'")).toBe(false);
});
it('gives the boss the paid feint and actual seeker/flyby/peck/beam cycle',()=>{
 const s=battle();s.run("$('boss').value='Fearow';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('needle-feint');expect(s.run('b.stamina')).toBe(70);s.step(50);s.run("b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const slow=target.slow,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<3000&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Swift','Aerial Ace','Drill Peck','Hyper Beam']));expect(s.run("hits.some(h=>h.name==='Drill Peck'&&h.slow>0)")).toBe(true);
});
it('finishes a finite six-on-Fearow raid',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Fearow';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
it('still approaches for real pecks when a custom kit removes the flyby setup',()=>{
 const s=fearow();s.run("running=false;rearrangeMove(1,'Roost');running=true;demo=true;let pecks=0;const old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&shot.m.name==='Drill Peck'&&n>0)pecks++;return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('pecks')).toBeGreaterThan(0);
});
it('uses Flying boss contacts through Ghost typing without scheduling immune beams',()=>{
 const s=battle();s.run("$('boss').value='Fearow';loadout();start(false);p.type=['Ghost'];p.hp=p.max=99999;p.x=400;p.y=370;b.x=650;b.y=370;b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===b&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Aerial Ace','Drill Peck']));expect(s.run("b.patternHistory.includes('hyper-beam')||b.patternHistory.includes('swift')")).toBe(false);
});
it('keeps late boss beam preparation interruptible and allows one vulnerable Roost',()=>{
 const s=battle();s.run("$('boss').value='Fearow';loadout();start(false);p.hp=p.max=99999;b.beakCycle=3;fearowBossAttack();bossCD=999");expect(s.run('b.inv')).toBe(.5);s.step(34);expect(s.run('b.inv')).toBe(0);expect(s.run('b.windup')).toBeGreaterThan(0);s.run("hit(b,{owner:p,m:{...moves.Bite,power:1,interrupt:true},dx:1,dy:0})");expect(s.run("zones.some(z=>z.event==='fearow-kit')")).toBe(false);const t=battle();t.run("$('boss').value='Fearow';loadout();start(false);p.hp=p.max=99999;b.hp=b.max*.25;b.bossProfile.evade=0;fearowBossAttack()");expect(t.run('b.attackMove')).toBe('Roost');expect(t.run('b.inv')).toBe(0);t.run('bossCD=999');t.step(35);expect(t.run('b.hp/b.max')).toBeGreaterThan(.45);t.run('b.hp=b.max*.2;b.windup=0;b.recovery=0;fearowBossAttack()');expect(t.run("b.patternHistory.filter(n=>n==='roost').length")).toBe(1);
});
