import * as T from 'three';
interface SerpentState {bones:{bone:T.Bone;rotation:T.Quaternion}[];coil:number;swing:number}
interface Rig {name:string;root:T.Group;pose:T.Group;serpentMotion?:SerpentState}
interface Action {windup?:number;serpentWindupTotal?:number;attackMove?:string;cast?:{name:string;t:number;total:number}|null;tailSwing?:number;coilPose?:number;stun?:number}
function state(rig:Rig){
 if(!rig.serpentMotion){const bones:SerpentState['bones']=[];rig.pose.traverse(object=>{if(object instanceof T.Bone&&/^Tail\d+_/.test(object.name))bones.push({bone:object,rotation:object.quaternion.clone()});});rig.serpentMotion={bones,coil:0,swing:0};}return rig.serpentMotion;
}
export function restoreSeviperTail(rig:Rig){if(rig.name==='Seviper')for(const {bone,rotation}of state(rig).bones)bone.quaternion.copy(rotation);}
export function resetSeviperMotion(rig:Rig){if(rig.name!=='Seviper')return;restoreSeviperTail(rig);state(rig).coil=state(rig).swing=0;rig.pose.position.y=0;}
/** Animate the real tail chain, keeping source clips and each clone's offsets independent. */
export function applySeviperMotion(rig:Rig,entity:Action,paused=false){
 if(rig.name!=='Seviper'||paused)return;const motion=state(rig);let coil=0,swing=0;
 const cast=entity.cast||(entity.windup&&entity.attackMove?{name:entity.attackMove,t:entity.windup,total:entity.serpentWindupTotal||entity.windup}:null);
 if(!(entity.stun&&entity.stun>0)){
  if(cast?.name==='Coil')coil=.14*Math.sin((1-cast.t/cast.total)*Math.PI/2);else coil=.14*Math.min(1,(entity.coilPose||0)/.7);
  if(cast?.name==='Poison Tail'){const u=1-cast.t/cast.total;swing=u<=.65?-.25*Math.sin(u/.65*Math.PI/2):-.25+.8*(u-.65)/.35;}
  else if((entity.tailSwing||0)>0){const remaining=Math.min(1,entity.tailSwing!/.32);swing=.55*Math.cos((1-remaining)*Math.PI*1.3)*remaining;}
 }
 motion.coil=coil;motion.swing=swing;rig.root.updateWorldMatrix(true,true);
 const rootRotation=rig.root.getWorldQuaternion(new T.Quaternion()),bendAxis=new T.Vector3(1,0,0).applyQuaternion(rootRotation),up=new T.Vector3(0,1,0),point=new T.Vector3(),end=rig.pose.getObjectByName('EndTail16_00');
 const floor=()=>{let y=Infinity;for(const {bone}of motion.bones)y=Math.min(y,bone.getWorldPosition(point).y);if(end)y=Math.min(y,end.getWorldPosition(point).y);return y;},before=floor();
 for(let i=0;i<motion.bones.length;i++){
  const bone=motion.bones[i].bone;if(!bone.parent)continue;const angle=swing*.18*(.7+.3*i/Math.max(1,motion.bones.length-1)),world=bone.getWorldQuaternion(new T.Quaternion()),parent=bone.parent.getWorldQuaternion(new T.Quaternion()),bend=new T.Quaternion().setFromAxisAngle(bendAxis,.045+coil),turn=new T.Quaternion().setFromAxisAngle(up,angle);
  bone.quaternion.copy(parent.invert().multiply(turn.multiply(bend).multiply(world)));bone.updateWorldMatrix(true,true);
 }
 const after=floor();if(Number.isFinite(before)&&Number.isFinite(after))rig.pose.position.y-=(after-before)/rig.root.scale.y;
}
