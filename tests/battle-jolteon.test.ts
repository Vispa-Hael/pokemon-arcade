import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
function jolteon(){const s=battle();s.run("selected='Jolteon';loadout();start(false);bossCD=999;b.stun=0;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=750;b.y=370;b.hp=b.max=99999");return s;}
it('cuts laterally before sprinting and exposes the final recovery at every frame rate',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Jolteon',1,0)!;let x=0,y=0;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;}expect(d.kind).toBe('volt-cut');expect(x).toBeCloseTo(155,6);expect(y).toBeCloseTo(40,6);expect(dodgeProtection(d,.02)).toBe(0);expect(dodgeProtection(d,.1)).toBeCloseTo(.06);expect(dodgeProtection(d,.22)).toBe(0);}
});
it('pays stamina and honors exhaustion, root, action locks, pause and cover',()=>{
 const s=jolteon();s.run('p.stamina=27');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(72);expect(s.run('castAbility(0)')).toBe(false);s.step(6);s.run('pause();const state=JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])');s.step(30);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])')).toBe(s.run('state'));const t=jolteon();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:450,y:250,w:20,h:300,height:100}],points:[]};dodge()");t.step(40);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('450-p.r'));
});
it('equips needles and two distinct discharges while keeping Rest optional',()=>{
 const s=jolteon();expect(s.run('equipped')).toEqual(['Thunder Shock','Pin Missile','Electro Ball','Thunderbolt']);expect(s.run("species.Jolteon.movePool.includes('Rest')")).toBe(true);s.run('castAbility(2)');expect(s.run('p.stamina')).toBe(82);expect(s.run('p.inv')).toBe(0);
});
it('emits three separate light needles and stalls recovery through the final release',()=>{
 const s=jolteon();s.run("running=false;rearrangeMove(3,'Pin Missile');running=true;castAbility(3);const spent=p.stamina");expect(s.run('shots.length')).toBe(1);expect(s.run('p.inv')).toBe(0);s.step(8);expect(s.run('shots.length')).toBe(2);s.step(8);expect(s.run('shots.length')).toBe(3);expect(s.run('p.stamina')).toBe(s.run('spent'));expect(s.run('p.pulses.length')).toBe(0);
});
it('lands all four Auto moves, earns Static and consumes it on real discharge contacts',()=>{
 const s=jolteon();s.run("demo=true;const hits=[],old=hit;hit=function(target,shot){const mark=target.marks.static,stacks=mark&&mark.expires>=time?mark.stacks:0,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,stacks});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Thunder Shock','Pin Missile','Electro Ball','Thunderbolt']));expect(s.run("hits.some(h=>['Electro Ball','Thunderbolt'].includes(h.name)&&h.stacks>=2)")).toBe(true);
});
it.each(['ground','absorption'])('lands actual Bug needles through Electric %s',kind=>{
 const s=jolteon();s.run(kind==='ground'?"b.type=['Ground']":"b.type=['Normal'];b.ability='volt-absorb'");s.run("demo=true;let needleHits=0;const old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&shot.m.name==='Pin Missile'&&n>0)needleHits++;return n};for(let i=0;i<900&&running;i++){update(1/60);draw(1/60)}");expect(s.run('needleHits')).toBeGreaterThan(0);
});
it('plants its heavy lance and remains vulnerable after half a second',()=>{
 const s=jolteon();s.run('p.vx=300;castAbility(3);const x=p.x');expect(s.run('p.inv')).toBe(.5);s.step(33);expect(s.run('p.x')).toBe(s.run('x'));expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();
});
it('gives the boss the paid cut and actual earned-Static/needle/discharge cycle',()=>{
 const s=battle();s.run("$('boss').value='Jolteon';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion.kind')).toBe('volt-cut');expect(s.run('b.stamina')).toBe(72);s.step(30);s.run("b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;hit=function(target,shot){const mark=target.marks.static,stacks=mark&&mark.expires>=time?mark.stacks:0,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,stacks});return n};for(let i=0;i<3000&&running;i++){update(1/60);draw(1/60)}");expect(s.run('b.patternHistory')).toEqual(expect.arrayContaining(['pin-missile','thunder-shock','electro-ball','thunderbolt']));expect(s.run("hits.some(h=>['Electro Ball','Thunderbolt'].includes(h.name)&&h.stacks>=2)")).toBe(true);
});
it('creates room for optional Rest and finishes a finite six-on-Jolteon raid',()=>{
 const s=jolteon();s.run("running=false;rearrangeMove(3,'Rest');running=true;p.hp=p.max*.3;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(s.run('intent.mx')).toBeLessThan(0);expect(s.run("p.cast?.name==='Rest'")).toBe(false);const t=battle();t.run("arenaMode='raid';$('boss').value='Jolteon';loadout();start(true)");t.step(30000);expect(t.run('running')).toBe(false);expect(t.run('multiMatch.result')).not.toBeNull();expect(t.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
