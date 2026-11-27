import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
function chop(){const s=battle();s.run("selected='Machop';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;b.hp=b.max=99999");return s;}
it('pivots out then steps forward consistently with exposed late recovery',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Machop',1,0);expect(d).not.toBeNull();if(!d)throw Error('missing pivot');const first=stepSpeciesDodge(d,.12);expect(first.x).toBeCloseTo(30);expect(first.y).toBeCloseTo(-50);let x=first.x,y=first.y;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;}expect(x).toBeCloseTo(85,6);expect(y).toBeCloseTo(-30,6);expect(dodgeProtection(d,.02)).toBe(0);expect(dodgeProtection(d,.08)).toBeCloseTo(.06);expect(dodgeProtection(d,.32)).toBe(0);}
});
it('pays for footwork and respects action locks, pause, root, exhaustion and cover',()=>{
 const s=chop();s.run('p.stamina=23');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(76);expect(s.run('castAbility(0)')).toBe(false);s.step(8);s.run('pause();const frozen=JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])');s.step(40);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])')).toBe(s.run('frozen'));const t=chop();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:460,y:180,w:20,h:400,height:100}],points:[]};dodge()");t.step(40);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('460-p.r'));
});
it('shows a small pivot hop without replacing authored gait and freezes its pose',()=>{
 const rig={name:'Machop',height:1,root:new T.Group(),pose:new T.Group()};applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.12,duration:.4}});expect(rig.pose.position.y).toBeGreaterThan(.08);const before=rig.pose.position.toArray();applySpeciesDodgePose(rig,{dodgeMotion:null},true);expect(rig.pose.position.toArray()).toEqual(before);applySpeciesDodgePose(rig,{dodgeMotion:null});expect(rig.pose.position.length()).toBe(0);
});
it('equips alternating builders, ranged coverage and a heavy finish with optional Rest',()=>{
 const s=chop();expect(s.run('equipped')).toEqual(['Karate Chop','Bullet Punch','Rock Throw','Cross Chop']);expect(s.run("species.Machop.movePool.includes('Rest')&&species.Machop.movePool.includes('Brick Break')")).toBe(true);s.run("running=false;rearrangeMove(3,'Bullet Punch');running=true;castAbility(3)");expect(s.run('p.inv')).toBe(0);expect(s.run('p.stamina')).toBe(90);
});
it('earns target-specific rhythm only from alternating positive contacts and spends a real finisher',()=>{
 const s=chop();s.run("b.type=['Normal'];b.ability='';b.inv=0;const karate={owner:p,m:moveFor(p,'Karate Chop'),dx:1,dy:0},steel={owner:p,m:moveFor(p,'Bullet Punch'),dx:1,dy:0},cross={owner:p,m:moveFor(p,'Cross Chop'),dx:1,dy:0};const plain=hit(b,cross);hit(b,karate)");expect(s.run('machopRhythm(p,b)')).toBe(1);s.run('hit(b,karate)');expect(s.run('machopRhythm(p,b)')).toBe(1);s.run('hit(b,steel)');expect(s.run('machopRhythm(p,b)')).toBe(2);s.run('b.inv=1;hit(b,cross)');expect(s.run('machopRhythm(p,b)')).toBe(2);s.run('b.inv=0;const prepared=hit(b,cross)');expect(s.run('prepared/plain')).toBeCloseTo(1.3,5);expect(s.run('machopRhythm(p,b)')).toBe(0);
});
it('does not earn from immunity or protection and expires rhythm without transferring it to another victim',()=>{
 const s=chop();s.run("b.inv=1;const karate={owner:p,m:moveFor(p,'Karate Chop'),dx:1,dy:0};hit(b,karate)");expect(s.run('machopRhythm(p,b)')).toBe(0);s.run("b.inv=0;b.type=['Ghost'];hit(b,karate)");expect(s.run('machopRhythm(p,b)')).toBe(0);s.run("b.type=['Normal'];hit(b,karate);const other=entity('Blastoise',900,600,false,1)");expect(s.run('machopRhythm(p,other)')).toBe(0);s.step(210);expect(s.run('machopRhythm(p,b)')).toBe(0);
});
it('plants Cross Chop with half-second protection and an exposed late cast',()=>{
 const s=chop();s.run('p.vx=300;castAbility(3);const x=p.x');expect(s.run('p.inv')).toBe(.5);s.step(33);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();expect(s.run('p.x')).toBe(s.run('x'));
});
it('lands all four Auto moves and actual two-builder finishes',()=>{
 const s=chop();s.run("demo=true;const hits=[],old=hit;hit=function(target,shot){const rhythm=machopRhythm(shot.owner,target),n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,rhythm});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Karate Chop','Bullet Punch','Rock Throw','Cross Chop']));expect(s.run("hits.some(h=>h.name==='Cross Chop'&&h.rhythm===2)")).toBe(true);
});
it('uses actual Steel/Rock coverage through Ghost immunity and makes space for Rest',()=>{
 const s=chop();s.run("b.type=['Ghost'];demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Bullet Punch','Rock Throw']));expect(s.run("hits.includes('Karate Chop')||hits.includes('Cross Chop')")).toBe(false);const t=chop();t.run("running=false;rearrangeMove(3,'Rest');running=true;p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(t.run('intent.mx')).toBeLessThan(0);expect(t.run("p.cast?.name==='Rest'")).toBe(false);
});
it('gives the boss paid footwork and actual alternating builders before its finisher',()=>{
 const s=battle();s.run("$('boss').value='Machop';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('pivot-hop');expect(s.run('b.stamina')).toBe(76);s.step(40);s.run("b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const rhythm=machopRhythm(shot.owner,target),n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,rhythm});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Karate Chop','Bullet Punch','Rock Throw','Cross Chop']));expect(s.run("hits.some(h=>h.name==='Cross Chop'&&h.rhythm===2)")).toBe(true);
});
it('finishes a finite six-on-Machop raid',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Machop';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
