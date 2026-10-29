import fs from 'node:fs';
import assert from 'node:assert/strict';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createRig,animateRig,battlePose,locomotionPose,motionProfile,duelPose,defenderPose,DUEL_TIMING} from './figure-animation.mjs';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const loader=new GLTFLoader();
for(const id of [3,6,9,25,38,65,94,133,143,149,150,151]){
 const b=fs.readFileSync(`assets/models/${id}.glb`);
 const model=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 const rig=createRig(model.scene,id);
 assert.ok(rig.some(j=>j.kind==='arm'),'Missing arm rig '+id);
 if(id===6||id===149)assert.equal(rig.filter(j=>j.kind==='wing').length,2);
 animateRig(rig,.7,{moving:true,attack:1});
 assert.ok(rig.some(j=>j.bone.quaternion.angleTo(j.rest)>.01));
 for(let t=0;t<5;t+=.05)animateRig(rig,t,{moving:true,attack:.5});
 for(const j of rig)assert.ok(Math.abs(j.bone.quaternion.length()-1)<.0001);
 animateRig(rig,5,{reduced:true});
 for(const j of rig)assert.ok(j.bone.quaternion.angleTo(j.rest)<.00001);
}
assert.equal(battlePose(0).travel,0);
assert.equal(battlePose(459).impact,false);
assert.equal(battlePose(460).impact,true);
assert.equal(battlePose(1100).travel,1);
assert.equal(battlePose(1100).attack,0);
assert.equal(battlePose(1100).done,true);
console.log('Passed: all 12 skeletal rigs, paired wings, stable joint rotations, reduced-motion reset, and battle timing.');

for(const id of [3,6,9,25,38,65,94,133,143,149,150,151]){
 const start=locomotionPose(0,700,id,4),end=locomotionPose(700,700,id,4);assert.equal(start.travel,0);assert.equal(end.travel,1);assert.ok(Math.abs(start.lift)<.00001&&Math.abs(end.lift)<.00001);assert.equal(start.turn,0);assert.equal(end.turn,0);
 let previous=0;for(let t=0;t<=700;t+=10){const pose=locomotionPose(t,700,id,4);assert.ok(Object.values(pose).filter(v=>typeof v==='number').every(Number.isFinite));assert.ok(pose.travel>=previous&&pose.travel<=1);previous=pose.travel;assert.ok(pose.lift<=(motionProfile(id)==='fly'?.131:motionProfile(id)==='float'?.056:.026));}
 assert.ok(locomotionPose(1,700,id).travel<.00001,'Abrupt departure');assert.ok(1-locomotionPose(699,700,id).travel<.00001,'Abrupt landing');
}
console.log('Passed: species movement profiles, grounded stride heights, smooth starts/stops, and stable facing at rest.');

assert.equal(duelPose(0).travel,0);assert.equal(duelPose(2099).impact,false);assert.equal(duelPose(2100).impact,true);assert.equal(duelPose(3800).travel,1);assert.equal(duelPose(3800).attack,0);assert.equal(duelPose(3800).done,true);assert.equal(defenderPose(2100).fall,0);assert.equal(defenderPose(3800).fade,1);
for(const d of [1,2,4,8]){for(let ms=0;ms<=3800;ms+=10){const pose=duelPose(ms,d);assert.ok(pose.travel>=0&&pose.travel<=1);assert.ok(Number.isFinite(pose.attack));}const gap=d*(1-duelPose(1450,d).travel);assert.ok(gap<=.651,'Attacker stops too far away');}
assert.equal(duelPose(2100).attack,duelPose(2300).attack,'Impact hold should remain stable');console.log('Passed: theatrical duel phases, stable impact hold, close-range approach, defender collapse, and completed scene timing.');
