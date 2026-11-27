import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,shadowStepHidden,dodgeProtection} from '../games/battle-shared/dodges';
function abra(){const s=battle();s.run("selected='Abra';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=900;b.y=370;b.hp=b.max=99999");return s;}
it('blinks once after a short tell then remains exposed through long recovery',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Abra',1,0);expect(d).not.toBeNull();if(!d)throw Error('missing flicker');let x=0;while(d.elapsed<d.duration){x+=stepSpeciesDodge(d,1/hz).x;expect(x===0||x===155).toBe(true);}expect(x).toBe(155);expect(shadowStepHidden({kind:d.kind,elapsed:.15})).toBe(true);expect(shadowStepHidden({kind:d.kind,elapsed:.25})).toBe(false);expect(dodgeProtection(d,.05)).toBe(0);expect(dodgeProtection(d,.15)).toBeCloseTo(.07);expect(dodgeProtection(d,.3)).toBe(0);}
 const s=abra();s.run('dodge()');expect(s.run('p.stamina')).toBe(70);expect(s.run('castAbility(0)')).toBe(false);s.step(6);expect(s.run('p.x')).toBe(400);s.step(4);expect(s.run('p.x')).toBeCloseTo(555);s.step(6);expect(s.run('p.inv')).toBe(0);expect(s.run('p.dodgeMotion')).toBeTruthy();s.step(25);expect(s.run('p.dodgeMotion')).toBeNull();
});
it('rechecks its landing against moving bodies and cover and freezes on pause',()=>{
 const s=abra();s.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:450,y:250,w:30,h:250,height:100}],points:[]};dodge()");s.step(6);s.run('pause();const state=JSON.stringify([p.x,p.y,p.dodgeMotion])');s.step(40);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion])')).toBe(s.run('state'));s.run('pause();b.x=555;b.y=370');s.step(7);expect(s.run('p.x')).toBeGreaterThan(480);expect(s.run('p.x')).toBeLessThan(555);expect(s.run('Math.hypot(p.x-b.x,p.y-b.y)')).toBeGreaterThan(s.run('p.r+b.r'));
});
it('rejects root and exhaustion and lets an early hit cancel before commitment',()=>{
 const s=abra();s.run('p.stamina=29');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run("p.root=0;dodge();hit(p,{owner:b,m:moves['Water Gun'],dx:1,dy:0})");s.step(30);expect(s.run('p.dodgeMotion')).toBeNull();expect(s.run('p.x')).toBeLessThan(500);
});
it('equips a light vulnerable shield and coverage orb before its heavy Focus lance',()=>{
 const s=abra();expect(s.run('equipped')).toEqual(['Confusion','Reflect','Shadow Ball','Psychic']);s.run('castAbility(1)');expect(s.run('p.stamina')).toBe(88);expect(s.run('p.inv')).toBe(0);expect(s.run('p.guard')).toBe(0);s.step(14);expect(s.run('p.guard')).toBeGreaterThan(2);const t=abra();t.run('castAbility(2)');expect(t.run('p.stamina')).toBe(84);expect(t.run('p.inv')).toBe(0);
});
it('reduces real contacts under Reflect without making its preparation invulnerable',()=>{
 const s=abra();s.run("p.ability='';const shot={owner:b,m:{type:'Normal',power:20},dx:1,dy:0};const plain=hit(p,shot);p.hp=p.max;p.stun=0;p.vx=p.vy=0;castAbility(1)");expect(s.run('p.inv')).toBe(0);s.step(14);s.run('const guarded=hit(p,shot)');expect(s.run('guarded/plain')).toBeCloseTo(.55,5);
});
it('plants Psychic with exactly half-second protection and an exposed late cast',()=>{
 const s=abra();s.run('p.vx=300;castAbility(3);const x=p.x');expect(s.run('p.inv')).toBe(.5);s.step(34);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();expect(s.run('p.x')).toBe(s.run('x'));
});
it('lands all three offensive Auto moves, earns a Focus detonation and uses real Reflect',()=>{
 const s=abra();s.run("p.hp=p.max*.6;demo=true;const hits=[],old=hit;let shields=0;const emit=emitMove;emitMove=function(owner,m,charged){if(owner===p&&m.name==='Reflect')shields++;return emit(owner,m,charged)};hit=function(target,shot){const mark=target.marks.focus,stacks=mark&&mark.expires>=time?mark.stacks:0,guard=shot.owner.guard,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,stacks,guard});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Confusion','Shadow Ball','Psychic']));expect(s.run("hits.some(h=>h.name==='Psychic'&&h.stacks>=2)")).toBe(true);expect(s.run('shields')).toBeGreaterThan(0);expect(s.run("hits.some(h=>h.name==='Psychic'&&h.stacks>=2&&h.guard>0)")).toBe(true);
});
it('uses actual Ghost coverage against Dark immunity and keeps the orb light on a fourth key',()=>{
 const s=abra();s.run("b.type=['Dark'];demo=true;let orbs=0;const old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&shot.m.name==='Shadow Ball'&&n>0)orbs++;return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('orbs')).toBeGreaterThan(0);const t=abra();t.run("running=false;rearrangeMove(3,'Shadow Ball');running=true;castAbility(3)");expect(t.run('p.inv')).toBe(0);expect(t.run('p.stamina')).toBe(84);
});
it('gives the boss a paid safe blink and a real Focus/shield/coverage cycle',()=>{
 const s=battle();s.run("$('boss').value='Abra';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('flicker-step');expect(s.run('b.stamina')).toBe(70);s.step(45);s.run("b.bossProfile.evade=0;bossCD=0;const hits=[],old=hit;let shields=0;const emit=emitMove;emitMove=function(owner,m,charged){if(owner===b&&m.name==='Reflect')shields++;return emit(owner,m,charged)};hit=function(target,shot){const mark=target.marks.focus,stacks=mark&&mark.expires>=time?mark.stacks:0,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,stacks});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Confusion','Shadow Ball','Psychic']));expect(s.run("hits.some(h=>h.name==='Psychic'&&h.stacks>=2)")).toBe(true);expect(s.run('shields')).toBeGreaterThan(0);
});
it('finishes a finite six-on-Abra raid',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Abra';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
it('keeps its late boss lance interruptible and its barrier preparation vulnerable',()=>{
 const s=battle();s.run("$('boss').value='Abra';loadout();start(false);p.hp=p.max=99999;b.flickerCycle=3;abraBossAttack();bossCD=999");expect(s.run('b.inv')).toBe(.5);s.step(34);expect(s.run('b.inv')).toBe(0);expect(s.run('b.windup')).toBeGreaterThan(0);s.run("hit(b,{owner:p,m:{...moves.Bite,power:1,interrupt:true},dx:1,dy:0})");expect(s.run("zones.some(z=>z.event==='abra-kit')")).toBe(false);const t=battle();t.run("$('boss').value='Abra';loadout();start(false);b.flickerCycle=2;abraBossAttack()");expect(t.run('b.attackMove')).toBe('Reflect');expect(t.run('b.inv')).toBe(0);expect(t.run('b.guard')).toBe(0);t.run('bossCD=999');t.step(14);expect(t.run('b.guard')).toBeGreaterThan(2);
});
it('uses actual boss Ghost coverage against Dark immunity without fake Focus marks',()=>{
 const s=battle();s.run("$('boss').value='Abra';loadout();start(false);p.type=['Dark'];p.hp=p.max=99999;p.x=400;p.y=370;b.x=700;b.y=370;b.bossProfile.evade=0;bossCD=0;let orbs=0;const old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===b&&shot.m.name==='Shadow Ball'&&n>0)orbs++;return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('orbs')).toBeGreaterThan(0);expect(s.run('p.marks.focus')).toBeUndefined();expect(s.run("b.patternHistory.includes('psychic')||b.patternHistory.includes('confusion')")).toBe(false);
});
