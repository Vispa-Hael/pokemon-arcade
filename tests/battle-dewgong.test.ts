import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
function seal(){const s=battle();s.run("selected='Dewgong';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;b.hp=b.max=99999");return s;}
it('checks back then spins through a broad slide at any frame rate with exposed recovery',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Dewgong',1,0);expect(d).not.toBeNull();if(!d)throw Error('missing spin');const first=stepSpeciesDodge(d,.1);expect(first.x).toBeCloseTo(-20);let x=first.x,y=first.y;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;}expect(x).toBeCloseTo(110,6);expect(y).toBeCloseTo(0,6);expect(dodgeProtection(d,.05)).toBe(0);expect(dodgeProtection(d,.2)).toBeCloseTo(.06);expect(dodgeProtection(d,.55)).toBe(0);}
});
it('pays for sliding and respects action locks, pause, root, exhaustion and cover',()=>{
 const s=seal();s.run('p.stamina=27');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(72);expect(s.run('castAbility(0)')).toBe(false);s.step(9);s.run('pause();const frozen=JSON.stringify([p.x,p.y,p.stamina,p.dodgeMotion])');s.step(30);expect(s.run('JSON.stringify([p.x,p.y,p.stamina,p.dodgeMotion])')).toBe(s.run('frozen'));const t=seal();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:460,y:180,w:20,h:400,height:100}],points:[]};dodge()");t.step(45);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('460-p.r'));
});
it('spins its visible body over authored motion and freezes and resets the owned pose',()=>{
 const rig={name:'Dewgong',height:1,root:new T.Group(),pose:new T.Group()};applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.28,duration:.64}});expect(rig.pose.rotation.z).toBeCloseTo(Math.PI);const before=rig.pose.rotation.z;applySpeciesDodgePose(rig,{dodgeMotion:null},true);expect(rig.pose.rotation.z).toBe(before);applySpeciesDodgePose(rig,{dodgeMotion:null});expect(rig.pose.position.length()).toBe(0);expect(rig.pose.rotation.z).toBe(0);
});
it('equips ice control and water coverage while preserving optional original moves',()=>{
 const s=seal();expect(s.run('equipped')).toEqual(['Ice Shard','Aurora Beam','Water Pulse','Ice Beam']);expect(s.run("['Rest','Water Gun','Hydro Pump'].every(n=>species.Dewgong.movePool.includes(n))")).toBe(true);s.run("running=false;rearrangeMove(3,'Aurora Beam');running=true;castAbility(3)");expect(s.run('p.stamina')).toBe(86);expect(s.run('p.inv')).toBe(0);
});
it('weakens only from positive Aurora contacts, reduces real outgoing hits and rewards a prepared lance',()=>{
 const s=seal();s.run("b.type=['Normal'];b.ability='';const aurora={owner:p,m:moveFor(p,'Aurora Beam'),dx:1,dy:0},lance={owner:p,m:moveFor(p,'Ice Beam'),dx:1,dy:0},incoming={owner:b,m:{type:'Normal',power:20},dx:1,dy:0};p.hp=p.max=9999;const plain=hit(b,lance),incomingPlain=hit(p,incoming);b.inv=1;hit(b,aurora)");expect(s.run('(b.attackWeakenUntil||0)>time')).toBe(false);s.run('b.inv=0;hit(b,aurora);const prepared=hit(b,lance),weakened=hit(p,incoming),field=hit(p,{...incoming,fieldTick:true})');expect(s.run('prepared/plain')).toBeCloseTo(1.25);expect(s.run('weakened/incomingPlain')).toBeCloseTo(.8);expect(s.run('field/incomingPlain')).toBeCloseTo(1);s.step(225);expect(s.run('(b.attackWeakenUntil||0)>time')).toBe(false);
});
it('does not stack repeated weakening multiplicatively or grant it to another opponent',()=>{
 const s=seal();s.run("const incoming={owner:b,m:{type:'Normal',power:20},dx:1,dy:0};p.hp=p.max=9999;const plain=hit(p,incoming);const aurora={owner:p,m:moveFor(p,'Aurora Beam'),dx:1,dy:0};hit(b,aurora);hit(b,aurora);const weakened=hit(p,incoming),other=entity('Blastoise',900,600,false,1)");expect(s.run('weakened/plain')).toBeCloseTo(.8);expect(s.run('(other.attackWeakenUntil||0)>time')).toBe(false);
});
it('plants the heavy ice lance with half-second protection and exposed late preparation',()=>{
 const s=seal();s.run('p.vx=300;castAbility(3);const x=p.x');expect(s.run('p.inv')).toBe(.5);s.step(34);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();expect(s.run('p.x')).toBe(s.run('x'));
});
it('lands all Auto moves and a real Aurora-prepared lance',()=>{
 const s=seal();s.run("demo=true;const hits=[],old=hit;hit=function(target,shot){const weak=(target.attackWeakenUntil||0)>time,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,weak});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Ice Shard','Aurora Beam','Water Pulse','Ice Beam']));expect(s.run("hits.some(h=>h.name==='Ice Beam'&&h.weak)")).toBe(true);
});
it('uses Ice through Water Absorb and creates room before optional Rest',()=>{
 const s=seal();s.run("b.ability='water-absorb';demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1500&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Ice Shard','Aurora Beam','Ice Beam']));expect(s.run("hits.includes('Water Pulse')")).toBe(false);const t=seal();t.run("running=false;rearrangeMove(3,'Rest');running=true;p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(t.run('intent.mx')).toBeLessThan(0);expect(t.run("p.cast?.name==='Rest'")).toBe(false);
});
it('gives the boss paid spinning and actual Aurora-prepared lance contacts',()=>{
 const s=battle();s.run("$('boss').value='Dewgong';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('seal-spin');expect(s.run('b.stamina')).toBe(72);s.step(45);s.run("b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const weak=(target.attackWeakenUntil||0)>time,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,weak});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Ice Shard','Aurora Beam','Water Pulse','Ice Beam']));expect(s.run("hits.some(h=>h.name==='Ice Beam'&&h.weak)")).toBe(true);
});
it('finishes a finite full six-on-Dewgong raid',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Dewgong';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
it('shows weakening in the HUD and clears it through an actual optional Rest',()=>{
 const s=seal();s.run("running=false;rearrangeMove(3,'Rest');running=true;const aurora=moveFor(p,'Aurora Beam');hit(b,{owner:p,m:aurora,dx:1,dy:0});hit(p,{owner:b,m:aurora,dx:1,dy:0});hud()");expect(s.run("$('statusText').textContent")).toContain('TARGET WEAKENED');expect(s.run('p.attackWeakenUntil>time')).toBe(true);s.run('p.stun=0;p.vx=p.vy=0;castAbility(3)');s.step(32);expect(s.run('p.attackWeakenUntil>time')).toBe(false);expect(s.run('time')).toBeLessThan(3.6);
});
it('leaves late boss preparation interruptible and uses Ice through Water Absorb',()=>{
 const s=battle();s.run("$('boss').value='Dewgong';loadout();start(false);p.hp=p.max=99999;b.bossProfile.evade=0;b.auroraCycle=3;bossAttack();bossCD=999");expect(s.run('b.inv')).toBe(.5);s.step(34);expect(s.run('b.inv')).toBe(0);expect(s.run("zones.some(z=>z.event==='dewgong-kit')")).toBe(true);s.run("hit(b,{owner:p,m:{type:'Normal',power:20,interrupt:true,stun:.3},dx:1,dy:0})");expect(s.run("zones.some(z=>z.event==='dewgong-kit')")).toBe(false);const t=battle();t.run("$('boss').value='Dewgong';loadout();start(false);p.ability='water-absorb';p.hp=p.max=99999;b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===b&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(t.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Ice Shard','Aurora Beam','Ice Beam']));expect(t.run("hits.includes('Water Pulse')")).toBe(false);
});
