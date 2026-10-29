import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
function wartortle(){const s=battle();s.run("selected='Wartortle';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=750;b.y=370;b.hp=b.max=99999");return s;}
it('hooks through two consistent legs with exposed late recovery',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Wartortle',1,0)!;expect(d?.kind).toBe('tidal-turn');let x=0,y=0;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;}expect(x).toBeCloseTo(45,6);expect(y).toBeCloseTo(65,6);expect(dodgeProtection(d,.02)).toBe(0);expect(dodgeProtection(d,.12)).toBeGreaterThan(0);expect(dodgeProtection(d,.35)).toBe(0);}
});
it('lets manual movement choose the second leg once without changing the first',()=>{
 const s=wartortle();s.run('dodge();moveFighter(p,0,-1,.2,true)');expect(s.run('p.dodgeMotion.secondLocked')).toBe(true);expect(s.run('p.dodgeMotion.secondDx')).toBe(0);expect(s.run('p.dodgeMotion.secondDy')).toBe(-1);s.run('moveFighter(p,1,0,.4,true)');expect(s.run('p.x')).toBeCloseTo(445,6);expect(s.run('p.y')).toBeCloseTo(305,6);
});
it('pays stamina, locks attacks and honors pause, root, exhaustion and cover',()=>{
 const s=wartortle();s.run('p.stamina=29');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(70);expect(s.run('castAbility(0)')).toBe(false);s.step(6);s.run('pause();const state=JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])');s.step(30);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])')).toBe(s.run('state'));const t=wartortle();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:430,y:250,w:20,h:300,height:100}],points:[]};dodge()");t.step(40);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('430-p.r'));
});
it('equips mobile water/tail/ice tools while retaining Hydro Pump and Rest',()=>{
 const s=wartortle();expect(s.run('equipped')).toEqual(['Water Gun','Aqua Tail','Water Pulse','Ice Beam']);expect(s.run("['Hydro Pump','Rest'].every(n=>species.Wartortle.movePool.includes(n))")).toBe(true);s.run('castAbility(1)');expect(s.run('p.stamina')).toBe(86);expect(s.run('p.inv')).toBe(0);
});
it('keeps a rearranged water pulse light and exposes the planted ice cast late',()=>{
 const s=wartortle();s.run("running=false;rearrangeMove(3,'Water Pulse');running=true;castAbility(3)");expect(s.run('p.inv')).toBe(0);const t=wartortle();t.run('p.vx=300;castAbility(3)');expect(t.run('p.vx')).toBe(0);t.step(33);expect(t.run('p.inv')).toBe(0);expect(t.run('p.cast')).toBeTruthy();
});
it('lands all four moves with controlled tail and ice followups under Auto',()=>{
 const s=wartortle();s.run("demo=true;const hits=[],old=hit;hit=function(target,shot){const slow=target.slow,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Water Gun','Aqua Tail','Water Pulse','Ice Beam']));expect(s.run("hits.some(h=>h.name==='Aqua Tail'&&h.slow>0)")).toBe(true);expect(s.run("hits.some(h=>h.name==='Ice Beam'&&h.slow>0)")).toBe(true);
});
it('uses actual Ice damage against Water absorption',()=>{
 const s=wartortle();s.run("b.ability='water-absorb';demo=true;let iceHits=0;const old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&shot.m.name==='Ice Beam'&&n>0)iceHits++;return n};for(let i=0;i<1200&&running;i++){update(1/60);draw(1/60)}");expect(s.run('iceHits')).toBeGreaterThan(0);
});
it('gives its boss the real hook dodge and controlled water/tail/ice kit',()=>{
 const s=battle();s.run("selected='Pikachu';$('boss').value='Wartortle';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=530;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('tidal-turn');s.step(40);s.run("bossCD=0;b.bossProfile.evade=0;const hits=[],old=hit;hit=function(target,shot){const slow=target.slow,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('b.patternHistory')).toEqual(expect.arrayContaining(['water-gun','aqua-tail','water-pulse','ice-beam']));expect(s.run("hits.some(h=>h.name==='Aqua Tail'&&h.slow>0)")).toBe(true);
});

it('steers the second leg through actual keyboard input without changing it again mid-turn',()=>{
 const s=wartortle();s.run('dodge()');s.key('keydown','ArrowUp');s.step(20);expect(s.run('p.dodgeMotion.secondDy')).toBe(-1);s.key('keyup','ArrowUp');s.key('keydown','ArrowRight');s.step(10);expect(s.run('p.x')).toBeCloseTo(445,5);expect(s.run('p.y')).toBeCloseTo(305,5);s.key('keyup','ArrowRight');
});
it('deals 25 percent extra tail damage to a genuinely slowed target',()=>{
 const raw=wartortle(),slow=wartortle();slow.run('b.slow=2');for(const s of [raw,slow])s.run("const hp=b.hp;hit(b,{owner:p,m:moveFor(p,'Aqua Tail'),charged:false,dx:1,dy:0});const damage=hp-b.hp");expect(slow.run('damage')).toBeCloseTo(raw.run('damage')*1.25,6);
});
it('creates room before optional Rest and allows late boss interruption',()=>{
 const s=wartortle();s.run("running=false;rearrangeMove(3,'Rest');running=true;p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(s.run('intent.mx')).toBeLessThan(0);expect(s.run("p.cast?.name==='Rest'")).toBe(false);const t=battle();t.run("$('boss').value='Wartortle';loadout();start(false);bossCD=999;b.tidalCycle=1;b.lastWaterPulseAt=time;bossAttack();bossCD=999;p.stun=999;const x=b.x,y=b.y");expect(t.run('b.pattern')).toBe('ice-beam');t.step(33);expect(t.run('b.x')).toBe(t.run('x'));expect(t.run('b.y')).toBe(t.run('y'));expect(t.run('b.inv')).toBe(0);t.run("hit(b,{owner:p,m:{type:'Normal',power:20,interrupt:true},charged:false,dx:1,dy:0})");expect(t.run('b.windup')).toBe(0);
});
it('finishes a complete six-on-Wartortle raid with finite state',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Wartortle';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
