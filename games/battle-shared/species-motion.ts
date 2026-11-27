import * as T from 'three';
import {dodgeLift} from './dodges';
interface GolemMotion {angle:number;fold:number;bones:{bone:T.Bone;scale:T.Vector3}[]}
interface SquirtleMotion {fold:number;bones:{bone:T.Bone;scale:T.Vector3;position:T.Vector3}[]}
interface MotionRig {name:string;root:T.Group;pose:T.Group;height:number;motion?:GolemMotion;shellMotion?:SquirtleMotion}
interface MotionEntity {dash?:unknown;stun?:number;windup?:number;rollTime?:number}
function state(rig:MotionRig){
 if(!rig.motion){const bones:GolemMotion['bones']=[];rig.pose.traverse(object=>{if(object instanceof T.Bone&&/^(left|right)_(arm|leg)_01$|^neck$/.test(object.name))bones.push({bone:object,scale:object.scale.clone()});});rig.motion={angle:0,fold:0,bones};}return rig.motion;
}
/** Restore only our own scale offsets before the authored mixer evaluates its tracks. */
export function restoreGolemBones(rig:MotionRig){if(rig.name!=='Golem')return;for(const {bone,scale}of state(rig).bones)bone.scale.copy(scale);}
export function resetGolemMotion(rig:MotionRig){if(rig.name!=='Golem')return;restoreGolemBones(rig);const motion=state(rig);motion.angle=motion.fold=0;rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);}
/** Golem rolls around the shell centre; translation and collision stay in the simulation. */
export function applyGolemMotion(rig:MotionRig,entity:MotionEntity,distance:number,dt:number,paused=false){
 if(rig.name!=='Golem'||paused)return;const motion=state(rig),rolling=(!!entity.dash||(entity.rollTime||0)>0)&&!(entity.stun&&entity.stun>0),targetFold=rolling?1:entity.windup&&entity.windup>0?.3:0;
 motion.fold+=(targetFold-motion.fold)*(1-Math.exp(-22*dt));
 if(rolling)motion.angle+=distance/Math.max(.1,rig.height*rig.root.scale.x*.36);
 else motion.angle=Math.atan2(Math.sin(motion.angle),Math.cos(motion.angle))*Math.exp(-14*dt);
 if(Math.abs(motion.angle)<.0001)motion.angle=0;if(motion.fold<.0001)motion.fold=0;
 for(const {bone}of motion.bones)bone.scale.multiplyScalar(1-motion.fold*(bone.name==='neck'?.65:.88));
 if(rolling||motion.fold>0||motion.angle!==0){const angle=motion.angle,pivot=rig.height*.5;rig.pose.rotation.x=angle;rig.pose.position.set(0,pivot*(1-Math.cos(angle)),-pivot*Math.sin(angle));}
 else rig.pose.position.set(0,0,0);
}

