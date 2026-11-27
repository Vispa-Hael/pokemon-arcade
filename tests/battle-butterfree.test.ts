import {expect,it} from 'vitest';
import * as T from 'three';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeLift,dodgeProtection} from '../games/battle-shared/dodges';
function butterfly(){const s=battle();s.run("selected='Butterfree';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;b.hp=b.max=99999");return s;}
it('shows the same flight elevation as collision rules, freezes it and lands cleanly',()=>{
 const rig={name:'Butterfree',height:2,root:new T.Group(),pose:new T.Group()};applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.28,duration:.72}});expect(rig.pose.position.y).toBeCloseTo(1.3);applySpeciesDodgePose(rig,{dodgeMotion:null},true);expect(rig.pose.position.y).toBeCloseTo(1.3);applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.6,duration:.72}});expect(rig.pose.position.y).toBe(0);applySpeciesDodgePose(rig,{dodgeMotion:null});expect(rig.pose.position.length()).toBe(0);
});
it('flutters through alternating lateral arcs, lands before recovery and grants no invulnerability',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Butterfree',1,0);expect(d).not.toBeNull();if(!d)throw Error('missing flutter');let x=0,y=0,left=0,right=0;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;left=Math.min(left,y);right=Math.max(right,y);expect(dodgeProtection(d)).toBe(0);}expect(x).toBeCloseTo(100,6);expect(y).toBeCloseTo(0,6);expect(left).toBeLessThan(-60);expect(right).toBeGreaterThan(60);expect(dodgeLift(d,100,.28)).toBeCloseTo(65);expect(dodgeLift(d,100,.6)).toBe(0);}
});
it('pays for flight, locks attacks, freezes on pause and stops at cover',()=>{
 const s=butterfly();s.run('p.stamina=29');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(70);expect(s.run('p.inv')).toBe(0);expect(s.run('castAbility(0)')).toBe(false);s.step(12);s.run('pause();const state=JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])');s.step(40);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])')).toBe(s.run('state'));const t=butterfly();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:460,y:180,w:20,h:400,height:200}],points:[]};dodge()");t.step(60);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('460-p.r'));
});
it('uses real flight height against low shots while elevated shots can hit',()=>{
 for(const high of [false,true]){const s=butterfly();s.run(`dodge();p.dodgeMotion.elapsed=.28;const hp=p.hp;shots=[{id:999,x:p.x-100,y:p.y,z:${high?'Arena3D.dodges.dodgeLift(p.dodgeMotion,p.height)+p.height*.5':'5'},vz:0,dx:1,dy:0,speed:12000,r:2,life:1,maxLife:1,age:0,m:{type:'Normal',power:50},owner:b,hits:new Set()}]`);s.step();expect(s.run('p.inv')).toBe(0);if(high)expect(s.run('p.hp')).toBeLessThan(s.run('hp'));else expect(s.run('p.hp')).toBe(s.run('hp'));}
});
it('equips control, psychic coverage, a planted buzz and vulnerable recovery',()=>{
 const s=butterfly();expect(s.run('equipped')).toEqual(['Air Slash','Confusion','Bug Buzz','Roost']);expect(s.run("species.Butterfree.movePool.includes('Bug Bite')")).toBe(true);s.run('p.vx=300;castAbility(2);const x=p.x');expect(s.run('p.inv')).toBe(.5);s.step(33);expect(s.run('p.x')).toBe(s.run('x'));expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();
});
it('keeps Air Slash light on any key and releases two separate buzz waves',()=>{
 const s=butterfly();s.run("running=false;rearrangeMove(3,'Air Slash');running=true;castAbility(3)");expect(s.run('p.inv')).toBe(0);s.step(8);expect(s.run('shots.some(s=>s.m.name===\'Air Slash\')')).toBe(true);const t=butterfly();t.run('castAbility(2)');t.step(40);expect(t.run("shots.filter(s=>s.m.name==='Bug Buzz').length")).toBe(3);t.step(10);expect(t.run("shots.filter(s=>s.m.name==='Bug Buzz').length")).toBe(6);
});
it('lands its full offensive Auto kit with controlled buzz contacts and heals safely',()=>{
 const s=butterfly();s.run("p.hp=p.max*.3;demo=true;const hits=[],old=hit;hit=function(target,shot){const slow=target.slow,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Air Slash','Confusion','Bug Buzz']));expect(s.run("hits.some(h=>h.name==='Bug Buzz'&&h.slow>0)")).toBe(true);expect(s.run('p.hp/p.max')).toBeGreaterThan(.5);
});
it('uses Bug and Flying contacts against Psychic immunity and retreats before Roost',()=>{
 const s=butterfly();s.run("b.type=['Dark'];demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1200&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Air Slash','Bug Buzz']));const t=butterfly();t.run("p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(t.run('intent.mx')).toBeLessThan(0);expect(t.run("p.cast?.name==='Roost'")).toBe(false);
});
it('gives the boss a paid flutter and actual kit with one vulnerable Roost',()=>{
 const s=battle();s.run("$('boss').value='Butterfree';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('flutter-loop');expect(s.run('b.stamina')).toBe(70);s.step(60);s.run("b.hp=b.max*.3;b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const slow=target.slow,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('b.patternHistory')).toEqual(expect.arrayContaining(['roost','air-slash','confusion','bug-buzz']));expect(s.run("b.patternHistory.filter(n=>n==='roost').length")).toBe(1);expect(s.run("hits.some(h=>h.name==='Bug Buzz'&&h.slow>0)")).toBe(true);
});
it('finishes a finite six-on-Butterfree raid',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Butterfree';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
it('allows interruption after heavy protection expires and keeps boss Roost vulnerable',()=>{
 const s=battle();s.run("$('boss').value='Butterfree';loadout();start(false);p.hp=p.max=99999;b.bossProfile.evade=0;b.lastFlutterWind=time;p.slow=3;b.flutterCycle=0;butterfreeBossAttack();bossCD=999");expect(s.run('b.attackMove')).toBe('Bug Buzz');expect(s.run('b.inv')).toBe(.5);s.step(33);expect(s.run('b.inv')).toBe(0);expect(s.run('b.windup')).toBeGreaterThan(0);s.run("hit(b,{owner:p,m:{...moves.Bite,power:1,interrupt:true},dx:1,dy:0})");expect(s.run("zones.some(z=>z.event==='butterfree-kit')")).toBe(false);const t=battle();t.run("$('boss').value='Butterfree';loadout();start(false);b.hp=b.max*.3;butterfreeBossAttack()");expect(t.run('b.attackMove')).toBe('Roost');expect(t.run('b.inv')).toBe(0);expect(t.run('b.windup')).toBe(.45);
});
it('applies the actual slow bonus to buzz contacts without leaving Psychic Focus marks',()=>{
 const s=butterfly();s.run("b.type=['Normal'];b.ability='';b.inv=0;b.slow=0;const buzz={owner:p,m:moveFor(p,'Bug Buzz'),dx:1,dy:0};const plain=hit(b,buzz);b.slow=3;const controlled=hit(b,buzz)");expect(s.run('controlled/plain')).toBeCloseTo(1.25,5);s.run("hit(b,{owner:p,m:moveFor(p,'Confusion'),dx:1,dy:0})");expect(s.run('b.marks.focus')).toBeUndefined();
});
