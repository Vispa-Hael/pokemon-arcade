import * as T from 'three';
/** Eight shared-geometry root shoots keep an entangling patch visible in one instanced draw. */
export function createRootPatch(radius:number){
 const roots=new T.InstancedMesh(new T.CylinderGeometry(.025,.055,.5,5),new T.MeshStandardMaterial({color:'#ffffff',emissive:'#6b8b3f',emissiveIntensity:.25,transparent:true,depthWrite:false}),8);
 roots.castShadow=roots.receiveShadow=false;roots.userData.ownedMaterial=true;roots.userData.pose=new T.Object3D();roots.boundingSphere=new T.Sphere(new T.Vector3(0,.25,0),radius+1);
 for(let i=0;i<8;i++)roots.setColorAt(i,new T.Color(i%2?'#91b45f':'#786342'));
 updateRootPatch(roots,radius,0,2.4);return roots;
}
export function updateRootPatch(roots:T.InstancedMesh,radius:number,age:number,remaining:number,reducedMotion=false){
 const pose=roots.userData.pose as T.Object3D,growth=reducedMotion?1:Math.min(1,Math.max(0,age)/.15);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;pose.position.set(Math.cos(a)*radius*(i%2?.7:.42),.25*growth,Math.sin(a)*radius*(i%2?.7:.42));pose.scale.set(1,Math.max(.001,growth),1);pose.rotation.set(.4,a,i%2?.2:-.2);pose.updateMatrix();roots.setMatrixAt(i,pose.matrix);}
 (roots.material as T.MeshStandardMaterial).opacity=Math.min(1,Math.max(0,remaining)/.3);roots.instanceMatrix.needsUpdate=true;
}
