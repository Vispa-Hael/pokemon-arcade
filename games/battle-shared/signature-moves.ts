import anatomy from './anatomy.json' with {type:'json'};
export interface WaterZone {x:number;y:number;r:number;life:number}
interface Fighter {id:number;t:number;x:number;y:number;z?:number;height?:number;r:number;heading?:number;hp:number;cool:number;cast:number;move?:Move;enabledMoves?:string[];enraged?:boolean}
export interface Move {name:'Waterfall'|'Hyper Beam';phase:'windup'|'active'|'recovery';time:number;dx:number;dy:number;hits:number[];trail:number}
export function weakToWater(types:string[]){
 return types.reduce((factor,type)=>factor*(['Fire','Rock','Ground'].includes(type)?2:['Water','Grass','Dragon'].includes(type)?.5:1),1)>1;
}
export function waterSlow(unit:{x:number;y:number;r:number},types:string[],zones:WaterZone[]){return weakToWater(types)&&zones.some(z=>z.life>0&&Math.hypot(unit.x-z.x,unit.y-z.y)<unit.r+z.r)?.45:1;}

/** Signature actions own their movement and contact windows; rendering reads their state. */
export function stepGyarados(unit:Fighter,target:Fighter,units:Fighter[],zones:WaterZone[],dt:number,hit:(victim:Fighter,power:number)=>void,beam:()=>void){
 if(!unit.move){
  if(unit.cool>0)return false;
  const dx=target.x-unit.x,dy=target.y-unit.y,d=Math.hypot(dx,dy)||1;
  const allowed=unit.enabledMoves?.filter(id=>id==='waterfall'||id==='hyper-beam');
  if(allowed&&!allowed.length)return false;
  let name:'Waterfall'|'Hyper Beam'=(unit as Fighter&{lastMove?:string}).lastMove==='Waterfall'?'Hyper Beam':'Waterfall';
  if(allowed?.length===1)name=allowed[0]==='waterfall'?'Waterfall':'Hyper Beam';
  unit.move={name,phase:'windup',time:name==='Waterfall'?.55:1.2,dx:dx/d,dy:dy/d,hits:[],trail:0};
  (unit as Fighter&{lastMove?:string}).lastMove=name;
 }
 const move=unit.move;unit.heading=Math.atan2(move.dx,move.dy);move.time-=dt;unit.cast=.18;
 if(move.phase==='windup'&&move.time<=0){move.phase='active';move.time=move.name==='Waterfall'?.85:.25;if(move.name==='Hyper Beam')beam();}
 if(move.phase==='active'&&move.name==='Waterfall'){
  const fromX=unit.x,fromY=unit.y,speed=unit.enraged?460:380;unit.x+=move.dx*speed*dt;unit.y+=move.dy*speed*dt;
  move.trail-=dt;if(move.trail<=0){zones.push({x:unit.x,y:unit.y,r:Math.max(22,unit.r*.65),life:5});move.trail=.09;if(zones.length>96)zones.shift();}
  for(const victim of units){if(victim.t===unit.t||victim.hp<=0||move.hits.includes(victim.id))continue;
   const dx=unit.x-fromX,dy=unit.y-fromY,t=Math.max(0,Math.min(1,((victim.x-fromX)*dx+(victim.y-fromY)*dy)/(dx*dx+dy*dy||1)));
   if(Math.hypot(victim.x-fromX-dx*t,victim.y-fromY-dy*t)<unit.r+victim.r){move.hits.push(victim.id);hit(victim,1.35);}
  }
 }
 if(move.phase==='active'&&move.time<=0){move.phase='recovery';move.time=move.name==='Waterfall'?.8:1.4;}
 if(move.phase==='recovery')unit.cast=0;
 if(move.phase==='recovery'&&move.time<=0){unit.move=undefined;unit.cool=1.2;}
 return true;
}

