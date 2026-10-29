import {expect,it} from 'vitest';
import {openingAbilities,abilityDamage,tickAbilities} from '../games/battle-shared/abilities';
const unit=(ability:string)=>({ability,hp:50,max:100,type:['Normal'],x:0,y:0,r:10,slow:0,poison:0,burn:0,root:0,castLock:0});
it('retains elemental absorption/immunity and low-health same-type boosts',()=>{
 const attacker=unit('torrent'),target=unit('water-absorb');expect(abilityDamage(40,target,attacker,'Water',0)).toBe(0);expect(target.hp).toBe(64);
 expect(abilityDamage(40,unit('levitate'),attacker,'Ground',0)).toBe(0);attacker.hp=20;expect(abilityDamage(40,unit(''),attacker,'Water',0)).toBe(50);expect(abilityDamage(40,unit(''),attacker,'Normal',0)).toBe(40);
});
it('applies opening Intimidate once and preserves Hyper Cutter resistance',()=>{
 const intimidator=unit('intimidate'),enemy={...unit(''),side:1},immune={...unit('hyper-cutter'),side:1};openingAbilities([{...intimidator,side:0},enemy,immune],0);
 expect(abilityDamage(50,unit(''),enemy,'Normal',1)).toBe(40);expect(abilityDamage(50,unit(''),immune,'Normal',1)).toBe(50);expect(abilityDamage(50,unit(''),enemy,'Normal',7)).toBe(50);
});
it('uses contact passives and clears status through adapted Shed Skin without reviving a fainted unit',()=>{
 const attacker=unit(''),target=unit('static');abilityDamage(20,target,attacker,'Normal',0,true);expect(attacker.slow).toBe(3);
 const snake=unit('shed-skin');snake.poison=3;tickAbilities(snake,[],0);tickAbilities(snake,[],8);expect(snake.poison).toBe(0);snake.hp=0;snake.poison=3;tickAbilities(snake,[],20);expect(snake.hp).toBe(0);
});