/** Species dodge overlays leave the authored gait running and never move the collision body. */
export function applySpeciesDodgePose(rig:MotionRig,entity:{dodgeMotion?:{elapsed:number;duration:number}|null},paused=false){
 if(rig.name==='Pinsir'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);return;}const u=Math.min(1,d.elapsed/d.duration),arc=Math.sin(Math.PI*u);rig.pose.rotation.x=.36*arc;rig.pose.rotation.z=-.24*arc;rig.pose.position.set(0,-rig.height*.04*arc,0);return;}
 if(rig.name==='Electabuzz'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);return;}const u=Math.min(1,d.elapsed/d.duration),arc=Math.sin(Math.PI*u);rig.pose.rotation.x=.3*arc;rig.pose.rotation.z=.35*Math.sin(2*Math.PI*u);rig.pose.position.set(0,-rig.height*.04*arc,0);return;}
 if(rig.name==='Starmie'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);return;}const u=Math.min(1,d.elapsed/.34),angle=2*Math.PI*u*u*(3-2*u);rig.pose.rotation.y=angle;rig.pose.position.set(0,rig.height*.04*Math.sin(Math.PI*u),0);return;}
 if(rig.name==='Chansey'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);return;}const arc=Math.sin(Math.PI*Math.min(1,d.elapsed/.4));rig.pose.rotation.z=-.32*arc;rig.pose.rotation.x=-.1*arc;rig.pose.position.set(0,rig.height*.07*arc,0);return;}
 if(rig.name==='Rhydon'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);return;}const u=Math.min(1,d.elapsed/.4),arc=Math.sin(Math.PI*u);rig.pose.rotation.x=.32*arc;rig.pose.rotation.z=.25*arc;rig.pose.position.set(0,-rig.height*.05*arc,0);return;}
 if(rig.name==='Rhyhorn'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);return;}const u=Math.min(1,d.elapsed/d.duration),arc=Math.sin(Math.PI*u);rig.pose.rotation.x=.28*arc;rig.pose.rotation.z=-.2*arc;rig.pose.position.set(0,-rig.height*.04*arc,0);return;}
 if(rig.name==='Onix'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);return;}const u=Math.min(1,d.elapsed/.5),arc=Math.sin(Math.PI*u);rig.pose.rotation.z=.24*Math.sin(2*Math.PI*u);rig.pose.rotation.x=.15*arc;rig.pose.position.set(0,-rig.height*.03*arc,0);return;}
 if(rig.name==='Haunter'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);return;}const u=Math.min(1,d.elapsed/d.duration),arc=Math.sin(Math.PI*u);rig.pose.rotation.z=.38*Math.sin(2*Math.PI*u);rig.pose.rotation.x=.22*arc;rig.pose.position.set(0,rig.height*.07*arc,0);return;}
 if(rig.name==='Gastly'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);return;}const u=Math.min(1,d.elapsed/.42),arc=Math.sin(Math.PI*u);rig.pose.rotation.z=.35*arc;rig.pose.rotation.x=-.15*arc;rig.pose.position.set(0,rig.height*.08*arc,0);return;}
 if(rig.name==='Dewgong'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);return;}const u=Math.min(1,Math.max(0,(d.elapsed-.1)/.36)),arc=Math.sin(Math.PI*u),angle=2*Math.PI*u*u*(3-2*u),pivot=rig.height*.4;rig.pose.rotation.z=angle;rig.pose.rotation.x=.25*arc;rig.pose.position.set(pivot*Math.sin(angle),pivot*(1-Math.cos(angle))-rig.height*.025*arc,0);return;}
 if(rig.name==='Rapidash'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);return;}const u=Math.min(1,d.elapsed/.42),arc=Math.sin(Math.PI*u);rig.pose.rotation.x=-.12*arc;rig.pose.rotation.z=-.3*arc;rig.pose.position.set(0,rig.height*.045*arc,0);return;}
 if(rig.name==='Geodude'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);return;}const u=Math.min(1,d.elapsed/.36),angle=2*Math.PI*u*u*(3-2*u),pivot=rig.height*.4;rig.pose.rotation.x=angle;rig.pose.rotation.z=.12*Math.sin(Math.PI*u);rig.pose.position.set(0,pivot*(1-Math.cos(angle)),-pivot*Math.sin(angle));return;}
 if(rig.name==='Machoke'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);return;}const arc=Math.sin(Math.PI*Math.min(1,d.elapsed/d.duration));rig.pose.rotation.x=.2*arc;rig.pose.rotation.z=-.24*arc;rig.pose.position.set(0,-rig.height*.075*arc,0);return;}
 if(rig.name==='Machop'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);return;}const u=Math.min(1,d.elapsed/d.duration),arc=Math.sin(Math.PI*u);rig.pose.rotation.x=-.16*arc;rig.pose.rotation.z=.3*Math.sin(2*Math.PI*u);rig.pose.position.set(0,rig.height*.1*arc,0);return;}
 if(rig.name==='Abra'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);return;}const arc=Math.sin(Math.PI*Math.min(1,d.elapsed/d.duration));rig.pose.rotation.x=-.1*arc;rig.pose.rotation.z=.12*arc;rig.pose.position.set(0,rig.height*.06*arc,0);return;}
 if(rig.name==='Nidoking'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);return;}const load=Math.sin(Math.PI*Math.min(1,d.elapsed/.1)),drive=d.elapsed>.1?Math.sin(Math.PI*Math.min(1,(d.elapsed-.1)/.36)):0;rig.pose.rotation.x=-.18*load+.5*drive;rig.pose.rotation.z=-.2*load+.25*drive;rig.pose.position.set(0,-rig.height*.04*drive,0);return;}
 if(rig.name==='Nidoqueen'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);return;}const arc=Math.sin(Math.PI*Math.min(1,d.elapsed/d.duration));rig.pose.rotation.x=.16*arc;rig.pose.rotation.z=-.28*arc;rig.pose.position.set(0,-rig.height*.035*arc,0);return;}
 if(rig.name==='Fearow'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);return;}const u=Math.min(1,d.elapsed/.28),v=Math.min(1,Math.max(0,(d.elapsed-.28)/.22)),arc=Math.sin(Math.PI*u),returnArc=Math.sin(Math.PI*v);rig.pose.rotation.x=.42*arc-.18*returnArc;rig.pose.rotation.z=-.26*arc+.2*returnArc;rig.pose.position.set(0,-rig.height*.035*arc,0);return;}
 if(rig.name==='Pidgeot'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);return;}const u=Math.min(1,d.elapsed/.5),arc=Math.sin(Math.PI*u);rig.pose.rotation.x=-.15*arc;rig.pose.rotation.z=-.5*arc;rig.pose.position.set(0,dodgeLift({kind:'gale-bank',...d},rig.height),0);return;}
 if(rig.name==='Beedrill'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);return;}const u=Math.min(1,d.elapsed/d.duration);rig.pose.rotation.x=.28*Math.sin(Math.PI*u);rig.pose.rotation.z=.5*Math.sin(2*Math.PI*u);rig.pose.position.set(0,0,0);return;}
 if(rig.name==='Butterfree'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);return;}const u=Math.min(1,d.elapsed/.56);rig.pose.rotation.x=-.12*Math.sin(Math.PI*u);rig.pose.rotation.z=.38*Math.sin(2*Math.PI*u);rig.pose.position.set(0,dodgeLift({kind:'flutter-loop',...d},rig.height),0);return;}
 if(rig.name==='Flareon'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);return;}const check=Math.sin(Math.PI*Math.min(1,d.elapsed/.24)),push=d.elapsed>.12?Math.sin(Math.PI*Math.min(1,(d.elapsed-.12)/.38)):0;rig.pose.rotation.x=.3*check-.16*push;rig.pose.rotation.z=-.22*check+.12*push;rig.pose.position.set(0,-rig.height*(.09*check+.025*push),0);return;}
 if(rig.name==='Jolteon'){if(paused)return;const d=entity.dodgeMotion;if(!d){rig.pose.position.set(0,0,0);return;}const u=Math.min(1,d.elapsed/d.duration),arc=Math.sin(Math.PI*u);rig.pose.rotation.x=.5*arc;rig.pose.rotation.z=(d.elapsed<.08?-.35:.18)*arc;rig.pose.position.set(0,-rig.height*.05*arc,0);return;}
 if(paused||!['Vaporeon','Wartortle','Charmeleon','Ivysaur','Raichu','Mewtwo','Gyarados','Scyther','Lapras','Ninetales','Arcanine','Venusaur','Blastoise','Alakazam','Snorlax','Eevee','Charmander','Bulbasaur','Pikachu','Psyduck','Seviper'].includes(rig.name))return;
 const dodge=entity.dodgeMotion;if(!dodge){rig.pose.position.set(0,0,0);return;}
 if(rig.name==='Eevee'){const t=dodge.elapsed,first=t<.14?Math.sin(Math.PI*t/.14):0,second=t>=.22&&t<.38?Math.sin(Math.PI*(t-.22)/.16):0;rig.pose.position.set(0,rig.height*(.14*first+.18*second),0);rig.pose.rotation.x=.25*(first+second);rig.pose.rotation.z=.08*(first-second);return;}
 const u=Math.min(1,dodge.elapsed/dodge.duration),arc=Math.sin(Math.PI*u);
 if(rig.name==='Vaporeon'){rig.pose.rotation.x=.32*arc;rig.pose.rotation.z=.28*Math.sin(2*Math.PI*u);rig.pose.position.set(0,-rig.height*.12*arc,0);return;}
 if(rig.name==='Wartortle'){rig.pose.rotation.x=.18*arc;rig.pose.rotation.z=-.3*Math.sin(2*Math.PI*u);rig.pose.position.set(0,-rig.height*.025*arc,0);return;}
 if(rig.name==='Charmeleon'){rig.pose.rotation.x=.4*arc;rig.pose.rotation.z=-.3*arc;rig.pose.position.set(0,-rig.height*.035*arc,0);return;}
 if(rig.name==='Ivysaur'){rig.pose.rotation.x=-.18*arc;rig.pose.rotation.z=.2*arc;rig.pose.position.set(0,rig.height*.1*arc,0);return;}
 if(rig.name==='Raichu'){rig.pose.rotation.x=.2*arc;rig.pose.rotation.z=-.4*arc;rig.pose.position.set(0,-rig.height*.04*arc,0);return;}
 if(rig.name==='Mewtwo'){rig.pose.rotation.x=-.14*arc;rig.pose.rotation.z=.12*Math.sin(2*Math.PI*u);rig.pose.position.set(0,rig.height*.035*arc,0);return;}
 if(rig.name==='Gyarados'){rig.pose.rotation.x=-.12*arc;rig.pose.rotation.z=.32*Math.sin(2*Math.PI*u);rig.pose.position.set(0,0,0);return;}
 if(rig.name==='Scyther'){rig.pose.rotation.x=.3*arc;rig.pose.rotation.z=(u<1/3?-.35:.2)*arc;rig.pose.position.set(0,0,0);return;}
 if(rig.name==='Lapras'){rig.pose.rotation.x=.1*arc;rig.pose.rotation.z=.12*Math.sin(2*Math.PI*u);rig.pose.position.set(0,0,0);return;}
 if(rig.name==='Ninetales'){rig.pose.rotation.x=.12*arc;rig.pose.rotation.z=.28*Math.sin(2*Math.PI*u);rig.pose.position.set(0,rig.height*.035*arc,0);return;}
 if(rig.name==='Arcanine'){rig.pose.rotation.x=.22*arc;rig.pose.rotation.z=-.32*Math.sin(2*Math.PI*u);rig.pose.position.set(0,-rig.height*.055*arc,0);return;}
 if(rig.name==='Venusaur'){rig.pose.rotation.x=.14*arc;rig.pose.rotation.z=.07*Math.sin(2*Math.PI*u);rig.pose.position.set(0,-rig.height*.035*arc,0);return;}
 if(rig.name==='Blastoise'){rig.pose.rotation.x=.3*arc;rig.pose.rotation.z=-.12*Math.sin(2*Math.PI*u);rig.pose.position.set(0,-rig.height*.035*arc,0);return;}
 if(rig.name==='Alakazam'){rig.pose.position.set(0,rig.height*.16*arc,0);rig.pose.rotation.x=-.15*arc;rig.pose.rotation.z=-.18*arc;return;}
 if(rig.name==='Snorlax'){rig.pose.rotation.x=-.18*arc;rig.pose.rotation.z=.42*arc;rig.pose.position.set(0,-rig.height*.055*arc,0);return;}
 rig.pose.position.set(0,rig.name==='Psyduck'?rig.height*.16*arc:rig.name==='Bulbasaur'?rig.height*.08*arc:0,0);
 if(rig.name==='Charmander'){rig.pose.rotation.x=.45*arc;rig.pose.rotation.z=.12*Math.sin(2*Math.PI*u);}
 else if(rig.name==='Bulbasaur'){rig.pose.rotation.x=-.2*arc;rig.pose.rotation.z=.14*arc;}
 else if(rig.name==='Pikachu'){rig.pose.rotation.x=.45*arc;rig.pose.rotation.z=u<.3||u>.7?-.24:.24;}
 else if(rig.name==='Psyduck'){rig.pose.rotation.x=.35*arc;rig.pose.rotation.z=-.2*Math.sin(2*Math.PI*u);}
 else{rig.pose.rotation.x=0;rig.pose.rotation.z=.16*Math.sin(4*Math.PI*u);}
}

