import * as T from 'three';
interface MindState {fold:number;bones:{bone:T.Bone;rotation:T.Quaternion}[];head?:T.Object3D}
interface Rig {name:string;root:T.Group;pose:T.Group;height:number;mentalMotion?:MindState}
function state(rig:Rig){
 if(!rig.mentalMotion){const bones:MindState['bones']=[];rig.pose.traverse(o=>{if(o instanceof T.Bone&&/^(left|right)_arm_0[12]$/.test(o.name))bones.push({bone:o,rotation:o.quaternion.clone()});});rig.mentalMotion={fold:0,bones,head:rig.pose.getObjectByName('head')};}return rig.mentalMotion;
}
export function restorePsyduckArms(rig:Rig){if(rig.name==='Psyduck')for(const {bone,rotation}of state(rig).bones)bone.quaternion.copy(rotation);}
export function resetPsyduckMotion(rig:Rig){if(rig.name!=='Psyduck')return;restorePsyduckArms(rig);state(rig).fold=0;}
function turn(bone:T.Bone,from:T.Vector3,to:T.Vector3,weight:number){
 if(!bone.parent||from.lengthSq()<1e-8||to.lengthSq()<1e-8)return;const world=bone.getWorldQuaternion(new T.Quaternion()),parent=bone.parent.getWorldQuaternion(new T.Quaternion()),delta=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize());bone.quaternion.slerp(parent.invert().multiply(delta.multiply(world)),weight);bone.updateWorldMatrix(true,true);
}
/** Short psychic gestures raise each real hand toward its temple, using the source joint lengths. */
export function applyPsyduckMotion(rig:Rig,entity:{psychicPose?:number;stun?:number},dt:number,paused=false){
 if(rig.name!=='Psyduck'||paused)return;const motion=state(rig),target=(entity.psychicPose||0)>0&&!(entity.stun&&entity.stun>0)?1:0;motion.fold+=(target-motion.fold)*(1-Math.exp(-(target?30:24)*dt));if(motion.fold<.0001)motion.fold=0;if(!motion.head||motion.fold===0)return;rig.root.updateWorldMatrix(true,true);
 const head=motion.head.getWorldPosition(new T.Vector3()),rotation=rig.root.getWorldQuaternion(new T.Quaternion()),right=new T.Vector3(1,0,0).applyQuaternion(rotation),front=new T.Vector3(0,0,1).applyQuaternion(rotation),height=rig.height*rig.root.scale.y;
 for(const side of ['left','right']){
  const arm=rig.pose.getObjectByName(side+'_arm_01'),fore=rig.pose.getObjectByName(side+'_arm_02'),hand=rig.pose.getObjectByName(side+'_hand');if(!(arm instanceof T.Bone)||!(fore instanceof T.Bone)||!hand)continue;
  const a=arm.getWorldPosition(new T.Vector3()),b=fore.getWorldPosition(new T.Vector3()),c=hand.getWorldPosition(new T.Vector3()),sign=Math.sign(a.clone().sub(head).dot(right))||(side==='left'?1:-1),goal=head.clone().addScaledVector(right,sign*height*.16).addScaledVector(front,height*.1);goal.y+=height*.08;
  const l1=a.distanceTo(b),l2=b.distanceTo(c),direction=goal.clone().sub(a),distance=Math.min(l1+l2-.0001,Math.max(Math.abs(l1-l2)+.0001,direction.length()));if(l1<.0001||l2<.0001||distance<=0)continue;direction.normalize();
  const bend=b.clone().sub(a).addScaledVector(direction,-b.clone().sub(a).dot(direction));if(bend.lengthSq()<1e-8)bend.copy(right).multiplyScalar(sign).addScaledVector(direction,-right.dot(direction)*sign);bend.normalize();
  const along=(l1*l1-l2*l2+distance*distance)/(2*distance),elbow=a.clone().addScaledVector(direction,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along))),end=a.clone().addScaledVector(direction,distance);
  turn(arm,b.clone().sub(a),elbow.sub(a),motion.fold);const f=fore.getWorldPosition(new T.Vector3()),h=hand.getWorldPosition(new T.Vector3());turn(fore,h.sub(f),end.sub(f),motion.fold);
 }
}
