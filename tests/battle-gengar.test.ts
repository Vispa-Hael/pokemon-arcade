import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,shadowStepHidden} from '../games/battle-shared/dodges';
function gengar(){const s=battle();s.run("selected='Gengar';loadout();start(false);bossCD=999;b.stun=999;p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=700;b.y=370;b.hp=b.max=99999");return s;}
it('has a vulnerable startup, phases to a fixed destination and exposes its recovery',()=>{
 const s=gengar();s.run('dodge()');expect(s.run('p.dodgeMotion?.kind')).toBe('shadow-step');expect(s.run('p.stamina')).toBe(64);expect(s.run('p.inv')).toBe(0);s.step(5);expect(s.run('p.x')).toBe(400);expect(s.run('p.inv')).toBeGreaterThan(0);s.step(5);expect(s.run('p.x')).toBeCloseTo(530);expect(s.run('p.inv')).toBeGreaterThan(0);s.step(6);expect(s.run('p.inv')).toBe(0);expect(s.run('p.dodgeMotion')).toBeTruthy();s.step(10);expect(s.run('p.dodgeMotion')).toBe(null);
});
it('can pass cover but never chooses a solid or occupied landing point',()=>{
 const s=gengar();s.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:450,y:300,w:40,h:200,height:65}],points:[]};dodge()");s.step(12);expect(s.run('p.x')).toBeCloseTo(530);
 const t=gengar();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:500,y:300,w:60,h:200,height:65}],points:[]};b.x=530;dodge()");t.step(12);expect(t.run('p.x+p.r')).toBeLessThan(500);expect(t.run('Math.hypot(p.x-b.x,p.y-b.y)')).toBeGreaterThan(t.run('p.r+b.r'));
});
it('lets a startup hit cancel the phase and cannot grant a free step when exhausted',()=>{
 const s=gengar();s.run('p.stamina=35');expect(s.run('dodge()')).toBe(false);s.run("p.stamina=100;dodge();hit(p,{owner:b,m:moves['Water Gun'],charged:false,dx:1,dy:0})");s.step(20);expect(s.run('p.dodgeMotion')).toBe(null);expect(s.run('p.inv')).toBe(0);expect(s.run('p.x')).toBeLessThan(500);
});
it('sets up poison then prioritizes Hex on debuffed targets',()=>{
 const s=gengar();s.run('autoPilot(1/60,p,b)');expect(s.run('p.lastMoveSlot')).toBe(2);
 const t=gengar();t.run('b.poison=3;autoPilot(1/60,p,b)');expect(t.run('p.lastMoveSlot')).toBe(0);
});
it('ambushes a recovering target without stepping past it',()=>{
 const s=gengar();s.run('b.x=480;b.recovery=.8;autoPilot(1/60,p,b)');expect(s.run('p.lastMoveSlot')).toBe(1);expect(s.run('p.x')).toBeLessThan(s.run('b.x-p.r-b.r'));s.step();expect(s.run('b.hp')).toBeLessThan(99999);
});
it('lands poison setup followed by a debuff-boosted Hex through actual projectiles',()=>{
 const s=gengar();s.run("demo=true;const hits=[],oldHit=hit;hit=function(target,shot){const debuffed=target.poison>0||target.burn>0||target.slow>0||target.root>0,damage=oldHit(target,shot);if(shot.owner===p&&damage>0)hits.push({name:shot.m.name,debuffed});return damage};for(let i=0;i<1200&&running;i++){update(1/60);draw(1/60)}");expect(s.run("hits.some(h=>h.name==='Sludge Bomb')")).toBe(true);expect(s.run("hits.some(h=>h.name==='Hex'&&h.debuffed)")).toBe(true);
});
it('keeps the phase discrete across frame rates and matches body visibility to the protected phase',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Gengar',1,0)!;let x=0;for(let i=0;i<hz;i++){const step=stepSpeciesDodge(d,1/hz);x+=step.x;expect(x===0||x===130).toBe(true);}expect(x).toBe(130);}
 expect(shadowStepHidden({kind:'shadow-step',elapsed:.07})).toBe(false);expect(shadowStepHidden({kind:'shadow-step',elapsed:.1})).toBe(true);expect(shadowStepHidden({kind:'shadow-step',elapsed:.23})).toBe(false);
});
it('revalidates an occupied destination before committing the blink and freezes on pause',()=>{
 const s=gengar();s.run('dodge()');s.step(6);s.run('pause();const elapsed=p.dodgeMotion.elapsed');s.step(60);expect(s.run('p.dodgeMotion.elapsed')).toBe(s.run('elapsed'));s.run('pause();b.x=530');s.step(6);expect(s.run('Math.hypot(p.x-b.x,p.y-b.y)')).toBeGreaterThan(s.run('p.r+b.r'));expect(s.run('p.x')).toBeLessThan(510);
});
it('does not reserve attacks for poisoning an immune target or when the custom kit has no poison setup',()=>{
 const s=gengar();s.run("b.type=['Steel'];autoPilot(1/60,p,b)");expect(s.run('p.lastMoveSlot')).toBe(3);
 const t=gengar();t.run("equipped=['Hex','Sucker Punch','Shadow Ball','Rest'];p.kit=[...equipped];autoPilot(1/60,p,b)");expect(t.run('p.lastMoveSlot')).toBe(2);
});
it('moves into shadow-punch range during a recovery opening rather than staying outside its reach',()=>{
 const s=gengar();s.run('b.recovery=.8;const direction=autoPilot(1/60,p,b)');expect(s.run('direction.mx')).toBeGreaterThan(.5);
});
