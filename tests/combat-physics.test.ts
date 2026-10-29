import {expect,it} from 'vitest';
import {applyKnockback,stepCombatBody,separateCombatBodies,type CombatBody} from '../src/shared/combat-physics';
const body=(weight=50):CombatBody=>({x:100,y:100,vx:0,vy:0,r:10,weight,z:0,vz:0});
it('normalizes directional impulses, respects mass and guard, and caps repeat-hit velocity',()=>{
 const light=body(10),heavy=body(200),guarded=body(10);applyKnockback(light,{x:3,y:4},200);applyKnockback(heavy,{x:3,y:4},200);applyKnockback(guarded,{x:3,y:4},200,{guard:true});
 expect(Math.hypot(light.vx,light.vy)).toBeGreaterThan(Math.hypot(heavy.vx,heavy.vy));expect(guarded.vx/light.vx).toBeCloseTo(.55);expect(light.vx/light.vy).toBeCloseTo(.75);
 for(let i=0;i<50;i++)applyKnockback(light,{x:1,y:0},800);expect(Math.hypot(light.vx,light.vy)).toBeLessThanOrEqual(900.00001);
});
it('integrates knockback with damping, wall response and bounded vertical landings',()=>{
 const p=body();applyKnockback(p,{x:1,y:0},200,{lift:140});stepCombatBody(p,.04,{x:0,y:0,w:120,h:120});expect(p.x).toBeGreaterThan(100);expect(p.z).toBeGreaterThan(0);
 for(let i=0;i<100;i++)stepCombatBody(p,.04,{x:0,y:0,w:120,h:120});expect(p.z).toBe(0);expect(p.vz).toBe(0);expect(p.x).toBeLessThanOrEqual(110);expect(p.x).toBeGreaterThanOrEqual(10);expect(Math.hypot(p.vx,p.vy)).toBeLessThan(.01);
});
it('separates coincident combatants along a stable contact normal with mass weighting',()=>{
 const a=body(200),b=body(10);expect(separateCombatBodies(a,b)).toBe(true);expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeCloseTo(20);expect(100-a.x).toBeLessThan(b.x-100);expect(separateCombatBodies(a,b)).toBe(false);
});
