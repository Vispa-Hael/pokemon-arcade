export interface AbilityFighter {
 ability?:string;hp:number;max:number;type:string[];x:number;y:number;r:number;side?:number;
 slow:number;poison:number;burn:number;root:number;castLock:number;
 abilityStarted?:boolean;intimidatedUntil?:number;abilityPowerUntil?:number;contactAbilityUntil?:number;nextCureAt?:number;
}
export function openingAbilities(units:AbilityFighter[],time:number){
 for(const unit of units){if(unit.abilityStarted||unit.hp<=0)continue;unit.abilityStarted=true;
  if(unit.ability==='intimidate')for(const target of units)if(target.side!==unit.side&&target.ability!=='hyper-cutter'&&Math.hypot(target.x-unit.x,target.y-unit.y)<500)target.intimidatedUntil=Math.max(target.intimidatedUntil||0,time+6);
 }
}
export function abilityDamage(amount:number,target:AbilityFighter,attacker:AbilityFighter,type:string,time:number,contact=false,critical=false){
 const ability=target.ability;
 if((ability==='water-absorb'&&type==='Water')||(ability==='volt-absorb'&&type==='Electric')){target.hp=Math.min(target.max,target.hp+amount*.35);return 0;}
 if((ability==='flash-fire'&&type==='Fire')||(ability==='lightning-rod'&&type==='Electric')||(ability==='levitate'&&type==='Ground')){target.abilityPowerUntil=time+3;return 0;}
 if(ability==='thick-fat'&&['Fire','Ice'].includes(type))amount*=.5;
 if(ability==='shell-armor'&&critical)amount/=2.5;
 if((attacker.intimidatedUntil||0)>time)amount*=.8;
 if((attacker.abilityPowerUntil||0)>time)amount*=1.2;
 if(attacker.ability==='guts'&&(attacker.poison>0||attacker.burn>0||attacker.slow>0))amount*=1.3;
 const starterType:Record<string,string>={overgrow:'Grass',blaze:'Fire',torrent:'Water',swarm:'Bug'};
 if(attacker.hp/attacker.max<.34&&starterType[attacker.ability||'']===type)amount*=1.25;
 if(attacker.ability==='illuminate'&&critical)amount*=1.1;
 if(ability==='pressure')attacker.castLock=Math.max(attacker.castLock,.2);
 if(contact&&(target.contactAbilityUntil||0)<=time){
  if(ability==='static')attacker.slow=Math.max(attacker.slow,3);
  if(ability==='poison-point'&&attacker.ability!=='immunity'&&!attacker.type.some(t=>['Poison','Steel'].includes(t)))attacker.poison=Math.max(attacker.poison,3);
  if(ability==='cursed-body')attacker.castLock=Math.max(attacker.castLock,.8);
  target.contactAbilityUntil=time+3;
 }
 return amount;
}
export function tickAbilities(unit:AbilityFighter,enemies:AbilityFighter[],time:number){
 if(unit.hp<=0)return;
 if(unit.ability==='immunity')unit.poison=0;
 if(unit.ability==='natural-cure'||unit.ability==='shed-skin'){
  const interval=unit.ability==='natural-cure'?3:7;unit.nextCureAt??=time+interval;
  if(time>=unit.nextCureAt){unit.poison=unit.burn=unit.slow=unit.root=0;unit.nextCureAt=time+interval;}
 }
 if(unit.ability==='synchronize'&&(unit.poison>0||unit.burn>0||unit.slow>0)&&(unit.contactAbilityUntil||0)<=time){
  const target=[...enemies].sort((a,b)=>Math.hypot(a.x-unit.x,a.y-unit.y)-Math.hypot(b.x-unit.x,b.y-unit.y))[0];
  if(target&&Math.hypot(target.x-unit.x,target.y-unit.y)<250){if(target.ability!=='immunity'&&!target.type.some(t=>['Poison','Steel'].includes(t)))target.poison=Math.max(target.poison,unit.poison);if(!target.type.includes('Fire'))target.burn=Math.max(target.burn,unit.burn);target.slow=Math.max(target.slow,unit.slow);unit.contactAbilityUntil=time+3;}
 }
}
