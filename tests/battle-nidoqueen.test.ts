import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
function queen(){const s=battle();s.run("selected='Nidoqueen';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;b.hp=b.max=99999");return s;}
it('sidesteps into a planted shoulder brace consistently without invulnerability',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Nidoqueen',1,0);expect(d).not.toBeNull();if(!d)throw Error('missing shoulder step');let x=0,y=0;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;expect(dodgeProtection(d)).toBe(0);}expect(x).toBeCloseTo(40,6);expect(y).toBeCloseTo(65,6);}
});
it('pays for bracing, locks attacks, freezes pause and honors root, exhaustion and cover',()=>{
 const s=queen();s.run('p.stamina=25');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(74);expect(s.run('p.inv')).toBe(0);expect(s.run('castAbility(0)')).toBe(false);s.step(16);s.run('pause();const frozen=JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])');s.step(50);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion,p.stamina])')).toBe(s.run('frozen'));const t=queen();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:430,y:180,w:20,h:400,height:100}],points:[]};dodge()");t.step(60);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('430-p.r'));
});
it('reduces actual damage and knockback while braced, resists light flinch and yields to heavy stagger',()=>{
 const s=queen();s.run("p.ability='';const shot={owner:b,m:{type:'Normal',power:40},dx:1,dy:0};const plain=hit(p,shot);const push=p.vx;p.hp=p.max;p.stun=0;p.vx=p.vy=0;dodge()");expect(s.run('p.dodgeMotion?.kind')).toBe('shoulder-step');s.run('p.dodgeMotion.elapsed=.25;const braced=hit(p,shot)');expect(s.run('braced/plain')).toBeCloseTo(.7,5);expect(s.run('p.vx/push')).toBeCloseTo(.35,5);expect(s.run('p.stun')).toBe(0);expect(s.run('p.hp')).toBeLessThan(s.run('p.max'));s.run("hit(p,{owner:b,m:{type:'Normal',power:20,stun:.3},charged:true,dx:1,dy:0})");s.step(10);expect(s.run('p.dodgeMotion')).toBeNull();expect(s.run('p.stun')).toBeGreaterThan(.15);
});
it('shows a grounded shoulder lean and preserves owned pose on pause',()=>{
 const rig={name:'Nidoqueen',height:1,root:new T.Group(),pose:new T.Group()};applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.25,duration:.56}});expect(Math.abs(rig.pose.rotation.z)).toBeGreaterThan(.15);expect(rig.pose.position.y).toBeLessThan(0);const pose=rig.pose.rotation.toArray();applySpeciesDodgePose(rig,{dodgeMotion:null},true);expect(rig.pose.rotation.toArray()).toEqual(pose);applySpeciesDodgePose(rig,{dodgeMotion:null});expect(rig.pose.position.length()).toBe(0);
});
it('equips poison pressure, a light jab, ground control and an arcing bomb',()=>{
 const s=queen();expect(s.run('equipped')).toEqual(['Poison Sting','Poison Jab','Earthquake','Sludge Bomb']);expect(s.run("species.Nidoqueen.movePool.includes('Rest')")).toBe(true);s.run("running=false;rearrangeMove(3,'Poison Jab');running=true;castAbility(3)");expect(s.run('p.stamina')).toBe(88);expect(s.run('p.inv')).toBe(0);
});
it('plants the quake with half-second protection and exposed late preparation',()=>{
 const s=queen();s.run('p.vx=300;castAbility(2);const x=p.x');expect(s.run('p.inv')).toBe(.5);s.step(34);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();expect(s.run('p.x')).toBe(s.run('x'));
});
it('hits grounded opponents with the real quake and misses both Flying types and actual dodge altitude',()=>{
 const s=queen();s.run("b.type=['Normal'];b.ability='';b.inv=0;const shot={owner:p,m:moveFor(p,'Earthquake'),dx:1,dy:0};const plain=hit(b,shot);b.poison=3;const prepared=hit(b,shot)");expect(s.run('prepared/plain')).toBeCloseTo(1.6,5);s.run("b.type=['Flying']");expect(s.run('hit(b,shot)')).toBe(0);s.run("b.type=['Normal'];b.dodgeMotion=Arena3D.dodges.beginSpeciesDodge('Charizard',1,0);b.dodgeMotion.elapsed=.3");expect(s.run('hit(b,shot)')).toBe(0);s.run('b.dodgeMotion=null');expect(s.run('hit(b,shot)')).toBeGreaterThan(0);
});
it('emits a real height-aware poison lob with its lingering field',()=>{
 const s=queen();s.run('castAbility(3)');s.step(39);expect(s.run("shots.some(s=>s.m.name==='Sludge Bomb'&&s.lobHeight===100&&Number.isFinite(s.z))")).toBe(true);s.run('for(let i=0;i<240&&running;i++){update(1/60);draw(1/60)}');expect(s.run('b.poison')).toBeGreaterThan(0);
});
it('lands the full Auto kit and an actually poisoned ground follow-up',()=>{
 const s=queen();s.run("demo=true;const hits=[],old=hit;hit=function(target,shot){const poison=target.poison,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,poison});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Poison Sting','Poison Jab','Earthquake','Sludge Bomb']));expect(s.run("hits.some(h=>h.name==='Earthquake'&&h.poison>0)")).toBe(true);
});
it('uses actual Ground contacts through Steel immunity and creates room before optional Rest',()=>{
 const s=queen();s.run("b.type=['Steel'];demo=true;let quakes=0;const old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&shot.m.name==='Earthquake'&&n>0)quakes++;return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('quakes')).toBeGreaterThan(0);expect(s.run('b.poison')).toBe(0);const t=queen();t.run("running=false;rearrangeMove(3,'Rest');running=true;p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(t.run('intent.mx')).toBeLessThan(0);expect(t.run("p.cast?.name==='Rest'")).toBe(false);
});
it('gives the boss a paid shoulder step and real poison/jab/quake/lob cycle',()=>{
 const s=battle();s.run("$('boss').value='Nidoqueen';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('shoulder-step');expect(s.run('b.stamina')).toBe(74);s.step(50);s.run("b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const poison=target.poison,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,poison});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]'),s.run('JSON.stringify({distance:Math.hypot(p.x-b.x,p.y-b.y),body:b.r,target:p.r,reach:moveFor(b,"Poison Jab").reach,history:b.patternHistory})')).toEqual(expect.arrayContaining(['Poison Sting','Poison Jab','Earthquake','Sludge Bomb']));expect(s.run("hits.some(h=>h.name==='Earthquake'&&h.poison>0)")).toBe(true);
});
it('finishes a finite six-on-Nidoqueen raid',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Nidoqueen';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
it('leaves brace startup and recovery exposed to the same actual hit',()=>{
 for(const elapsed of [.05,.5]){const s=queen();s.run("p.ability='';const shot={owner:b,m:{type:'Normal',power:40},dx:1,dy:0};const plain=hit(p,shot);p.hp=p.max;p.stun=0;p.vx=p.vy=0;dodge()");s.run(`p.dodgeMotion.elapsed=${elapsed};const exposed=hit(p,shot)`);expect(s.run('exposed/plain')).toBeCloseTo(1,5);expect(s.run('p.stun')).toBeGreaterThan(0);}
});
it('uses poison contacts against Flying immunity without choosing an ineffective ground wave',()=>{
 const s=queen();s.run("b.type=['Flying'];demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits)]')).toEqual(expect.arrayContaining(['Poison Sting','Poison Jab','Sludge Bomb']));expect(s.run("hits.includes('Earthquake')")).toBe(false);
});
it('warns the actual radial quake area, exposes its late boss cast and allows one vulnerable Rest',()=>{
 const s=battle();s.run("$('boss').value='Nidoqueen';loadout();start(false);p.hp=p.max=99999;p.x=400;p.y=370;b.x=530;b.y=370;b.queenCycle=2;nidoqueenBossAttack();bossCD=999");expect(s.run("zones.find(z=>z.event==='nidoqueen-kit').kind")).toBe('blast');expect(s.run("zones.find(z=>z.event==='nidoqueen-kit').r")).toBe(205);s.step(34);expect(s.run('b.inv')).toBe(0);expect(s.run('b.windup')).toBeGreaterThan(0);s.run("hit(b,{owner:p,m:{...moves.Bite,power:1,interrupt:true},dx:1,dy:0})");expect(s.run("zones.some(z=>z.event==='nidoqueen-kit')")).toBe(false);const t=battle();t.run("$('boss').value='Nidoqueen';loadout();start(false);p.hp=p.max=99999;b.hp=b.max*.25;nidoqueenBossAttack()");expect(t.run('b.attackMove')).toBe('Rest');expect(t.run('b.inv')).toBe(0);t.run('bossCD=999');t.step(35);expect(t.run('b.hp/b.max')).toBeGreaterThan(.5);t.run('b.hp=b.max*.2;b.windup=0;b.recovery=0;nidoqueenBossAttack()');expect(t.run("b.patternHistory.filter(n=>n==='rest').length")).toBe(1);
});
it('shows the active brace window in the HUD and clears it after recovery',()=>{
 const s=queen();s.run('dodge()');s.step(16);s.run('hud()');expect(s.run("$('statusText').textContent")).toContain('SHOULDER BRACE');s.step(40);s.run('hud()');expect(s.run("$('statusText').textContent")).not.toContain('SHOULDER BRACE');
});