/** Species overrides give distinct actions within the shared manual cooldown system. */
export function signatureMove(species:string,name:string){
 if(species==='Wartortle'&&name==='Water Gun')return {cooldown:.75,speed:650,slow:.9,heavyProtection:false,description:'Quick water pressure while waiting for a slowing orb or close tail opening.'};
 if(species==='Wartortle'&&name==='Aqua Tail')return {power:70,windup:.16,staminaCost:14,heavyProtection:false,cooldown:3.9,reach:130,dash:300,knockback:1.1,stun:.18,exploit:'slow',interrupt:true,description:'A light lunging water sweep. Slowed or rooted targets take 25% extra damage; use the stagger to create room.'};
 if(species==='Wartortle'&&name==='Water Pulse')return {windup:.2,heavyProtection:false,cooldown:5.2,homing:1.1,slow:2.8,knockback:1.1,description:'A briefly prepared tracking orb slows pursuit. Set up Aqua Tail or an ice lance.'};
 if(species==='Wartortle'&&name==='Ice Beam')return {windup:.6,stationaryWindup:true,cooldown:8.8,speed:1000,pierce:true,visual:'beam',slow:1.2,stun:.25,exploit:'slow',description:'Plant for a piercing ice lance. Exploit a controlled target or cover Water absorption; the late cast is exposed.'};
 if(species==='Wartortle'&&name==='Hydro Pump')return {windup:.6,stationaryWindup:true,cooldown:11,backstep:180,description:'Optional planted water cannon. Commit after control and recoil into a recovery opening.'};
 if(species==='Wartortle'&&name==='Rest')return {windup:.4,stationaryWindup:true,heavyProtection:false,recovery:1.05,description:'Rest after a vulnerable preparation. Create room or wait for a long opening.'};
 if(species==='Charmeleon'&&name==='Ember')return {cooldown:.85,heavyProtection:false,description:'Quick burning pressure while closing for Metal Claw.'};
 if(species==='Charmeleon'&&name==='Metal Claw')return {windup:.12,staminaCost:12,heavyProtection:false,cooldown:.95,reach:115,dash:260,knockback:.7,mark:'heat',description:'A quick Steel rake builds Heat on actual contact. Two Heat marks prepare a stronger Flame Burst; Steel covers Fire immunity.'};
 if(species==='Charmeleon'&&name==='Flame Burst')return {windup:.65,stationaryWindup:true,cooldown:7.4,speed:600,aerialLob:true,detonate:'heat',description:'Plant for an arcing fireball. Land it to spend Heat for up to 54% extra damage and leave a burning area.'};
 if(species==='Charmeleon'&&name==='Fire Blast')return {windup:.7,stationaryWindup:true,cooldown:11.4,exploit:'burn',description:'A committed fire fan punishes a burning target. Half-second protection leaves the late cast exposed.'};
 if(species==='Charmeleon'&&name==='Rest')return {windup:.35,stationaryWindup:true,heavyProtection:false,recovery:1.1,description:'Rest after a vulnerable preparation. Create distance or wait for a long opening.'};
 if(species==='Ivysaur'&&name==='Razor Leaf')return {cooldown:.85,slow:.9,heavyProtection:false,description:'Piercing leaf pressure briefly slows pursuit. Create a small opening while preparing poison or solar control.'};
 if(species==='Ivysaur'&&name==='Poison Powder')return {windup:.25,stationaryWindup:true,heavyProtection:false,cooldown:8.8,reach:420,powder:true,description:'Plant briefly before poisoning a grounded target. Grass, Poison, Steel, immunity, protection and cover block the powder.'};
 if(species==='Ivysaur'&&name==='Synthesis')return {windup:.4,stationaryWindup:true,heavyProtection:false,recovery:1,description:'Recover after a vulnerable preparation and rest. Create distance or wait for a long opening.'};
 if(species==='Ivysaur'&&name==='Solar Beam')return {windup:.8,stationaryWindup:true,cooldown:10.8,exploit:'status',description:'Plant for a solar lance that gains 30% damage against a poisoned, burned, slowed or rooted target. The late preparation is exposed.'};
 if(species==='Raichu'&&name==='Thunder Shock')return {cooldown:.8,heavyProtection:false,description:'Quick ranged Static setup. Land two marks before a heavy discharge.'};
 if(species==='Raichu'&&name==='Iron Tail')return {power:65,windup:.18,staminaCost:14,heavyProtection:false,cooldown:3.6,reach:130,dash:280,stun:.18,mark:'static',interrupt:true,description:'A close Steel sweep builds Static on actual contact. Cover Electric immunity or interrupt an exposed warning.'};
 if(species==='Raichu'&&name==='Thunderbolt')return {windup:.72,stationaryWindup:true,cooldown:9.6,stun:.3,recovery:.35,description:'Plant for a committed piercing discharge. Consume landed Static or counter a long warning; the late windup is exposed.'};
 if(species==='Raichu'&&name==='Electro Ball')return {windup:.6,stationaryWindup:true,cooldown:7.8,speed:520,homing:1.7,description:'Focus a tracking orb that spends landed Static. Use the slow orb at closer range or against a long recovery.'};
 if(species==='Raichu'&&name==='Rest')return {windup:.4,stationaryWindup:true,heavyProtection:false,recovery:1.05,description:'Rest after a vulnerable preparation. Create distance or wait for a long opening.'};
 if(species==='Aerodactyl'&&name==='Rock Throw')return {cooldown:.95,speed:750,slow:1.3,heavyProtection:false,description:'Quick rock pressure slows an exposed target for a committed rush.'};
 if(species==='Aerodactyl'&&name==='Wing Attack')return {windup:.12,staminaCost:12,heavyProtection:false,cooldown:3.2,reach:130,dash:380,knockback:.8,stun:.12,interrupt:true,description:'A fast Flying cut covers Normal immunity and interrupts exposed warnings.'};
 if(species==='Aerodactyl'&&name==='Rock Slide')return {windup:.6,stationaryWindup:true,cooldown:7.6,count:3,spread:.12,speed:650,size:12,visual:'lob',aerialLob:true,slow:2.4,stun:.18,description:'Plant before throwing three real arcing rocks. Land control before diving in.'};
 if(species==='Aerodactyl'&&name==='Double-Edge')return {windup:.25,cooldown:8.8,reach:145,dash:720,recovery:.65,exploit:'slow',description:'A committed rush exploits slow and leaves a recovery opening. Rock Head prevents its normal recoil.'};
 if(species==='Aerodactyl'&&name==='Roost')return {windup:.4,stationaryWindup:true,heavyProtection:false,recovery:1.1,description:'Recover after a vulnerable landing and rest. Create space or wait for a long opening.'};
 if(species==='Articuno'&&name==='Ice Shard')return {cooldown:.9,heavyProtection:false,description:'Quick ice pressure while circling. Save stamina for a controlled heavy opening.'};
 if(species==='Articuno'&&name==='Icy Wind')return {cooldown:4.8,count:3,spread:.16,speed:650,slow:3.2,heavyProtection:false,description:'A three-lane frost fan slows pursuit. Set up the ice lance or a wind volley.'};
 if(species==='Articuno'&&name==='Ice Beam')return {windup:.65,stationaryWindup:true,cooldown:8.4,speed:1050,pierce:true,visual:'beam',slow:1.4,stun:.35,exploit:'slow',description:'Plant for a piercing ice lance. Exploit a slowed target and create a short stagger opening.'};
 if(species==='Articuno'&&name==='Hurricane')return {windup:.75,stationaryWindup:true,cooldown:10.2,speed:720,count:3,spread:.18,homing:1.1,knockback:1.6,exploit:'slow',description:'Commit to three tracking wind lanes. Slow first, or choose Flying coverage when Ice is resisted.'};
 if(species==='Articuno'&&name==='Roost')return {windup:.5,stationaryWindup:true,heavyProtection:false,recovery:1.2,description:'Land briefly to recover. Create distance or wait for a long opening; the rest remains vulnerable.'};
 if(species==='Mewtwo'&&name==='Confusion')return {cooldown:.85,heavyProtection:false,description:'Fast piercing psychic setup. Land Focus marks before committing the psychic lance.'};
 if(species==='Mewtwo'&&name==='Psybeam')return {cooldown:4.3,count:3,spread:.12,speed:800,slow:1.4,mark:'focus',heavyProtection:false,description:'A three-lane psychic fan. Actual contacts slow and build Focus for the lance.'};
 if(species==='Mewtwo'&&name==='Shadow Ball')return {windup:.3,cooldown:6.8,homing:1.8,speed:620,exploit:'slow',description:'A tracking Ghost orb covers Psychic immunity and exploits the psychic fan’s slow.'};
 if(species==='Mewtwo'&&name==='Psychic')return {windup:.85,stationaryWindup:true,cooldown:9.2,description:'Plant for a piercing psychic lance. Consume landed Focus; half-second protection leaves the late preparation exposed.'};
 if(species==='Mewtwo'&&name==='Recover')return {windup:.5,stationaryWindup:true,heavyProtection:false,recovery:1.1,description:'Recover after a vulnerable preparation and rest. Create room with Phase Shift or wait for a long opening.'};
 if(species==='Dragonite'&&name==='Dragon Breath')return {power:45,cooldown:1.15,speed:760,slow:2.4,heavyProtection:false,description:'Fast dragon breath slows pursuit. Land it before closing for a claw lunge.'};
 if(species==='Dragonite'&&name==='Wing Attack')return {windup:.16,staminaCost:12,heavyProtection:false,cooldown:3.8,reach:145,dash:320,interrupt:true,knockback:1.2,description:'A vulnerable wing preparation followed by a Flying sweep. Interrupt an exposed warning or cover Dragon immunity.'};
 if(species==='Dragonite'&&name==='Dragon Claw')return {windup:.28,cooldown:5.6,reach:120,dash:460,stun:.22,exploit:'slow',description:'Commit to a heavy claw lunge. A slowed or rooted target takes 25% more damage and a brief stagger.'};
 if(species==='Dragonite'&&name==='Dragon Pulse')return {windup:.65,stationaryWindup:true,cooldown:8.8,speed:900,homing:1.2,pulses:2,pulseInterval:.18,description:'Plant for two tracking dragon orbs. Use a controlled target or a long opening; the late windup remains exposed.'};
 if(species==='Dragonite'&&name==='Roost')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.15,description:'Plant before recovering health. Create room or wait for a long recovery; the rest is vulnerable.'};
 if(species==='Scyther'&&name==='Fury Cutter')return {cooldown:.65,staminaCost:9,heavyProtection:false,dash:220,reach:110,description:'A quick alternating cut. Land repeated hits against the same target within 2.4 seconds to build up to three Blade marks.'};
 if(species==='Scyther'&&name==='Wing Attack')return {windup:.14,staminaCost:12,heavyProtection:false,dash:300,reach:130,cooldown:3.6,interrupt:true,description:'A short Flying sweep. Use the second element or interrupt an exposed warning.'};
 if(species==='Scyther'&&name==='X-Scissor')return {windup:.32,cooldown:6.5,dash:420,reach:125,description:'Cross both scythes. A landed hit spends this target’s Blade marks for extra damage; two or more marks create a brief stagger opening.'};
 if(species==='Scyther'&&name==='Bug Buzz')return {windup:.62,stationaryWindup:true,cooldown:8.5,speed:780,count:3,spread:.1,description:'Plant for a three-lane sound volley. Pressure distant targets or counter a long warning; the late cast is exposed.'};
 if(species==='Scyther'&&name==='Roost')return {windup:.4,stationaryWindup:true,heavyProtection:false,recovery:1.1,description:'Plant briefly, then recover health with a vulnerable rest. Create distance or wait for a long opening.'};
 if(species==='Lapras'&&name==='Ice Shard')return {cooldown:.95,heavyProtection:false,description:'A fast ice fragment. Keep pressure while waiting for a safe cannon opening.'};
 if(species==='Lapras'&&name==='Water Pulse')return {cooldown:5.4,slow:2.8,description:'A broad slowing orb. Set up an ice lance or water cannon.'};
 if(species==='Lapras'&&name==='Ice Beam')return {windup:.6,stationaryWindup:true,cooldown:8.8,speed:1000,size:12,pierce:true,visual:'beam',slow:1.4,stun:.28,exploit:'slow',description:'Plant for an ice lance that exploits slow. A landed hit briefly staggers and chills the target.'};
 if(species==='Lapras'&&name==='Hydro Pump')return {windup:.7,stationaryWindup:true,cooldown:11.5,backstep:140,description:'Brace for a piercing water cannon. Favor a controlled target or a long recovery; the late cast is exposed.'};
 if(species==='Ninetales'&&name==='Ember')return {cooldown:1,heavyProtection:false,description:'A quick foxfire shot. Burn the target before a homing Hex.'};
 if(species==='Ninetales'&&name==='Hex')return {windup:.24,stationaryWindup:true,heavyProtection:false,cooldown:4.8,speed:620,homing:2.3,description:'Focus a homing spirit that exploits status. A projectile evaded during Foxfire Feint empowers the next release with extra damage, tracking and slow.'};
 if(species==='Ninetales'&&name==='Flamethrower')return {windup:.22,stationaryWindup:true,cooldown:6.4,pulses:2,description:'Plant briefly for two flame volleys after a burn or spirit opening.'};
 if(species==='Ninetales'&&name==='Fire Blast')return {windup:.6,stationaryWindup:true,cooldown:11.2,exploit:'slow',description:'A heavy foxfire fan. Use the earned spirit slow or a long recovery to land it.'};
 if(species==='Arcanine'&&name==='Ember')return {cooldown:.85,heavyProtection:false,description:'Quick burning pressure. Land a burn before closing with Crunch.'};
 if(species==='Arcanine'&&name==='Crunch')return {power:70,windup:.16,heavyProtection:false,staminaCost:16,cooldown:3.6,dash:500,reach:100,interrupt:true,exploit:'burn',description:'A short vulnerable preparation followed by a rushing bite. Deals 35% more damage to a burning target.'};
 if(species==='Arcanine'&&name==='Flamethrower')return {windup:.18,cooldown:5.2,pulses:2,description:'A short preparation and two flame volleys. Pressure a burning lane while circling.'};
 if(species==='Arcanine'&&name==='Fire Blast')return {windup:.65,stationaryWindup:true,cooldown:10.5,exploit:'burn',description:'Plant for a heavy fire fan. Punish a burning target or a long recovery; the late windup is exposed.'};
 if(species==='Psyduck'&&name==='Water Gun')return {cooldown:.85,slow:1.1,heavyProtection:false,description:'A quick slowing shot. Create a short opening for the water cannon.'};
 if(species==='Psyduck'&&name==='Confusion')return {mark:null,cooldown:.9,heavyProtection:false,description:'Piercing psychic pressure. Two landed hits earn a stronger Disable against that target.'};
 if(species==='Psyduck'&&name==='Disable')return {dazeDisable:true,visualType:'Psychic',heavyProtection:false,cooldown:9.8,description:'Delay the target’s last or pending move. Spend two personal Daze marks to interrupt an exposed cast and create a brief opening.'};
 if(species==='Psyduck'&&name==='Hydro Pump')return {stationaryWindup:true,windup:.52,backstep:300,cooldown:9,description:'Plant for a powerful water cannon, then recoil. Use slow or an earned Disable opening to land it.'};
 if(species==='Seviper'&&name==='Poison Tail')return {windup:.18,staminaCost:12,heavyProtection:false,stationaryWindup:true,cooldown:2.2,description:'Draw back the tail, then flick forward to poison. The light preparation is vulnerable to interruption.'};
 if(species==='Seviper'&&name==='Bite')return {heavyProtection:false,description:'A quick close bite that can interrupt an exposed boss windup. Retains its light impact when keys are rearranged.'};
 if(species==='Seviper'&&name==='Coil')return {windup:.28,stationaryWindup:true,cooldown:9.5,description:'Plant and coil before gaining a brief guard and four seconds of stronger attacks.'};
 if(species==='Seviper'&&name==='Venoshock')return {windup:.32,stationaryWindup:true,speed:700,size:12,cooldown:6.3,description:'Commit to a venom shot after creating room. Deals 60% extra damage to a poisoned target.'};
 if(species==='Venusaur'&&name==='Solar Beam')return {stationaryWindup:true,description:'Plant for a committed solar lance. Root or slow the target first, or interrupt a vulnerable boss warning.'};
 if(species==='Charizard'&&name==='Fire Blast')return {stationaryWindup:true,description:'Plant for a heavy five-fireball fan. Burn first, or use a wing sweep to create room.'};
 if(species==='Alakazam'&&name==='Psychic')return {stationaryWindup:true,description:'Plant in place to focus a psychic lance. Spend landed Focus marks or interrupt a vulnerable boss windup.'};
 if(['Squirtle','Blastoise'].includes(species)&&name==='Hydro Pump')return {stationaryWindup:true,description:'Plant in place to charge a piercing water cannon, then recoil backward. Set up with slowing water or interrupt a boss warning.'};
 if(species!=='Gyarados')return null;
 if(name==='Waterfall')return {description:'Warned contact charge that leaves a temporary slowing water trail.',signature:'waterfall',kind:'melee',windup:.55,cooldown:8.5,reach:320,chargeTime:.85,chargeSpeed:380,recovery:.8};
 if(name==='Hyper Beam')return {description:'Long windup, a fast beam, then a vulnerable recovery.',signature:'hyper-beam',windup:1.2,cooldown:13.5,speed:1800,size:18,life:1.2,recovery:1.4,visual:'beam',interrupt:true,perProjectile:true};
 return null;
}

export function signatureOrigin(actor:{name:string;x:number;y:number;dx:number;dy:number;height:number},move:{signature?:string}){
 if(actor.name!=='Gyarados'||move.signature!=='hyper-beam')return null;
 const muzzle=anatomy.species.Gyarados.beamMuzzle,h=actor.height;
 return {x:actor.x+(muzzle.forward*actor.dx+muzzle.right*actor.dy)*h,y:actor.y+(muzzle.forward*actor.dy-muzzle.right*actor.dx)*h,z:muzzle.height*h};
}
