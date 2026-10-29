import * as THREE from 'three';
export const attackStyles={
 3:['Razor Leaf',0x87e894,'leaf'],6:['Flame Burst',0xff994c,'fire'],9:['Water Pulse',0x72d5ff,'water'],25:['Thunder Shock',0xffe46a,'electric'],
 38:['Flame Burst',0xffb06c,'fire'],65:['Psychic',0xcf9aff,'psychic'],94:['Shadow Burst',0xb58bff,'psychic'],133:['Quick Attack',0xffdfaa,'physical'],
 143:['Body Slam',0xdfecff,'physical'],149:['Dragon Rush',0x8bbcff,'electric'],150:['Psystrike',0xd3a4ff,'psychic'],151:['Aura Pulse',0xffb9dc,'psychic']
};
for(const id of [7,55,117,121,131,141])attackStyles[id]=['Water Surge',0x70dcff,'water'];
for(const id of [74,75,76,95,142])attackStyles[id]=['Stone Crash',0xe0c59a,'physical'];
for(const id of [26,82,101,125,135])attackStyles[id]=['Thunder Wave',0xffe46a,'electric'];
for(const id of [1,45,71,103,114])attackStyles[id]=['Leaf Storm',0x87e894,'leaf'];
for(const id of [96,97,122])attackStyles[id]=['Psychic Pulse',0xcf9aff,'psychic'];
for(const id of [92,93])attackStyles[id]=['Phantom Ambush',0xb58bff,'psychic'];
for(const id of [4,59,78,126])attackStyles[id]=['Fire Rush',0xff994c,'fire'];
for(const id of [147,148])attackStyles[id]=['Dragon Pulse',0x8bbcff,'electric'];
export function createBattleEffects(scene){
 const active=[];
 function remove(e){scene.remove(e.group);e.group.traverse(o=>o.geometry?.dispose());e.material.dispose()}
 function add(id,start,duration,kind){const style=attackStyles[id]||attackStyles[133];const material=new THREE.MeshBasicMaterial({color:style[1],transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending});const group=new THREE.Group();scene.add(group);const e={group,material,start,duration,kind,type:style[2]};active.push(e);return e}
 function projectile(from,to,id,now){
  const e=add(id,now,290,'projectile');e.from=from.clone().add(new THREE.Vector3(0,.55,0));e.to=to.clone().add(new THREE.Vector3(0,.55,0));
  for(let i=0;i<14;i++){const geo=e.type==='leaf'?new THREE.OctahedronGeometry(.08):e.type==='electric'?new THREE.BoxGeometry(.035,.035,.18):new THREE.SphereGeometry(i===0?.13:.06,8,6);const m=new THREE.Mesh(geo,e.material);e.group.add(m)}
 }
 function impact(index,id,now){
  const e=add(id,now,620,'impact');e.group.position.set(index%8-3.5,.48,(index>>3)-3.5);
  for(let i=0;i<26;i++){const m=new THREE.Mesh(e.type==='leaf'?new THREE.OctahedronGeometry(.075):new THREE.IcosahedronGeometry(.055),e.material);const angle=i*2.39996;m.userData.velocity=new THREE.Vector3(Math.cos(angle),.25+(i%5)*.2,Math.sin(angle)).multiplyScalar(.65+(i%4)*.12);e.group.add(m)}
  for(let i=0;i<2;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.16,.022,6,40),e.material);ring.rotation.x=Math.PI/2;ring.position.y=-.28+i*.12;ring.userData.ring=i+1;e.group.add(ring)}
  const glow=new THREE.PointLight(attackStyles[id]?.[1]||0xffdd99,2,3,2);e.group.add(glow);
 }
 function charge(position,id,now){
  const e=add(id,now,650,'charge');e.group.position.copy(position);
  for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.22+i*.06,.014,5,36),e.material);ring.rotation.set(i*Math.PI/3,Math.PI/3,0);e.group.add(ring)}
 }
 function debris(index,id,now){
  const e=add(id,now,1150,'debris');e.group.position.set(index%8-3.5,.45,(index>>3)-3.5);e.material.color.setHex(0xc3cbd1);e.material.blending=THREE.NormalBlending;
  for(let i=0;i<22;i++){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.035+(i%4)*.012,0),e.material),a=i*2.39996;m.userData.velocity=new THREE.Vector3(Math.cos(a)*(.3+i%3*.15),.6+(i%5)*.13,Math.sin(a)*(.3+i%3*.15));e.group.add(m)}
 }
 function update(now){for(let k=active.length-1;k>=0;k--){const e=active[k],t=Math.max(0,Math.min(1,(now-e.start)/e.duration));e.material.opacity=(1-t)*.85;
  if(e.kind==='charge'){e.material.opacity=Math.sin(t*Math.PI)*.75;e.group.rotation.y=t*3;e.group.children.forEach((m,i)=>{m.rotation.z=t*5+i;m.scale.setScalar(.6+Math.sin(t*Math.PI)*.8)})}
  else if(e.kind==='debris'){e.material.opacity=t<.65?.8:(1-t)/.35*.8;for(const m of e.group.children){m.position.copy(m.userData.velocity).multiplyScalar(t);m.position.y=Math.max(-.34,m.position.y-t*t*1.8);m.rotation.set(t*9,t*7,t*4)}}
  else if(e.kind==='projectile'){e.group.children.forEach((m,i)=>{const p=Math.max(0,t-i*.025);m.position.lerpVectors(e.from,e.to,p);const wave=Math.sin(p*15+i)*.07;m.position.y+=Math.sin(p*Math.PI)*.18+wave;if(e.type==='electric')m.position.x+=Math.sin(i*3.5)*.07;else m.position.x+=Math.sin(i*2.4+t*8)*.035;m.rotation.set(t*5+i,t*3+i,t*8);m.scale.setScalar((1-i*.045)*(e.type==='fire'?1.2:1))})}
  else for(const m of e.group.children){if(m.isLight){m.intensity=(1-t)*2;continue}if(m.userData.ring){m.scale.setScalar(1+t*(m.userData.ring===1?7:5));continue}m.position.copy(m.userData.velocity).multiplyScalar(t);m.position.y-=t*t*.4;m.rotation.set(t*7,t*5,t*3);m.scale.setScalar(1-t*.6)}
  if(t>=1){remove(e);active.splice(k,1)}
 }}
 function clear(){for(const e of active)remove(e);active.length=0}
 return {projectile,impact,charge,debris,update,clear,get count(){return active.length}};
}
