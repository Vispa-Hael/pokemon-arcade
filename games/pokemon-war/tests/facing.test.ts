import * as T from 'three';
import {expect,it} from 'vitest';
import {createModelRig,facePokemon} from '../src/model-rig';

it('presents deployed Pokémon upward toward the player without changing the authored model',()=>{
 const source=new T.Group();source.add(new T.Mesh(new T.BoxGeometry(10,10,10)));
 const {body,mixer}=createModelRig(source,[]);
 facePokemon(body);
 const forward=new T.Vector3(0,0,1).applyEuler(body.rotation);
 expect(forward.y).toBeGreaterThan(0);expect(forward.z).toBeGreaterThan(0);
 expect(body.rotation.x).toBeCloseTo(-T.MathUtils.degToRad(25));
 mixer.update(.1);expect(body.rotation.x).toBeCloseTo(-T.MathUtils.degToRad(25));
 expect(source.rotation.x).toBe(0);
});

it('restores upright target-facing combat headings, including zero, and resets for deployment',()=>{
 const body=new T.Group();facePokemon(body);
 for(const heading of [Math.PI/2,-Math.PI/2,Math.PI,0]){
  facePokemon(body,heading);
  expect(body.rotation.x).toBe(0);expect(body.rotation.y).toBe(heading);expect(body.rotation.z).toBe(0);
 }
 facePokemon(body);expect(body.rotation.x).toBeLessThan(0);expect(body.rotation.y).toBe(0);
});
