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
 if(species==='Pinsir'&&name==='Rock Throw')return {power:40,cooldown:1,speed:700,slow:2.8,heavyProtection:false,description:'Quick stones check pursuit and prepare a pincer attack.'};
 if(species==='Pinsir'&&name==='Fury Cutter')return {power:40,windup:.12,heavyProtection:false,staminaCost:10,cooldown:2,reach:125,dash:280,slow:2.6,description:'A light pincer cut slows a target on contact.'};
 if(species==='Pinsir'&&name==='Bug Bite')return {windup:.16,heavyProtection:false,staminaCost:12,cooldown:3,reach:130,dash:300,exploit:'slow',description:'A light close bite rewards a slowed target.'};
 if(species==='Pinsir'&&name==='X-Scissor')return {windup:.65,stationaryWindup:true,cooldown:8,reach:150,dash:450,exploit:'slow',recovery:.55,description:'Plant then cross the pincers; slowed targets take 25% extra damage.'};
 if(species==='Pinsir'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2};
 if(species==='Electabuzz'&&name==='Thunder Shock')return {cooldown:.8,slow:.8,heavyProtection:false,description:'Quick sparks earn real Static marks.'};
 if(species==='Electabuzz'&&name==='Brick Break')return {power:65,windup:.14,heavyProtection:false,staminaCost:12,cooldown:2.8,reach:135,dash:320,slow:1.8,description:'A light Fighting punch covers Electric immunity.'};
 if(species==='Electabuzz'&&name==='Electro Ball')return {windup:.25,heavyProtection:false,staminaCost:16,cooldown:5.5,description:'A light orb consumes earned Static marks.'};
 if(species==='Electabuzz'&&name==='Thunderbolt')return {windup:.7,stationaryWindup:true,cooldown:9,recovery:.55,description:'Plant for a mark-consuming electric lance with exposed late preparation.'};
 if(species==='Electabuzz'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2};
 if(species==='Starmie'&&name==='Water Gun')return {cooldown:.8,slow:2.8,heavyProtection:false,description:'Quick slowing water prepares a piercing cannon.'};
 if(species==='Starmie'&&name==='Psychic')return {power:65,windup:.22,heavyProtection:false,staminaCost:14,cooldown:5,detonate:undefined,description:'A light Psychic lance gives coverage against Water absorption.'};
 if(species==='Starmie'&&name==='Hydro Pump')return {windup:.75,stationaryWindup:true,cooldown:9.5,exploit:'slow',recovery:.6,description:'Plant for a piercing cannon that deals 25% more against slowed targets.'};
 if(species==='Starmie'&&name==='Recover')return {windup:.4,stationaryWindup:true,heavyProtection:false,staminaCost:12,recovery:1,description:'Vulnerable recovery after creating space.'};
 if(species==='Chansey'&&name==='Swift')return {cooldown:.85,slow:2.6,heavyProtection:false,description:'Seeking stars slow pursuit to prepare a body slam.'};
 if(species==='Chansey'&&name==='Shadow Ball')return {power:55,windup:.22,heavyProtection:false,staminaCost:14,cooldown:5.2,description:'A light Ghost orb gives coverage against Normal immunity.'};
 if(species==='Chansey'&&name==='Body Slam')return {windup:.68,stationaryWindup:true,cooldown:8,reach:170,exploit:'slow',recovery:.55,description:'Plant for a body shockwave that rewards slowed targets; late preparation is exposed.'};
 if(species==='Chansey'&&name==='Soft-Boiled')return {windup:.4,stationaryWindup:true,heavyProtection:false,staminaCost:12,cooldown:18,recovery:1,description:'A vulnerable recovery action restores health after creating room.'};
 if(species==='Rhydon'&&name==='Mud Shot')return {power:40,cooldown:.95,speed:680,slow:3,heavyProtection:false,description:'Mud slows the target before a horn impact.'};
 if(species==='Rhydon'&&name==='Rock Throw')return {power:45,cooldown:.9,speed:700,slow:.8,heavyProtection:false,description:'Quick stones pressure from range before closing for a horn check.'};
 if(species==='Rhydon'&&name==='Megahorn')return {windup:.72,stationaryWindup:true,cooldown:9.6,reach:170,dash:480,exploit:'slow',recovery:.65,description:'Plant then drive the horn; a slowed target takes 25% extra damage.'};
 if(species==='Rhydon'&&name==='Horn Attack')return {windup:.14,heavyProtection:false,staminaCost:12,cooldown:2.8,reach:140,dash:300,slow:4,description:'A short horn check slows a target on contact, setting up a heavy horn or quake.'};
 if(species==='Rhydon'&&name==='Rock Slide')return {windup:.28,heavyProtection:false,staminaCost:14,cooldown:5,count:3,spread:.16,speed:580,aerialLob:true,description:'A light rock arc supplies Flying coverage.'};
 if(species==='Rhydon'&&name==='Earthquake')return {windup:.78,stationaryWindup:true,cooldown:9,reach:210,groundOnly:true,exploit:'slow',recovery:.6,description:'A planted ground wave rewards slowed targets and misses airborne opponents.'};
 if(species==='Rhydon'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2};
 if(species==='Rhyhorn'&&name==='Mud Shot')return {power:40,cooldown:.9,speed:680,slow:3,heavyProtection:false,description:'Quick mud slows a target before a horn charge.'};
 if(species==='Rhyhorn'&&name==='Horn Attack')return {windup:.14,heavyProtection:false,staminaCost:12,cooldown:2.7,reach:135,dash:340,exploit:'slow',description:'A light horn thrust rewards slowed targets.'};
 if(species==='Rhyhorn'&&name==='Rock Slide')return {windup:.25,heavyProtection:false,staminaCost:14,cooldown:5,count:3,spread:.16,speed:580,aerialLob:true,description:'A light rock arc supplies Flying coverage.'};
 if(species==='Rhyhorn'&&name==='Earthquake')return {windup:.72,stationaryWindup:true,cooldown:8.8,reach:205,groundOnly:true,exploit:'slow',recovery:.55,description:'A planted ground wave rewards slowed targets and misses airborne opponents.'};
 if(species==='Rhyhorn'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2};
 if(species==='Onix'&&name==='Rock Throw')return {power:45,cooldown:.9,speed:700,slow:2.8,heavyProtection:false,description:'Quick stones slow pursuit and prepare a rock-head charge.'};
 if(species==='Onix'&&name==='Rock Slide')return {windup:.22,heavyProtection:false,staminaCost:14,cooldown:5,count:3,spread:.16,speed:580,slow:2.2,aerialLob:true,description:'A light three-stone arc checks pursuit.'};
 if(species==='Onix'&&name==='Earthquake')return {windup:.72,stationaryWindup:true,cooldown:8.8,reach:205,groundOnly:true,exploit:'slow',recovery:.55,description:'Plant for a ground wave that rewards slowed targets. Flying targets and actual elevation avoid it.'};
 if(species==='Onix'&&name==='Double-Edge')return {power:100,windup:.68,stationaryWindup:true,cooldown:8.4,reach:160,dash:520,exploit:'slow',recovery:.6,description:'Plant then charge; slowed targets take 25% extra. Rock Head prevents actual recoil.'};
 if(species==='Onix'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2};
 if(species==='Haunter'&&name==='Night Shade')return {power:35,cooldown:.9,speed:700,slow:2.8,heavyProtection:false,description:'Shadow wisps slow a real target, setting up a spectral punch.'};
 if(species==='Haunter'&&name==='Shadow Punch')return {windup:.14,heavyProtection:false,staminaCost:12,cooldown:2.8,reach:135,dash:380,exploit:'slow',description:'A light lunging punch deals 25% extra against a slowed target.'};
 if(species==='Haunter'&&name==='Sludge Bomb')return {windup:.25,heavyProtection:false,staminaCost:15,cooldown:5.5,speed:480,aerialLob:true,description:'A light poison lob supplies coverage when Ghost attacks cannot connect.'};
 if(species==='Haunter'&&name==='Shadow Ball')return {windup:.68,stationaryWindup:true,cooldown:8.5,recovery:.55,exploit:'slow',description:'A planted shadow orb rewards slowed targets; its late preparation is exposed.'};
 if(species==='Haunter'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2};
 if(species==='Gastly'&&name==='Night Shade')return {power:35,cooldown:.9,speed:700,slow:1.4,heavyProtection:false,description:'Quick shadow wisps slow pursuit and maintain pressure.'};
 if(species==='Gastly'&&name==='Sludge Bomb')return {windup:.22,heavyProtection:false,staminaCost:15,cooldown:5.5,speed:480,poison:4,aerialLob:true,description:'A light arcing poison bomb leaves a toxic pool and prepares the shadow orb.'};
 if(species==='Gastly'&&name==='Shadow Ball')return {windup:.7,stationaryWindup:true,cooldown:8.5,exploit:'poison',recovery:.55,description:'Plant for a seeking shadow orb; poisoned targets take 60% extra damage. Late preparation is exposed.'};
 if(species==='Gastly'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2,description:'Vulnerable recovery; drift away before resting.'};
 if(species==='Cloyster'&&name==='Ice Shard')return {cooldown:.85,speed:800,slow:.6,heavyProtection:false,description:'Quick shards check pursuit before a spaced spear volley.'};
 if(species==='Cloyster'&&name==='Hydro Pump')return {windup:.8,stationaryWindup:true,cooldown:10.8,backstep:140,exploit:'slow',recovery:.6,description:'Plant for a piercing water cannon with exposed late preparation. Slowed victims take 25% extra damage.'};
 if(species==='Cloyster'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2,description:'Optional vulnerable recovery after creating room with a shell shunt.'};
 if(species==='Dewgong'&&name==='Ice Shard')return {cooldown:.85,speed:760,heavyProtection:false,slow:.6,description:'Quick ice fragments check pursuit between Aurora control and water pressure.'};
 if(species==='Dewgong'&&name==='Aurora Beam')return {windup:.2,heavyProtection:false,staminaCost:14,cooldown:5.4,speed:850,pierce:true,visual:'beam',weaken:3.6,slow:1.6,description:'A light piercing Aurora hit weakens the victim for 3.6 seconds: 20% less direct hit damage, and an opening for Ice Beam.'};
 if(species==='Dewgong'&&name==='Water Pulse')return {windup:.16,heavyProtection:false,staminaCost:12,cooldown:4.6,count:2,spread:.16,homing:1.2,slow:2.6,knockback:.6,description:'Paired seeking water orbs slow pursuit and supply Water coverage.'};
 if(species==='Dewgong'&&name==='Ice Beam')return {windup:.72,stationaryWindup:true,cooldown:9.2,speed:1100,pierce:true,visual:'beam',exploit:'weaken',recovery:.55,description:'Plant for a piercing ice lance. An Aurora-weakened victim takes 25% extra damage; the late cast is exposed.'};
 if(species==='Dewgong'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2,description:'Optional vulnerable recovery. Slide away before resting.'};
 if(species==='Rapidash'&&name==='Ember')return {cooldown:.85,speed:740,heavyProtection:false,burn:3,description:'Quick burning fire pressure between galloping passes.'};
 if(species==='Rapidash'&&name==='Fire Blast')return {windup:.75,stationaryWindup:true,cooldown:10.4,exploit:'haste',recovery:.65,description:'Plant for a heavy fire fan. Speed earned by a real Flame Charge contact adds 20% damage; the late cast is exposed.'};
 if(species==='Rapidash'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2,description:'Optional vulnerable recovery after withdrawing from a hoof pass.'};
 if(species==='Geodude'&&name==='Rock Throw')return {cooldown:.95,speed:680,slow:.7,heavyProtection:false,description:'Quick slowing stones maintain pressure before a protected body charge.'};
 if(species==='Geodude'&&name==='Tackle')return {windup:.12,heavyProtection:false,staminaCost:10,cooldown:2.6,reach:115,dash:300,guard:0,slow:1.8,knockback:.3,description:'A light body check slows pursuit without granting its own barrier.'};
 if(species==='Geodude'&&name==='Iron Defense')return {windup:.25,stationaryWindup:true,heavyProtection:false,staminaCost:12,cooldown:9.6,guard:3.2,description:'Vulnerable planted preparation grants a short barrier. Charge while it remains active for extra impact.'};
 if(species==='Geodude'&&name==='Double-Edge')return {power:100,windup:.68,stationaryWindup:true,cooldown:8.8,reach:150,dash:500,exploit:'guard',recovery:.6,description:'Plant then charge for 25% extra damage while guarded. Rock Head prevents actual recoil; late preparation stays exposed.'};
 if(species==='Machoke'&&name==='Karate Chop')return {power:45,reach:120,dash:200,windup:.12,heavyProtection:false,staminaCost:10,cooldown:1.1,slow:1.6,knockback:.2,description:'A short light check slows pursuit before a close grip setup.'};
 if(species==='Machoke'&&name==='Brick Break')return {power:65,reach:130,dash:280,windup:.22,heavyProtection:false,staminaCost:14,cooldown:3.6,slow:2,knockback:.25,interrupt:true,description:'A light close strike earns a three-second grip opening on the victim it actually damages.'};
 if(species==='Machoke'&&name==='Rock Slide')return {power:65,windup:.6,stationaryWindup:true,cooldown:8.2,count:3,spread:.18,speed:600,slow:2.4,aerialLob:true,recovery:.4,description:'Plant for three arcing stones that check pursuit and cover Fighting immunity. The late preparation is exposed.'};
 if(species==='Machoke'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2,description:'Optional vulnerable recovery after creating room.'};
 if(species==='Machop'&&name==='Karate Chop')return {power:45,reach:125,dash:260,windup:.1,heavyProtection:false,staminaCost:9,cooldown:1.2,knockback:.2,combo:false,description:'A light chop starts a target-specific rhythm. Alternate with Bullet Punch before Cross Chop.'};
 if(species==='Machop'&&name==='Bullet Punch')return {power:40,reach:120,dash:220,windup:.1,heavyProtection:false,staminaCost:10,cooldown:1.6,guard:.35,combo:false,description:'A light Steel check alternates with Karate Chop to build rhythm on actual contacts.'};
 if(species==='Machop'&&name==='Rock Throw')return {power:45,cooldown:4.2,speed:700,slow:1.8,heavyProtection:false,description:'Ranged Rock pressure checks pursuit before closing for alternating strikes.'};
 if(species==='Machop'&&name==='Cross Chop')return {power:90,windup:.6,stationaryWindup:true,reach:150,dash:450,cooldown:7.4,recovery:.55,interrupt:true,stun:.3,consumeCombo:false,description:'Plant for a heavy crossed strike. Two alternating landed builders on this victim add 30% damage and are consumed on contact.'};
 if(species==='Machop'&&name==='Brick Break')return {power:65,windup:.2,heavyProtection:false,staminaCost:14,cooldown:4.5,reach:125,interrupt:true};
 if(species==='Machop'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2};
 if(species==='Abra'&&name==='Confusion')return {cooldown:.8,heavyProtection:false,slow:.8,description:'A quick piercing dart builds real Focus before a prepared lance.'};
 if(species==='Abra'&&name==='Reflect')return {windup:.2,stationaryWindup:true,staminaCost:12,heavyProtection:false,cooldown:9.6,guard:2.4,description:'Prepare a short-lived barrier that reduces hit damage by 45%. Its preparation is vulnerable.'};
 if(species==='Abra'&&name==='Shadow Ball')return {power:65,windup:.24,staminaCost:16,heavyProtection:false,cooldown:5.8,homing:1.8,slow:1.4,description:'A light seeking Ghost orb supplies coverage against Psychic immunity.'};
 if(species==='Abra'&&name==='Psychic')return {power:80,windup:.7,stationaryWindup:true,cooldown:9.4,recovery:.55,description:'Plant for a Focus-consuming psychic lance. Half-second protection ends before release; Reflect can soften the exposed finish.'};
 if(species==='Nidoking'&&name==='Poison Sting')return {power:25,cooldown:.8,speed:780,heavyProtection:false,poison:3,description:'Quick poison pressure prepares a heavy horn opening.'};
 if(species==='Nidoking'&&name==='Earthquake')return {windup:.7,stationaryWindup:true,cooldown:8.6,reach:180,groundOnly:true,exploit:'slow',recovery:.5,description:'Plant for a ground-only wave. A horn-controlled target takes 25% extra damage; flight avoids it.'};
 if(species==='Nidoking'&&name==='Poison Jab')return {power:65,windup:.12,staminaCost:12,heavyProtection:false,cooldown:2.8,reach:125,dash:300,poison:4,description:'Optional light poison lunge for a close horn kit.'};
 if(species==='Nidoking'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2,description:'Optional vulnerable recovery. Create room before resting.'};
 if(species==='Nidoqueen'&&name==='Poison Sting')return {power:25,cooldown:.85,speed:750,heavyProtection:false,poison:2.5,description:'Quick poisonous pressure before closing for a jab or ground opening.'};
 if(species==='Nidoqueen'&&name==='Poison Jab')return {power:65,windup:.16,staminaCost:12,heavyProtection:false,cooldown:2.8,reach:120,dash:200,poison:4,slow:.5,knockback:.35,description:'A light short stinger lunge. Earn poison from real eligible contacts before a quake.'};
 if(species==='Nidoqueen'&&name==='Earthquake')return {windup:.72,stationaryWindup:true,cooldown:8.8,reach:205,groundOnly:true,exploit:'poison',recovery:.55,description:'Plant for a ground-only shockwave. Poisoned targets take 60% extra damage; actual flight and Flying immunity avoid it.'};
 if(species==='Nidoqueen'&&name==='Sludge Bomb')return {windup:.6,stationaryWindup:true,cooldown:9.4,speed:430,aerialLob:true,recovery:.4,description:'A planted height-aware poison lob leaves a toxic pool. The late preparation is exposed.'};
 if(species==='Nidoqueen'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2,description:'Optional vulnerable recovery. Create room before resting.'};
 if(species==='Fearow'&&name==='Swift')return {cooldown:.85,speed:650,heavyProtection:false,description:'Three seeking stars maintain ranged pressure between beak passes.'};
 if(species==='Fearow'&&name==='Aerial Ace')return {windup:.12,heavyProtection:false,staminaCost:12,cooldown:2.7,reach:140,dash:440,slow:2.4,stun:.12,knockback:.35,description:'A light flyby checks pursuit and prepares a controlled peck.'};
 if(species==='Fearow'&&name==='Drill Peck')return {windup:.58,stationaryWindup:true,cooldown:7.2,reach:175,dash:580,stun:.25,knockback:.8,exploit:'slow',recovery:.45,interrupt:true,description:'Plant then drive the beak through an opening. Slowed targets take 25% extra damage; a real contact cues withdrawal.'};
 if(species==='Fearow'&&name==='Hyper Beam')return {windup:.85,stationaryWindup:true,cooldown:12.6,speed:1300,pierce:true,visual:'beam',recovery:1,exploit:'slow',description:'A long planted piercing lance with exposed late preparation and one second of recovery. Normal immunity still applies.'};
 if(species==='Fearow'&&name==='Roost')return {windup:.45,stationaryWindup:true,heavyProtection:false,cooldown:18,recovery:1.2,description:'Optional vulnerable recovery. Withdraw after a beak pass before landing.'};
 if(species==='Pidgeot'&&name==='Gust')return {cooldown:.8,speed:720,heavyProtection:false,slow:2.2,description:'Quick slowing wind prepares a wing sweep or committed dive.'};
 if(species==='Pidgeot'&&name==='Wing Attack')return {windup:.12,heavyProtection:false,staminaCost:12,cooldown:3.2,reach:145,dash:380,knockback:.8,stun:.16,exploit:'slow',description:'A light lunging sweep rewards controlled targets and keeps Flying coverage against Ghosts.'};
 if(species==='Pidgeot'&&name==='Double-Edge')return {power:100,windup:.6,stationaryWindup:true,cooldown:8.4,reach:160,dash:650,exploit:'slow',recovery:.5,recoil:.2,description:'Plant then dive through a slowing opening for 25% extra damage. Actual hits cost 20% recoil; the late cast is exposed.'};
 if(species==='Pidgeot'&&name==='Hurricane')return {windup:.75,stationaryWindup:true,cooldown:10.5,count:3,spread:.18,homing:1,speed:620,slow:2.8,knockback:1.2,recovery:.45,description:'Plant for three seeking storm lanes that slow pursuit and set up another sweep. Exposed late preparation.'};
 if(species==='Pidgeot'&&name==='Roost')return {windup:.45,stationaryWindup:true,heavyProtection:false,cooldown:18,recovery:1.2,description:'Optional vulnerable recovery after creating room with a bank or wind control.'};
 if(species==='Beedrill'&&name==='Pin Missile')return {cooldown:3.8,staminaCost:12,heavyProtection:false,pulses:3,pulseInterval:.11,speed:900,size:5,slow:1.8,description:'Three spaced needles check pursuit and prepare a close poison jab.'};
 if(species==='Beedrill'&&name==='Poison Jab')return {power:65,windup:.12,staminaCost:12,heavyProtection:false,cooldown:2.5,reach:120,dash:320,poison:4,slow:.6,knockback:.3,description:'A quick light stinger lunge. Actual poisonable contacts prepare a cross-cut or resonant fan.'};
 if(species==='Beedrill'&&name==='X-Scissor')return {windup:.56,stationaryWindup:true,cooldown:7.4,reach:145,dash:520,exploit:'poison',recovery:.5,knockback:1.2,stun:.22,interrupt:true,description:'Plant briefly then cross the stingers through a poisoned opening for 60% extra damage. Exposed late preparation and recovery.'};
 if(species==='Beedrill'&&name==='Bug Buzz')return {windup:.65,stationaryWindup:true,cooldown:9.2,count:3,spread:.17,speed:720,slow:1.6,exploit:'poison',recovery:.4,description:'A planted three-lane resonance fan punishes poisoned targets at range. The late cast is exposed.'};
 if(species==='Beedrill'&&name==='Roost')return {windup:.45,stationaryWindup:true,heavyProtection:false,cooldown:18,recovery:1.2,description:'Optional vulnerable recovery. Cut away and create room before landing.'};
 if(species==='Butterfree'&&name==='Air Slash')return {windup:.1,heavyProtection:false,staminaCost:12,cooldown:2.8,speed:750,slow:2.4,knockback:.5,description:'A light wind blade slows pursuit and prepares a resonant buzz.'};
 if(species==='Butterfree'&&name==='Confusion')return {cooldown:.85,power:45,heavyProtection:false,mark:undefined,slow:.6,description:'A quick psychic dart covers opponents that resist Bug. This dart does not build Focus.'};
 if(species==='Butterfree'&&name==='Bug Buzz')return {windup:.65,stationaryWindup:true,cooldown:7.8,power:75,pulses:2,pulseInterval:.16,count:3,spread:.13,homing:.5,exploit:'slow',recovery:.35,description:'Plant for two three-lane resonance waves. Slowed targets take 25% extra damage; the late cast is exposed.'};
 if(species==='Butterfree'&&name==='Roost')return {windup:.45,stationaryWindup:true,heavyProtection:false,cooldown:17,recovery:1.2,description:'Land to recover after vulnerable preparation. Flutter away and create room first.'};
 if(species==='Flareon'&&name==='Ember')return {cooldown:.9,speed:560,heavyProtection:false,description:'Quick burning pressure before closing for a bite.'};
 if(species==='Flareon'&&name==='Bite')return {windup:.14,staminaCost:12,heavyProtection:false,cooldown:2.8,reach:125,dash:280,slow:1.5,exploit:'burn',knockback:.45,description:'Lunge into a burning opening for 35% extra damage. The bite briefly slows pursuit.'};
 if(species==='Flareon'&&name==='Flamethrower')return {windup:.18,heavyProtection:false,staminaCost:18,cooldown:6.4,speed:600,pulses:3,pulseInterval:.18,life:.65,description:'Three short flame cones pressure the bite opening. Keep close enough for the flames to reach.'};
 if(species==='Flareon'&&name==='Fire Blast')return {windup:.72,stationaryWindup:true,cooldown:10.2,speed:650,exploit:'burn',recovery:.5,description:'Plant for a heavy fire fan against a burning target. The final preparation is exposed.'};
 if(species==='Flareon'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2,description:'Optional vulnerable recovery. Rebound away and create room before resting.'};
 if(species==='Jolteon'&&name==='Thunder Shock')return {cooldown:.7,speed:820,heavyProtection:false,description:'Quick Static pressure while circling. Land shocks before committing a discharge.'};
 if(species==='Jolteon'&&name==='Pin Missile')return {cooldown:4.4,pulses:3,pulseInterval:.12,speed:950,size:5,slow:1.8,knockback:.25,heavyProtection:false,description:'Three narrow Bug needles check pursuit and cover Electric immunity. Each needle needs a real contact.'};
 if(species==='Jolteon'&&name==='Electro Ball')return {power:65,windup:.22,heavyProtection:false,staminaCost:18,cooldown:6.2,speed:650,homing:1.8,exploit:'slow',description:'A tracking electric orb spends Static and exploits needle control. Its preparation is vulnerable.'};
 if(species==='Jolteon'&&name==='Thunderbolt')return {windup:.68,stationaryWindup:true,cooldown:9.4,speed:1250,recovery:.4,description:'Plant for a fast piercing discharge after earned Static or a needle opening. The late cast is exposed.'};
 if(species==='Jolteon'&&name==='Rest')return {windup:.4,stationaryWindup:true,heavyProtection:false,recovery:1.1,description:'Create room before a vulnerable recovery; Volt Cut cannot cancel the preparation.'};
 if(species==='Vaporeon'&&name==='Water Gun')return {cooldown:.8,speed:700,heavyProtection:false,description:'Quick water pressure while circling the ripple pool.'};
 if(species==='Vaporeon'&&name==='Water Pulse')return {windup:.18,heavyProtection:false,cooldown:5.8,pulses:2,pulseInterval:.24,homing:1.4,slow:2.8,knockback:.75,description:'Two tracking water orbs, spaced to catch pursuit and prepare a cannon opening.'};
 if(species==='Vaporeon'&&name==='Ice Beam')return {power:65,windup:.24,heavyProtection:false,staminaCost:14,cooldown:4.2,speed:950,pierce:true,visual:'beam',slow:1.3,knockback:.6,description:'A light, quickly prepared ice lance covers Water absorption and checks pursuit.'};
 if(species==='Vaporeon'&&name==='Hydro Pump')return {windup:.78,stationaryWindup:true,cooldown:10.8,speed:1100,backstep:240,exploit:'slow',recovery:.55,description:'Plant for a heavy water cannon that exploits slow, then recoil away. The late preparation is exposed.'};
 if(species==='Vaporeon'&&name==='Rest')return {windup:.45,stationaryWindup:true,heavyProtection:false,recovery:1.2,description:'Recover after a vulnerable preparation. Use the ripple escape to create room first.'};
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
