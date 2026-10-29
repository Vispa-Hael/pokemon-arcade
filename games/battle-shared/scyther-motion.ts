import * as T from 'three';
interface BladeState {fold:number;bones:{bone:T.Bone;rotation:T.Quaternion;side:number;wing:boolean;fore:boolean}[]}
interface Rig {name:string;root:T.Group;pose:T.Group;height:number;bladeMotion?:BladeState}
function state(rig:Rig){if(!rig.bladeMotion){const bones:BladeState['bones']=[];rig.pose.traverse(o=>{if(o instanceof T.Bone&&/^(left|right)_(arm_0[12]|wing_[ab])$/.test(o.name))bones.push({bone:o,rotation:o.quaternion.clone(),side:o.name.startsWith('left')?-1:1,wing:o.name.includes('wing'),fore:o.name.endsWith('02')||o.name.endsWith('_b')});});rig.bladeMotion={fold:0,bones};}return rig.bladeMotion;}
export function restoreScytherBlades(rig:Rig){if(rig.name==='Scyther')for(const {bone,rotation}of state(rig).bones)bone.quaternion.copy(rotation);}
export function resetScytherMotion(rig:Rig){if(rig.name!=='Scyther')return;restoreScytherBlades(rig);state(rig).fold=0;}
/** Alternate actual scythe arms, cross both for the finisher, and open four source wing joints. */
export function applyScytherMotion(rig:Rig,e:{dodgeMotion?:{kind:string;elapsed:number;duration:number}|null;cutPose?:number;cutArm?:number;crossPose?:number;stun?:number},dt:number,paused=false){
 if(rig.name!=='Scyther'||paused)return;const motion=state(rig),dodge=e.dodgeMotion?.kind==='blade-feint'?e.dodgeMotion:null,active=!(e.stun&&e.stun>0)&&(!!dodge||(e.cutPose||0)>0||(e.crossPose||0)>0);motion.fold+=((active?1:0)-motion.fold)*(1-Math.exp(-28*dt));if(motion.fold<.0001)motion.fold=0;if(!motion.fold||!active)return;
 rig.root.updateWorldMatrix(true,true);const root=rig.root.getWorldQuaternion(new T.Quaternion()),up=new T.Vector3(0,1,0),front=new T.Vector3(0,0,1).applyQuaternion(root),u=dodge?dodge.elapsed/dodge.duration:0;
 for(const {bone,side,wing,fore}of motion.bones){if(!bone.parent)continue;let angle:number;if(wing)angle=side*(dodge?(.35+.22*Math.sin(4*Math.PI*u))*Math.sin(Math.PI*u):.12);else if((e.crossPose||0)>0)angle=side*(fore?.35:.8);else if((e.cutPose||0)>0)angle=side*(side===e.cutArm?(fore?.35:.9)*Math.sin(Math.PI*(1-(e.cutPose||0)/.28)):.15);else angle=side*.35;const parent=bone.parent.getWorldQuaternion(new T.Quaternion()),axis=(wing||!fore?front:up).clone().applyQuaternion(parent.invert());bone.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,angle*motion.fold*(wing&&fore?.5:1)));bone.updateWorldMatrix(true,true);}
}
