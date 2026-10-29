import * as T from 'three';
/** Four instanced flames make the small dodge hazard legible without per-flame draw calls. */
export function createEmberFlames(radius:number){
 const flames=new T.InstancedMesh(new T.ConeGeometry(.12,.4,5),new T.MeshStandardMaterial({color:'#ffffff',emissive:'#ff6a24',emissiveIntensity:.9,transparent:true,opacity:.85,depthWrite:false}),4);
 flames.castShadow=flames.receiveShadow=false;flames.userData.ownedMaterial=true;flames.userData.pose=new T.Object3D();flames.boundingSphere=new T.Sphere(new T.Vector3(0,.2,0),radius+1);
 for(let i=0;i<4;i++)flames.setColorAt(i,new T.Color(i%2?'#ffd16a':'#ff823b'));
 updateEmberFlames(flames,radius,0);return flames;
}
export function updateEmberFlames(flames:T.InstancedMesh,radius:number,time:number,reducedMotion=false){
 const pose=flames.userData.pose as T.Object3D,t=reducedMotion?0:time;
 for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,height=.65+.4*Math.sin(t*9+i*1.3);pose.position.set(Math.cos(a)*radius*.6,.2*height,Math.sin(a)*radius*.6);pose.scale.set(.8,height,.8);pose.rotation.set(0,a+t*.2,0);pose.updateMatrix();flames.setMatrixAt(i,pose.matrix);}
 flames.instanceMatrix.needsUpdate=true;
}