function shellState(rig:MotionRig){
 if(!rig.shellMotion){const bones:SquirtleMotion['bones']=[];rig.pose.traverse(object=>{if(object instanceof T.Bone&&/^(left|right)_(arm|leg)_01$|^head$|^tail_01$/.test(object.name))bones.push({bone:object,scale:object.scale.clone(),position:object.position.clone()});});rig.shellMotion={fold:0,bones};}return rig.shellMotion;
}
/** Remove our offsets before evaluating source animation, preventing accumulating shrinkage. */
export function restoreSquirtleBones(rig:MotionRig){if(rig.name!=='Squirtle')return;for(const {bone,scale,position}of shellState(rig).bones){bone.scale.copy(scale);bone.position.copy(position);}}
export function resetSquirtleMotion(rig:MotionRig){if(rig.name!=='Squirtle')return;restoreSquirtleBones(rig);shellState(rig).fold=0;rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);}
export function applySquirtleMotion(rig:MotionRig,entity:{dodgeMotion?:{kind:string}|null},dt:number,paused=false){
 if(rig.name!=='Squirtle'||paused)return;const motion=shellState(rig),target=entity.dodgeMotion?.kind==='shell-skid'?1:0;
 motion.fold+=(target-motion.fold)*(1-Math.exp(-35*dt));if(motion.fold<.0001)motion.fold=0;
 for(const {bone}of motion.bones){bone.scale.multiplyScalar(1-motion.fold*.85);bone.position.multiplyScalar(1-motion.fold*.95);}
 if(motion.fold===0){rig.pose.position.set(0,0,0);return;}
 const pitch=motion.fold*Math.PI/2,pivot=rig.height*.45;rig.pose.rotation.x=pitch;rig.pose.rotation.z=0;rig.pose.position.set(0,pivot*(1-Math.cos(pitch))-rig.height*.2*motion.fold,-pivot*Math.sin(pitch));
}
