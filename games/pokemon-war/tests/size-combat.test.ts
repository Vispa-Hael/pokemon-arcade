import {expect,it} from 'vitest';
import {bodyProfile,projectileContact,sizeDamage,weakPoint} from '../src/size-combat';
import {fitDeployment,FIELD_MARGIN} from '../src/battlefield-layout';
import {stepGyarados,waterSlow,weakToWater,type WaterZone} from '../src/signature-moves';

it('makes giants wider and longer-reaching, and small bodies more agile',()=>{
 const small=bodyProfile(.4),giant=bodyProfile(6.5);
 expect(giant.height/small.height).toBe(16.25);expect(giant.r).toBeGreaterThan(small.r*10);
 expect(giant.reach).toBeGreaterThan(small.reach);expect(small.agility).toBeGreaterThan(giant.agility);
});
it('distinguishes a real head hit from body damage or a projectile passing above a small target',()=>{
 const giant={id:1,x:100,y:100,z:0,heading:0,...bodyProfile(6.5)},head=weakPoint(giant);
 expect(projectileContact({x:0,y:head.y,z:head.z},{x:200,y:head.y,z:head.z},giant)?.critical).toBe(true);
 expect(projectileContact({x:0,y:100,z:30},{x:200,y:100,z:30},giant)?.critical).toBe(false);
 expect(projectileContact({x:0,y:100,z:40},{x:200,y:100,z:40},{...giant,...bodyProfile(.4)})).toBeNull();
 const body=sizeDamage(20,16,260),critical=sizeDamage(20,16,260,true);
 expect(body).toBeLessThan(5);expect(critical).toBeGreaterThan(body*10);
});
it('expands the container with a margin and keeps all deployment footprints separate',()=>{
 const roster=[{heightM:.4},{heightM:6.5}],units=Array.from({length:40},(_,id)=>({id,s:id%2,t:id%2,x:0,y:0}));
 const result=fitDeployment(units,roster);expect(result.width).toBeGreaterThan(1600);
 for(const p of result.placements){const u=units[p.id],radius=Math.max(14,bodyProfile(roster[u.s].heightM).height*.45);expect(p.x-radius).toBeGreaterThanOrEqual(FIELD_MARGIN-1);expect(p.x+radius).toBeLessThanOrEqual(result.width-FIELD_MARGIN+1);expect(p.y-radius).toBeGreaterThanOrEqual(FIELD_MARGIN);expect(p.y+radius).toBeLessThanOrEqual(result.height-FIELD_MARGIN+1);
  for(const other of result.placements)if(p.id!==other.id){const r=Math.max(14,bodyProfile(roster[units[other.id].s].heightM).height*.45);expect(Math.hypot(p.x-other.x,p.y-other.y)).toBeGreaterThanOrEqual(radius+r);}
 }
 expect(units[0].x).toBe(0);
});
it('Waterfall winds up, charges, hits only on contact once, leaves water, and recovers',()=>{
 const giant={id:1,t:1,x:100,y:100,hp:200,cool:0,cast:0,...bodyProfile(6.5)},victim={id:2,t:0,x:250,y:100,hp:100,cool:0,cast:0,...bodyProfile(.4)};
 const zones:WaterZone[]=[],hits:number[]=[];let beams=0;
 for(let i=0;i<10;i++)stepGyarados(giant,victim,[giant,victim],zones,.04,u=>hits.push(u.id),()=>beams++);
 expect(giant.x).toBe(100);expect(hits).toHaveLength(0);expect(zones).toHaveLength(0);
 for(let i=0;i<55;i++)stepGyarados(giant,victim,[giant,victim],zones,.04,u=>hits.push(u.id),()=>beams++);
 expect(hits).toEqual([2]);expect(zones.length).toBeGreaterThan(0);expect(beams).toBe(0);
 giant.cool=0;for(let i=0;i<40;i++)stepGyarados(giant,victim,[giant,victim],zones,.04,()=>{},()=>beams++);
 expect(beams).toBe(1);
});
it('water slows only net Water-weak types that are actually in a living trail',()=>{
 expect(weakToWater(['Fire'])).toBe(true);expect(weakToWater(['Rock','Ground'])).toBe(true);
 expect(weakToWater(['Fire','Dragon'])).toBe(false);expect(weakToWater(['Electric'])).toBe(false);
 const unit={x:10,y:10,r:5},zones=[{x:10,y:10,r:20,life:5}];
 expect(waterSlow(unit,['Fire'],zones)).toBe(.45);expect(waterSlow(unit,['Electric'],zones)).toBe(1);
 expect(waterSlow({...unit,x:200},['Fire'],zones)).toBe(1);zones[0].life=0;expect(waterSlow(unit,['Fire'],zones)).toBe(1);
});
