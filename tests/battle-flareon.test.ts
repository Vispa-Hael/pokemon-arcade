import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';

function flareon(){const s=battle();s.run("selected='Flareon';loadout();start(false);bossCD=999;p.x=500;p.y=370;p.dx=1;p.dy=0;b.x=1000;b.y=600;b.bossProfile={...b.bossProfile,speed:0,evade:0}");return s;}
it('checks backward before a grounded rebound and exposes its final recovery',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Flareon',1,0);expect(d).not.toBeNull();if(!d)throw Error('missing Flareon dodge');let x=0,y=0;const check=stepSpeciesDodge(d,.12);expect(check.x).toBeCloseTo(-25);expect(check.y).toBeCloseTo(30);x+=check.x;y+=check.y;while(d.elapsed<d.duration){const a=stepSpeciesDodge(d,1/hz);x+=a.x;y+=a.y;}expect(x).toBeCloseTo(85,6);expect(y).toBeCloseTo(0,6);expect(dodgeProtection(d,.05)).toBe(0);expect(dodgeProtection(d,.18)).toBeCloseTo(.09);expect(dodgeProtection(d,.4)).toBe(0);}
});
it('pays once, locks attacks and freezes its rebound while paused',()=>{
 const s=flareon();s.run('dodge()');expect(s.run('p.stamina')).toBe(74);expect(s.run('castAbility(0)')).toBe(false);s.step(6);expect(s.run('p.x')).toBeLessThan(500);s.run('pause();const frozen=JSON.stringify([p.x,p.y,p.stamina,p.dodgeMotion])');s.step(60);expect(s.run('JSON.stringify([p.x,p.y,p.stamina,p.dodgeMotion])')).toBe(s.run('frozen'));s.run('pause()');s.step(40);expect(s.run('p.dodgeMotion')).toBeNull();expect(s.run('p.x')).toBeCloseTo(585,4);expect(s.run('p.y')).toBeCloseTo(370,4);
});
it('rejects exhausted and rooted dodges and sweeps the backward leg against cover',()=>{
 const s=flareon();s.run('p.stamina=25');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run("p.root=0;multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:450,y:250,w:20,h:300,height:100}],points:[]};dodge()");s.step(7);expect(s.run('p.x')).toBeGreaterThanOrEqual(s.run('470+p.r'));expect(s.run('p.stamina')).toBe(74);
});
it('crouches during the check without gaining airborne collision height and keeps pause exact',()=>{
 const rig={name:'Flareon',height:1,root:new T.Group(),pose:new T.Group()};applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.1,duration:.5}});expect(rig.pose.position.y).toBeLessThan(-.04);expect(rig.pose.rotation.x).toBeGreaterThan(0);const before=rig.pose.matrix.clone();rig.pose.updateMatrix();before.copy(rig.pose.matrix);applySpeciesDodgePose(rig,{dodgeMotion:null},true);rig.pose.updateMatrix();expect(rig.pose.matrix.equals(before)).toBe(true);applySpeciesDodgePose(rig,{dodgeMotion:null});expect(rig.pose.position.length()).toBe(0);
});
it('gives the boss the paid rebound rather than the generic impulse',()=>{
 const s=battle();s.run("$('boss').value='Flareon';loadout();start(false);bossCD=999;b.evadeCD=0;b.bossProfile.evade=.95;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion.kind')).toBe('cinder-rebound');expect(s.run('b.stamina')).toBe(74);expect(s.run('b.dodgeCooldown')).toBeGreaterThan(1);
});
it('uses a light burning bite and exposes the late planted fire fan',()=>{
 const s=flareon();expect(s.run('equipped')).toEqual(['Ember','Bite','Flamethrower','Fire Blast']);s.run('castAbility(1)');expect(s.run('p.stamina')).toBe(88);expect(s.run('p.inv')).toBe(0);const t=flareon();t.run('p.vx=300;castAbility(3);const x=p.x');expect(t.run('p.inv')).toBe(.5);t.step(33);expect(t.run('p.x')).toBe(t.run('x'));expect(t.run('p.inv')).toBe(0);expect(t.run('p.cast')).toBeTruthy();
});
it('lands its full Auto kit and uses real bites against Fire absorption',()=>{
 for(const immune of [false,true]){const s=flareon();s.run("b.x=750;b.y=370;b.hp=b.max=99999;demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n}");if(immune)s.run("b.type=['Normal'];b.ability='flash-fire'");s.run('for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}');expect(s.run("hits.includes('Bite')")).toBe(true);if(!immune)expect(s.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Ember','Bite','Flamethrower','Fire Blast']));}
});
it('gives the boss actual bites and varied fire attacks with late interruption',()=>{
 const s=battle();s.run("$('boss').value='Flareon';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=650;b.y=370;b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===b&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<3000&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Ember','Bite','Flamethrower','Fire Blast']));s.run("zones=[];b.windup=0;b.recovery=0;b.burnCycle=2;flareonBossAttack()");s.step(33);expect(s.run('b.inv')).toBe(0);expect(s.run('b.windup')).toBeGreaterThan(0);s.run("hit(b,{owner:p,m:{...moves.Bite,power:1,interrupt:true},dx:1,dy:0});");expect(s.run("zones.some(z=>z.event==='flareon-kit')")).toBe(false);
});
it('rewards actual burning bite contact and rejects protected contacts',()=>{
 const s=flareon();s.run("b.type=['Normal'];b.ability='';b.inv=0;b.burn=0;const shot={owner:p,m:moveFor(p,'Bite'),dx:1,dy:0};const plain=hit(b,shot);b.burn=3;const burning=hit(b,shot)");expect(s.run('burning/plain')).toBeCloseTo(1.35,5);s.run('b.inv=1;const health=b.hp');expect(s.run('hit(b,shot)')).toBe(0);expect(s.run('b.hp')).toBe(s.run('health'));
});
it('creates room for optional recovery and completes a finite six-on-Flareon raid',()=>{
 const s=flareon();s.run("running=false;rearrangeMove(3,'Rest');running=true;p.hp=p.max*.3;b.x=p.x+150;b.y=p.y;const intent=autoPilot(1/60,p,b)");expect(s.run('intent.mx')).toBeLessThan(0);expect(s.run("p.cast?.name==='Rest'")).toBe(false);const t=battle();t.run("arenaMode='raid';$('boss').value='Flareon';loadout();start(true)");t.step(30000);expect(t.run('running')).toBe(false);expect(t.run('multiMatch.result')).not.toBeNull();expect(t.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
it('closes for real Bite contacts when Fire typing prevents burn without absorbing attacks',()=>{
 const s=flareon();s.run("b.x=800;b.y=370;b.type=['Fire'];b.ability='';b.hp=b.max=99999;demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('b.burn')).toBe(0);expect(s.run("hits.filter(n=>n==='Bite').length")).toBeGreaterThan(2);expect(s.run("hits.includes('Flamethrower')")).toBe(true);
});
it('skips impossible boss burn setup against Fire typing while retaining its real attack cycle',()=>{
 const s=battle();s.run("$('boss').value='Flareon';loadout();start(false);p.type=['Fire'];p.ability='';p.hp=p.max=99999;p.x=400;p.y=370;b.x=650;b.y=370;b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===b&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('p.burn')).toBe(0);expect(s.run("b.patternHistory.includes('ember')")).toBe(false);expect(s.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Bite','Flamethrower','Fire Blast']));
});
