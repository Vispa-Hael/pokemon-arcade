import * as T from 'three';
import {dodgeLift,type SpeciesDodge} from './dodges';
interface WingState {bones:{bone:T.Bone;rotation:T.Quaternion;side:number}[]}
interface Rig {name:string;root:T.Group;pose:T.Group;height:number;wingMotion?:WingState}
function state(rig:Rig){
 if(!rig.wingMotion){const bones:WingState['bones']=[];rig.pose.traverse(object=>{if(object instanceof T.Bone&&(rig.name==='Aerodactyl'?/^[LR]Shoulder$/:rig.name==='Charizard'?/^(left|right)_wing_a_01$/:/^(left|right)_wing_01$/).test(object.name))bones.push({bone:object,rotation:object.quaternion.clone(),side:object.name.startsWith('left')||object.name.startsWith('L')?1:-1});});rig.wingMotion={bones};}return rig.wingMotion;
}
/** Remove only our joint offsets before the authored clip mixer evaluates the source pose. */
export function restoreCharizardWings(rig:Rig){if(['Charizard','Dragonite','Articuno','Aerodactyl'].includes(rig.name))for(const {bone,rotation}of state(rig).bones)bone.quaternion.copy(rotation);}
export function resetCharizardMotion(rig:Rig){if(!['Charizard','Dragonite','Articuno','Aerodactyl'].includes(rig.name))return;restoreCharizardWings(rig);rig.pose.position.set(0,0,0);rig.pose.rotation.set(0,0,0);}
export function applyCharizardMotion(rig:Rig,entity:{dodgeMotion?:SpeciesDodge|null},paused=false){
 if(!['Charizard','Dragonite','Articuno','Aerodactyl'].includes(rig.name)||paused)return;const dodge=entity.dodgeMotion;if(dodge?.kind!==(rig.name==='Aerodactyl'?'cliff-cut':rig.name==='Articuno'?'frost-swoop':rig.name==='Dragonite'?'sky-bank':'wing-vault')){rig.pose.position.set(0,0,0);return;}
 const u=Math.min(1,dodge.elapsed/dodge.duration),arc=Math.sin(Math.PI*u);rig.pose.position.set(0,dodgeLift(dodge,rig.height),0);rig.pose.rotation.x=(rig.name==='Aerodactyl'?.3:rig.name==='Articuno'?-.08:rig.name==='Dragonite'?-.16:.25)*arc;rig.pose.rotation.z=rig.name==='Aerodactyl'?.45*Math.sin(2*Math.PI*u):rig.name==='Articuno'?-.25*Math.sin(2*Math.PI*u):rig.name==='Dragonite'?-.48*arc:-.25*Math.sin(2*Math.PI*u);
 rig.root.updateWorldMatrix(true,true);const axis=new T.Vector3(0,0,1).applyQuaternion(rig.root.getWorldQuaternion(new T.Quaternion()));
 for(const {bone,side}of state(rig).bones){if(!bone.parent)continue;const world=bone.getWorldQuaternion(new T.Quaternion()),parent=bone.parent.getWorldQuaternion(new T.Quaternion()),flap=new T.Quaternion().setFromAxisAngle(axis,side*(rig.name==='Aerodactyl'?-.8*arc:rig.name==='Articuno'?(.5+.35*Math.sin(2*Math.PI*u))*arc:(rig.name==='Dragonite'?.85:.65)*Math.sin((rig.name==='Dragonite'?4:2)*Math.PI*u)*arc));bone.quaternion.copy(parent.invert().multiply(flap.multiply(world)));bone.updateWorldMatrix(true,true);}
}
