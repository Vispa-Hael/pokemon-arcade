import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
/** Present unengaged Pokémon toward the elevated spectator; combat owns their heading. */
export function facePokemon(body:T.Object3D,heading?:number){
 body.rotation.set(heading===undefined?-T.MathUtils.degToRad(25):0,heading??0,0);
}
/** Keep normalization outside authored animation tracks, including root scale tracks. */
export function createModelRig(source:T.Group,clips:T.AnimationClip[],height=28,measurement:'fit'|'height'='fit'){
 const model=clone(source),mixer=new T.AnimationMixer(model),actions=Object.fromEntries(clips.map(clip=>[clip.name.toLowerCase(),mixer.clipAction(clip)]));
 actions.idle?.play();mixer.update(0);model.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(model,true),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),scale=height/(measurement==='height'?Math.max(size.y,.01):Math.max(size.y,size.x*.8,size.z*.8,.01));
 const normalized=new T.Group();normalized.scale.setScalar(scale);normalized.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);normalized.add(model);
 const body=new T.Group();body.add(normalized);return {body,mixer,actions};
}
