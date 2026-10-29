import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {createBattleEffects,attackStyles} from './battle-effects.mjs';
const scene=new Scene(),effects=createBattleEffects(scene);
for(const id of Object.keys(attackStyles)){
 effects.projectile(new Vector3(-3,.02,2),new Vector3(3,.02,-2),Number(id),0);
 effects.impact(23,Number(id),460);effects.charge(new Vector3(),Number(id),0);effects.debris(23,Number(id),0);
 for(let time=0;time<=1800;time+=33){effects.update(time);scene.traverse(o=>{assert.ok(o.position.toArray().every(Number.isFinite));assert.ok(o.scale.toArray().every(Number.isFinite))})}
 assert.equal(effects.count,0);assert.equal(scene.children.length,0);
}
effects.projectile(new Vector3(),new Vector3(1,1,1),25,0);
effects.impact(12,6,0);effects.charge(new Vector3(),6,0);effects.debris(12,6,0);
let released=0;scene.traverse(o=>o.geometry?.addEventListener('dispose',()=>released++));
effects.clear();assert.ok(released>0);assert.equal(scene.children.length,0);effects.clear();
console.log('Passed: all gym attack styles, finite particle paths, completed-effect cleanup, and immediate battle cancellation.');
