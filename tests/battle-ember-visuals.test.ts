import {expect,it} from 'vitest';
import {createEmberFlames,updateEmberFlames} from '../games/battle-shared/ember-field';
it('keeps hazard flames finite and inside a conservative rendering bound',()=>{
 const flames=createEmberFlames(1);updateEmberFlames(flames,1,1234);expect([...flames.instanceMatrix.array].every(Number.isFinite)).toBe(true);expect(flames.boundingSphere!.radius).toBeGreaterThan(1);expect(flames.castShadow).toBe(false);flames.geometry.dispose();flames.material.dispose();
});
it('keeps the reduced-motion flames still as simulation time advances',()=>{
 const flames=createEmberFlames(1);updateEmberFlames(flames,1,1,true);const before=[...flames.instanceMatrix.array];updateEmberFlames(flames,1,10,true);expect([...flames.instanceMatrix.array]).toEqual(before);updateEmberFlames(flames,1,10,false);expect([...flames.instanceMatrix.array]).not.toEqual(before);flames.geometry.dispose();flames.material.dispose();
});
