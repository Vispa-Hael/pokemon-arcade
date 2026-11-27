interface Move {name:string;detonate?:string;interrupt?:boolean;windup?:number;speed?:number;reach?:number;dash?:number}
export function rhydonMoveScore(score:number,move:Move,o:{distance:number;radius:number;slow:number;normalMultiplier:number;groundMultiplier:number;bugMultiplier:number;airborne:boolean;enemyInv:number;enemyWindup:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.distance>o.radius+330&&o.enemyWindup<=0?score+50:-1;
 if(move.name==='Horn Attack'&&o.normalMultiplier===0||move.name==='Earthquake'&&(o.groundMultiplier===0||o.airborne)||move.name==='Megahorn'&&o.bugMultiplier===0)return -1;
 const close=['Horn Attack','Earthquake','Megahorn'].includes(move.name),arrival=(move.windup||0)+(close?0:o.distance/(move.speed||600));if(o.enemyInv>arrival+.03||close&&o.distance>(move.reach||140)+o.radius+10)return -1;
 if(move.name==='Horn Attack')return score+(o.slow<2?150:15);
 if(['Earthquake','Megahorn'].includes(move.name))return score+(o.slow>arrival?180:15);
 return score+25;
}
export function rhyhornMoveScore(score:number,move:Move,o:{distance:number;radius:number;slow:number;normalMultiplier:number;groundMultiplier:number;airborne:boolean;enemyInv:number;enemyWindup:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.distance>o.radius+330&&o.enemyWindup<=0?score+50:-1;
 const close=['Earthquake','Horn Attack'].includes(move.name),arrival=(move.windup||0)+(close?0:o.distance/(move.speed||600));if(o.enemyInv>arrival+.03||close&&o.distance>(move.reach||135)+o.radius+10)return -1;
 if(move.name==='Horn Attack'&&o.normalMultiplier===0||['Earthquake','Mud Shot'].includes(move.name)&&o.groundMultiplier===0||move.name==='Earthquake'&&o.airborne)return -1;
 if(close)return score+(o.slow>arrival?180:15);
 if(move.name==='Mud Shot')return score+(o.slow<1.5?120:5);
 return score+(o.groundMultiplier===0?160:35);
}
export function onixMoveScore(score:number,move:Move,o:{distance:number;radius:number;slow:number;normalMultiplier:number;groundMultiplier:number;airborne:boolean;enemyInv:number;enemyWindup:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.distance>o.radius+330&&o.enemyWindup<=0?score+50:-1;
 const close=['Earthquake','Double-Edge'].includes(move.name),arrival=(move.windup||0)+(close?0:o.distance/(move.speed||600));if(o.enemyInv>arrival+.03||close&&o.distance>(move.reach||160)+o.radius+10)return -1;
 if(move.name==='Double-Edge'&&o.normalMultiplier===0||move.name==='Earthquake'&&(o.groundMultiplier===0||o.airborne))return -1;
 if(close)return score+(o.slow>arrival?180:15);
 if(move.name==='Rock Throw')return score+(o.slow<1.5?120:5);
 return score+35;
}
export function haunterMoveScore(score:number,move:Move,o:{distance:number;radius:number;slow:number;ghostMultiplier:number;poisonMultiplier:number;setupWait:number;enemyInv:number;enemyWindup:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.distance>o.radius+330&&o.enemyWindup<=0?score+50:-1;
 if(move.name==='Sludge Bomb'&&o.poisonMultiplier===0||['Night Shade','Shadow Punch','Shadow Ball'].includes(move.name)&&o.ghostMultiplier===0)return -1;
 const melee=move.name==='Shadow Punch',arrival=(move.windup||0)+(melee?0:o.distance/(move.speed||600));if(o.enemyInv>arrival+.03||melee&&o.distance>(move.reach||135)+o.radius+10)return -1;
 if(move.name==='Night Shade')return score+(o.slow<1.5?140:5);
 if(move.name==='Shadow Punch'||move.name==='Shadow Ball')return o.slow>arrival?score+180:o.setupWait<=1?-1:score+15;
 return score+(o.ghostMultiplier===0?180:15);
}
export function gastlyMoveScore(score:number,move:Move,o:{distance:number;radius:number;poison:number;poisonable:boolean;ghostMultiplier:number;poisonMultiplier:number;setupWait:number;enemyInv:number;enemyWindup:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.distance>o.radius+330&&o.enemyWindup<=0?score+50:-1;
 if(['Night Shade','Shadow Ball'].includes(move.name)&&o.ghostMultiplier===0||move.name==='Sludge Bomb'&&o.poisonMultiplier===0)return -1;
 const arrival=(move.windup||0)+o.distance/(move.speed||600);if(o.enemyInv>arrival+.03)return -1;
 if(move.name==='Sludge Bomb')return score+(o.poisonable&&o.poison<2?140:o.ghostMultiplier===0?180:10);
 if(move.name==='Shadow Ball')return o.poison>arrival?score+180:o.poisonable&&o.setupWait<=1?-1:score+20;
 return score+15;
}
export function cloysterMoveScore(score:number,move:Move,o:{distance:number;radius:number;slow:number;spearWait:number;normalMultiplier:number;waterImmune:boolean;enemyInv:number;enemyWindup:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.distance>o.radius+330&&o.enemyWindup<=0?score+50:-1;
 if(move.name==='Spike Cannon'&&o.normalMultiplier===0||o.waterImmune&&['Hydro Pump','Water Pulse','Water Gun'].includes(move.name))return -1;
 const arrival=(move.windup||0)+o.distance/(move.speed||600);if(o.enemyInv>arrival+.03)return -1;
 if(move.name==='Icicle Spear')return score+(o.slow<1.5?120:20);
 if(['Spike Cannon','Hydro Pump'].includes(move.name))return o.slow>arrival?score+140:o.spearWait<=1?-1:score+10;
 return score+10;
}
export function dewgongMoveScore(score:number,move:Move,o:{distance:number;radius:number;weakFor:number;slow:number;auroraWait:number;waterImmune:boolean;enemyInv:number;enemyWindup:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.distance>o.radius+330&&o.enemyWindup<=0?score+50:-1;
 if(o.waterImmune&&['Water Pulse','Water Gun','Hydro Pump'].includes(move.name))return -1;
 const arrival=(move.windup||0)+o.distance/(move.speed||600);if(o.enemyInv>arrival+.03)return -1;
 if(move.name==='Aurora Beam')return score+(o.weakFor<1.5?130:10);
 if(move.name==='Ice Beam')return o.weakFor>arrival?score+180:o.auroraWait<=1?-1:score+15;
 if(move.name==='Water Pulse')return score+(o.slow<1.6?65:5);
 return score+10;
}
export function rapidashMoveScore(score:number,move:Move,o:{distance:number;radius:number;haste:number;burn:number;fireImmune:boolean;normalMultiplier:number;chargeWait:number;exiting:boolean;enemyInv:number;enemyWindup:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.distance>o.radius+330&&o.enemyWindup<=0?score+50:-1;
 if(o.fireImmune&&['Ember','Flame Charge','Fire Blast','Flamethrower'].includes(move.name))return -1;
 const melee=['Flame Charge','Stomp'].includes(move.name),arrival=(move.windup||0)+(melee?0:o.distance/(move.speed||600));if(o.enemyInv>arrival+.03||melee&&(o.exiting||o.distance>(move.reach||140)+o.radius+10))return -1;
 if(move.name==='Flame Charge')return score+(o.haste<=0?130:20);
 if(move.name==='Stomp')return o.normalMultiplier===0?-1:score+(o.fireImmune?180:o.haste>0?80:30);
 if(move.name==='Fire Blast')return o.haste>arrival?score+180:o.chargeWait<=1?-1:score+(o.burn>0?60:10);
 if(move.name==='Ember')return score+(o.burn<=0?55:5);
 return score;
}
/** Geodude creates a barrier before committing its Rock Head body charge. */
export function geodudeMoveScore(score:number,move:Move,o:{distance:number;radius:number;guard:number;slow:number;shieldWait:number;normalMultiplier:number;enemyInv:number}){
 if(score<=0)return score;
 if(move.name==='Iron Defense')return o.guard>0?-1:score+100;
 const melee=['Tackle','Double-Edge'].includes(move.name),arrival=(move.windup||0)+(melee?0:o.distance/(move.speed||600));if(o.enemyInv>arrival+.03||melee&&(o.normalMultiplier===0||o.distance>(move.reach||120)+o.radius+10))return -1;
 if(move.name==='Double-Edge')return o.guard>arrival?score+150:o.shieldWait<=1?-1:score+15;
 if(move.name==='Tackle')return score+(o.slow<1.2?70:5);
 return score+10;
}
/** Machoke earns a real grip before committing its recoil grapple. */
export function machokeMoveScore(score:number,move:Move,o:{distance:number;radius:number;grip:boolean;slow:number;setupWait:number;healthRatio:number;fightingMultiplier:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.enemyWindup<=0&&(o.distance>o.radius+330||o.enemyRecovery>1.7||o.enemyStun>1.7)?score+45:-1;
 if(['Karate Chop','Brick Break','Submission','Cross Chop'].includes(move.name)&&o.fightingMultiplier===0)return -1;
 const melee=['Karate Chop','Brick Break','Submission','Cross Chop'].includes(move.name),arrival=(move.windup||0)+(melee?0:o.distance/(move.speed||600));if(o.enemyInv>arrival+.03||melee&&o.distance>(move.reach||130)+o.radius+10)return -1;
 if(move.name==='Karate Chop')return score+(o.slow<1?70:5);
 if(move.name==='Brick Break')return score+(o.grip?-20:140);
 if(move.name==='Submission')return o.healthRatio<.25?-1:o.grip?score+200:o.setupWait<=1?-1:score+10;
 if(move.name==='Rock Slide')return score+(o.fightingMultiplier===0?160:o.slow>arrival||o.enemyRecovery>arrival?60:15);
 return score;
}
export function abraMoveScore(score:number,move:Move,o:{distance:number;radius:number;stacks:number;guard:number;setupWait:number;psychicMultiplier:number;ghostMultiplier:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Reflect')return o.guard>0?-1:score+45;
 if(['Confusion','Psychic'].includes(move.name)&&o.psychicMultiplier===0||move.name==='Shadow Ball'&&o.ghostMultiplier===0)return -1;
 const arrival=(move.windup||0)+o.distance/(move.speed||600);if(o.enemyInv>arrival+.03)return -1;
 if(move.name==='Confusion')return score+(o.stacks<2?65:-15);
 if(move.name==='Shadow Ball')return score+(o.psychicMultiplier===0?180:25);
 if(move.name==='Psychic')return o.stacks>=2?score+130:o.enemyRecovery>arrival||o.enemyWindup>arrival||o.enemyStun>arrival?score+70:o.setupWait<=1?-1:score+15;
 return score;
}
export function nidokingMoveScore(score:number,move:Move,o:{distance:number;radius:number;poison:number;slow:number;poisonable:boolean;poisonMultiplier:number;normalMultiplier:number;groundMultiplier:number;airborne:boolean;setupWait:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.enemyWindup<=0&&(o.distance>o.radius+330||o.enemyRecovery>1.7||o.enemyStun>1.7)?score+45:-1;
 if(['Poison Sting','Poison Jab','Sludge Bomb'].includes(move.name)&&o.poisonMultiplier===0)return -1;
 if(move.name==='Horn Attack'&&o.normalMultiplier===0)return -1;
 const close=['Horn Attack','Poison Jab','Earthquake','Megahorn'].includes(move.name),arrival=(move.windup||0)+(close?0:o.distance/(move.speed||600));if(o.enemyInv>arrival+.03)return -1;
 if(close&&o.distance>(move.reach||140)+o.radius+10)return -1;
 if(move.name==='Earthquake')return o.groundMultiplier===0||o.airborne?-1:score+(o.slow>arrival?120:o.enemyRecovery>arrival||o.enemyWindup>arrival||o.enemyStun>arrival?80:10);
 if(move.name==='Megahorn'){if(o.poisonable&&o.poison<=arrival&&o.setupWait<=1)return -1;return score+(o.poison>arrival?130:!o.poisonable?90:20);}
 if(move.name==='Horn Attack')return score+(o.slow<1?95:20);
 if(['Poison Sting','Poison Jab'].includes(move.name))return score+(o.poisonable&&o.poison<=0?80:10);
 return score;
}
export function nidoqueenMoveScore(score:number,move:Move,o:{distance:number;radius:number;poison:number;poisonable:boolean;poisonMultiplier:number;groundMultiplier:number;airborne:boolean;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.enemyWindup<=0&&(o.distance>o.radius+330||o.enemyRecovery>1.7||o.enemyStun>1.7)?score+45:-1;
 if(['Poison Sting','Poison Jab','Sludge Bomb'].includes(move.name)&&o.poisonMultiplier===0)return -1;
 const close=['Poison Jab','Earthquake'].includes(move.name),arrival=(move.windup||0)+(close?0:o.distance/(move.speed||600));if(o.enemyInv>arrival+.03)return -1;
 if(close&&o.distance>(move.reach||120)+o.radius+10)return -1;
 if(move.name==='Earthquake')return o.groundMultiplier===0||o.airborne?-1:score+(o.poison>arrival?120:!o.poisonable||o.enemyRecovery>arrival||o.enemyWindup>arrival||o.enemyStun>arrival?80:15);
 if(move.name==='Poison Jab')return score+(o.poisonable&&o.poison<1.5?100:20);
 if(move.name==='Poison Sting')return score+(o.poisonable&&o.poison<=0?65:10);
 if(move.name==='Sludge Bomb')return score+(o.groundMultiplier===0?100:o.poisonable&&o.poison<1?65:25);
 return score;
}
export function fearowMoveScore(score:number,move:Move,o:{distance:number;radius:number;slow:number;normalMultiplier:number;setupWait:number;exiting:boolean;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Roost')return o.enemyWindup<=0&&(o.distance>o.radius+330||o.enemyRecovery>1.7||o.enemyStun>1.7)?score+45:-1;
 if(['Swift','Hyper Beam','Double-Edge'].includes(move.name)&&o.normalMultiplier===0)return -1;
 const melee=['Aerial Ace','Drill Peck','Double-Edge'].includes(move.name),arrival=(move.windup||0)+(melee?0:o.distance/(move.speed||600));if(o.enemyInv>arrival+.03)return -1;
 if(melee&&(o.exiting||o.distance>(move.reach||140)+o.radius+10))return -1;
 if(move.name==='Aerial Ace')return score+(o.slow<1.3?100:20);
 if(move.name==='Drill Peck'){if(o.slow>arrival||o.enemyRecovery>arrival||o.enemyWindup>arrival||o.enemyStun>arrival)return score+120;return o.setupWait<=1?-1:score+15;}
 if(move.name==='Hyper Beam')return score+(o.slow>arrival||o.enemyRecovery>arrival||o.enemyWindup>arrival||o.enemyStun>arrival?100:o.distance>280?25:-20);
 if(move.name==='Swift')return score+(o.exiting?50:10);
 return score;
}
export function pidgeotMoveScore(score:number,move:Move,o:{distance:number;radius:number;slow:number;healthRatio:number;normalMultiplier:number;flyingMultiplier:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Roost')return o.enemyWindup<=0&&(o.distance>o.radius+330||o.enemyRecovery>1.7||o.enemyStun>1.7)?score+45:-1;
 if(move.name==='Double-Edge'&&o.healthRatio<.25)return -1;
 const melee=['Wing Attack','Double-Edge','Tackle'].includes(move.name),arrival=(move.windup||0)+(melee?0:o.distance/(move.speed||600));if(o.enemyInv>arrival+.03)return -1;
 if(melee&&o.distance>(move.reach||145)+o.radius+10)return -1;
 if(['Double-Edge','Tackle','Swift'].includes(move.name)&&o.normalMultiplier===0)return -1;
 if(move.name==='Gust')return score+(o.slow<1.4?70:-15);
 if(move.name==='Wing Attack')return score+(o.normalMultiplier===0?140:o.slow>arrival?90:25);
 if(move.name==='Double-Edge')return score+(o.slow>arrival||o.enemyRecovery>arrival||o.enemyWindup>arrival||o.enemyStun>arrival?110:0);
 if(move.name==='Hurricane')return score+(o.normalMultiplier===0?120:o.distance>280?65:25)+Math.min(2,o.flyingMultiplier)*10;
 return score;
}
export function beedrillMoveScore(score:number,move:Move,o:{distance:number;radius:number;poison:number;poisonable:boolean;poisonMultiplier:number;setupWait:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Roost')return o.enemyWindup<=0&&(o.distance>o.radius+330||o.enemyRecovery>1.7||o.enemyStun>1.7)?score+45:-1;
 const melee=['Poison Jab','X-Scissor','Fury Cutter'].includes(move.name),arrival=(move.windup||0)+(melee?0:o.distance/(move.speed||600));if(o.enemyInv>arrival+.03)return -1;
 if(melee&&o.distance>(move.reach||120)+o.radius+10)return -1;
 if(move.name==='Poison Jab')return o.poisonMultiplier===0?-1:score+(o.poisonable&&o.poison<=0?100:o.poisonable?0:15);
 if(move.name==='Pin Missile')return score+35;
 if(['X-Scissor','Bug Buzz'].includes(move.name)){if(o.poisonable&&o.poison<=arrival&&o.setupWait<=1)return -1;return score+(o.poison>arrival?120:!o.poisonable||o.enemyRecovery>arrival||o.enemyWindup>arrival||o.enemyStun>arrival?75:10);}
 return score;
}
export function jolteonMoveScore(score:number,move:Move,o:{distance:number;radius:number;slow:number;stacks:number;setupWait:number;electricImmune:boolean;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.enemyWindup<=0&&(o.distance>o.radius+350||o.enemyRecovery>=1.6||o.enemyStun>=1.6)?score+40:-1;
 if(move.name!=='Pin Missile'&&o.electricImmune)return -1;
 const arrival=(move.windup||0)+o.distance/(move.speed||500);if(o.enemyInv>arrival)return -1;
 if(move.name==='Pin Missile')return score+(o.electricImmune?180:o.slow<1?85:-15);
 if(move.name==='Thunder Shock')return score+(o.stacks<2?65:-15);
 if(['Electro Ball','Thunderbolt'].includes(move.name))return o.stacks>=2?score+130+(move.name==='Electro Ball'&&o.slow>arrival?30:0):o.enemyRecovery>arrival||o.enemyWindup>arrival+.04||o.enemyStun>arrival?score+80:o.setupWait<=1?-1:score+10;
 return score;
}
/** Paired water orbs control pursuit; light ice covers absorption, and the cannon needs an opening. */
export function vaporeonMoveScore(score:number,move:Move,o:{distance:number;radius:number;slow:number;setupWait:number;waterMultiplier:number;iceMultiplier:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.enemyWindup<=0&&(o.distance>o.radius+350||o.enemyRecovery>=1.7||o.enemyStun>=1.7)?score+40:-1;
 const ice=move.name==='Ice Beam';if(!ice&&o.waterMultiplier===0)return -1;
 const arrival=(move.windup||0)+o.distance/(move.speed||500);if(o.enemyInv>arrival)return -1;
 if(move.name==='Water Pulse')return score+(o.slow<1.4?90:-15);
 if(ice)return score+(o.waterMultiplier===0?150:o.iceMultiplier>o.waterMultiplier*1.4?75:15);
 if(move.name==='Hydro Pump')return o.slow>arrival||o.enemyRecovery>arrival||o.enemyWindup>arrival+.04||o.enemyStun>arrival?score+130:o.setupWait<=1?-1:score+10;
 return score;
}
interface Opening {time:number;distance:number;builderWait:number;stacks:number;expires:number;enemyHp:number;enemyMax:number;enemyWindup:number;enemyInv:number;enemyRecovery:number}
/** Pikachu builds landed Static marks, then spends them on a burst or a timed counter. */
export function pikachuMoveScore(score:number,move:Move,opening:Opening){
 if(score<=0||move.detonate!=='static')return score;
 const arrival=(move.windup||0)+opening.distance/(move.speed||500),marked=opening.stacks>0&&opening.expires>=opening.time;
 if(opening.enemyInv>arrival)return -1;
 if(move.interrupt&&opening.enemyWindup>arrival+.04&&opening.enemyInv<arrival)return score+120;
 const stacks=marked?opening.stacks:0,expiring=marked&&opening.expires-opening.time<arrival+.4;
 const finishing=opening.enemyHp/opening.enemyMax<.2,recovery=marked&&opening.enemyRecovery>arrival;
 if(stacks<3&&opening.builderWait<=1.5&&!expiring&&!finishing&&!recovery)return -1;
 return score+(stacks>=3?(move.name==='Electro Ball'?40:25):0)+(recovery?35:0);
}
interface WaterOpening {distance:number;setupWait:number;guard:number;enemySlow:number;enemyWindup:number;enemyInv:number;enemyRecovery:number;enemyHp:number;enemyMax:number}
/** Squirtle absorbs close pressure, creates space with slowing water, then fires its cannon. */
export function squirtleMoveScore(score:number,move:Move,opening:WaterOpening){
 if(score<=0)return score;
 if(move.name==='Tackle'&&opening.guard<=0&&opening.distance<180&&opening.enemyWindup>0)return score+60;
 if(move.name==='Water Pulse'&&opening.enemySlow<.7&&opening.enemyHp/opening.enemyMax>.2)return score+35;
 if(move.name!=='Hydro Pump')return score;
 const arrival=(move.windup||0)+opening.distance/(move.speed||500);
 if(opening.enemyInv>arrival)return -1;
 if(opening.enemyWindup>arrival+.04&&opening.enemyInv<arrival)return score+120;
 if(opening.enemySlow>0||opening.enemyRecovery>arrival)return score+65;
 if(opening.setupWait<=1.5&&opening.enemyHp/opening.enemyMax>.2)return -1;
 return score;
}
/** Bulbasaur controls a close target, spends the opening on brambles, or drains when injured. */
export function bulbasaurMoveScore(score:number,move:Move,opening:{hp:number;max:number;controlled:boolean;setupWait:number}){
 if(score<=0)return score;
 if(move.name==='Vine Whip'&&!opening.controlled)return score+45;
 if(move.name==='Seed Bomb'){if(opening.controlled)return score+50;if(opening.setupWait<=1)return -1;}
 if(move.name==='Giga Drain'){
  if(opening.hp/opening.max>.85)return score-35;
  if(!opening.controlled&&opening.setupWait<=1&&opening.hp/opening.max>.25)return -1;
  return score+(1-opening.hp/opening.max)*100+(opening.controlled?30:0);
 }
 return score;
}
/** Charmander establishes a burn, closes for claws, then controls the retreat with fire. */
export function charmanderMoveScore(score:number,move:Move,opening:{distance:number;radius:number;burn:number;burnable:boolean;fireImmune:boolean;emberWait:number;hp:number;max:number}){
 if(score<=0)return score;
 if(opening.fireImmune&&['Ember','Flamethrower','Flame Burst'].includes(move.name))return -1;
 if(move.name==='Ember'&&opening.burnable)return score+(opening.burn>0?-10:45);
 if(move.name==='Scratch'&&opening.distance>(move.reach||100)+opening.radius+20)return -1;
 if(move.name==='Scratch'&&opening.burn>0)return score+65;
 if(['Scratch','Flamethrower','Flame Burst'].includes(move.name)&&opening.burn<=0&&opening.burnable&&opening.emberWait<=1&&opening.hp/opening.max>.2)return -1;
 if(move.name==='Flamethrower'&&opening.burn>0)return score+40;
 if(move.name==='Flame Burst'&&opening.burn>0)return score+20;
 return score;
}
/** Eevee earns a boosted recoil strike by landing its speed dash, and retreats when fragile. */
export function eeveeMoveScore(score:number,move:Move,opening:{hp:number;max:number;enemyHp:number;enemyMax:number;enemyRecovery:number;haste:number;quickEquipped:boolean;comboReady:boolean}){
 if(score<=0)return score;
 const cautious=opening.hp/opening.max<.3&&opening.enemyHp/opening.enemyMax>.2;
 if(move.name==='Quick Attack')return cautious?-1:score+35;
 if(move.name==='Double-Edge'){
  if(opening.hp/opening.max<.3&&opening.enemyHp*.2>=opening.hp)return -1;
  if(opening.comboReady&&opening.haste>0)return score+90;
  if(opening.quickEquipped&&opening.enemyRecovery<=.4&&opening.enemyHp/opening.enemyMax>.2)return -1;
 }
 if(move.name==='Swift')return score+(cautious?30:10);
 return score;
}
/** Gengar sets up a debuff, exploits it with Hex, and ambushes recovery rather than overspending. */
export function gengarMoveScore(score:number,move:Move,opening:{debuffed:boolean;poisonable:boolean;recovery:number;setupPending:boolean}){
 if(score<=0)return score;
 if(move.name==='Sludge Bomb')return score+(opening.poisonable&&!opening.debuffed?50:-10);
 if(move.name==='Hex'&&opening.debuffed)return score+55;
 if(move.name==='Sucker Punch'&&opening.recovery>0)return score+90;
 if(move.name==='Shadow Ball'){if(opening.setupPending&&!opening.debuffed)return -1;return score-(opening.debuffed?10:0);}
 return score;
}
/** Machamp earns quick counters and combo stacks before committing its heavy punches. */
export function machampMoveScore(score:number,move:Move,opening:{distance:number;radius:number;speed:number;combo:number;builderWait:number;counterReady:boolean;enemyInv:number;enemyStun:number;enemyRecovery:number;enemyWindup:number}){
 if(score<=0)return score;
 const arrival=(move.windup||0)+Math.max(0,opening.distance-(move.reach||100)-opening.radius)/Math.max(1,move.dash||opening.speed);
 if(opening.enemyInv>arrival)return -1;
 if(['Mach Punch','Bullet Punch'].includes(move.name))return score+(opening.counterReady?100:move.name==='Mach Punch'?35:25);
 if(move.name==='Dynamic Punch'){
  if(opening.enemyWindup>arrival+.04)return score+120;
  if(opening.combo>=2)return score+80;
  if(opening.enemyStun>.1||opening.enemyRecovery>.35)return score+60;
  if(Number.isFinite(opening.builderWait))return -1;
 }
 if(move.name==='Close Combat'){
  if(opening.combo>=2)return score+40;
  if(opening.builderWait<.8&&opening.enemyStun<=.1&&opening.enemyRecovery<=.35)return -1;
 }
 return score;
}

/** Snorlax sets up a close slam and retreats before its vulnerable Rest recovery. */
export function snorlaxMoveScore(score:number,move:Move,opening:{distance:number;radius:number;guard:number;setupWait:number;slow:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Rest'){
  if(opening.enemyWindup>0)return -1;
  return opening.distance>opening.radius+240||opening.enemyRecovery>=.9||opening.enemyStun>=.9?score+50:-1;
 }
 if(move.name==='Lick')return score+(opening.slow<.6?45:-15);
 if(move.name==='Tackle'&&opening.guard<=0&&opening.enemyWindup>0)return score+50;
 if(move.name==='Body Slam'){
  const arrival=move.windup||0;
  if(opening.enemyInv>arrival)return -1;
  if(opening.enemyWindup>arrival+.04)return score+120;
  if(opening.slow>arrival||opening.enemyRecovery>arrival||opening.enemyStun>arrival)return score+70;
  if(opening.setupWait<=1)return -1;
 }
 return score;
}

/** Alakazam builds Focus at range, uses a retreating cut under pressure, then spends marks. */
export function alakazamMoveScore(score:number,move:Move,opening:{distance:number;time:number;stacks:number;expires:number;builderWait:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyHp:number;enemyMax:number}){
 if(score<=0)return score;
 if(move.name==='Confusion')return score+30;
 if(move.name==='Psycho Cut')return score+(opening.distance<240?45:-15);
 if(move.name!=='Psychic')return score;
 const arrival=(move.windup||0)+opening.distance/(move.speed||500),stacks=opening.expires>=opening.time?opening.stacks:0;
 if(opening.enemyInv>arrival)return -1;
 if(opening.enemyWindup>arrival+.04)return score+120;
 if(stacks>=2)return score+65;
 if(stacks>0&&(opening.expires-opening.time<arrival+.4||opening.enemyRecovery>arrival))return score+45;
 if(opening.builderWait<=1.2&&opening.enemyHp/opening.enemyMax>.2)return -1;
 return score;
}

/** Charizard burns at range, sweeps close pressure away, then fans a burning lane. */
export function charizardMoveScore(score:number,move:Move,opening:{distance:number;burn:number;burnable:boolean;fireImmune:boolean;setupWait:number;enemyInv:number;enemyHp:number;enemyMax:number}){
 if(score<=0)return score;
 if(opening.fireImmune&&['Ember','Flamethrower','Fire Blast'].includes(move.name))return -1;
 if(move.name==='Wing Attack')return score+(opening.distance<180||opening.fireImmune?85:0);
 if(move.name==='Ember')return score+(opening.burnable&&opening.burn<=0?45:-10);
 if(['Flamethrower','Fire Blast'].includes(move.name)){
  const arrival=(move.windup||0)+opening.distance/(move.speed||500);
  if(opening.enemyInv>arrival)return -1;
  if(opening.burnable&&opening.burn<=0&&opening.setupWait<=1&&opening.enemyHp/opening.enemyMax>.2)return -1;
  if(opening.burn>0)return score+(move.name==='Flamethrower'?50:25);
 }
 return score;
}

/** Blastoise opens with a long slow, braces its cannon, and bites against close pressure. */
export function blastoiseMoveScore(score:number,move:Move,opening:{distance:number;slow:number;setupWait:number;waterImmune:boolean;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyHp:number;enemyMax:number}){
 if(score<=0)return score;
 if(opening.waterImmune&&['Water Gun','Water Pulse','Hydro Pump'].includes(move.name))return -1;
 if(move.name==='Bite')return score+(opening.enemyWindup>0?100:opening.waterImmune?80:35);
 if(move.name==='Water Pulse')return score+(opening.slow<.9?55:-10);
 if(move.name==='Water Gun')return score+10;
 if(move.name!=='Hydro Pump')return score;
 const arrival=(move.windup||0)+opening.distance/(move.speed||500);
 if(opening.enemyInv>arrival)return -1;
 if(opening.enemyWindup>arrival+.04)return score+120;
 if(opening.slow>arrival||opening.enemyRecovery>arrival)return score+75;
 if(opening.setupWait<=1.2&&opening.enemyHp/opening.enemyMax>.2)return -1;
 return score;
}

/** Venusaur controls a lane before committing a solar shot or healing from a real drain hit. */
export function venusaurMoveScore(score:number,move:Move,opening:{distance:number;control:number;setupWait:number;hp:number;max:number;enemyInv:number;enemyWindup:number;enemyRecovery:number}){
 if(score<=0)return score;
 if(move.name==='Vine Whip')return score+(opening.control<.65?65:-15);
 if(move.name==='Razor Leaf')return score+10;
 const arrival=(move.windup||0)+opening.distance/(move.speed||500);
 if(move.name==='Giga Drain'){
  if(opening.hp/opening.max>.85)return -1;
  if(opening.hp/opening.max>.25&&opening.control<=arrival&&opening.setupWait<=1)return -1;
  return score+80*(1-opening.hp/opening.max)+(opening.control>arrival?50:0);
 }
 if(move.name==='Solar Beam'){
  if(opening.enemyInv>arrival)return -1;
  if(opening.enemyWindup>arrival+.04)return score+120;
  if(opening.control>arrival||opening.enemyRecovery>arrival)return score+70;
  if(opening.setupWait<=1)return -1;
 }
 return score;
}

/** Seviper prepares its coil, poisons at close range, then makes room for venom. */
export function seviperMoveScore(score:number,move:Move,opening:{distance:number;poison:number;poisonable:boolean;tailWait:number;buff:boolean;stamina:number;enemyInv:number;enemyWindup:number;enemyHp:number;enemyMax:number}){
 if(score<=0)return score;
 if(move.name==='Coil')return !opening.buff&&opening.stamina>=50&&opening.distance<550?score+90:-1;
 if(move.name==='Poison Tail')return !opening.poisonable?-1:score+(opening.poison<=0?65:-20);
 if(move.name==='Bite'){
  if(opening.enemyWindup>0&&opening.enemyInv<=0)return score+120;
  return score+(!opening.poisonable?70:opening.poison>0?25:-10);
 }
 if(move.name==='Venoshock'){
  const arrival=(move.windup||0)+opening.distance/(move.speed||500);
  if(opening.enemyInv>arrival)return -1;
  if(opening.poison>0){if(opening.distance<150&&opening.enemyHp/opening.enemyMax>.15)return -1;return score+90;}
  if(opening.poisonable&&opening.tailWait<=1.2)return -1;
 }
 return score;
}

/** Psyduck alternates water pressure and personal psychic setup before an earned interruption. */
export function psyduckMoveScore(score:number,move:Move,opening:{distance:number;radius:number;stacks:number;slow:number;enemyInv:number;enemyRecovery:number;enemyWindup:number;lastMove:boolean;pending:boolean;disableBlocked:boolean;enemyWait:number;waterMultiplier:number;psychicMultiplier:number}){
 if(move.name==='Disable'){
  if(opening.disableBlocked||opening.enemyInv>0||opening.distance>500+opening.radius)return -1;
  if(opening.stacks>=2)return Math.max(40,score)+100;
  return opening.lastMove&&opening.enemyWait<.8&&!opening.pending&&opening.enemyWindup<=0?Math.max(35,score):-1;
 }
 if(score<=0)return score;
 if(['Water Gun','Hydro Pump'].includes(move.name)&&opening.waterMultiplier===0)return -1;
 if(move.name==='Confusion')return score+(opening.stacks<2?(opening.psychicMultiplier>opening.waterMultiplier?50:20):0);
 if(move.name==='Water Gun')return score+(opening.slow<.75?35:0);
 if(move.name==='Hydro Pump'){
  const arrival=(move.windup||0)+opening.distance/(move.speed||500);if(opening.enemyInv>arrival)return -1;
  if(opening.slow>arrival||opening.enemyRecovery>arrival||opening.enemyWindup>arrival+.04)return score+100;
  if(opening.stacks>=2||opening.slow<=0)return -1;
 }
 return score;
}

/** Arcanine burns before a rushing bite, pressures the lane, and saves a long fan for openings. */
export function arcanineMoveScore(score:number,move:Move,o:{distance:number;radius:number;burn:number;burnable:boolean;fireImmune:boolean;setupWait:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.enemyWindup<=0&&(o.distance>o.radius+280||o.enemyRecovery>=.9||o.enemyStun>=.9)?score+40:-1;
 if(move.name!=='Crunch'&&o.fireImmune)return -1;
 const arrival=(move.windup||0)+(move.name==='Crunch'?0:o.distance/(move.speed||500));
 if(o.enemyInv>arrival)return -1;
 if(move.name==='Ember')return score+(o.burnable&&o.burn<=0?70:-15);
 if(move.name==='Crunch'&&o.distance>145+o.radius)return -1;
 if(move.name==='Crunch')return score+(o.fireImmune?110:o.enemyWindup>.16?100:o.burn>0?80:0);
 if(move.name==='Fire Blast')return o.enemyRecovery>arrival||o.enemyStun>arrival||o.enemyWindup>arrival+.04?score+110:o.burn>0?score+30:-1;
 if(move.name==='Flamethrower')return o.burnable&&o.burn<=0&&o.setupWait<=1?-1:score+45;
 return score;
}

/** Ninetales kites, earns a spirit through evasion and uses the spirit's slow for a heavy fan. */
export function ninetalesMoveScore(score:number,move:Move,o:{distance:number;radius:number;burn:number;burnable:boolean;fireImmune:boolean;ghostImmune:boolean;foxfire:number;status:boolean;setupWait:number;slow:number;enemyInv:number;enemyRecovery:number;enemyWindup:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.enemyWindup<=0&&(o.distance>o.radius+300||o.enemyRecovery>=.9||o.enemyStun>=.9)?score+40:-1;
 if(move.name==='Hex'&&o.ghostImmune||move.name!=='Hex'&&o.fireImmune)return -1;
 const arrival=(move.windup||0)+o.distance/(move.speed||500);if(o.enemyInv>arrival)return -1;
 if(move.name==='Ember')return score+(o.burnable&&o.burn<=0?65:-10);
 if(move.name==='Hex')return o.foxfire>0?score+125:o.status||o.fireImmune?score+70:o.burnable&&o.setupWait<=1?-1:score;
 if(move.name==='Fire Blast')return o.slow>arrival||o.enemyRecovery>arrival||o.enemyStun>arrival?score+130:o.enemyWindup>arrival+.04?score+100:-1;
 if(move.name==='Flamethrower')return o.burnable&&o.burn<=0&&o.setupWait<=1?-1:score+40;
 return score;
}

/** Lapras slows pursuit, selects its better element and commits its siege cannons to openings. */
export function laprasMoveScore(score:number,move:Move,o:{distance:number;radius:number;slow:number;setupWait:number;waterMultiplier:number;iceMultiplier:number;enemyInv:number;enemyRecovery:number;enemyWindup:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.enemyWindup<=0&&(o.distance>o.radius+300||o.enemyRecovery>=.9||o.enemyStun>=.9)?score+40:-1;
 const water=['Water Pulse','Hydro Pump','Water Gun'].includes(move.name),mult=water?o.waterMultiplier:o.iceMultiplier;if(mult===0)return -1;
 const arrival=(move.windup||0)+o.distance/(move.speed||500);if(o.enemyInv>arrival)return -1;
 if(move.name==='Water Pulse')return score+(o.slow<1.2?65:-20);
 if(move.name==='Ice Shard'||move.name==='Water Gun')return score+10;
 if(['Ice Beam','Hydro Pump'].includes(move.name)){
  const opening=o.slow>arrival||o.enemyRecovery>arrival||o.enemyStun>arrival||o.enemyWindup>arrival+.04;
  if(opening)return score+100+Math.min(2,mult)*25+(move.name==='Ice Beam'?15:0);
  if(o.waterMultiplier>0&&o.setupWait<=1)return -1;
  return score+Math.min(2,mult)*20;
 }
 return score;
}

/** Scyther builds actual blade contacts on one victim and spends them before the short chain expires. */
export function scytherMoveScore(score:number,move:Move,o:{distance:number;radius:number;time:number;stacks:number;expires:number;builderWait:number;bugMultiplier:number;flyingMultiplier:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Roost')return o.enemyWindup<=0&&(o.distance>o.radius+350||o.enemyRecovery>=1.5||o.enemyStun>=1.5)?score+40:-1;
 const melee=['Fury Cutter','Wing Attack','X-Scissor'].includes(move.name),arrival=(move.windup||0)+(melee?0:o.distance/(move.speed||500));
 if(o.enemyInv>arrival+.03)return -1;
 if(melee&&o.distance>(move.reach||100)+o.radius+25)return -1;
 if(move.name==='Wing Attack')return score+(o.flyingMultiplier>o.bugMultiplier*1.4?130:o.enemyWindup>arrival+.04?100:10);
 if(move.name==='Fury Cutter')return score+(o.stacks<2?65:0);
 if(move.name==='X-Scissor')return o.stacks>=2?score+130:o.stacks>0&&o.expires-o.time<.6?score+65:o.builderWait<=1?-1:score;
 if(move.name==='Bug Buzz')return o.enemyWindup>arrival+.04?score+100:o.distance>210?score+45:-1;
 return score;
}

/** Dragonite breathes to control approach, then commits its claws or a tracking volley. */
export function dragoniteMoveScore(score:number,move:Move,o:{distance:number;radius:number;slow:number;setupWait:number;dragonMultiplier:number;flyingMultiplier:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Roost')return o.enemyWindup<=0&&(o.distance>o.radius+350||o.enemyRecovery>=1.5||o.enemyStun>=1.5)?score+40:-1;
 const melee=['Dragon Claw','Wing Attack'].includes(move.name),arrival=(move.windup||0)+(melee?0:o.distance/(move.speed||500));
 if(o.enemyInv>arrival+.03)return -1;
 if(melee&&o.distance>(move.reach||100)+o.radius+25)return -1;
 if(move.name==='Dragon Breath')return score+(o.slow<1?65:-10);
 if(move.name==='Wing Attack')return score+(o.flyingMultiplier>o.dragonMultiplier*1.4?125:o.enemyWindup>arrival+.04?100:15);
 if(move.name==='Dragon Claw')return o.slow>arrival?score+110:o.enemyRecovery>arrival||o.enemyStun>arrival?score+85:o.setupWait<=.8?-1:score;
 if(move.name==='Dragon Pulse')return o.enemyRecovery>arrival||o.enemyWindup>arrival+.04||o.enemyStun>arrival?score+120:o.distance>220||o.slow>arrival?score+70:o.setupWait<=1?-1:score;
 return score;
}

/** Mewtwo conducts landed Focus into a committed lance and uses Ghost coverage when needed. */
export function mewtwoMoveScore(score:number,move:Move,o:{distance:number;radius:number;stacks:number;slow:number;setupWait:number;psychicMultiplier:number;ghostMultiplier:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Recover')return o.enemyWindup<=0&&(o.distance>o.radius+350||o.enemyRecovery>=1.5||o.enemyStun>=1.5)?score+40:-1;
 const arrival=(move.windup||0)+o.distance/(move.speed||500);if(o.enemyInv>arrival)return -1;
 if(move.name==='Confusion')return score+(o.stacks<2?55:-10);
 if(move.name==='Psybeam')return score+(o.slow<.7?75:o.stacks<2?45:-10);
 if(move.name==='Shadow Ball')return score+(o.psychicMultiplier===0?140:o.slow>arrival?70:15);
 if(move.name==='Psychic')return o.stacks>=2?score+130:o.enemyRecovery>arrival||o.enemyWindup>arrival+.04?score+85:o.setupWait<=1?-1:score;
 return score;
}

/** Articuno controls pursuit before committing ice and wind lanes. */
export function articunoMoveScore(score:number,move:Move,o:{distance:number;radius:number;slow:number;setupWait:number;iceMultiplier:number;flyingMultiplier:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Roost')return o.enemyWindup<=0&&(o.distance>o.radius+350||o.enemyRecovery>=1.5||o.enemyStun>=1.5)?score+40:-1;
 const arrival=(move.windup||0)+o.distance/(move.speed||500);if(o.enemyInv>arrival)return -1;
 if(move.name==='Icy Wind')return score+(o.slow<1.3?85:-20);
 if(move.name==='Ice Shard')return score+5;
 if(['Ice Beam','Hurricane'].includes(move.name)){
  const opening=o.slow>arrival||o.enemyRecovery>arrival||o.enemyWindup>arrival+.04||o.enemyStun>arrival,mult=move.name==='Hurricane'?o.flyingMultiplier:o.iceMultiplier;
  if(opening)return score+100+Math.min(2,mult)*25;
  if(o.setupWait<=1)return -1;
  return score+Math.min(2,mult)*20;
 }
 return score;
}

/** Aerodactyl controls a lane with rocks, closes for a rush, then exposes its recovery. */
export function aerodactylMoveScore(score:number,move:Move,o:{distance:number;radius:number;slow:number;setupWait:number;normalMultiplier:number;flyingMultiplier:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Roost')return o.enemyWindup<=0&&(o.distance>o.radius+350||o.enemyRecovery>=1.5||o.enemyStun>=1.5)?score+40:-1;
 const melee=['Wing Attack','Double-Edge'].includes(move.name),arrival=(move.windup||0)+(melee?0:o.distance/(move.speed||500));if(o.enemyInv>arrival+.03)return -1;
 if(melee&&o.distance>(move.reach||100)+o.radius+25)return -1;
 if(move.name==='Rock Throw')return score+(o.slow<.6?55:-10);
 if(move.name==='Wing Attack')return score+(o.normalMultiplier===0?120:o.enemyWindup>arrival+.04?95:10);
 if(move.name==='Double-Edge')return o.slow>arrival?score+120:o.enemyRecovery>arrival||o.enemyStun>arrival?score+85:o.setupWait<=1?-1:score;
 if(move.name==='Rock Slide')return score+(o.slow<1?90:25);
 return score;
}

/** Raichu mixes ranged setup with Steel contact before committing a marked discharge. */
export function raichuMoveScore(score:number,move:Move,o:{distance:number;radius:number;stacks:number;setupWait:number;electricMultiplier:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.enemyWindup<=0&&(o.distance>o.radius+300||o.enemyRecovery>=1.4||o.enemyStun>=1.4)?score+40:-1;
 const melee=move.name==='Iron Tail',arrival=(move.windup||0)+(melee?0:o.distance/(move.speed||500));if(o.enemyInv>arrival+.03)return -1;
 if(melee)return o.distance>(move.reach||130)+o.radius+10?-1:score+(o.electricMultiplier===0?130:o.enemyWindup>arrival+.04?110:o.stacks<2?65:20);
 if(move.name==='Thunder Shock')return score+(o.stacks<2?55:-15);
 if(['Thunderbolt','Electro Ball'].includes(move.name)){
  if(o.stacks>=2)return score+110+(move.name==='Thunderbolt'&&o.distance>260?25:move.name==='Electro Ball'&&o.distance<=260?30:0);
  return o.enemyRecovery>arrival||o.enemyWindup>arrival+.04?score+80:o.setupWait<=1?-1:score;
 }
 return score;
}

/** Ivysaur spreads grounded poison, recovers safely and rewards a controlled solar opening. */
export function ivysaurMoveScore(score:number,move:Move,o:{distance:number;radius:number;poison:number;poisonable:boolean;slow:number;root:number;setupWait:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Synthesis')return o.enemyWindup<=0&&(o.distance>o.radius+320||o.enemyRecovery>=1.4||o.enemyStun>=1.4)?score+40:-1;
 if(move.name==='Poison Powder')return o.poisonable&&o.poison<=0&&o.distance<=(move.reach||420)+o.radius?score+100:-1;
 const arrival=(move.windup||0)+(move.name==='Vine Whip'?0:o.distance/(move.speed||500));if(o.enemyInv>arrival)return -1;
 if(move.name==='Razor Leaf')return score+(o.slow<.6?30:0);
 if(move.name==='Vine Whip')return o.distance>(move.reach||145)+o.radius?-1:score+(o.root<=0&&o.slow<.8?80:10);
 if(move.name==='Solar Beam'){
  if(o.poison>arrival||o.slow>arrival||o.root>arrival||o.enemyRecovery>arrival||o.enemyWindup>arrival+.04||o.enemyStun>arrival)return score+120;
  if(o.poisonable&&o.setupWait<=1)return -1;
  return score+15;
 }
 return score;
}

/** Charmeleon earns Heat through claw contacts, then commits an arcing finisher. */
export function charmeleonMoveScore(score:number,move:Move,o:{distance:number;radius:number;heat:number;burn:number;burnable:boolean;fireImmune:boolean;clawWait:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.enemyWindup<=0&&(o.distance>o.radius+300||o.enemyRecovery>=1.4||o.enemyStun>=1.4)?score+40:-1;
 if(o.fireImmune&&['Ember','Flame Burst','Fire Blast','Flamethrower'].includes(move.name))return -1;
 const melee=move.name==='Metal Claw',arrival=(move.windup||0)+(melee?0:o.distance/(move.speed||500));if(o.enemyInv>arrival+.03)return -1;
 if(melee)return o.distance>(move.reach||115)+o.radius+10?-1:score+(o.fireImmune?130:o.heat<2?65:-10);
 if(move.name==='Ember')return score+(o.burnable&&o.burn<=0?70:-15);
 if(move.name==='Flame Burst')return o.heat>=2?score+130:o.enemyRecovery>arrival||o.enemyWindup>arrival+.04?score+80:o.clawWait<=1?-1:score;
 if(move.name==='Fire Blast')return o.enemyRecovery>arrival||o.enemyWindup>arrival+.04||o.enemyStun>arrival?score+100:o.burn>0?score+35:-1;
 return score;
}

/** Wartortle controls with water, sweeps a close opening and keeps Ice coverage. */
export function wartortleMoveScore(score:number,move:Move,o:{distance:number;radius:number;slow:number;setupWait:number;waterMultiplier:number;iceMultiplier:number;enemyInv:number;enemyWindup:number;enemyRecovery:number;enemyStun:number}){
 if(score<=0)return score;
 if(move.name==='Rest')return o.enemyWindup<=0&&(o.distance>o.radius+300||o.enemyRecovery>=1.4||o.enemyStun>=1.4)?score+40:-1;
 const water=move.name!=='Ice Beam';if(water&&o.waterMultiplier===0)return -1;
 const melee=move.name==='Aqua Tail',arrival=(move.windup||0)+(melee?0:o.distance/(move.speed||500));if(o.enemyInv>arrival+.03)return -1;
 if(melee)return o.distance>(move.reach||130)+o.radius+15?-1:score+(o.slow>arrival?95:o.enemyWindup>arrival+.04?100:10);
 if(move.name==='Water Pulse')return score+(o.slow<1.5?80:-15);
 if(move.name==='Water Gun')return score+(o.slow<.6?25:0);
 if(['Ice Beam','Hydro Pump'].includes(move.name)){
  if(o.waterMultiplier===0)return score+130;
  if(o.slow>arrival||o.enemyRecovery>arrival||o.enemyWindup>arrival+.04||o.enemyStun>arrival)return score+100+(move.name==='Ice Beam'?Math.min(2,o.iceMultiplier)*15:0);
  return o.setupWait<=1?-1:score+15;
 }
 return score;
}
