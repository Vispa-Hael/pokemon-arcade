import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
function ivy(){const s=battle();s.run("selected='Ivysaur';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=750;b.y=370;b.hp=b.max=99999");return s;}
it('uses a short pollen hop with consistent curved movement and exposed recovery',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Ivysaur',1,0)!;expect(d?.kind).toBe('pollen-hop');let x=0,y=0,side=0;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;side=Math.max(side,y);}expect(x).toBeCloseTo(80,6);expect(y).toBeCloseTo(0,6);expect(side).toBeGreaterThan(31);expect(dodgeProtection(d,.03)).toBe(0);expect(dodgeProtection(d,.12)).toBeGreaterThan(0);expect(dodgeProtection(d,.3)).toBe(0);}
});
it('pays for pollen, locks attacks and freezes cloud lifetime with the dodge on pause',()=>{
 const s=ivy();s.run('dodge()');expect(s.run('p.stamina')).toBe(72);expect(s.run('castAbility(0)')).toBe(false);expect(s.run("playerFields.filter(f=>f.source==='pollen-hop').length")).toBe(1);s.step(6);s.run('pause();const state=JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed,playerFields[0].remaining])');s.step(60);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed,playerFields[0].remaining])')).toBe(s.run('state'));
});
it('catches grounded enemies in pollen once without immediate damage or friendly poison',()=>{
 const s=ivy();s.run("b.x=p.x;b.y=p.y;b.type=['Water'];const hp=b.hp;const ally=entity('Pikachu',p.x,p.y,false,0);ally.state='active';multiMatch.units.push(ally);dodge();updatePlayerFields(.11)");expect(s.run('b.hp')).toBe(s.run('hp'));expect(s.run('b.poison')).toBe(2.4);expect(s.run('ally.poison')).toBe(0);s.run('b.poison=0;updatePlayerFields(.11)');expect(s.run('b.poison')).toBe(0);
});
it.each(['Grass','Poison','Steel','protected','airborne','immune'])('does not catch %s targets in pollen',kind=>{
 const s=ivy();s.run(`b.x=p.x;b.y=p.y;b.type=['${['Grass','Poison','Steel'].includes(kind)?kind:'Water'}'];${kind==='protected'?'b.inv=1;':kind==='airborne'?"b.dodgeMotion=Arena3D.dodges.beginSpeciesDodge('Charizard',1,0);b.dodgeMotion.elapsed=.3;":kind==='immune'?"b.ability='immunity';":''}dodge();updatePlayerFields(.11)`);expect(s.run("playerFields.some(f=>f.source==='pollen-hop')")).toBe(true);expect(s.run('b.poison')).toBe(0);
});
it('honors cover, replaces its own pollen, expires fields and rejects roots or exhaustion',()=>{
 const s=ivy();s.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:430,y:250,w:20,h:300,height:100}],points:[]};b.x=480;b.y=p.y;b.type=['Water'];dodge();updatePlayerFields(.11)");expect(s.run('b.poison')).toBe(0);s.step(40);expect(s.run('p.x')).toBeLessThanOrEqual(s.run('430-p.r'));s.run('p.dodgeCooldown=0;p.stamina=100;dodge()');expect(s.run("playerFields.filter(f=>f.source==='pollen-hop').length")).toBe(1);s.run('updatePlayerFields(3)');expect(s.run('playerFields.length')).toBe(0);const t=ivy();t.run('p.stamina=27');expect(t.run('dodge()')).toBe(false);t.run('p.stamina=100;p.root=1');expect(t.run('dodge()')).toBe(false);
});
it('uses its support kit and prevents powder through protection, cover and Grass immunity',()=>{
 const s=ivy();expect(s.run('equipped')).toEqual(['Razor Leaf','Poison Powder','Synthesis','Solar Beam']);expect(s.run("species.Ivysaur.movePool.includes('Vine Whip')")).toBe(true);for(const kind of ['Grass','protected','cover']){const t=ivy();t.run(`b.x=p.x+100;b.y=p.y;b.type=['${kind==='Grass'?'Grass':'Water'}'];${kind==='protected'?'b.inv=1;':kind==='cover'?"multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:440,y:250,w:20,h:300,height:100}],points:[]};":''}castAbility(1)`);t.step(20);expect(t.run('b.poison')).toBe(0);}
});
it('plants a solar cast with exposed late preparation and rewards a real poison setup',()=>{
 const s=ivy();s.run('p.vx=300;castAbility(3)');expect(s.run('p.cast.total')).toBe(.8);expect(s.run('p.vx')).toBe(0);s.step(34);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();const normal=ivy(),poison=ivy();poison.run('b.poison=2');for(const t of [normal,poison])t.run("const hp=b.hp;hit(b,{owner:p,m:moveFor(p,'Solar Beam'),charged:true,dx:1,dy:0});const damage=hp-b.hp");expect(poison.run('damage')).toBeCloseTo(normal.run('damage')*1.3,6);
});
it('actually poisons, heals and lands a prepared solar beam under Auto',()=>{
 const s=ivy();s.run("demo=true;p.hp=p.max*.3;const emitted=[],hits=[],oldEmit=emitMove,oldHit=hit;emitMove=function(owner,m,c){if(owner===p)emitted.push(m.name);return oldEmit(owner,m,c)};hit=function(target,shot){const poison=target.poison,n=oldHit(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,poison});return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('emitted')).toEqual(expect.arrayContaining(['Razor Leaf','Poison Powder','Synthesis','Solar Beam']));expect(s.run("hits.some(h=>h.name==='Solar Beam'&&h.poison>0)")).toBe(true);expect(s.run('p.hp/p.max')).toBeGreaterThan(.3);
});
it('uses a real pollen dodge and its own support kit as a boss',()=>{
 const s=battle();s.run("selected='Pikachu';$('boss').value='Ivysaur';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;b.hp=b.max*.3;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('pollen-hop');s.step(40);s.run("bossCD=0;b.bossProfile.evade=0;const emitted=[],old=emitMove;emitMove=function(owner,m,c){if(owner===b)emitted.push(m.name);return old(owner,m,c)};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('emitted')).toEqual(expect.arrayContaining(['Razor Leaf','Poison Powder','Synthesis','Solar Beam']));expect(s.run("emitted.filter(n=>n==='Synthesis').length")).toBe(1);
});

it('bounds pollen clouds across a crowd and lets a placed cloud outlive its creator',()=>{
 const s=ivy();s.run("for(let i=0;i<80;i++){const actor=entity('Ivysaur',400+i,370,false,0);actor.state='active';multiMatch.units.push(actor);dodge(actor)}");expect(s.run("playerFields.filter(f=>f.source==='pollen-hop').length")).toBe(64);const t=ivy();t.run("b.x=p.x;b.y=p.y;b.type=['Water'];dodge();p.hp=0;updatePlayerFields(.11)");expect(t.run('b.poison')).toBe(2.4);
});
it('creates room before Synthesis and uses it when a safe distance is available',()=>{
 const s=ivy();s.run('p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)');expect(s.run('intent.mx')).toBeLessThan(0);expect(s.run("p.cast?.name==='Synthesis'")).toBe(false);const t=ivy();t.run('p.hp=p.max*.3;b.stun=0;b.x=p.x+600;p.cooldowns=[9,9,0,9];autoPilot(1/60,p,b)');expect(t.run('p.cast?.name')).toBe('Synthesis');
});
it('finishes a full six-on-Ivysaur raid with finite state and bounded healing',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Ivysaur';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
