import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {expect,it} from 'vitest';
import anatomy from '../games/battle-shared/anatomy.json';
import war from '../games/pokemon-war/roster-source.json';

it('has self-contained rigged animated assets for the merged roster, Psyduck and Seviper',()=>{
 const manifest=JSON.parse(readFileSync('games/battle-shared/assets/model-manifest.json','utf8')) as {models:{id:number;file:string;sha256:string;animationSource:string}[]};
 expect(new Set(manifest.models.map(m=>m.id)).size).toBe(manifest.models.length);
 for(const id of [...war.ids,144,54,336])expect(manifest.models.some(m=>m.id===id)).toBe(true);
 for(const model of manifest.models){
  const bytes=readFileSync('games/battle-shared/assets/'+model.file);expect(bytes.toString('ascii',0,4)).toBe('glTF');expect(bytes.readUInt32LE(8)).toBe(bytes.length);expect(createHash('sha256').update(bytes).digest('hex')).toBe(model.sha256);
  const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());expect(gltf.skins.length).toBeGreaterThan(0);
  for(const name of ['idle','walk','run','attack'])expect(gltf.animations.some((a:{name:string;channels:unknown[]})=>a.name===name&&a.channels.length>0)).toBe(true);
  expect([...(gltf.buffers||[]),...(gltf.images||[])].every((r:{uri?:string})=>!r.uri||r.uri.startsWith('data:'))).toBe(true);
 }
 expect(manifest.models.find(m=>m.id===336)?.animationSource).toBe('locally authored skeletal clips; source model had no animations');
});

it('ties Gyarados mouth geometry to the retained rig and an actual source bone',()=>{
 const manifest=JSON.parse(readFileSync('games/battle-shared/assets/model-manifest.json','utf8')) as {models:{id:number;file:string;sha256:string}[]};const model=manifest.models.find(m=>m.id===130)!;const profile=anatomy.species.Gyarados;expect(profile.modelSha256).toBe(model.sha256);const bytes=readFileSync('games/battle-shared/assets/'+model.file),gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());expect(gltf.nodes.some((n:{name:string})=>n.name===profile.referenceBone)).toBe(true);expect(Object.values(profile.beamMuzzle).every(Number.isFinite)).toBe(true);expect(profile.beamMuzzle.forward).toBeGreaterThan(profile.idleBone.forward);
});
