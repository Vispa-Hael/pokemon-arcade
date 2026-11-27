import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
function king(){const s=battle();s.run("selected='Nidoking';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;b.hp=b.max=99999");return s;}
it('loads backward then drives through a diagonal feint with exposed recovery',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Nidoking',1,0);expect(d).not.toBeNull();if(!d)throw Error('missing ram feint');const first=stepSpeciesDodge(d,.1);expect(first.x).toBeCloseTo(-20);expect(first.y).toBeCloseTo(-24);let x=first.x,y=first.y;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;}expect(x).toBeCloseTo(175,6);expect(y).toBeCloseTo(36,6);expect(dodgeProtection(d,.02)).toBe(0);expect(dodgeProtection(d,.15)).toBeCloseTo(.09);expect(dodgeProtection(d,.38)).toBe(0);}
});
it('pays for the feint, locks attacks and honors pause, root, exhaustion and cover',()=>{
 const s=king();s.run('p.stamina=31');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(68);expect(s.run('castAbility(0)')).toBe(false);s.step(12);s.run('pause();const frozen=JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])');s.step(50);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])')).toBe(s.run('frozen'));const t=king();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:460,y:180,w:20,h:400,height:100}],points:[]};dodge()");t.step(60);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('460-p.r'));
});
it('shows the horn-first drive while preserving source motion and exact pause',()=>{
 const rig={name:'Nidoking',height:1,root:new T.Group(),pose:new T.Group()};applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.22,duration:.46}});expect(rig.pose.rotation.x).toBeGreaterThan(.3);const pose=rig.pose.rotation.toArray();applySpeciesDodgePose(rig,{dodgeMotion:null},true);expect(rig.pose.rotation.toArray()).toEqual(pose);applySpeciesDodgePose(rig,{dodgeMotion:null});expect(rig.pose.position.length()).toBe(0);
});
it('equips ranged poison, a light horn thrust and distinct Ground/Bug finishers',()=>{
 const s=king();expect(s.run('equipped')).toEqual(['Poison Sting','Horn Attack','Earthquake','Megahorn']);expect(s.run("species.Nidoking.movePool.includes('Rest')&&species.Nidoking.movePool.includes('Sludge Bomb')")).toBe(true);s.run("running=false;rearrangeMove(3,'Horn Attack');running=true;castAbility(3)");expect(s.run('p.stamina')).toBe(91);expect(s.run('p.inv')).toBe(0);
});
it('plants the horn finisher with half-second protection and exposed late preparation',()=>{
 const s=king();s.run('p.vx=300;castAbility(3);const x=p.x');expect(s.run('p.inv')).toBe(.5);s.step(33);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();expect(s.run('p.x')).toBe(s.run('x'));
});
it('rewards actual poison on Megahorn and actual slow on its ground wave',()=>{
 const s=king();expect(s.run("moveFor(p,'Megahorn').type")).toBe('Bug');s.run("b.type=['Normal'];b.ability='';b.inv=0;b.poison=0;const horn={owner:p,m:moveFor(p,'Megahorn'),dx:1,dy:0};const raw=hit(b,horn);b.poison=3;const poisoned=hit(b,horn);b.slow=0;const quake={owner:p,m:moveFor(p,'Earthquake'),dx:1,dy:0};const plain=hit(b,quake);b.slow=3;const controlled=hit(b,quake)");expect(s.run('poisoned/raw')).toBeCloseTo(1.6,5);expect(s.run('controlled/plain')).toBeCloseTo(1.25,5);expect(s.run('b.poison')).toBe(3);
});
it('avoids Flying typing and real flight height with the ground-only wave',()=>{
 const s=king();s.run("b.type=['Normal'];b.ability='';b.inv=0;const shot={owner:p,m:moveFor(p,'Earthquake'),dx:1,dy:0};b.dodgeMotion=Arena3D.dodges.beginSpeciesDodge('Charizard',1,0);b.dodgeMotion.elapsed=.3");expect(s.run('hit(b,shot)')).toBe(0);s.run("b.dodgeMotion=null;b.type=['Flying']");expect(s.run('hit(b,shot)')).toBe(0);s.run("b.type=['Normal']");expect(s.run('hit(b,shot)')).toBeGreaterThan(0);
});
it('lands the full Auto kit with poisoned horn and controlled ground follow-ups',()=>{
 const s=king();s.run("demo=true;const hits=[],old=hit;hit=function(target,shot){const poison=target.poison,slow=target.slow,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,poison,slow});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Poison Sting','Horn Attack','Earthquake','Megahorn']));expect(s.run("hits.some(h=>h.name==='Megahorn'&&h.poison>0)")).toBe(true);expect(s.run("hits.some(h=>h.name==='Earthquake'&&h.slow>0)")).toBe(true);
});
it('uses Ground/Bug contacts against Steel and creates room before optional Rest',()=>{
 const s=king();s.run("b.type=['Steel'];demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Earthquake','Megahorn']));expect(s.run('b.poison')).toBe(0);const t=king();t.run("running=false;rearrangeMove(3,'Rest');running=true;p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(t.run('intent.mx')).toBeLessThan(0);expect(t.run("p.cast?.name==='Rest'")).toBe(false);
});
it('gives the boss the paid ram feint and actual sting/horn/quake/Megahorn cycle',()=>{
 const s=battle();s.run("$('boss').value='Nidoking';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('ramming-feint');expect(s.run('b.stamina')).toBe(68);s.step(45);s.run("b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const poison=target.poison,slow=target.slow,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,poison,slow});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Poison Sting','Horn Attack','Earthquake','Megahorn']));expect(s.run("hits.some(h=>h.name==='Megahorn'&&h.poison>0)")).toBe(true);
});
it('finishes a finite six-on-Nidoking raid',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Nidoking';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
it.each(['Ghost','Flying'])('keeps useful actual contacts against %s immunity',type=>{
 const s=king();s.run(`b.type=['${type}'];demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}`);expect(s.run("hits.includes('Megahorn')")).toBe(true);expect(s.run(type==='Ghost'?"hits.includes('Horn Attack')":"hits.includes('Earthquake')")).toBe(false);expect(s.run(type==='Ghost'?"hits.includes('Earthquake')":"hits.includes('Horn Attack')")).toBe(true);
});
it('uses raw Megahorn contacts when a custom kit removes ranged poison setup',()=>{
 const s=king();s.run("running=false;rearrangeMove(0,'Rest');running=true;demo=true;let horns=0;const old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&shot.m.name==='Megahorn'&&n>0)horns++;return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('horns')).toBeGreaterThan(0);expect(s.run('b.poison')).toBe(0);
});
it('warns the radial ground area, exposes late horn preparation and allows one vulnerable boss Rest',()=>{
 const s=battle();s.run("$('boss').value='Nidoking';loadout();start(false);p.hp=p.max=99999;p.x=400;p.y=370;b.x=530;b.y=370;b.kingCycle=2;nidokingBossAttack();bossCD=999");expect(s.run("zones.find(z=>z.event==='nidoking-kit').kind")).toBe('blast');expect(s.run("zones.find(z=>z.event==='nidoking-kit').r")).toBe(180);s.run('zones=[];b.windup=0;b.inv=0;b.kingCycle=4;nidokingBossAttack();bossCD=999');s.step(34);expect(s.run('b.inv')).toBe(0);expect(s.run('b.windup')).toBeGreaterThan(0);s.run("hit(b,{owner:p,m:{...moves.Bite,power:1,interrupt:true},dx:1,dy:0})");expect(s.run("zones.some(z=>z.event==='nidoking-kit')")).toBe(false);const t=battle();t.run("$('boss').value='Nidoking';loadout();start(false);p.hp=p.max=99999;b.hp=b.max*.25;nidokingBossAttack()");expect(t.run('b.attackMove')).toBe('Rest');expect(t.run('b.inv')).toBe(0);t.run('bossCD=999');t.step(35);expect(t.run('b.hp/b.max')).toBeGreaterThan(.5);t.run('b.hp=b.max*.2;b.windup=0;b.recovery=0;nidokingBossAttack()');expect(t.run("b.patternHistory.filter(n=>n==='rest').length")).toBe(1);
});
