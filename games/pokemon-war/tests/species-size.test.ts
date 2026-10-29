import * as T from 'three';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {expect,it} from 'vitest';
import {speciesHeight,UNITS_PER_METRE} from '../src/species-size';
import {createModelRig} from '../src/model-rig';
import {CameraDirector} from '../src/camera-director';

it('publishes the exact catalogued height for all fifty species',()=>{
 const catalog=JSON.parse(readFileSync('src/data/catalog.json','utf8'));
 const roster=runInNewContext(readFileSync('games/pokemon-war/roster.js','utf8')+';WarRoster.species') as {id:number;heightM:number}[];
 expect(roster).toHaveLength(50);
 for(const s of roster){expect(s.heightM).toBeGreaterThan(0);expect(s.heightM).toBe(catalog.forms.find((p:{id:number})=>p.id===s.id).heightM);}
 const pika=roster.find(s=>s.id===25)!,gyarados=roster.find(s=>s.id===130)!;
 expect(speciesHeight(gyarados.heightM)/speciesHeight(pika.heightM)).toBeCloseTo(16.25);
});

it('uses a common metre scale with no upper cap or small-species enlargement',()=>{
 expect(speciesHeight(.3)).toBe(.3*UNITS_PER_METRE);expect(speciesHeight(8.8)).toBe(8.8*UNITS_PER_METRE);
 for(const bad of [undefined,0,-1,NaN,Infinity])expect(speciesHeight(bad)).toBe(UNITS_PER_METRE);
});

it('preserves proportions and listed height instead of shrinking broad models to fit a cube',()=>{
 const source=new T.Group();source.add(new T.Mesh(new T.BoxGeometry(200,10,80)));
 const rig=createModelRig(source,[],speciesHeight(.4),'height');rig.body.updateMatrixWorld(true);
 const size=new T.Box3().setFromObject(rig.body,true).getSize(new T.Vector3());
 expect(size.y).toBeCloseTo(16);expect(size.x/size.y).toBeCloseTo(20);
 expect(new T.Box3().setFromObject(rig.body,true).min.y).toBeCloseTo(0);
 expect(source.scale.x).toBe(1);
});

it('places the POV camera at the selected species scale',()=>{
 const director=new CameraDirector();director.setMode('soldier');director.select(1);
 const u={id:1,t:0,x:100,y:100,hp:100,flash:0,heading:0,modelHeight:speciesHeight(.4)};
 director.update([u],0,true);expect(director.camera.position.y).toBeCloseTo(speciesHeight(.4)*.8);
 director.select(2);director.update([{...u,id:2,modelHeight:speciesHeight(6.5)}],0,true);
 expect(director.camera.position.y).toBeCloseTo(speciesHeight(6.5)*.8);
});
