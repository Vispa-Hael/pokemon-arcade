import * as T from 'three';
import {expect,it} from 'vitest';
import {CameraDirector} from '../src/camera-director';
import {attackDuration,directAnimation,choreograph} from '../src/animation-director';
import {ProjectileTrails} from '../src/projectile-trails';
import {refineModel} from '../src/model-detail';

it('plays the complete attack after its firing pulse, pauses, then returns to idle',()=>{
 const model=new T.Group(),mixer=new T.AnimationMixer(model);
 const actions=Object.fromEntries(['idle','walk','attack'].map(name=>[name,mixer.clipAction(new T.AnimationClip(name,1,[]))]));
 const state={attackLeft:0,lastCast:0,lastX:0,lastY:0,action:undefined as string|undefined};
 const unit={x:0,y:0,cast:.18,heading:0};
 directAnimation(state,unit,'Vanguard',mixer,actions,.02,true);
 unit.cast=0;for(let i=0;i<5;i++)directAnimation(state,unit,'Vanguard',mixer,actions,.04,true);
 expect(state.action).toBe('attack');expect(actions.attack.loop).toBe(T.LoopOnce);
 const before=state.attackLeft;directAnimation(state,unit,'Vanguard',mixer,actions,1,false);expect(state.attackLeft).toBe(before);
 for(let i=0;i<30;i++)directAnimation(state,unit,'Vanguard',mixer,actions,.04,true);
 expect(state.action).toBe('idle');unit.x=10;directAnimation(state,unit,'Vanguard',mixer,actions,.04,true);expect(state.action).toBe('walk');
});

it('gives combat classes distinct finite choreography and retains reduced-motion behavior',()=>{
 const poses=[];
 for(const group of ['Vanguard','Defender','Skirmisher','Ranger','Artillery','Support']){
  const body=new T.Group();choreograph(body,attackDuration(group)*.5,group,Math.PI/2,false);
  poses.push(body.position.toArray().join(','));expect(body.position.toArray().every(Number.isFinite)).toBe(true);
 }
 expect(new Set(poses).size).toBeGreaterThan(3);
 const body=new T.Group();choreograph(body,.2,'Artillery',1,true);expect(body.position.length()).toBe(0);
});

it('flies toward an active skirmish, freezes on pause, and returns to a true overhead camera',()=>{
 const director=new CameraDirector();director.resize(1400,900);director.setMode('drone');
 const units=[{id:1,t:0,x:600,y:450,hp:100,flash:.1,cast:.18},{id:2,t:1,x:650,y:450,hp:100,flash:0}];
 director.update(units,.04,true);expect(director.camera).toBe(director.immersive);
 const before=director.camera.position.clone();director.update(units,.04,true);expect(director.camera.position.distanceTo(before)).toBeGreaterThan(0);
 const paused=director.camera.position.clone();director.update(units,1,false);expect(director.camera.position.equals(paused)).toBe(true);
 director.setMode('top');expect(director.camera).toBe(director.overview);
 expect(director.camera.getWorldDirection(new T.Vector3()).y).toBeCloseTo(-1);
});

it('follows the clicked Pokémon, faces its heading, and recovers when it is knocked out',()=>{
 const director=new CameraDirector();director.setMode('soldier');expect(director.camera).toBe(director.overview);director.select(2);
 const units=[{id:1,t:0,x:100,y:100,hp:100,flash:0,heading:0},{id:2,t:1,x:200,y:200,hp:100,flash:0,heading:Math.PI/2}];
 director.update(units,0,true);expect(director.camera.position.x).toBe(200);expect(director.camera.position.y).toBe(29);
 expect(director.camera.getWorldDirection(new T.Vector3()).x).toBeGreaterThan(.9);
 director.update([units[0]],.04,true);expect(director.selected).toBe(1);
 director.update([],.04,true);expect(director.camera.position.toArray().every(Number.isFinite)).toBe(true);
});

it('batches and caps detailed ribbons and suppresses them for reduced motion',()=>{
 const trails=new ProjectileTrails(),shots=Array.from({length:160},()=>({x:100,y:100,color:'#ffbb33',attacker:{s:0}}));
 trails.update(shots,[{type:'Electric'}],1,false);expect(trails.root.geometry.drawRange.count).toBe(96*24*2);
 expect(Array.from(trails.root.geometry.attributes.position.array).every(Number.isFinite)).toBe(true);
 trails.update(shots,[{type:'Electric'}],1,true);expect(trails.root.visible).toBe(false);trails.dispose();
});

it('sharpens existing surface maps without replacing authored colors or geometry',()=>{
 const root=new T.Group(),texture=new T.Texture(),material=new T.MeshStandardMaterial({map:texture,color:'#cc4455'}),geometry=new T.BoxGeometry();root.add(new T.Mesh(geometry,material));
 refineModel(root,16);expect(material.map).toBe(texture);expect(texture.anisotropy).toBe(8);expect(material.color.getHexString()).toBe('cc4455');expect((root.children[0] as T.Mesh).geometry).toBe(geometry);
});
