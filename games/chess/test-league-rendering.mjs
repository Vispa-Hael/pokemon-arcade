import fs from 'node:fs';import assert from 'node:assert/strict';
import {Scene,Mesh,BoxGeometry,MeshStandardMaterial,Vector3,Box3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createAuthoredAnimator} from './authored-animation.mjs';import {createGymArena} from './gym-arena.mjs';import {measureFigure} from './model-sizing.mjs';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:256,height:256,close(){}});
const data=fs.readFileSync('gym-data.js','utf8');const gyms=new Function('window',data+';return leagueGyms')({});const ids=[...new Set([...gyms.flatMap(g=>Object.values(g.team)),133])];const loader=new GLTFLoader();
for(const id of ids){
 const bytes=fs.readFileSync(`assets/models/${id}.glb`),animations=fs.readFileSync(`assets/animations/${id}.glb`);
 const body=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
 const clips=(await loader.parseAsync(animations.buffer.slice(animations.byteOffset,animations.byteOffset+animations.byteLength),'')).animations;
 const animator=createAuthoredAnimator(body,clips);assert.ok(animator,'Authored idle missing for '+id);assert.ok(animator.actions.walk,'Authored locomotion missing for '+id);assert.ok(animator.actions.attack,'Authored attack missing for '+id);
 const fit=measureFigure(body,id,'p');assert.ok(fit.size.y<=.551);
 for(let i=0;i<80;i++)animator.update(.033,{moving:i>20&&i<40,attack:i>40&&i<60?1:0});body.updateMatrixWorld(true);assert.ok(new Box3().setFromObject(body).getSize(new Vector3()).toArray().every(Number.isFinite));animator.stop();
}
const scene=new Scene(),squares=Array.from({length:64},()=>new Mesh(new BoxGeometry(1,.04,1),new MeshStandardMaterial()));const arena=createGymArena(scene,squares);
for(const theme of ['water','fire','grass','rock','electric','psychic','ghost','dragon','champion','classic']){arena.set(theme);arena.update(10);assert.equal(arena.theme,theme);for(const s of squares)assert.ok(Number.isFinite(s.material.color.r));arena.group.traverse(o=>assert.ok(o.position.toArray().every(Number.isFinite)))}
arena.set('classic');assert.equal(arena.group.children.length,0);
assert.deepEqual(Object.values(gyms.find(g=>g.id==='water').team),[121,131,9,55,117,7]);
console.log('Passed: authored idle/walk/attack for all gym models, compatible skeletons, pawn sizing, animated arenas, resource cleanup, and complete water-team mapping.');
