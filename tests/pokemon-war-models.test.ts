import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {expect,it} from 'vitest';
import source from '../games/pokemon-war/roster-source.json';
import manifest from '../games/pokemon-war/assets/model-manifest.json';
it('supplies exactly 50 distinct modelled species across six balanced classes',()=>{
 expect(source.ids).toHaveLength(50);expect(new Set(source.ids).size).toBe(50);expect(Object.keys(source.classes)).toHaveLength(6);
 expect(Object.values(source.groups).flat().sort((a,b)=>a-b)).toEqual([...source.ids].sort((a,b)=>a-b));for(const group of Object.values(source.groups)){expect(group.length).toBeGreaterThanOrEqual(8);expect(group.length).toBeLessThanOrEqual(9);}
 expect(manifest.models.map(m=>m.id).sort((a,b)=>a-b)).toEqual([...source.ids].sort((a,b)=>a-b));
});
it('packages complete local GLBs, animations and portraits without external model resources',()=>{
 let bytes=0;for(const model of manifest.models){const data=readFileSync('games/pokemon-war/'+model.file);bytes+=data.length;expect(data.toString('ascii',0,4)).toBe('glTF');expect(data.readUInt32LE(8)).toBe(data.length);expect(data.length).toBe(model.bytes);expect(createHash('sha256').update(data).digest('hex')).toBe(model.sha256);const json=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString());expect(json.animations.length).toBeGreaterThan(0);expect([...(json.buffers||[]),...(json.images||[])].every((resource:{uri?:string})=>!resource.uri||resource.uri.startsWith('data:'))).toBe(true);expect(readFileSync('games/pokemon-war/assets/portraits/'+model.id+'.png').subarray(0,4)).toEqual(Buffer.from([137,80,78,71]));}expect(bytes).toBeLessThan(200*1024*1024);
});
