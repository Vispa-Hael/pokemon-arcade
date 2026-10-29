import * as T from 'three';
/** One instanced mesh per wake patch, with a shared geometry/material for six low ice crystals. */
export function createFrostPatch(radius:number){
 const crystals=new T.InstancedMesh(new T.OctahedronGeometry(.16),new T.MeshStandardMaterial({color:'#c6f5ff',emissive:'#83dfff',emissiveIntensity:.5,transparent:true,opacity:.8,depthWrite:false}),6),pose=new T.Object3D();crystals.castShadow=crystals.receiveShadow=false;crystals.userData.ownedMaterial=true;crystals.boundingSphere=new T.Sphere(new T.Vector3(),radius+1);
 for(let i=0;i<6;i++){const a=i*Math.PI/3;pose.position.set(Math.cos(a)*radius*.6,.09,Math.sin(a)*radius*.6);pose.rotation.set(.15,a,.2);pose.scale.set(.7,1.2,.7);pose.updateMatrix();crystals.setMatrixAt(i,pose.matrix);}crystals.instanceMatrix.needsUpdate=true;return crystals;
}
export function updateFrostPatch(crystals:T.InstancedMesh,remaining:number){(crystals.material as T.MeshStandardMaterial).opacity=.8*Math.min(1,Math.max(0,remaining/.5));}
