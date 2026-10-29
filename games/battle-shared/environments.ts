import * as T from 'three';
import {createStadium} from './stadium';
export type BattleVenue='stadium'|'lava'|'water';

function poolTexture(lava:boolean){
 const size=128,pixels=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const wave=Math.abs(Math.sin(x*Math.PI/16+Math.sin(y*Math.PI/32)*2)+Math.sin(y*Math.PI/16+Math.cos(x*Math.PI/32)*2));
  const crack=Math.max(0,1-wave/.35),i=(y*size+x)*4;
  const base=lava?[96,16,12]:[22,104,153],glow=lava?[159,160,36]:[90,120,94];
  for(let c=0;c<3;c++)pixels[i+c]=base[c]+glow[c]*crack;
  pixels[i+3]=255;
 }
 const texture=new T.DataTexture(pixels,size,size,T.RGBAFormat);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(8,6);texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.needsUpdate=true;return texture;
}

/** Decorative scenery; simulation retains one supported rectangular fighting area. */
export function createBattleEnvironment(venue:BattleVenue):T.Group {
 const root=new T.Group();root.name=venue;
 if(venue==='stadium'){
  const stadium=createStadium();stadium.scale.set(58,32,32);stadium.position.set(-29,0,-16);root.add(stadium);return root;
 }
 const lava=venue==='lava';
 const mat=(color:string,glow=0)=>new T.MeshStandardMaterial({color,roughness:lava?.85:.3,emissive:color,emissiveIntensity:glow});
 const stone=mat(lava?'#3b292d':'#e5e5ca'),trim=mat(lava?'#ec9c42':'#66dce8',.15),dark=mat(lava?'#201f26':'#2d7d94');
 const block=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,material:T.Material,obstruction=false)=>{
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.obstruction=obstruction;root.add(mesh);return mesh;
 };
 block('battle-platform',0,-.45,0,57,1,31,stone);
 block('arena-foundation',0,-1.2,0,59,.6,33,dark);
 const surface=mat('#ffffff',lava?.6:0);surface.map=poolTexture(lava);if(lava)surface.emissiveMap=surface.map;
 const pool=new T.Mesh(new T.PlaneGeometry(150,120),surface);pool.name=lava?'lava-sea':'gym-pool';pool.rotation.x=-Math.PI/2;pool.position.y=-1.55;root.add(pool);root.userData.surface=surface;
 for(const z of [-15,15])block('edge-trim',0,.08,z,56,.08,.16,trim);
 for(const x of [-28,28])block('edge-trim',x,.08,0,.16,.08,30,trim);
 const ring=new T.Mesh(new T.RingGeometry(4.5,4.58,80),trim);ring.rotation.x=-Math.PI/2;ring.position.y=.065;root.add(ring);
 block('center-line',0,.07,0,.12,.03,30,trim);
 for(const x of [-32,32])for(const z of [-19,19]){
  block('corner-pillar',x,2,z,1.5,6,1.5,dark,true);block('pillar-cap',x,5.1,z,2,.3,2,trim,true);
  if(lava){
   const flame=new T.Mesh(new T.ConeGeometry(.7,2.8,10),mat('#ffb84c',2));flame.position.set(x,6.5,z);root.add(flame);
   const light=new T.PointLight('#ff8433',75,28,2);light.position.set(x,6,z);root.add(light);
  }else{
   const sphere=new T.Mesh(new T.SphereGeometry(.7,20,12),mat('#8feaff',.8));sphere.position.set(x,6,z);root.add(sphere);
  }
 }
 if(lava){
  const rock=mat('#382d37');for(let i=0;i<16;i++){
   const a=i*Math.PI/8,mountain=new T.Mesh(new T.ConeGeometry(4+i%3,10+i%4,7),rock);
   mountain.position.set(Math.cos(a)*57,2,Math.sin(a)*45);mountain.userData.obstruction=true;root.add(mountain);
  }
 }else{
  for(let i=0;i<10;i++){const x=-25+i*5.5;block('pool-step',x,-.8,-22,4,.5,3,stone);block('spectator-seat',x,.4,-27,4,.5,1.8,trim,true);}
  for(const side of [-1,1])block('pool-wall',0,.7,side*35,80,3,1.5,stone,true);
 }
 return root;
}
