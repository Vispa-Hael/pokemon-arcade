import * as T from 'three';
interface TailMotion {fold:number;bones:{bone:T.Bone;rotation:T.Quaternion;fan:number}[]}
interface Rig {name:string;root:T.Group;pose:T.Group;height:number;foxfireMotion?:TailMotion}
function state(rig:Rig){if(!rig.foxfireMotion){const bones:TailMotion['bones']=[];rig.pose.traverse(o=>{if(o instanceof T.Bone&&/^(center_tail|(?:left|right)_tail_[a-d])_01$/.test(o.name)){const side=o.name.startsWith('left')?-1:o.name.startsWith('right')?1:0,rank='abcd'.indexOf(o.name.split('_')[2])+1;bones.push({bone:o,rotation:o.quaternion.clone(),fan:side*(.12+rank*.07)});}});rig.foxfireMotion={fold:0,bones};}return rig.foxfireMotion;}
export function restoreNinetalesTails(rig:Rig){if(rig.name==='Ninetales')for(const {bone,rotation}of state(rig).bones)bone.quaternion.copy(rotation);}
export function resetNinetalesMotion(rig:Rig){if(rig.name!=='Ninetales')return;restoreNinetalesTails(rig);state(rig).fold=0;}
/** Fan the nine real tail roots around world-up, after the source mixer has posed them. */
export function applyNinetalesMotion(rig:Rig,entity:{dodgeMotion?:{kind:string}|null;foxfireReady?:number;spiritPose?:number;stun?:number},dt:number,paused=false){
 if(rig.name!=='Ninetales'||paused)return;const motion=state(rig),target=(entity.dodgeMotion?.kind==='foxfire-feint'||(entity.foxfireReady||0)>0||(entity.spiritPose||0)>0)&&!(entity.stun&&entity.stun>0)?1:0;
 motion.fold+=(target-motion.fold)*(1-Math.exp(-(target?28:20)*dt));if(motion.fold<.0001)motion.fold=0;if(!motion.fold)return;
 rig.root.updateWorldMatrix(true,true);for(const {bone,fan}of motion.bones){if(!bone.parent)continue;const parent=bone.parent.getWorldQuaternion(new T.Quaternion()),axis=new T.Vector3(0,1,0).applyQuaternion(parent.invert()),offset=new T.Quaternion().setFromAxisAngle(axis,fan*motion.fold);bone.quaternion.premultiply(offset);bone.updateWorldMatrix(true,true);}
}
