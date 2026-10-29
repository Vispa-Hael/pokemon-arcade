import * as T from 'three';
import {expect,it} from 'vitest';
import {createModelRig} from '../games/pokemon-war/src/model-rig';
it('keeps authored root-scale animation inside a stable normalization wrapper',()=>{
 const scene=new T.Group();scene.name='modelRoot';scene.add(new T.Mesh(new T.BoxGeometry(10,10,10),new T.MeshBasicMaterial()));
 const idle=new T.AnimationClip('idle',2,[new T.VectorKeyframeTrack('modelRoot.scale',[0,1,2],[.01,.01,.01,.02,.02,.02,.01,.01,.01])]);
 const rig=createModelRig(scene,[idle]);rig.body.updateMatrixWorld(true);const before=new T.Box3().setFromObject(rig.body,true).getSize(new T.Vector3()).y;
 expect(before).toBeCloseTo(28);rig.mixer.update(.5);rig.body.updateMatrixWorld(true);const after=new T.Box3().setFromObject(rig.body,true).getSize(new T.Vector3()).y;
 expect(after).toBeCloseTo(42);expect(after).toBeLessThan(60);expect(scene.scale.x).toBe(1);
});
