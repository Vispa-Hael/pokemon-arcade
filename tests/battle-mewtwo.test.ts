import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,shadowStepHidden,dodgeProtection} from '../games/battle-shared/dodges';
function mewtwo(){const s=battle();s.run("selected='Mewtwo';loadout();start(false);bossCD=999;b.stun=999;p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=900;b.y=370;b.hp=b.max=99999");return s;}
it('anticipates, phases once to a new angle and exposes its long recovery',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Mewtwo',1,0)!;expect(d?.kind).toBe('phase-shift');let x=0;for(let i=0;i<hz;i++){x+=stepSpeciesDodge(d,1/hz).x;expect(x===0||x===180).toBe(true);}expect(x).toBe(180);expect(shadowStepHidden({kind:'phase-shift',elapsed:.18})).toBe(true);expect(shadowStepHidden({kind:'phase-shift',elapsed:.3})).toBe(false);expect(dodgeProtection(d,.4)).toBe(0);}
 const s=mewtwo();s.run('dodge()');expect(s.run('p.stamina')).toBe(60);expect(s.run('castAbility(0)')).toBe(false);s.step(10);expect(s.run('p.x')).toBe(400);s.step(6);expect(s.run('p.x')).toBeCloseTo(580);s.step(10);expect(s.run('p.inv')).toBe(0);expect(s.run('p.dodgeMotion')).toBeTruthy();s.step(25);expect(s.run('p.dodgeMotion')).toBe(null);
});
it('rechecks the teleport landing against bodies, cover and bounds and freezes it on pause',()=>{
 const s=mewtwo();s.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:450,y:250,w:35,h:250,height:100}],points:[]};dodge()");s.step(9);s.run('pause();const elapsed=p.dodgeMotion.elapsed');s.step(30);expect(s.run('p.dodgeMotion.elapsed')).toBe(s.run('elapsed'));s.run('pause();b.x=580');s.step(9);expect(s.run('p.x')).toBeGreaterThan(485);expect(s.run('Math.hypot(p.x-b.x,p.y-b.y)')).toBeGreaterThan(s.run('p.r+b.r'));expect(s.run('p.x')).toBeLessThan(580);
});
it('rejects exhausted and rooted phases and lets an early hit cancel the teleport',()=>{
 const s=mewtwo();s.run('p.stamina=39');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run("p.root=0;dodge();hit(p,{owner:b,m:moves['Water Gun'],charged:false,dx:1,dy:0})");s.step(30);expect(s.run('p.dodgeMotion')).toBe(null);expect(s.run('p.x')).toBeLessThan(500);
});
it('offers psychic setup, Ghost coverage and a Focus lance with optional Recover',()=>{
 const s=mewtwo();expect(s.run('equipped')).toEqual(['Confusion','Psybeam','Shadow Ball','Psychic']);expect(s.run("species.Mewtwo.movePool.includes('Recover')")).toBe(true);
});
it('keeps setup light and plants a protected lance with an exposed late windup',()=>{
 const s=mewtwo();s.run('castAbility(0)');expect(s.run('p.inv')).toBe(0);expect(s.run('p.stamina')).toBe(91);const t=mewtwo();t.run('p.vx=300;castAbility(3)');expect(t.run('p.cast.total')).toBe(.85);expect(t.run('p.vx')).toBe(0);t.step(34);expect(t.run('p.inv')).toBe(0);expect(t.run('p.cast')).toBeTruthy();
});
it('actually builds Focus and releases a marked Psychic while using its other attacks under Auto',()=>{
 const s=mewtwo();s.run("demo=true;const hits=[],oldHit=hit;hit=function(target,shot){const marks=target.marks.focus?.stacks||0,n=oldHit(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,marks});return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Confusion','Psybeam','Shadow Ball','Psychic']));expect(s.run("hits.some(h=>h.name==='Psychic'&&h.marks>=2)")).toBe(true);
});
it('chooses Ghost coverage against Dark immunity and avoids unsafe healing',()=>{
 const s=mewtwo();s.run("b.type=['Dark'];autoPilot(1/60,p,b)");expect(s.run('p.lastMoveSlot')).toBe(2);const t=mewtwo();t.run("running=false;rearrangeMove(3,'Recover');running=true;p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(t.run("p.cast?.name==='Recover'")).toBe(false);expect(t.run('intent.mx')).toBeLessThan(0);
});
it('preserves warned boss teleport and its recovery while using the real psychic kit',()=>{
 const s=battle();s.run("selected='Pikachu';$('boss').value='Mewtwo';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;b.bossProfile.evade=0;const hits=[],oldHit=hit;hit=function(target,shot){const marks=target.marks.focus?.stacks||0,n=oldHit(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,marks});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('b.patternHistory')).toEqual(expect.arrayContaining(['blink','confusion','psybeam','shadow-ball','psychic']));expect(s.run("hits.some(h=>h.name==='Psychic'&&h.marks>=2)")).toBe(true);
});

it('leaves the boss exposed and stationary after a warned teleport, then warns its real fan',()=>{
 const s=battle();s.run("$('boss').value='Mewtwo';loadout();start(false);bossCD=999;b.attackCount=0;bossAttack();bossCD=999;p.stun=999");expect(s.run("zones.some(z=>z.event==='blink'&&z.t===.8)")).toBe(true);s.step(50);expect(s.run('b.recovery')).toBeGreaterThan(1);expect(s.run('b.inv')).toBe(0);s.run('const x=b.x,y=b.y');s.step(30);expect(s.run('b.x')).toBe(s.run('x'));expect(s.run('b.y')).toBe(s.run('y'));expect(s.run('shots.length')).toBe(0);expect(s.run("zones.some(z=>z.event==='mewtwo-kit'&&z.m.name==='Psybeam')")).toBe(true);
});
it('lets a late exposed psychic windup be interrupted and preserves Focus on protected contacts',()=>{
 const s=mewtwo();s.run("b.inv=1;const hp=b.hp;hit(b,{owner:p,m:moveFor(p,'Confusion'),charged:false,dx:1,dy:0})");expect(s.run('b.marks.focus')).toBeUndefined();const t=battle();t.run("$('boss').value='Mewtwo';loadout();start(false);bossCD=999;b.attackCount=2;p.marks.focus={stacks:2,expires:time+5};bossAttack();bossCD=999;p.stun=999");expect(t.run('b.pattern')).toBe('psychic');t.step(33);expect(t.run('b.inv')).toBe(0);t.run("hit(b,{owner:p,m:{type:'Normal',power:20,interrupt:true},charged:false,dx:1,dy:0})");expect(t.run('b.windup')).toBe(0);expect(t.run("zones.some(z=>z.event==='mewtwo-kit')")).toBe(false);
});
