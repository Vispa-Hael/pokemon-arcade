import {expect,it} from 'vitest';
import {battleScale} from '../games/battle-shared/scale';
it('uses the same physical metre for small and giant species without capping giants',()=>{
 expect(battleScale(.4,'trainer').height).toBe(16);expect(battleScale(6.5,'raid').height).toBe(260);expect(battleScale(8.8,'war').height).toBe(352);
});
it('boosts small silhouettes by mode without changing hurt volumes, reach or agility',()=>{
 const war=battleScale(.4,'war'),trainer=battleScale(.4,'trainer');expect(trainer.visualHeight).toBeGreaterThan(war.visualHeight);expect(trainer.height).toBe(war.height);expect(trainer.r).toBe(war.r);expect(trainer.reach).toBe(war.reach);
 expect(battleScale(6.5,'trainer').visualHeight).toBe(260);expect(trainer.agility).toBeGreaterThan(battleScale(6.5,'trainer').agility);
});
