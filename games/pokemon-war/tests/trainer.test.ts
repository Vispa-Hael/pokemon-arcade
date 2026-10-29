import {expect,it} from 'vitest';
import data from '../trainer-data.json';
import {prepare,choose,kit,move,incoming,tick} from '../src/trainer';
it('provides distinct species kits with valid selectable moves for all fifty species',()=>{
 expect(data.kits).toHaveLength(50);expect(new Set(data.kits.map(k=>k.id)).size).toBe(50);
 for(const profile of data.kits){expect(profile.ability.length).toBeGreaterThan(0);expect(profile.moves).toHaveLength(4);expect(new Set(profile.moves).size).toBe(4);for(const id of profile.moves)expect(move(id)).toBeDefined();}
 expect(kit(25)!.moves).toContain('thunderbolt');expect(kit(130)!.moves).toContain('waterfall');expect(kit(130)!.moves).toContain('hyper-beam');
});
it('uses only enabled moves, respects cooldowns, and prepares a canonical ability',()=>{
 const s={id:25,hp:65,range:110,class:'Skirmisher'},unit={id:1,s:0,t:0,x:0,y:0,r:5,hp:65,maxHp:65,cool:0},target={...unit,id:2,t:1,x:50};
 prepare(unit,s,['quick-attack']);expect(choose(unit,target,s)!.id).toBe('quick-attack');expect(choose(unit,target,s)).toBeUndefined();
});
it('applies shields, elemental absorption and an intimidate opening without changing species size',()=>{
 const attacker={id:1,s:0,t:0,x:0,y:0,r:5,hp:65,maxHp:65,cool:0},target={...attacker,id:2,t:1,hp:30,ability:'water-absorb',intimidated:0};
 expect(incoming(20,target,attacker,'Water',false)).toBe(0);expect(target.hp).toBe(37);
 const guard={...target,ability:'shell-armor',guardTime:2};expect(incoming(50,guard,attacker,'Normal',true)).toBeLessThan(20);
 const intimidator={...attacker,ability:'intimidate'};tick(intimidator,[intimidator,target],.02);expect(target.intimidated).toBe(6);
});
