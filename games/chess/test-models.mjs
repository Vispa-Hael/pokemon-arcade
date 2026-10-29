import fs from 'node:fs';
import assert from 'node:assert/strict';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Box3,Vector3} from 'three';
import {measureFigure,figureProfiles} from './model-sizing.mjs';
// Model geometry validation without a graphics context; textures remain checked by build-3d.cjs.
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const loader=new GLTFLoader();const fits=new Map();
for(const id of [3,6,9,25,38,65,94,133,143,149,150,151]){const b=fs.readFileSync('assets/models/'+id+'.glb');const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.updateMatrixWorld(true);const s=new Box3().setFromObject(g.scene).getSize(new Vector3());assert.ok([s.x,s.y,s.z].every(n=>Number.isFinite(n)&&n>0),'Invalid geometry '+id);let meshes=0;g.scene.traverse(o=>{if(o.isMesh)meshes++});assert.ok(meshes>0);const fit=measureFigure(g.scene,id),profile=figureProfiles[id];fits.set(id,fit);assert.ok(fit.size.y>=.5&&fit.size.y<=profile.height+.00001,'Uneven height '+id);assert.ok(fit.size.x<=profile.width+.00001&&fit.size.z<=profile.depth+.00001,'Oversized footprint '+id);assert.ok([fit.x,fit.y,fit.z,fit.scale].every(Number.isFinite));console.log(id,'display height',fit.size.y.toFixed(2),'valid sizing')}

assert.ok(fits.get(6).size.y>=2*fits.get(25).size.y,'Charizard must be visibly larger than Pikachu');assert.ok(fits.get(6).size.y>=2*fits.get(133).size.y,'Charizard must be visibly larger than Eevee');assert.ok(Math.abs(fits.get(25).size.y-fits.get(133).size.y)<.01,'Pawn heights must match');for(const id of [3,6,9,38,65,94,143,149,150,151])assert.ok(fits.get(id).size.y>fits.get(25).size.y*1.2,'Major piece smaller than pawn: '+id);console.log('Passed: Charizard/pawn hierarchy, equal pawn heights, uniform proportions, and species footprint limits.');
