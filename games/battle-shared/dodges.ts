export interface SpeciesDodge {kind:'pincer-step'|'spark-juke'|'star-spin'|'egg-sway'|'drill-pivot'|'horn-check'|'stone-coil'|'specter-cut'|'gas-drift'|'shell-shunt'|'seal-spin'|'hoof-turn'|'pebble-tumble'|'belt-slip'|'pivot-hop'|'flicker-step'|'ramming-feint'|'shoulder-step'|'needle-feint'|'gale-bank'|'stinger-cut'|'flutter-loop'|'cinder-rebound'|'volt-cut'|'ripple-dive'|'tidal-turn'|'claw-feint'|'pollen-hop'|'tail-pivot'|'cliff-cut'|'frost-swoop'|'phase-shift'|'sky-bank'|'serpent-turn'|'blade-feint'|'glacial-glide'|'foxfire-feint'|'pursuit-swerve'|'hop'|'slither'|'zigzag'|'shell-skid'|'vine-vault'|'ember-step'|'double-bound'|'shadow-step'|'weave'|'belly-sway'|'mind-slip'|'wing-vault'|'shell-pivot'|'root-retreat';guardDx?:number;guardDy?:number;wardSpent?:boolean;origin?:{x:number;y:number};blinked?:boolean;secondDx?:number;secondDy?:number;secondLocked?:boolean;anchor?:{x:number;y:number};catches?:Set<number>;tetherClear?:boolean;trail?:number;elapsed:number;duration:number;distance:number;dx:number;dy:number}
const profiles={Wartortle:{kind:'tidal-turn',duration:.5,distance:110,cost:30,immunity:0,cooldown:1.25},Charmeleon:{kind:'claw-feint',duration:.34,distance:70,cost:26,immunity:0,cooldown:.9},Ivysaur:{kind:'pollen-hop',duration:.42,distance:80,cost:28,immunity:0,cooldown:1.3},Raichu:{kind:'tail-pivot',duration:.46,distance:100,cost:26,immunity:0,cooldown:1.05},Aerodactyl:{kind:'cliff-cut',duration:.48,distance:160,cost:32,immunity:0,cooldown:1.2},Articuno:{kind:'frost-swoop',duration:.82,distance:140,cost:38,immunity:0,cooldown:1.8},Mewtwo:{kind:'phase-shift',duration:.78,distance:180,cost:40,immunity:0,cooldown:2.2},Dragonite:{kind:'sky-bank',duration:.72,distance:155,cost:36,immunity:0,cooldown:1.5},Gyarados:{kind:'serpent-turn',duration:.64,distance:150,cost:34,immunity:0,cooldown:1.45},Scyther:{kind:'blade-feint',duration:.36,distance:130,cost:30,immunity:0,cooldown:1.05},Lapras:{kind:'glacial-glide',duration:.7,distance:135,cost:36,immunity:.08,cooldown:1.6},Ninetales:{kind:'foxfire-feint',duration:.5,distance:115,cost:34,immunity:0,cooldown:1.35},Arcanine:{kind:'pursuit-swerve',duration:.46,distance:160,cost:32,immunity:0,cooldown:1.1},Venusaur:{kind:'root-retreat',duration:.55,distance:60,cost:30,immunity:.12,cooldown:1.5},Blastoise:{kind:'shell-pivot',duration:.5,distance:70,cost:28,immunity:.1,cooldown:1.2},Charizard:{kind:'wing-vault',duration:.62,distance:170,cost:38,immunity:0,cooldown:1.6},Alakazam:{kind:'mind-slip',duration:.42,distance:110,cost:30,immunity:0,cooldown:1.25},Snorlax:{kind:'belly-sway',duration:.52,distance:55,cost:22,immunity:.08,cooldown:1.15},Machamp:{kind:'weave',duration:.34,distance:65,cost:24,immunity:0,cooldown:.8},Gengar:{kind:'shadow-step',duration:.42,distance:130,cost:36,immunity:0,cooldown:1.4},Eevee:{kind:'double-bound',duration:.44,distance:115,cost:34,immunity:.09,cooldown:1.15},Charmander:{kind:'ember-step',duration:.32,distance:110,cost:32,immunity:.16,cooldown:1.05},Bulbasaur:{kind:'vine-vault',duration:.46,distance:90,cost:30,immunity:.18,cooldown:1.2},Squirtle:{kind:'shell-skid',duration:.42,distance:85,cost:26,immunity:.12,cooldown:1.1},Pikachu:{kind:'zigzag',duration:.28,distance:125,cost:28,immunity:.18,cooldown:.72},Psyduck:{kind:'hop',duration:.34,distance:95,cost:24,immunity:.22,cooldown:.8},Seviper:{kind:'slither',duration:.48,distance:145,cost:30,immunity:.26,cooldown:1}} as const;
const pincerStep={kind:'pincer-step',duration:.48,distance:110,cost:28,immunity:0,cooldown:1.15} as const;
const sparkJuke={kind:'spark-juke',duration:.4,distance:135,cost:28,immunity:0,cooldown:1} as const;
const starSpin={kind:'star-spin',duration:.5,distance:130,cost:29,immunity:0,cooldown:1.2} as const;
const eggSway={kind:'egg-sway',duration:.62,distance:70,cost:24,immunity:0,cooldown:1.35} as const;
const drillPivot={kind:'drill-pivot',duration:.64,distance:95,cost:29,immunity:0,cooldown:1.5} as const;
const hornCheck={kind:'horn-check',duration:.58,distance:120,cost:30,immunity:0,cooldown:1.35} as const;
const stoneCoil={kind:'stone-coil',duration:.7,distance:125,cost:32,immunity:0,cooldown:1.6} as const;
const specterCut={kind:'specter-cut',duration:.48,distance:140,cost:30,immunity:0,cooldown:1.2} as const;
const gasDrift={kind:'gas-drift',duration:.6,distance:115,cost:27,immunity:0,cooldown:1.35} as const;
const rippleDive={kind:'ripple-dive',duration:.58,distance:135,cost:32,immunity:0,cooldown:1.4} as const;
const voltCut={kind:'volt-cut',duration:.32,distance:155,cost:28,immunity:0,cooldown:1} as const;
const cinderRebound={kind:'cinder-rebound',duration:.5,distance:85,cost:26,immunity:0,cooldown:1.2} as const;
const flutterLoop={kind:'flutter-loop',duration:.72,distance:100,cost:30,immunity:0,cooldown:1.6} as const;
const stingerCut={kind:'stinger-cut',duration:.38,distance:145,cost:28,immunity:0,cooldown:1.05} as const;
const galeBank={kind:'gale-bank',duration:.66,distance:165,cost:34,immunity:0,cooldown:1.45} as const;
const needleFeint={kind:'needle-feint',duration:.5,distance:140,cost:30,immunity:0,cooldown:1.3} as const;
const shoulderStep={kind:'shoulder-step',duration:.56,distance:40,cost:26,immunity:0,cooldown:1.4} as const;
const rammingFeint={kind:'ramming-feint',duration:.46,distance:175,cost:32,immunity:0,cooldown:1.25} as const;
const flickerStep={kind:'flicker-step',duration:.6,distance:155,cost:30,immunity:0,cooldown:1.65} as const;
const pivotHop={kind:'pivot-hop',duration:.4,distance:85,cost:24,immunity:0,cooldown:1} as const;
const beltSlip={kind:'belt-slip',duration:.62,distance:75,cost:26,immunity:0,cooldown:1.45} as const;
const pebbleTumble={kind:'pebble-tumble',duration:.52,distance:95,cost:22,immunity:0,cooldown:1.2} as const;
const hoofTurn={kind:'hoof-turn',duration:.58,distance:190,cost:32,immunity:0,cooldown:1.25} as const;
const sealSpin={kind:'seal-spin',duration:.64,distance:110,cost:28,immunity:0,cooldown:1.4} as const;
const shellShunt={kind:'shell-shunt',duration:.7,distance:90,cost:30,immunity:0,cooldown:1.7} as const;
export function dodgeProfile(name:string){return name==='Pinsir'?pincerStep:name==='Electabuzz'?sparkJuke:name==='Starmie'?starSpin:name==='Chansey'?eggSway:name==='Rhydon'?drillPivot:name==='Rhyhorn'?hornCheck:name==='Onix'?stoneCoil:name==='Haunter'?specterCut:name==='Gastly'?gasDrift:name==='Cloyster'?shellShunt:name==='Dewgong'?sealSpin:name==='Rapidash'?hoofTurn:name==='Geodude'?pebbleTumble:name==='Machoke'?beltSlip:name==='Machop'?pivotHop:name==='Abra'?flickerStep:name==='Nidoking'?rammingFeint:name==='Nidoqueen'?shoulderStep:name==='Fearow'?needleFeint:name==='Pidgeot'?galeBank:name==='Beedrill'?stingerCut:name==='Butterfree'?flutterLoop:name==='Flareon'?cinderRebound:name==='Jolteon'?voltCut:name==='Vaporeon'?rippleDive:profiles[name as keyof typeof profiles];}
export function beginSpeciesDodge(name:string,dx:number,dy:number):SpeciesDodge|null{
 const profile=dodgeProfile(name);if(!profile)return null;const length=Math.hypot(dx,dy)||1;
 const motion:SpeciesDodge={kind:profile.kind,elapsed:0,duration:profile.duration,distance:profile.distance,dx:dx/length,dy:dy/length};if(profile.kind==='tidal-turn'){motion.secondDx=-dy/length;motion.secondDy=dx/length;}return motion;
}
function offset(dodge:SpeciesDodge,t:number){
 if(dodge.kind==='pincer-step'){const a=Math.min(1,Math.max(0,t/.12)),b=Math.min(1,Math.max(0,(t-.12)/.2)),first=a*a*(3-2*a),second=b*b*(3-2*b),forward=-20*first+130*second,side=-40*first+70*second;return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='spark-juke'){const a=Math.min(1,Math.max(0,t/.1)),b=Math.min(1,Math.max(0,(t-.1)/.2)),first=a*a*(3-2*a),second=b*b*(3-2*b),forward=dodge.distance*second,side=50*first-80*second;return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='star-spin'){const u=Math.min(1,Math.max(0,t/.34)),forward=dodge.distance*u*u*(3-2*u),side=45*Math.sin(Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='egg-sway'){const u=Math.min(1,Math.max(0,t/.4)),step=u*u*(3-2*u),forward=-25*step,side=dodge.distance*step;return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='drill-pivot'){const u=Math.min(1,Math.max(0,t/.4)),step=u*u*(3-2*u),forward=dodge.distance*step,side=-65*Math.sin(Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='horn-check'){const a=Math.min(1,Math.max(0,t/.14)),b=Math.min(1,Math.max(0,(t-.14)/.26)),first=a*a*(3-2*a),second=b*b*(3-2*b),forward=-25*first+145*second,side=45*first-20*second;return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='stone-coil'){const u=Math.min(1,Math.max(0,t/.5)),forward=dodge.distance*u*u*(3-2*u),side=70*Math.sin(2*Math.PI*u)*Math.sin(Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='specter-cut'){const a=Math.min(1,Math.max(0,t/.12)),b=Math.min(1,Math.max(0,(t-.12)/.2)),first=a*a*(3-2*a),second=b*b*(3-2*b),forward=dodge.distance*second,side=60*first-35*second;return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='gas-drift'){const u=Math.min(1,Math.max(0,t/.42)),forward=dodge.distance*u*u*(3-2*u),side=55*Math.sin(Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='shell-shunt'){const u=Math.min(1,Math.max(0,t/.3)),step=u*u*(3-2*u),forward=-30*step,side=dodge.distance*step;return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='seal-spin'){const u=Math.min(1,Math.max(0,t/.1)),v=Math.min(1,Math.max(0,(t-.1)/.36)),check=u*u*(3-2*u),slide=v*v*(3-2*v),forward=(-20*check+130*slide)*dodge.distance/110,side=60*Math.sin(Math.PI*v);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='hoof-turn'){const u=Math.min(1,Math.max(0,t/.42)),forward=dodge.distance*u*u*(3-2*u),side=55*Math.sin(Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='pebble-tumble'){const u=Math.min(1,Math.max(0,t/.36)),forward=dodge.distance*u*u*(3-2*u),side=22*Math.sin(Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='belt-slip'){const u=Math.min(1,Math.max(0,t/.24)),step=u*u*(3-2*u),forward=-25*step,side=dodge.distance*step;return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='pivot-hop'){const u=Math.min(1,Math.max(0,t/.12)),v=Math.min(1,Math.max(0,(t-.12)/.16)),out=u*u*(3-2*u),inward=v*v*(3-2*v),forward=(30*out+55*inward)*dodge.distance/85,side=-50*out+20*inward;return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='ramming-feint'){const u=Math.min(1,Math.max(0,t/.1)),v=Math.min(1,Math.max(0,(t-.1)/.24)),load=u*u*(3-2*u),drive=v*v*(3-2*v),forward=(-20*load+195*drive)*dodge.distance/175,side=-24*load+60*drive;return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='shoulder-step'){const u=Math.min(1,Math.max(0,t/.3)),step=u*u*(3-2*u),forward=dodge.distance*step,side=65*step;return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='needle-feint'){const u=Math.min(1,Math.max(0,t/.28)),v=Math.min(1,Math.max(0,(t-.28)/.12)),out=u*u*(3-2*u),back=v*v*(3-2*v),forward=(185*out-45*back)*dodge.distance/140,side=-42*Math.sin(Math.PI*u)+28*back;return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='gale-bank'){const u=Math.min(1,Math.max(0,t/.5)),forward=dodge.distance*(1-Math.cos(Math.PI*u/2)),side=90*Math.sin(Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='stinger-cut'){const a=Math.min(1,Math.max(0,t/.08)),b=Math.min(1,Math.max(0,(t-.08)/.22)),check=a*a*(3-2*a),thrust=b*b*(3-2*b),forward=dodge.distance*thrust,side=48*check-64*thrust;return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='flutter-loop'){const u=Math.min(1,Math.max(0,t/.56)),forward=dodge.distance*u*u*(3-2*u),side=65*Math.sin(2*Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='cinder-rebound'){const a=Math.min(1,Math.max(0,t/.12)),b=Math.min(1,Math.max(0,(t-.12)/.26)),check=a*a*(3-2*a),push=b*b*(3-2*b),forward=(-25*check+110*push)*dodge.distance/85,side=30*(check-push);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='volt-cut'){const a=Math.min(1,Math.max(0,t/.08)),b=Math.min(1,Math.max(0,(t-.08)/.14)),side=40*a*a*(3-2*a),forward=dodge.distance*b*b*(3-2*b);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='ripple-dive'){const u=Math.min(1,Math.max(0,t/dodge.duration)),forward=dodge.distance*(1-(1-u)**3),side=46*Math.sin(2*Math.PI*u)*Math.sin(Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='tidal-turn'){const a=Math.min(1,Math.max(0,t/.18)),b=Math.min(1,Math.max(0,(t-.18)/.32)),first=45*a*a*(3-2*a),second=65*b*b*(3-2*b);return {x:(dodge.dx*first+(dodge.secondDx??-dodge.dy)*second)*dodge.distance/110,y:(dodge.dy*first+(dodge.secondDy??dodge.dx)*second)*dodge.distance/110};}
 if(dodge.kind==='claw-feint'){const u=Math.min(1,Math.max(0,t/dodge.duration)),forward=dodge.distance*(1-(1-u)**2),side=42*Math.sin(Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='pollen-hop'){const u=Math.min(1,Math.max(0,t/dodge.duration)),forward=dodge.distance*(1-(1-u)**3),side=32*Math.sin(Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='tail-pivot'){const u=Math.min(1,Math.max(0,t/dodge.duration)),forward=dodge.distance*(u*u*(3-2*u)),side=48*Math.sin(Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='cliff-cut'){const u=Math.min(1,Math.max(0,t/dodge.duration)),forward=dodge.distance*(1-(1-u)**2),side=-38*Math.sin(2*Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='frost-swoop'){const u=Math.min(1,Math.max(0,t/dodge.duration)),forward=dodge.distance*Math.sin(Math.PI*u/2),side=70*Math.sin(Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='sky-bank'){const u=Math.min(1,Math.max(0,t/dodge.duration)),forward=dodge.distance*(u*u*(3-2*u)),side=62*Math.sin(Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='serpent-turn'){const u=Math.min(1,Math.max(0,t/dodge.duration)),forward=dodge.distance*(u-Math.sin(2*Math.PI*u)/(2*Math.PI)),side=54*Math.sin(2*Math.PI*u);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(dodge.kind==='blade-feint'){const first=Math.min(1,t/.12),second=Math.min(1,Math.max(0,(t-.12)/.24)),forward=25*first+105*second,side=52*(first-second);return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};}
 if(Number.isFinite(dodgeBlinkTime(dodge)))return {x:t<dodgeBlinkTime(dodge)?0:dodge.dx*dodge.distance,y:t<dodgeBlinkTime(dodge)?0:dodge.dy*dodge.distance};
 if(dodge.kind==='double-bound'){
  const first=1-(1-Math.min(1,Math.max(0,t/.14)))**2,second=1-(1-Math.min(1,Math.max(0,(t-.22)/.16)))**2;
  return {x:dodge.distance*(dodge.dx*first*50+(dodge.secondDx??dodge.dx)*second*65)/115,y:dodge.distance*(dodge.dy*first*50+(dodge.secondDy??dodge.dy)*second*65)/115};
 }
 const u=Math.min(1,Math.max(0,t/dodge.duration));
 if(dodge.kind==='root-retreat'){const forward=dodge.distance*(1-(1-Math.min(1,t/.22))**3);return {x:dodge.dx*forward,y:dodge.dy*forward};}
 const forward=dodge.distance*(dodge.kind==='weave'?u*u*(3-2*u):dodge.kind==='ember-step'?1-(1-u)**2:['hop','shell-skid'].includes(dodge.kind)?1-(1-u)**3:dodge.kind==='vine-vault'?Math.sin(Math.PI*u/2):dodge.kind==='zigzag'?u:u-Math.sin(2*Math.PI*u)/(2*Math.PI));
 const side=dodge.kind==='foxfire-feint'?55*Math.sin(Math.PI*u):dodge.kind==='pursuit-swerve'?42*Math.sin(Math.PI*u)**2:dodge.kind==='weave'?-18*Math.sin(2*Math.PI*u):dodge.kind==='vine-vault'?dodge.distance*.4*Math.sin(Math.PI*u):dodge.kind==='slither'?28*Math.sin(2*Math.PI*u):dodge.kind==='zigzag'?u<.3?24*u/.3:u<.7?24-48*(u-.3)/.4:-24+24*(u-.7)/.3:0;
 return {x:dodge.dx*forward-dodge.dy*side,y:dodge.dy*forward+dodge.dx*side};
}
/** Analytic displacement keeps the curved path independent of the simulation frame rate. */
export function stepSpeciesDodge(dodge:SpeciesDodge,dt:number){const before=offset(dodge,dodge.elapsed);dodge.elapsed=Math.min(dodge.duration,dodge.elapsed+dt);const after=offset(dodge,dodge.elapsed);return {x:after.x-before.x,y:after.y-before.y,done:dodge.elapsed>=dodge.duration};}
export function dodgeProtection(dodge:SpeciesDodge,elapsed=dodge.elapsed){
 if(dodge.kind==='pincer-step')return elapsed>=.1&&elapsed<.21?.21-elapsed:0;
 if(dodge.kind==='spark-juke')return elapsed>=.07&&elapsed<.18?.18-elapsed:0;
 if(dodge.kind==='star-spin')return elapsed>=.08&&elapsed<.2?.2-elapsed:0;
 if(dodge.kind==='egg-sway')return elapsed>=.12&&elapsed<.22?.22-elapsed:0;
 if(dodge.kind==='drill-pivot')return elapsed>=.12&&elapsed<.23?.23-elapsed:0;
 if(dodge.kind==='horn-check')return elapsed>=.14&&elapsed<.25?.25-elapsed:0;
 if(dodge.kind==='stone-coil')return elapsed>=.12&&elapsed<.25?.25-elapsed:0;
 if(dodge.kind==='specter-cut')return elapsed>=.08&&elapsed<.19?.19-elapsed:0;
 if(dodge.kind==='gas-drift')return elapsed>=.1&&elapsed<.22?.22-elapsed:0;
 if(dodge.kind==='seal-spin')return elapsed>=.12&&elapsed<.26?.26-elapsed:0;
 if(dodge.kind==='hoof-turn')return elapsed>=.08&&elapsed<.2?.2-elapsed:0;
 if(dodge.kind==='pebble-tumble')return elapsed>=.1&&elapsed<.22?.22-elapsed:0;
 if(dodge.kind==='pivot-hop')return elapsed>=.04&&elapsed<.14?.14-elapsed:0;
 if(dodge.kind==='flicker-step')return elapsed>=.1&&elapsed<.22?.22-elapsed:0;
 if(dodge.kind==='ramming-feint')return elapsed>=.1&&elapsed<.24?.24-elapsed:0;
 if(dodge.kind==='needle-feint')return elapsed>=.06&&elapsed<.18?.18-elapsed:0;
 if(dodge.kind==='stinger-cut')return elapsed>=.07&&elapsed<.17?.17-elapsed:0;
 if(dodge.kind==='cinder-rebound')return elapsed>=.12&&elapsed<.27?.27-elapsed:0;
 if(dodge.kind==='volt-cut')return elapsed>=.06&&elapsed<.16?.16-elapsed:0;
 if(dodge.kind==='ripple-dive')return elapsed>=.1&&elapsed<.28?.28-elapsed:0;
 if(dodge.kind==='tidal-turn')return elapsed>=.05&&elapsed<.24?.24-elapsed:0;
 if(dodge.kind==='claw-feint')return elapsed>=.05&&elapsed<.16?.16-elapsed:0;
 if(dodge.kind==='pollen-hop')return elapsed>=.06&&elapsed<.2?.2-elapsed:0;
 if(dodge.kind==='tail-pivot')return elapsed>=.08&&elapsed<.2?.2-elapsed:0;
 if(dodge.kind==='cliff-cut')return elapsed>=.04&&elapsed<.14?.14-elapsed:0;
 if(dodge.kind==='phase-shift')return elapsed>=.14&&elapsed<.32?.32-elapsed:0;
 if(dodge.kind==='sky-bank')return elapsed>=.08&&elapsed<.22?.22-elapsed:0;
 if(dodge.kind==='serpent-turn')return elapsed>=.1&&elapsed<.28?.28-elapsed:0;
 if(dodge.kind==='blade-feint')return elapsed>=.04&&elapsed<.18?.18-elapsed:0;
 if(dodge.kind==='foxfire-feint')return elapsed>=.08&&elapsed<.25?.25-elapsed:0;
 if(dodge.kind==='pursuit-swerve')return elapsed>=.06&&elapsed<.23?.23-elapsed:0;
 if(dodge.kind==='wing-vault')return elapsed>=.06&&elapsed<.18?.18-elapsed:0;
 if(dodge.kind==='weave')return elapsed>=.05&&elapsed<.21?.21-elapsed:0;
 if(dodge.kind==='shadow-step')return elapsed>=.08&&elapsed<.25?.25-elapsed:0;
 if(dodge.kind!=='double-bound')return 0;
 return elapsed<.09?.09-elapsed:elapsed>=.22&&elapsed<.31?.31-elapsed:0;
}
export function shadowStepHidden(dodge?:Pick<SpeciesDodge,'kind'|'elapsed'>|null){return dodge?.kind==='flicker-step'?dodge.elapsed>=.1&&dodge.elapsed<.2:dodge?.kind==='phase-shift'?dodge.elapsed>=.14&&dodge.elapsed<.29:dodge?.kind==='shadow-step'&&dodge.elapsed>=.08&&dodge.elapsed<.22;}

export function mindSlipWard(dodge?:SpeciesDodge|null){return dodge?.kind==='mind-slip'&&!dodge.wardSpent&&dodge.elapsed>=.08&&dodge.elapsed<.28;}

/** Body elevation is shared by visible flight and projectile/ground-contact rules. */
export function dodgeLift(dodge?:Pick<SpeciesDodge,'kind'|'elapsed'|'duration'>|null,height=40,elapsed=dodge?.elapsed||0){
 if(dodge?.kind==='gale-bank')return elapsed>0&&elapsed<.5?height*.8*Math.sin(Math.PI*elapsed/.5):0;
 if(dodge?.kind==='flutter-loop')return elapsed>0&&elapsed<.56?height*.65*Math.sin(Math.PI*elapsed/.56):0;
 if(dodge?.kind==='cliff-cut')return elapsed>0&&elapsed<dodge.duration*.7?height*.55*Math.sin(Math.PI*elapsed/(dodge.duration*.7)):0;
 if(!dodge||!['wing-vault','sky-bank','frost-swoop'].includes(dodge.kind)||elapsed<=0||elapsed>=dodge.duration)return 0;
 const arc=Math.sin(Math.PI*elapsed/dodge.duration);return height*(dodge.kind==='frost-swoop'?.95*arc:dodge.kind==='sky-bank'?.7*arc**.7:.8*arc);
}

export const PIVOT_GUARD_COS=.35;
export function pivotReady(dodge?:SpeciesDodge|null){return dodge?.kind==='shell-pivot'&&dodge.elapsed>=.14&&dodge.elapsed<.42;}
/** The shell faces a committed threat; flank, field and blast handling belongs to the hit caller. */
export function pivotGuard(dodge:SpeciesDodge|null|undefined,incoming:{dx:number;dy:number}){
 if(!dodge||!pivotReady(dodge))return false;
 const length=Math.hypot(incoming.dx,incoming.dy);if(!length)return false;
 return (-incoming.dx*(dodge.guardDx??0)-incoming.dy*(dodge.guardDy??0))/length>PIVOT_GUARD_COS;
}

export function rootPlanted(dodge?:SpeciesDodge|null){return dodge?.kind==='root-retreat'&&dodge.elapsed>=.22&&dodge.elapsed<.46;}
export function shoulderBraced(dodge?:SpeciesDodge|null){return dodge?.kind==='shoulder-step'&&dodge.elapsed>=.18&&dodge.elapsed<.48;}

/** Discrete teleport commitment; callers revalidate the destination at this instant. */
export function dodgeBlinkTime(dodge:Pick<SpeciesDodge,'kind'>){return dodge.kind==='flicker-step'?.14:dodge.kind==='phase-shift'?.24:dodge.kind==='shadow-step'?.16:Infinity;}

/** A manual direction can redirect the second segment once at its commitment boundary. */
export function dodgeRedirectTime(dodge:Pick<SpeciesDodge,'kind'>){return dodge.kind==='tidal-turn'?.18:dodge.kind==='double-bound'?.22:Infinity;}
