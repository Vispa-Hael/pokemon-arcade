import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
function pebble(){const s=battle();s.run("selected='Geodude';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;b.hp=b.max=99999");return s;}
it('tumbles along a shallow arc then stops for exposed recovery at any frame rate',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Geodude',1,0);expect(d).not.toBeNull();if(!d)throw Error('missing tumble');const first=stepSpeciesDodge(d,.18);expect(first.x).toBeCloseTo(47.5);expect(first.y).toBeCloseTo(22);let x=first.x,y=first.y;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;}expect(x).toBeCloseTo(95,6);expect(y).toBeCloseTo(0,6);expect(dodgeProtection(d,.05)).toBe(0);expect(dodgeProtection(d,.15)).toBeCloseTo(.07);expect(dodgeProtection(d,.42)).toBe(0);}
});
it('pays for tumbling and enforces pause, action locks, exhaustion, root and cover',()=>{
 const s=pebble();s.run('p.stamina=21');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(78);expect(s.run('castAbility(0)')).toBe(false);s.step(9);s.run('pause();const frozen=JSON.stringify([p.x,p.y,p.stamina,p.dodgeMotion])');s.step(30);expect(s.run('JSON.stringify([p.x,p.y,p.stamina,p.dodgeMotion])')).toBe(s.run('frozen'));const t=pebble();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:460,y:180,w:20,h:400,height:100}],points:[]};dodge()");t.step(45);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('460-p.r'));
});
it('rolls the visible body once and clears its owned offset after pause',()=>{
 const rig={name:'Geodude',height:1,root:new T.Group(),pose:new T.Group()};applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.18,duration:.52}});expect(rig.pose.rotation.x).toBeCloseTo(Math.PI);expect(rig.pose.position.y).toBeGreaterThan(0);const before=rig.pose.rotation.x;applySpeciesDodgePose(rig,{dodgeMotion:null},true);expect(rig.pose.rotation.x).toBe(before);applySpeciesDodgePose(rig,{dodgeMotion:null});expect(rig.pose.position.length()).toBe(0);expect(rig.pose.rotation.x).toBe(0);
});
it('keeps its four-move identity and makes Iron Defense a vulnerable light preparation',()=>{
 const s=pebble();expect(s.run('equipped')).toEqual(['Rock Throw','Tackle','Iron Defense','Double-Edge']);s.run('castAbility(2)');expect(s.run('p.inv')).toBe(0);expect(s.run('p.stamina')).toBe(88);expect(s.run('p.guard')).toBe(0);s.step(17);expect(s.run('p.guard')).toBeGreaterThan(3);expect(s.run('p.inv')).toBe(0);
});
it('gains a real guarded charge bonus and Rock Head prevents actual recoil',()=>{
 const s=pebble();s.run("b.type=['Normal'];b.ability='';const shot={owner:p,m:moveFor(p,'Double-Edge'),dx:1,dy:0};p.hp=p.max=9999;const hp=p.hp,plain=hit(b,shot);p.guard=2;const guarded=hit(b,shot);const rockHeadHp=p.hp;p.ability='';const before=p.hp,unprotected=hit(b,shot),recoil=before-p.hp");expect(s.run('guarded/plain')).toBeCloseTo(1.25);expect(s.run('rockHeadHp')).toBe(s.run('hp'));expect(s.run('recoil/unprotected')).toBeCloseTo(.2);
});
it('uses the actual Iron Defense barrier to reduce incoming damage',()=>{
 const s=pebble();s.run("const shot={owner:b,m:{type:'Normal',power:20},dx:1,dy:0};const plain=hit(p,shot);p.hp=p.max;p.stun=0;p.vx=p.vy=0;castAbility(2)");s.step(17);s.run('const guarded=hit(p,shot)');expect(s.run('guarded/plain')).toBeCloseTo(.55);
});
it('plants the heavy charge with half-second protection and exposed late preparation',()=>{
 const s=pebble();s.run('p.vx=300;castAbility(3);const x=p.x');expect(s.run('p.inv')).toBe(.5);s.step(34);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();expect(s.run('p.x')).toBe(s.run('x'));
});
it('uses every Auto action and lands a genuinely guarded Double-Edge',()=>{
 const s=pebble();s.run("demo=true;const hits=[],old=hit;let defenses=0;const emit=emitMove;emitMove=function(owner,m,charged){if(owner===p&&m.name==='Iron Defense')defenses++;return emit(owner,m,charged)};hit=function(target,shot){const guard=shot.owner.guard,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,guard});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Rock Throw','Tackle','Double-Edge']));expect(s.run('defenses')).toBeGreaterThan(0);expect(s.run("hits.some(h=>h.name==='Double-Edge'&&h.guard>0)")).toBe(true);
});
it('uses Rock coverage through Ghost immunity without wasting its Normal charges',()=>{
 const s=pebble();s.run("b.type=['Ghost'];demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1500&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits)]')).toEqual(['Rock Throw']);
});
it('gives the boss paid tumbling, a real shield and guarded charge contacts',()=>{
 const s=battle();s.run("$('boss').value='Geodude';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('pebble-tumble');expect(s.run('b.stamina')).toBe(78);s.step(45);s.run("b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;let defenses=0;const emit=emitMove;emitMove=function(owner,m,charged){if(owner===b&&m.name==='Iron Defense')defenses++;return emit(owner,m,charged)};hit=function(target,shot){const guard=shot.owner.guard,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,guard});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Rock Throw','Tackle','Double-Edge']));expect(s.run('defenses')).toBeGreaterThan(0);expect(s.run("hits.some(h=>h.name==='Double-Edge'&&h.guard>0)")).toBe(true);
});
it('keeps late boss charge preparation interruptible and substitutes Rock against Ghosts',()=>{
 const s=battle();s.run("$('boss').value='Geodude';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=510;b.y=370;b.bossProfile.evade=0;b.pebbleCycle=3;bossAttack();bossCD=999");expect(s.run('b.inv')).toBe(.5);s.step(34);expect(s.run('b.inv')).toBe(0);expect(s.run("zones.some(z=>z.event==='geodude-kit')")).toBe(true);s.run("hit(b,{owner:p,m:{type:'Normal',power:20,interrupt:true,stun:.3},dx:1,dy:0})");expect(s.run("zones.some(z=>z.event==='geodude-kit')")).toBe(false);const t=battle();t.run("$('boss').value='Geodude';loadout();start(false);p.type=['Ghost'];p.hp=p.max=99999;b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===b&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(t.run('[...new Set(hits)]')).toEqual(['Rock Throw']);
});
it('finishes a finite full six-on-Geodude raid',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Geodude';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
