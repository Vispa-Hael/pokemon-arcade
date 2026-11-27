import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeLift,dodgeProtection} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
function bird(){const s=battle();s.run("selected='Pidgeot';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;b.hp=b.max=99999");return s;}
it('accelerates through a wide bank then lands for exposed recovery at every frame rate',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Pidgeot',1,0);expect(d).not.toBeNull();if(!d)throw Error('missing bank');let x=0,y=0,side=0;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;side=Math.max(side,y);expect(dodgeProtection(d)).toBe(0);}expect(x).toBeCloseTo(165,6);expect(y).toBeCloseTo(0,6);expect(side).toBeGreaterThan(89);expect(dodgeLift(d,100,.25)).toBeCloseTo(80);expect(dodgeLift(d,100,.56)).toBe(0);}
});
it('pays for flight, locks attacks, freezes pause and honors root, exhaustion and swept cover',()=>{
 const s=bird();s.run('p.stamina=33');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(66);expect(s.run('p.inv')).toBe(0);expect(s.run('castAbility(0)')).toBe(false);s.step(12);s.run('pause();const state=JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])');s.step(40);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])')).toBe(s.run('state'));const t=bird();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:460,y:180,w:20,h:400,height:200}],points:[]};dodge()");t.step(60);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('460-p.r'));
});
it('shows the shared flight height, preserves it on pause and returns to the floor',()=>{
 const rig={name:'Pidgeot',height:2,root:new T.Group(),pose:new T.Group()};applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.25,duration:.66}});expect(rig.pose.position.y).toBeCloseTo(1.6);expect(rig.pose.rotation.z).toBeLessThan(-.4);applySpeciesDodgePose(rig,{dodgeMotion:null},true);expect(rig.pose.position.y).toBeCloseTo(1.6);applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.56,duration:.66}});expect(rig.pose.position.y).toBe(0);
});
it('lets low shots pass underneath while high shots and aerial contacts can hit',()=>{
 for(const high of [false,true]){const s=bird();s.run(`dodge();p.dodgeMotion.elapsed=.25;const hp=p.hp;shots=[{id:999,x:p.x-100,y:p.y,z:${high?'Arena3D.dodges.dodgeLift(p.dodgeMotion,p.height)+p.height*.5':'5'},vz:0,dx:1,dy:0,speed:12000,r:2,life:1,maxLife:1,age:0,m:{type:'Normal',power:50},owner:b,hits:new Set()}]`);s.step();if(high)expect(s.run('p.hp')).toBeLessThan(s.run('hp'));else expect(s.run('p.hp')).toBe(s.run('hp'));expect(s.run('p.inv')).toBe(0);}
 const t=bird();t.run("dodge();p.dodgeMotion.elapsed=.25;const hp=p.hp;hit(p,{owner:b,m:{type:'Poison',power:20},fieldTick:true,dx:1,dy:0})");expect(t.run('p.hp')).toBe(t.run('hp'));t.run("hit(p,{owner:b,m:moves['Wing Attack'],dx:1,dy:0})");expect(t.run('p.hp')).toBeLessThan(t.run('hp'));
});
it('equips wind setup, a light sweep, a committed dive and a seeking storm',()=>{
 const s=bird();expect(s.run('equipped')).toEqual(['Gust','Wing Attack','Double-Edge','Hurricane']);expect(s.run("species.Pidgeot.movePool.includes('Roost')&&species.Pidgeot.movePool.includes('Swift')")).toBe(true);s.run("running=false;rearrangeMove(3,'Wing Attack');running=true;castAbility(3)");expect(s.run('p.stamina')).toBe(88);expect(s.run('p.inv')).toBe(0);
});
it('plants its heavy dive with half-second protection and exposes the late cast',()=>{
 const s=bird();s.run('p.vx=300;castAbility(2);const x=p.x');expect(s.run('p.inv')).toBe(.5);s.step(33);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();expect(s.run('p.x')).toBe(s.run('x'));
});
it('earns a controlled dive bonus and takes recoil only from actual positive contacts',()=>{
 const s=bird();s.run("p.hp=p.max=99999;b.type=['Normal'];b.ability='';b.inv=0;b.slow=0;const shot={owner:p,m:moveFor(p,'Double-Edge'),dx:1,dy:0};const before=p.hp;const plain=hit(b,shot);const recoil=before-p.hp;b.slow=3;const controlled=hit(b,shot)");expect(s.run('controlled/plain')).toBeCloseTo(1.25,5);expect(s.run('recoil/plain')).toBeCloseTo(.2,5);s.run('b.inv=1;const health=p.hp');expect(s.run('hit(b,shot)')).toBe(0);expect(s.run('p.hp')).toBe(s.run('health'));
});
it('lands all four Auto moves with controlled wing and dive follow-ups',()=>{
 const s=bird();s.run("demo=true;const hits=[],old=hit;hit=function(target,shot){const slow=target.slow,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Gust','Wing Attack','Double-Edge','Hurricane']));expect(s.run("hits.some(h=>h.name==='Double-Edge'&&h.slow>0)")).toBe(true);expect(s.run("hits.some(h=>h.name==='Wing Attack'&&h.slow>0)")).toBe(true);
});
it('uses actual Flying contacts through Normal immunity and creates room before optional Roost',()=>{
 const s=bird();s.run("b.type=['Ghost'];demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Gust','Wing Attack','Hurricane']));expect(s.run("hits.includes('Double-Edge')")).toBe(false);const t=bird();t.run("running=false;rearrangeMove(3,'Roost');running=true;p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(t.run('intent.mx')).toBeLessThan(0);expect(t.run("p.cast?.name==='Roost'")).toBe(false);
});
it('gives the boss the paid bank and actual wind/sweep/dive/storm cycle',()=>{
 const s=battle();s.run("$('boss').value='Pidgeot';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('gale-bank');expect(s.run('b.stamina')).toBe(66);s.step(60);s.run("b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const slow=target.slow,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Gust','Wing Attack','Double-Edge','Hurricane']));expect(s.run("hits.some(h=>h.name==='Double-Edge'&&h.slow>0)")).toBe(true);
});
it('finishes a finite six-on-Pidgeot raid',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Pidgeot';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
it('avoids spending its last health on recoil when a light wing opening is available',()=>{
 const s=bird();s.run("p.hp=p.max*.15;p.cooldowns=[99,0,0,99];b.x=p.x+130;b.slow=3;autoPilot(1/60,p,b)");expect(s.run('p.lastMoveSlot')).toBe(1);
});
it('uses Flying boss contacts against Ghost typing and permits late heavy interruption',()=>{
 const s=battle();s.run("$('boss').value='Pidgeot';loadout();start(false);p.type=['Ghost'];p.hp=p.max=99999;p.x=400;p.y=370;b.x=650;b.y=370;b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===b&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Gust','Wing Attack','Hurricane']));expect(s.run("b.patternHistory.includes('double-edge')")).toBe(false);const t=battle();t.run("$('boss').value='Pidgeot';loadout();start(false);p.hp=p.max=99999;p.x=400;p.y=370;b.x=530;b.y=370;p.slow=3;b.galeCycle=1;b.lastGaleGust=time;pidgeotBossAttack();bossCD=999");expect(t.run('b.inv')).toBe(.5);t.step(33);expect(t.run('b.inv')).toBe(0);expect(t.run('b.windup')).toBeGreaterThan(0);t.run("hit(b,{owner:p,m:{...moves.Bite,power:1,interrupt:true},dx:1,dy:0})");expect(t.run("zones.some(z=>z.event==='pidgeot-kit')")).toBe(false);
});
it('uses one vulnerable boss Roost attempt when injured',()=>{
 const s=battle();s.run("$('boss').value='Pidgeot';loadout();start(false);p.hp=p.max=99999;b.hp=b.max*.25;b.bossProfile.evade=0;pidgeotBossAttack()");expect(s.run('b.attackMove')).toBe('Roost');expect(s.run('b.inv')).toBe(0);expect(s.run('b.windup')).toBe(.45);s.run('bossCD=999');s.step(35);expect(s.run('b.hp/b.max')).toBeGreaterThan(.45);s.run('b.hp=b.max*.2;b.windup=0;b.recovery=0;pidgeotBossAttack()');expect(s.run("b.patternHistory.filter(n=>n==='roost').length")).toBe(1);
});
