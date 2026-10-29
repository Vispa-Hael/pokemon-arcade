import {Box3,Vector3} from 'three';
import {expect,it} from 'vitest';
import {createBattleEnvironment} from '../games/battle-shared/environments';

it.each(['stadium','lava','water'] as const)('%s surrounds the full duel field without placing decoration in the fighting area',theme=>{
 const environment=createBattleEnvironment(theme);
 environment.updateMatrixWorld(true);
 const bounds=new Box3().setFromObject(environment);
 expect(bounds.min.x).toBeLessThan(-27);expect(bounds.max.x).toBeGreaterThan(27);
 expect(bounds.min.z).toBeLessThan(-14);expect(bounds.max.z).toBeGreaterThan(14);
 const obstructions:string[]=[];
 environment.traverse(object=>{
  if(!object.userData.obstruction)return;
  const box=new Box3().setFromObject(object),size=box.getSize(new Vector3());
  if(size.y>.3&&box.max.x>-26&&box.min.x<26&&box.max.z>-13&&box.min.z<13)obstructions.push(object.name);
 });
 expect(obstructions).toEqual([]);
});
