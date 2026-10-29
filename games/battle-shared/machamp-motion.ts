import * as T from 'three';
interface GuardState {fold:number;bones:{bone:T.Bone;rotation:T.Quaternion}[];head?:T.Object3D}
interface Rig {name:string;root:T.Group;pose:T.Group;height:number;guardMotion?:GuardState}
function state(rig:Rig){
 if(!rig.guardMotion){const bones:GuardState['bones']=[];rig.pose.traverse(o=>{if(o instanceof T.Bone&&/^[LR](Arm|ForeArm)2?$/.test(o.name))bones.push({bone:o,rotation:o.quaternion.clone()});});rig.guardMotion={fold:0,bones,head:rig.pose.getObjectByName('Head')};}return rig.guardMotion;
}
export function restoreMachampBones(rig:Rig){if(rig.name!=='Machamp')return;for(const {bone,rotation}of state(rig).bones)bone.quaternion.copy(rotation);}
export function resetMachampMotion(rig:Rig){if(rig.name!=='Machamp')return;restoreMachampBones(rig);state(rig).fold=0;rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);}
function turn(bone:T.Bone,from:T.Vector3,to:T.Vector3,weight:number){
 if(from.lengthSq()<1e-8||to.lengthSq()<1e-8||!bone.parent)return;
 const world=bone.getWorldQuaternion(new T.Quaternion()),parent=bone.parent.getWorldQuaternion(new T.Quaternion()),delta=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize()),local=parent.invert().multiply(delta.multiply(world));
 bone.quaternion.slerp(local,weight);bone.updateWorldMatrix(true,true);
}
/** Bend each arm toward a cheek/chest guard using its actual joint lengths and source pose. */
export function applyMachampMotion(rig:Rig,entity:{dodgeMotion?:{kind:string;elapsed:number;duration:number}|null},dt:number,paused=false){
 if(rig.name!=='Machamp'||paused)return;const motion=state(rig),weaving=entity.dodgeMotion?.kind==='weave';motion.fold+=((weaving?1:0)-motion.fold)*(1-Math.exp(-(weaving?26:45)*dt));if(motion.fold<.0001)motion.fold=0;if(motion.fold===0||!motion.head)return;
 const u=weaving?entity.dodgeMotion!.elapsed/entity.dodgeMotion!.duration:1;rig.pose.rotation.x=.2*motion.fold;rig.pose.rotation.z=-.16*Math.sin(2*Math.PI*u)*motion.fold;rig.root.updateWorldMatrix(true,true);
 const head=motion.head.getWorldPosition(new T.Vector3()),rotation=rig.root.getWorldQuaternion(new T.Quaternion()),right=new T.Vector3(1,0,0).applyQuaternion(rotation),front=new T.Vector3(0,0,1).applyQuaternion(rotation),height=rig.height*rig.root.scale.y;
 for(const side of ['L','R'])for(const suffix of ['','2']){
  const arm=rig.pose.getObjectByName(side+'Arm'+suffix),fore=rig.pose.getObjectByName(side+'ForeArm'+suffix),hand=rig.pose.getObjectByName(side+'Hand'+suffix);if(!(arm instanceof T.Bone)||!(fore instanceof T.Bone)||!hand)continue;
  const a=arm.getWorldPosition(new T.Vector3()),b=fore.getWorldPosition(new T.Vector3()),c=hand.getWorldPosition(new T.Vector3()),sign=Math.sign(a.clone().sub(head).dot(right))||(side==='L'?1:-1),target=head.clone().addScaledVector(right,sign*height*(suffix?.22:.16)).addScaledVector(front,height*.24);target.y+=height*(suffix?-.22:.02);
  const l1=a.distanceTo(b),l2=b.distanceTo(c),direction=target.clone().sub(a),distance=Math.min(l1+l2-.0001,Math.max(Math.abs(l1-l2)+.0001,direction.length()));if(l1<.0001||l2<.0001||distance<=0)continue;direction.normalize();
  const bend=b.clone().sub(a).addScaledVector(direction,-b.clone().sub(a).dot(direction));if(bend.lengthSq()<1e-8)bend.copy(right).multiplyScalar(sign).addScaledVector(direction,-right.dot(direction)*sign);bend.normalize();
  const along=(l1*l1-l2*l2+distance*distance)/(2*distance),elbow=a.clone().addScaledVector(direction,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along))),end=a.clone().addScaledVector(direction,distance);
  turn(arm,b.clone().sub(a),elbow.sub(a),motion.fold);const foreNow=fore.getWorldPosition(new T.Vector3()),handNow=hand.getWorldPosition(new T.Vector3());turn(fore,handNow.sub(foreNow),end.sub(foreNow),motion.fold);
 }
}
