import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
function grappler(){const s=battle();s.run("selected='Machoke';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;b.hp=b.max=99999");return s;}
it('steps sideways into a grounded belt brace consistently without invulnerability',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Machoke',1,0);expect(d).not.toBeNull();if(!d)throw Error('missing brace');let x=0,y=0;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;}expect(x).toBeCloseTo(-25,6);expect(y).toBeCloseTo(75,6);for(const t of [0,.1,.3,.6])expect(dodgeProtection(d,t)).toBe(0);}
});
it('pays for footwork, blocks attacks and respects root, exhaustion, cover and pause',()=>{
 const s=grappler();s.run('p.stamina=25');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(74);expect(s.run('castAbility(0)')).toBe(false);s.step(12);s.run('pause();const frozen=JSON.stringify([p.x,p.y,p.stamina,p.dodgeMotion])');s.step(30);expect(s.run('JSON.stringify([p.x,p.y,p.stamina,p.dodgeMotion])')).toBe(s.run('frozen'));const t=grappler();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:300,y:420,w:300,h:20,height:100}],points:[]};dodge()");t.step(45);expect(t.run('p.y')).toBeLessThanOrEqual(t.run('420-p.r'));
});
it('shows a planted crouch and freezes then clears its owned pose',()=>{
 const rig={name:'Machoke',height:1,root:new T.Group(),pose:new T.Group()};applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.3,duration:.62}});expect(rig.pose.position.y).toBeLessThan(-.04);const before=rig.pose.position.toArray();applySpeciesDodgePose(rig,{dodgeMotion:null},true);expect(rig.pose.position.toArray()).toEqual(before);applySpeciesDodgePose(rig,{dodgeMotion:null});expect(rig.pose.position.length()).toBe(0);expect(rig.pose.rotation.x).toBe(0);
});
it('braces only melee damage and impulse while projectiles and late recovery stay exposed',()=>{
 const s=grappler();s.run("const melee={owner:b,m:{name:'check',type:'Normal',power:20,kind:'melee',stun:0},dx:1,dy:0};p.hp=p.max=9999;p.vx=0;p.vy=0;const plain=hit(p,melee),impulse=p.vx;p.vx=p.vy=0;p.dodgeMotion={kind:'belt-slip',elapsed:.3,duration:.62};const braced=hit(p,melee),bracedImpulse=p.vx;p.vx=p.vy=0;const projectile=hit(p,{...melee,m:{...melee.m,kind:undefined}});p.dodgeMotion.elapsed=.55;const late=hit(p,melee)");expect(s.run('braced/plain')).toBeCloseTo(.75);expect(s.run('bracedImpulse/impulse')).toBeCloseTo(.5);expect(s.run('projectile/plain')).toBeCloseTo(1);expect(s.run('late/plain')).toBeCloseTo(1);
});
it('equips a close grip setup, Rock coverage and a planted recoil finisher',()=>{
 const s=grappler();expect(s.run('equipped')).toEqual(['Karate Chop','Brick Break','Rock Slide','Submission']);expect(s.run("species.Machoke.movePool.includes('Rest')&&species.Machoke.movePool.includes('Cross Chop')")).toBe(true);s.run("running=false;rearrangeMove(3,'Brick Break');running=true;castAbility(3)");expect(s.run('p.stamina')).toBe(86);expect(s.run('p.inv')).toBe(0);
});
it('earns a private grip from actual Brick Break and consumes it only on positive Submission',()=>{
 const s=grappler();s.run("b.type=['Normal'];b.ability='';const brick={owner:p,m:moveFor(p,'Brick Break'),dx:1,dy:0},submit={owner:p,m:moveFor(p,'Submission'),dx:1,dy:0};p.hp=p.max=9999;const plain=hit(b,submit);hit(b,brick);const other=entity('Blastoise',900,600,false,1)");expect(s.run('machokeGrip(p,b)')).toBe(true);expect(s.run('machokeGrip(p,other)')).toBe(false);s.run('b.inv=1;hit(b,submit)');expect(s.run('machokeGrip(p,b)')).toBe(true);s.run('b.inv=0;const before=p.hp,prepared=hit(b,submit),recoil=before-p.hp');expect(s.run('prepared/plain')).toBeCloseTo(1.4);expect(s.run('recoil/prepared')).toBeCloseTo(.15);expect(s.run('machokeGrip(p,b)')).toBe(false);
});
it('does not grip through protection or immunity and expires a real grip',()=>{
 const s=grappler();s.run("const brick={owner:p,m:moveFor(p,'Brick Break'),dx:1,dy:0};b.inv=1;hit(b,brick)");expect(s.run('machokeGrip(p,b)')).toBe(false);s.run("b.inv=0;b.type=['Ghost'];hit(b,brick)");expect(s.run('machokeGrip(p,b)')).toBe(false);s.run("b.type=['Normal'];hit(b,brick)");expect(s.run('machokeGrip(p,b)')).toBe(true);s.step(190);expect(s.run('machokeGrip(p,b)')).toBe(false);
});
it('plants Submission with half-second protection and exposed late preparation',()=>{
 const s=grappler();s.run('p.vx=300;castAbility(3);const x=p.x');expect(s.run('p.inv')).toBe(.5);s.step(34);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();expect(s.run('p.x')).toBe(s.run('x'));
});
it('lands the whole Auto kit and earned grip finishes',()=>{
 const s=grappler();s.run("demo=true;const hits=[],old=hit;hit=function(target,shot){const grip=machokeGrip(shot.owner,target),n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,grip});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Karate Chop','Brick Break','Rock Slide','Submission']));expect(s.run("hits.some(h=>h.name==='Submission'&&h.grip)")).toBe(true);
});
it('uses Rock through Ghost immunity and creates room before optional Rest',()=>{
 const s=grappler();s.run("b.type=['Ghost'];demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1500&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits)]')).toEqual(['Rock Slide']);expect(s.run('machokeGrip(p,b)')).toBe(false);const t=grappler();t.run("running=false;rearrangeMove(3,'Rest');running=true;p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(t.run('intent.mx')).toBeLessThan(0);expect(t.run("p.cast?.name==='Rest'")).toBe(false);
});
it('gives the boss paid footwork and real grip setup and finish contacts',()=>{
 const s=battle();s.run("$('boss').value='Machoke';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('belt-slip');expect(s.run('b.stamina')).toBe(74);s.step(45);s.run("b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const grip=machokeGrip(shot.owner,target),n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,grip});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Karate Chop','Brick Break','Rock Slide','Submission']));expect(s.run("hits.some(h=>h.name==='Submission'&&h.grip)")).toBe(true);
});
it('finishes a finite full six-on-Machoke raid',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Machoke';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
it('keeps a late boss grapple exposed and covers Ghosts without inventing grips',()=>{
 const s=battle();s.run("$('boss').value='Machoke';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=510;b.y=370;b.bossProfile.evade=0;b.gripCycle=3;bossAttack();bossCD=999");expect(s.run('b.inv')).toBe(.5);s.step(34);expect(s.run('b.inv')).toBe(0);expect(s.run("zones.some(z=>z.event==='machoke-kit')")).toBe(true);s.run("hit(b,{owner:p,m:{type:'Normal',power:20,interrupt:true,stun:.3},dx:1,dy:0})");expect(s.run("zones.some(z=>z.event==='machoke-kit')")).toBe(false);expect(s.run('b.windup')).toBe(0);const t=battle();t.run("$('boss').value='Machoke';loadout();start(false);p.type=['Ghost'];p.hp=p.max=99999;b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===b&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(t.run('[...new Set(hits)]')).toEqual(['Rock Slide']);expect(t.run('machokeGrip(b,p)')).toBe(false);
});
it('does not pay recoil or consume a grip when the planted grapple misses',()=>{
 const s=grappler();s.run("b.type=['Normal'];hit(b,{owner:p,m:moveFor(p,'Brick Break'),dx:1,dy:0});p.hp=p.max;const hp=p.hp;castAbility(3)");s.step(75);expect(s.run('p.hp')).toBe(s.run('hp'));expect(s.run('machokeGrip(p,b)')).toBe(true);
});
