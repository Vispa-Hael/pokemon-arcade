import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import original from '../games/arena/src/roster.json';
import war from '../games/pokemon-war/roster-source.json';

function catalog(){return JSON.parse(readFileSync('games/battle-shared/catalog.json','utf8'));}
it('exposes every merged species to both team builders with canonical identity and four legal local moves',()=>{
 const data=catalog();for(const id of [...war.ids,144,54,336]){
  const species=Object.values(data.species).find((s)=>((s as {id:number}).id===id)) as {heightM:number;weight:number;stats:number[];kit:string[];movePool:string[];bossOnly?:boolean};
  expect(species).toBeDefined();expect(species.bossOnly).not.toBe(true);expect(species.stats).toHaveLength(6);expect(species.heightM).toBeGreaterThan(0);expect(species.weight).toBeGreaterThan(0);expect(new Set(species.kit).size).toBe(4);
  for(const name of species.movePool){expect(data.moves[name]).toBeDefined();expect(data.moves[name].cooldown).toBeGreaterThan(0);}
 }
});
it('keeps the twelve established Arena kits and their richer move interactions',()=>{
 const data=catalog();for(const [name,species] of Object.entries(original.species).filter(([,s])=>'kit' in s))expect(data.species[name].kit).toEqual((species as {kit:string[]}).kit);
 for(const [name,field] of [['Thunder Shock','mark'],['Electro Ball','detonate'],['Hex','exploit'],['Sludge Bomb','field'],['Dynamic Punch','consumeCombo']])expect(data.moves[name][field]).toEqual((original.moves as Record<string,Record<string,unknown>>)[name][field]);
});
it('gives Psyduck and Seviper different setup and finishing tools rather than generic elemental boss kits',()=>{
 const data=catalog();expect(data.species.Psyduck.kit).toEqual(['Water Gun','Confusion','Disable','Hydro Pump']);expect(data.species.Seviper.kit).toEqual(['Poison Tail','Bite','Coil','Venoshock']);expect(data.moves.Disable.kind).toBe('utility');expect(data.moves.Coil.buff).toBeGreaterThan(0);expect(data.moves.Venoshock.exploit).toBe('poison');
});
