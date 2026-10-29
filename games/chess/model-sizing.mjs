import {Box3,Vector3} from 'three';

// Piece hierarchy is intentional: pawns are small, major pieces are substantial.
// Wing/tail spans have a separate allowance and never stretch the model.
export const figureProfiles={
 3:{height:.85,width:1.55,depth:2.5},
 6:{height:1.15,width:1.7,depth:2.3},
 9:{height:1.02,width:1.35,depth:1.65},
 25:{height:.55,width:.8,depth:1},
 38:{height:.95,width:1.85,depth:2.5},
 65:{height:1.05,width:1.4,depth:1.6},
 94:{height:1.02,width:1.4,depth:1.6},
 133:{height:.55,width:.8,depth:1},
 143:{height:1.05,width:1.45,depth:1.6},
 149:{height:1.15,width:1.4,depth:1.8},
 150:{height:1.15,width:1.3,depth:1.8},
 151:{height:1.02,width:1.1,depth:2}
};
export function measureFigure(root,id,role){
 root.updateMatrixWorld(true);
 root.traverse(mesh=>{if(mesh.isSkinnedMesh){mesh.skeleton.update();mesh.computeBoundingBox()}});
 const bounds=new Box3().setFromObject(root);
 const size=bounds.getSize(new Vector3());
 const baseProfile=figureProfiles[id]||{height:role==='k'?1.15:1.02,width:1.55,depth:2.5};const profile=role==='p'?{height:.55,width:.8,depth:1}:baseProfile;
 const scale=Math.min(profile.height/size.y,profile.width/size.x,profile.depth/size.z);
 const xs=[],zs=[],point=new Vector3();
 root.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.visible)return;
  mesh.skeleton?.update();
  const count=mesh.geometry.attributes.position.count;
  // Sampling is only performed once per species, never on every move/frame.
  const stride=Math.max(1,Math.floor(count/2500));
  for(let i=0;i<count;i+=stride){mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld);xs.push(point.x);zs.push(point.z)}
 });
 xs.sort((a,b)=>a-b);zs.sort((a,b)=>a-b);
 const median=a=>a.length?a[Math.floor(a.length/2)]:0;
 return {scale,x:-median(xs)*scale,y:.19-bounds.min.y*scale,z:-median(zs)*scale,size:size.multiplyScalar(scale)};
}
