import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
function encounter(){const s=battle();s.run("arenaMode='war';loadout();armyGroups=[{id:1,name:'Pikachu',side:0,count:1,role:'',strategy:'balanced'},{id:2,name:'Gyarados',side:1,count:1,role:'',strategy:'balanced'}];prepareArmyPreview();start(true);p.x=350;p.y=377;b.x=650;b.y=377;b.dx=-1;b.dy=0;p.stun=b.stun=99;p.ability=b.ability='';p.inv=b.inv=0;");return s;}
it('keeps War size damage and actual critical contacts separate from trainer damage',()=>{
 const s=encounter();s.run("const move={name:'Test',type:'Normal',power:50,physical:true};const hp=b.hp;const body=hit(b,{owner:p,m:move,dx:1,dy:0});b.hp=hp;b.inv=0;const head=hit(b,{owner:p,m:move,dx:1,dy:0,critical:true});b.hp=hp;b.inv=0;multiMatch.war=false;const trainer=hit(b,{owner:p,m:move,dx:1,dy:0});");expect(s.run('body')).toBeLessThan(s.run('trainer'));expect(s.run('head')).toBeCloseTo(s.run('trainer*2.5'));
});
it('uses projectile height to reject shots above a small fighter',()=>{
 const s=encounter();s.run("const hp=p.hp;shots=[{id:999,x:p.x-100,y:p.y,z:p.height+100,vz:0,dx:1,dy:0,speed:12000,r:2,life:1,maxLife:1,age:0,m:{type:'Normal',power:50},owner:b,hits:new Set()}];");s.step();expect(s.run('p.hp')).toBe(s.run('hp'));
});
it('launches small-to-giant ranged attacks towards the elevated head and carries their trajectory',()=>{
 const s=encounter();s.run("p.stun=0;emitMove(p,moves['Thunder Shock'],false);const shot=shots[0];");expect(s.run('shot.z')).toBeGreaterThan(0);expect(s.run('shot.vz')).toBeGreaterThan(0);s.step();expect(s.run('shot.z')).toBeGreaterThan(s.run('p.height*.55'));
});
it('blocks low shots at cover but allows shots physically above it',()=>{
 const s=encounter();s.run("b.x=950;const wall={x:500,y:300,w:20,h:150,height:65};multiMatch.field.covers=[wall];function testShot(z){return {id:++shotId,x:450,y:377,z,vz:0,dx:1,dy:0,speed:6000,r:2,life:1,maxLife:1,age:0,m:{type:'Normal',power:50},owner:p,hits:new Set()};}shots=[testShot(20),testShot(100)];");s.step();expect(s.run('shots.length')).toBe(1);expect(s.run('shots[0].z')).toBe(100);
});

it('awards a critical only after a real projectile crosses the giant head region',()=>{
 const s=encounter();s.run("const head=Arena3D.sizeCombat.weakPoint({...b,heading:Math.atan2(b.dx,b.dy)});const hp=b.hp;shots=[{id:999,x:b.x-150,y:head.y,z:head.z,vz:0,dx:1,dy:0,speed:18000,r:2,life:1,maxLife:1,age:0,m:{type:'Normal',power:50},owner:p,hits:new Set()}];const flying=shots[0];");s.step();expect(s.run('flying.critical')).toBe(true);expect(s.run('b.hp')).toBeLessThan(s.run('hp-20'));
});
it('resolves a nearer enemy before cover farther along the same swept shot',()=>{
 const s=encounter();s.run("b.height=40;b.r=10;b.x=480;b.y=377;multiMatch.field.covers=[{x:520,y:300,w:20,h:150,height:65}];const hp=b.hp;shots=[{id:999,x:450,y:377,z:20,vz:0,dx:1,dy:0,speed:6000,r:2,life:1,maxLife:1,age:0,m:{type:'Normal',power:50},owner:p,hits:new Set()}];");s.step();expect(s.run('b.hp')).toBeLessThan(s.run('hp'));
});

it('clips fast diagonal sweeps against the full cylinder rather than only its center plane',()=>{
 const s=encounter();s.run("const contact=Arena3D.sizeCombat.projectileContact({x:0,y:0,z:0},{x:200,y:0,z:200},{x:100,y:0,r:80,height:40},0)");expect(s.run('contact')).not.toBeNull();expect(s.run('contact.t')).toBeCloseTo(.1);
});
