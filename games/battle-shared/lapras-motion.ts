import * as T from 'three';
interface PaddleState {fold:number;bones:{bone:T.Bone;rotation:T.Quaternion;stroke:number}[]}
interface Rig {name:string;root:T.Group;pose:T.Group;height:number;paddleMotion?:PaddleState}
function state(rig:Rig){if(!rig.paddleMotion){const bones:PaddleState['bones']=[];rig.pose.traverse(o=>{if(o instanceof T.Bone&&/^(left|right)_(arm|leg)_01$/.test(o.name))bones.push({bone:o,rotation:o.quaternion.clone(),stroke:(o.name.startsWith('left')?-1:1)*(o.name.includes('arm')?.38:-.25)});});rig.paddleMotion={fold:0,bones};}return rig.paddleMotion;}
export function restoreLaprasPaddles(rig:Rig){if(rig.name==='Lapras')for(const {bone,rotation}of state(rig).bones)bone.quaternion.copy(rotation);}
export function resetLaprasMotion(rig:Rig){if(rig.name!=='Lapras')return;restoreLaprasPaddles(rig);state(rig).fold=0;}
/** A four-flipper sweep accompanies the glide without replacing the source gait or moving collision. */
export function applyLaprasMotion(rig:Rig,entity:{dodgeMotion?:{kind:string}|null;stun?:number},dt:number,paused=false){
 if(rig.name!=='Lapras'||paused)return;const motion=state(rig),target=entity.dodgeMotion?.kind==='glacial-glide'&&!(entity.stun&&entity.stun>0)?1:0;motion.fold+=(target-motion.fold)*(1-Math.exp(-(target?24:20)*dt));if(motion.fold<.0001)motion.fold=0;if(!motion.fold)return;
 rig.root.updateWorldMatrix(true,true);for(const {bone,stroke}of motion.bones){if(!bone.parent)continue;const parent=bone.parent.getWorldQuaternion(new T.Quaternion()),axis=new T.Vector3(0,1,0).applyQuaternion(parent.invert());bone.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,stroke*motion.fold));bone.updateWorldMatrix(true,true);}
}
