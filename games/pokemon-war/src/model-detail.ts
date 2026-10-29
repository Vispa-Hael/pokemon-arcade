import * as T from 'three';

/** Retain authored geometry, color, normal and roughness maps; improve their sampling. */
export function refineModel(root:T.Object3D,anisotropy:number){
 const seen=new Set<T.Material>();
 root.traverse(object=>{
  if(!(object instanceof T.Mesh))return;
  for(const material of Array.isArray(object.material)?object.material:[object.material]){
   if(seen.has(material))continue;seen.add(material);
   for(const value of Object.values(material))if(value instanceof T.Texture){value.anisotropy=Math.min(8,anisotropy);value.magFilter=T.LinearFilter;value.minFilter=T.LinearMipmapLinearFilter;value.generateMipmaps=true;value.needsUpdate=true;}
   if(material instanceof T.MeshStandardMaterial){material.roughness=Math.max(.38,material.roughness);material.envMapIntensity=.65;material.needsUpdate=true;}
  }
 });
}
