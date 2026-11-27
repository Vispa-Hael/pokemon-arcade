import * as T from 'three';
interface ClamState {head:T.Bone|null;scale:T.Vector3}
interface Rig {name:string;root:T.Group;pose:T.Group;height:number;clamMotion?:ClamState}
function state(rig:Rig){if(!rig.clamMotion){let head:T.Bone|null=null;rig.pose.traverse(o=>{if(o instanceof T.Bone&&o.name==='head')head=o;});rig.clamMotion={head,scale:head?(head as T.Bone).scale.clone():new T.Vector3(1,1,1)};}return rig.clamMotion;}
/** Restore our head offset before the source mixer writes its authored tracks. */
export function restoreCloysterHead(rig:Rig){if(rig.name!=='Cloyster')return;const s=state(rig);s.head?.scale.copy(s.scale);}
export function resetCloysterMotion(rig:Rig){if(rig.name==='Cloyster')restoreCloysterHead(rig);}
/** The inner head tucks into the existing shell; shell geometry and collision size stay intact. */
export function applyCloysterMotion(rig:Rig,e:{dodgeMotion?:{kind:string;elapsed:number;duration:number}|null},paused=false){
 if(rig.name!=='Cloyster'||paused)return;const s=state(rig),d=e.dodgeMotion?.kind==='shell-shunt'?e.dodgeMotion:null,t=d?.elapsed||0,fold=d?Math.max(0,Math.min(1,t/.1,(.7-t)/.28)):0;
 if(s.head)s.head.scale.copy(s.scale).multiplyScalar(1-.65*fold);rig.pose.rotation.x=-.14*fold;rig.pose.rotation.z=.2*fold;rig.pose.position.set(0,-rig.height*.025*fold,0);
}
