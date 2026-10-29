import * as T from 'three';
import {expect,it} from 'vitest';
import {frameBattleCamera} from '../src/battle-camera';

it('keeps the field and standing Pokémon visible from a lower spectator angle across resizes',()=>{
 const camera=new T.OrthographicCamera();
 for(const [width,height] of [[800,480],[400,480],[1200,460],[800,480]]){
  frameBattleCamera(camera,width,height);
  const direction=camera.getWorldDirection(new T.Vector3());
  expect(T.MathUtils.radToDeg(Math.asin(-direction.y))).toBeCloseTo(50);
  for(const x of [0,width])for(const z of [0,height])for(const y of [0,42]){
   const projected=new T.Vector3(x,y,z).project(camera);
   expect(Math.abs(projected.x)).toBeLessThan(1);
   expect(Math.abs(projected.y)).toBeLessThan(1);
   expect(Math.abs(projected.z)).toBeLessThan(1);
  }
 }
});

it('maps projected deployment positions back to the ground after each resize',()=>{
 const camera=new T.OrthographicCamera(),ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
 for(const [width,height] of [[800,480],[400,480],[1200,460]]){
  frameBattleCamera(camera,width,height);
  for(const [u,v] of [[.1,.1],[.9,.9],[.5,.5],[.25,.75]]){
   const position=new T.Vector3(width*u,0,height*v),screen=position.clone().project(camera);
   ray.setFromCamera(new T.Vector2(screen.x,screen.y),camera);
   const hit=ray.ray.intersectPlane(ground,new T.Vector3());
   expect(hit).not.toBeNull();expect(hit!.distanceTo(position)).toBeLessThan(.00001);
  }
 }
});
