import * as T from 'three';

/** Decorative only: the playable ground remains the original rectangle. */
export function createStadium(){
 const root=new T.Group(); const seats=new T.InstancedMesh(new T.BoxGeometry(.017,.012,.016),new T.MeshStandardMaterial({roughness:.8}),336); root.add(seats); let seatIndex=0; const transform=new T.Matrix4();
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:number,glow=false)=>{
  const material=new T.MeshStandardMaterial({color,roughness:.8,...(glow?{emissive:color,emissiveIntensity:1.2}:{})});
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);root.add(mesh);return mesh;
 };
 box(.5,-.016,.5,1.24,.025,1.3,0x172435);
 for(let i=0;i<12;i++)box((i+.5)/12,-.002,.5,1/12,.002,1,i%2?0x287b69:0x247060);
 // White pitch outline and center line, team-colored technical areas.
 for(const z of [.018,.982])box(.5,.002,z,.964,.002,.004,0xc1e7d7);
 for(const x of [.018,.982,.5])box(x,.002,.5,.003,.002,.964,0xc1e7d7);
 for(const [x,color] of [[.075,0x56c6f4],[.925,0xff737e]]){
  box(x,.003,.5,.004,.002,.36,color);box(x<.5?.047:.953,.003,.32,.058,.002,.004,color);box(x<.5?.047:.953,.003,.68,.058,.002,.004,color);
 }
 const ring=new T.Mesh(new T.RingGeometry(.116,.12,64),new T.MeshBasicMaterial({color:0xc1e7d7,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(.5,.004,.5);root.add(ring);
 const disk=new T.Mesh(new T.CircleGeometry(.026,32),new T.MeshBasicMaterial({color:0xd4eee5}));disk.rotation.x=-Math.PI/2;disk.position.set(.5,.006,.5);root.add(disk);
 // Terraced seating beyond the battle bounds; no geometry obscures units.
 for(let row=0;row<4;row++)for(const side of [-1,1]){
  const z=side<0?-.045-row*.026:1.045+row*.026;
  box(.5,.014+row*.016,z,1.16,.024,.024,0x26364c);
  for(let seat=0;seat<42;seat++){transform.makeTranslation(-.055+seat*.027,.031+row*.016,z);seats.setMatrixAt(seatIndex,transform);seats.setColorAt(seatIndex++,new T.Color((seat+row)%7===0?0xd8dfd9:seat<21?0x326d9d:0x91495d));}
 }
 for(const z of [-.014,1.014]){
  box(.5,.012,z,1.05,.024,.014,0x152331);
  box(.25,.027,z,.48,.004,.016,0x45bbed,true);box(.75,.027,z,.48,.004,.016,0xf36f80,true);
 }
 // Four compact floodlight banks, kept outside the deployment area.
 for(const x of [-.055,1.055])for(const z of [-.065,1.065]){
  box(x,.065,z,.009,.13,.009,0x586e83);box(x,.13,z,.067,.022,.016,0x253c53);
  for(let lamp=0;lamp<4;lamp++)box(x-.024+lamp*.016,.132,z+.01,.011,.013,.004,0xe0f4ff,true);
 }
 return root;
}

