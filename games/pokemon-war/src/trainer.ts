import data from '../trainer-data.json';
export interface MoveDefinition {id:string;name:string;type:string;kind:string;power:number;cooldown:number;range:number}
interface Trainee {id:number;s:number;t:number;x:number;y:number;r:number;hp:number;maxHp?:number;cool:number;ability?:string;enabledMoves?:string[];skillCooldowns?:Record<string,number>;guardTime?:number;slowTime?:number;poisonTime?:number;boostTime?:number;intimidated?:number;abilityTimer?:number;strategy?:string}
interface Species {id:number;hp:number;range:number;type?:string;class:string}
const definitions=data.definitions as Record<string,MoveDefinition>;
export const kit=(id:number)=>data.kits.find(k=>k.id===id);
export const move=(id:string)=>definitions[id];
export function prepare(unit:Trainee,species:Species,selected?:string[]){
 const profile=kit(species.id);if(!profile)return;
 unit.ability=profile.ability;unit.enabledMoves=selected?.filter(id=>profile.moves.includes(id));
 if(!unit.enabledMoves?.length)unit.enabledMoves=profile.moves.slice(0,3);
 unit.skillCooldowns={};
}
export function tick(unit:Trainee,units:Trainee[],dt:number){
 const firstTick=unit.abilityTimer===undefined;
 for(const id of Object.keys(unit.skillCooldowns??{}))unit.skillCooldowns![id]=Math.max(0,unit.skillCooldowns![id]-dt);
 for(const key of ['guardTime','slowTime','poisonTime','boostTime','intimidated','abilityTimer'] as const)unit[key]=Math.max(0,(unit[key]??0)-dt);
 if((unit.poisonTime??0)>0&&unit.ability!=='immunity')unit.hp=Math.max(1,unit.hp-dt*2);
 if(unit.ability==='natural-cure'){unit.poisonTime=Math.max(0,(unit.poisonTime??0)-dt);unit.slowTime=Math.max(0,(unit.slowTime??0)-dt);}
 if(unit.ability==='synchronize'&&((unit.poisonTime??0)>0||(unit.slowTime??0)>0)){const foe=units.find(u=>u.t!==unit.t&&Math.hypot(u.x-unit.x,u.y-unit.y)<150);if(foe){foe.poisonTime=Math.max(foe.poisonTime??0,unit.poisonTime??0);foe.slowTime=Math.max(foe.slowTime??0,unit.slowTime??0);}}
 if(unit.ability==='intimidate'&&firstTick){for(const foe of units)if(foe.t!==unit.t&&foe.ability!=='hyper-cutter'&&Math.hypot(foe.x-unit.x,foe.y-unit.y)<450)foe.intimidated=6;unit.abilityTimer=9999;}
}
export function choose(unit:Trainee,target:Trainee,species:Species){
 if(unit.cool>0)return undefined;const hpRatio=unit.hp/(unit.maxHp??species.hp),distance=Math.hypot(unit.x-target.x,unit.y-target.y);
 const candidates=(unit.enabledMoves??[]).map(move).filter(m=>m&&(unit.skillCooldowns?.[m.id]??0)<=0);
 let selected=hpRatio<.5?candidates.find(m=>m.kind==='heal'):undefined;
 if(!selected&&hpRatio<.65&&(unit.guardTime??0)<=0)selected=candidates.find(m=>m.kind==='guard');
 if(!selected)selected=candidates.find(m=>m.kind==='speed'&&(unit.boostTime??0)<=0&&distance>species.range);
 if(!selected)selected=candidates.find(m=>!['heal','guard','speed'].includes(m.kind)&&distance<=species.range*m.range+unit.r+target.r+30);
 if(!selected)return undefined;
 unit.skillCooldowns??={};unit.skillCooldowns[selected.id]=selected.cooldown;unit.cool=.32;
 if(selected.kind==='heal')unit.hp=Math.min(unit.maxHp??species.hp,unit.hp+(unit.maxHp??species.hp)*.3);
 if(selected.kind==='guard')unit.guardTime=3;
 if(selected.kind==='speed')unit.boostTime=3;
 return selected;
}
export function incoming(amount:number,target:Trainee,attacker:Trainee,type:string,critical:boolean){
 const ability=target.ability;
 if((ability==='water-absorb'&&type==='Water')||(ability==='volt-absorb'&&type==='Electric')){target.hp=Math.min(target.maxHp??target.hp,target.hp+amount*.35);return 0;}
 if((ability==='flash-fire'&&type==='Fire')||(ability==='lightning-rod'&&type==='Electric')||(ability==='levitate'&&type==='Ground')){target.boostTime=3;return 0;}
 if(ability==='thick-fat'&&['Fire','Ice'].includes(type))amount*=.5;
 if(ability==='shell-armor'&&critical)amount/=2.5;
 if((target.guardTime??0)>0)amount*=.45;
 if((attacker.intimidated??0)>0)amount*=.8;
 if((attacker.boostTime??0)>0)amount*=1.2;
 if(attacker.ability==='guts'&&((attacker.poisonTime??0)>0||(attacker.slowTime??0)>0))amount*=1.3;
 if(['overgrow','blaze','torrent','swarm'].includes(attacker.ability??'')&&attacker.hp/(attacker.maxHp??attacker.hp)<.34)amount*=1.25;
 if(attacker.ability==='illuminate'&&critical)amount*=1.1;
 if(ability==='pressure')attacker.cool+=.2;
 if(Math.hypot(attacker.x-target.x,attacker.y-target.y)<attacker.r+target.r+35&&(target.abilityTimer??0)<=0){
  if(ability==='static')attacker.slowTime=3;
  if(ability==='poison-point'&&attacker.ability!=='immunity')attacker.poisonTime=5;
  if(ability==='cursed-body')attacker.cool+=.8;
  target.abilityTimer=3;
 }
 return amount;
}
export function pace(unit:Trainee){return ((unit.slowTime??0)>0?.6:1)*((unit.boostTime??0)>0?1.3:1)*(unit.ability==='run-away'&&unit.hp/(unit.maxHp??unit.hp)<.35?1.25:1);}
export const learnsetSource=data.source;
