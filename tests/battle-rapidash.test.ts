import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
function racer(){const s=battle();s.run("selected='Rapidash';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;b.hp=b.max=99999");return s;}
it('gallops through a broad arc with short protection and exposed recovery across frame rates',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Rapidash',1,0);expect(d).not.toBeNull();if(!d)throw Error('missing gallop');const first=stepSpeciesDodge(d,.21);expect(first.x).toBeCloseTo(95);expect(first.y).toBeCloseTo(55);let x=first.x,y=first.y;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;}expect(x).toBeCloseTo(190,6);expect(y).toBeCloseTo(0,6);expect(dodgeProtection(d,.03)).toBe(0);expect(dodgeProtection(d,.12)).toBeCloseTo(.08);expect(dodgeProtection(d,.5)).toBe(0);}
});
it('pays for galloping, blocks attacks and respects root, exhaustion, pause and cover',()=>{
 const s=racer();s.run('p.stamina=31');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(68);expect(s.run('castAbility(0)')).toBe(false);s.step(9);s.run('pause();const frozen=JSON.stringify([p.x,p.y,p.stamina,p.dodgeMotion])');s.step(30);expect(s.run('JSON.stringify([p.x,p.y,p.stamina,p.dodgeMotion])')).toBe(s.run('frozen'));const t=racer();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:460,y:180,w:20,h:400,height:100}],points:[]};dodge()");t.step(45);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('460-p.r'));
});
it('banks visibly over the authored gallop and freezes and resets its owned pose',()=>{
 const rig={name:'Rapidash',height:1,root:new T.Group(),pose:new T.Group()};applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.21,duration:.58}});expect(Math.abs(rig.pose.rotation.z)).toBeGreaterThan(.2);expect(rig.pose.position.y).toBeGreaterThan(0);const before=rig.pose.rotation.z;applySpeciesDodgePose(rig,{dodgeMotion:null},true);expect(rig.pose.rotation.z).toBe(before);applySpeciesDodgePose(rig,{dodgeMotion:null});expect(rig.pose.position.length()).toBe(0);expect(rig.pose.rotation.z).toBe(0);
});
it('equips a real Fire pass and Normal hoof check while retaining optional Rest and flames',()=>{
 const s=racer();expect(s.run('equipped')).toEqual(['Ember','Flame Charge','Stomp','Fire Blast']);expect(s.run("species.Rapidash.movePool.includes('Rest')&&species.Rapidash.movePool.includes('Flamethrower')")).toBe(true);s.run("running=false;rearrangeMove(3,'Stomp');running=true;castAbility(3)");expect(s.run('p.stamina')).toBe(86);expect(s.run('p.inv')).toBe(0);
});
it('earns haste only from positive Flame Charge contacts and uses it for a real fire finisher',()=>{
 const s=racer();s.run("b.type=['Normal'];b.ability='';const charge={owner:p,m:moveFor(p,'Flame Charge'),dx:1,dy:0},blast={owner:p,m:moveFor(p,'Fire Blast'),dx:1,dy:0};const plain=hit(b,blast);b.inv=1;hit(b,charge)");expect(s.run('p.haste')).toBe(0);s.run("b.inv=0;b.ability='flash-fire';hit(b,charge)");expect(s.run('p.haste')).toBe(0);s.run("b.ability='';hit(b,charge)");expect(s.run('p.haste')).toBe(2.8);s.run('const prepared=hit(b,blast)');expect(s.run('prepared/plain')).toBeCloseTo(1.2);
});
it('withdraws only after a real hoof contact and not a miss or immune hit',()=>{
 const s=racer();s.run("b.type=['Ghost'];hit(b,{owner:p,m:moveFor(p,'Stomp'),dx:1,dy:0})");expect(s.run('(p.hoofExitUntil||0)>time')).toBe(false);s.run("b.type=['Normal'];hit(b,{owner:p,m:moveFor(p,'Stomp'),dx:1,dy:0});b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(s.run('intent.mx')).toBeLessThan(0);expect(s.run('p.hoofExitUntil>time')).toBe(true);const t=racer();t.run('castAbility(1)');t.step(40);expect(t.run('p.haste')).toBe(0);
});
it('plants the fire fan with half-second protection and an exposed late cast',()=>{
 const s=racer();s.run('p.vx=300;castAbility(3);const x=p.x');expect(s.run('p.inv')).toBe(.5);s.step(34);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();expect(s.run('p.x')).toBe(s.run('x'));
});
it('lands all Auto moves with earned haste finishers and actual withdrawal',()=>{
 const s=racer();s.run("demo=true;const hits=[],old=hit;let exits=0;hit=function(target,shot){const haste=shot.owner.haste,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,haste});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60);if((p.hoofExitUntil||0)>time&&(p.moveX*(b.x-p.x)+p.moveY*(b.y-p.y))<0)exits++}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Ember','Flame Charge','Stomp','Fire Blast']));expect(s.run("hits.some(h=>h.name==='Fire Blast'&&h.haste>0)")).toBe(true);expect(s.run('exits')).toBeGreaterThan(0);
});
it('uses Normal coverage through Flash Fire and creates room before optional Rest',()=>{
 const s=racer();s.run("b.ability='flash-fire';demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1500&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits)]')).toEqual(['Stomp']);const t=racer();t.run("running=false;rearrangeMove(3,'Rest');running=true;p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(t.run('intent.mx')).toBeLessThan(0);expect(t.run("p.cast?.name==='Rest'")).toBe(false);
});
it('gives the boss paid galloping and a real haste pass into its fire fan',()=>{
 const s=battle();s.run("$('boss').value='Rapidash';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('hoof-turn');expect(s.run('b.stamina')).toBe(68);s.step(45);s.run("b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const haste=shot.owner.haste,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,haste});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Ember','Flame Charge','Stomp','Fire Blast']));expect(s.run("hits.some(h=>h.name==='Fire Blast'&&h.haste>0)")).toBe(true);
});
it('finishes a finite full six-on-Rapidash raid',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Rapidash';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
it('leaves the late boss fan interruptible and covers Flash Fire with real hoof attacks',()=>{
 const s=battle();s.run("$('boss').value='Rapidash';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=600;b.y=370;b.bossProfile.evade=0;b.hoofCycle=3;bossAttack();bossCD=999");expect(s.run('b.inv')).toBe(.5);s.step(34);expect(s.run('b.inv')).toBe(0);expect(s.run("zones.some(z=>z.event==='rapidash-kit')")).toBe(true);s.run("hit(b,{owner:p,m:{type:'Normal',power:20,interrupt:true,stun:.3},dx:1,dy:0})");expect(s.run("zones.some(z=>z.event==='rapidash-kit')")).toBe(false);const t=battle();t.run("$('boss').value='Rapidash';loadout();start(false);p.ability='flash-fire';p.hp=p.max=99999;b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===b&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(t.run('[...new Set(hits)]')).toEqual(['Stomp']);expect(t.run('b.haste')).toBe(0);
});
it('keeps Fire coverage against Ghosts and still uses an optional kit without Flame Charge',()=>{
 const s=racer();s.run("b.type=['Ghost'];demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Ember','Flame Charge','Fire Blast']));expect(s.run("hits.includes('Stomp')")).toBe(false);const t=racer();t.run("running=false;rearrangeMove(1,'Flamethrower');running=true;demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(t.run("hits.includes('Fire Blast')")).toBe(true);
});
