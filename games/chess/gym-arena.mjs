import * as THREE from 'three';
export function createGymArena(scene,squares){
 const group=new THREE.Group();scene.add(group);let theme='classic',water=null;const animated=[];
 const palettes={water:[0x57cbea,0x11658a],fire:[0xf3ad63,0x7b342e],grass:[0xb6d6a4,0x355e48],electric:[0xf7db7c,0x435061],rock:[0xe1c6a1,0x6e6153],psychic:[0xd3b9ed,0x665081],ghost:[0xabb2ce,0x37334e],dragon:[0xb6cbe0,0x374d69],champion:[0xf2dfae,0x504a3c],classic:[0xdedccc,0x365651]};
 function mesh(geometry,color,x,y,z){const m=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.5,metalness:.15}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m}
 function clear(){group.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}});group.clear();animated.length=0;water=null}
 function set(id){if(theme===id&&group.children.length)return;clear();theme=id;const palette=palettes[id]||palettes.classic;
 for(let i=0;i<64;i++){const m=squares[i];m.userData.baseColor=palette[((i>>3)+i%8)%2];m.material.color.setHex(m.userData.baseColor);m.material.transparent=id==='water';m.material.opacity=id==='water'?.78:1;m.material.roughness=id==='water'?.15:.35;m.material.metalness=id==='water'?.35:.1;m.material.needsUpdate=true}
 if(id==='classic')return;
 if(id==='water'||id==='fire'){
  const lava=id==='fire';water=new THREE.Mesh(new THREE.PlaneGeometry(12,12,52,52),new THREE.ShaderMaterial({transparent:true,uniforms:{time:{value:0},colorA:{value:new THREE.Color(lava?0xa72f17:0x0a5575)},colorB:{value:new THREE.Color(lava?0xffbc4a:0x6de4ec)}},vertexShader:'uniform float time; varying vec2 v; void main(){v=uv;vec3 p=position;p.z+=sin(p.x*2.8+time)*.035+cos(p.y*2.2-time*.7)*.03;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'uniform float time;uniform vec3 colorA;uniform vec3 colorB;varying vec2 v;void main(){float rip=sin(v.x*90.+time*1.3+sin(v.y*40.+time))*cos(v.y*70.-time);float caustic=pow(max(0.,rip),5.);gl_FragColor=vec4(mix(colorA,colorB,.24+caustic*.65),.94);}' }));water.rotation.x=-Math.PI/2;water.position.y=-.09;group.add(water);
  for(const side of [-1,1])mesh(new THREE.BoxGeometry(.3,.45,11.7),lava?0x55403c:0xc0e5e5,side*5.8,-.12,0);
 }
 for(let corner=0;corner<4;corner++){
  const x=corner%2?5:-5,z=corner<2?-5:5;
  mesh(new THREE.CylinderGeometry(.34,.48,.35,12),palette[1],x,-.05,z);
  if(id==='water'){
   const arch=mesh(new THREE.TorusGeometry(.6,.075,8,24,Math.PI),0xb4e2ea,x,.75,z);arch.rotation.y=corner%2?Math.PI/2:0;
   for(let n=0;n<12;n++){const drop=mesh(new THREE.SphereGeometry(.035,6,6),0x96eeff,x,.25,z);drop.material.emissive.setHex(0x126073);animated.push({object:drop,kind:'fountain',x,z,phase:n/12*Math.PI*2+corner})}
   for(let n=0;n<4;n++){const coral=mesh(new THREE.ConeGeometry(.12,.5+n*.13,5),n%2?0xb887d2:0x6ac9b2,x+Math.sin(n*2)*.5,.12,z+Math.cos(n*2)*.5);coral.rotation.z=(n-1.5)*.2}
  }else if(id==='grass'){
   mesh(new THREE.CylinderGeometry(.12,.17,.8,7),0x786248,x,.4,z);for(let n=0;n<3;n++)mesh(new THREE.SphereGeometry(.55-n*.1,8,6),0x408563,x,.85+n*.3,z);
   for(let n=0;n<6;n++){const leaf=mesh(new THREE.OctahedronGeometry(.09),0xa9d6a0,x,.4,z);animated.push({object:leaf,kind:'orbit',x,z,phase:n,range:.8})}
  }else if(id==='rock'||id==='dragon'){
   for(let n=0;n<3;n++){const rock=mesh(new THREE.DodecahedronGeometry(.38+n*.1,0),palette[n%2],x+(n-1)*.35,.15+n*.17,z);rock.scale.y=1.4+n*.3;rock.rotation.set(n*.4,n*.9,n*.2)}
  }else{
   const pillar=mesh(new THREE.CylinderGeometry(.2,.32,1.2,8),palette[1],x,.55,z);
   mesh(new THREE.TorusGeometry(.23,.04,8,20),palette[0],x,1.2,z).rotation.x=Math.PI/2;
   const orb=mesh(new THREE.IcosahedronGeometry(.22,1),palette[0],x,1.5,z);orb.material.emissive.setHex(palette[0]);orb.material.emissiveIntensity=.6;animated.push({object:orb,kind:'hover',x,z,phase:corner});
   if(id==='electric'){const points=[];for(let n=0;n<8;n++)points.push(new THREE.Vector3(x+(n%2?.06:-.06),.6+n*.12,z));const bolt=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0xffec9c}));group.add(bolt);animated.push({object:bolt,kind:'pulse',phase:corner})}
  }
 }
 if(id==='psychic'||id==='ghost'||id==='champion')for(let i=0;i<2;i++){const ring=mesh(new THREE.TorusGeometry(5.3+i*.25,.016,6,80),palette[0],0,-.03+i*.04,0);ring.rotation.x=Math.PI/2;animated.push({object:ring,kind:'rune',phase:i})}
 }
 function update(time){if(water)water.material.uniforms.time.value=time;for(const a of animated){const t=time+a.phase,o=a.object;if(a.kind==='fountain'){o.position.set(a.x+Math.sin(t*1.6)*.48,.15+Math.max(0,Math.sin(t*1.6))*1.15,a.z+Math.cos(t*1.6)*.12)}else if(a.kind==='orbit'){o.position.set(a.x+Math.sin(t*.5)*a.range,.15+(Math.sin(t*.7)+1)*.6,a.z+Math.cos(t*.5)*a.range);o.rotation.y=t}else if(a.kind==='hover'){o.position.y=1.5+Math.sin(t)*.11;o.rotation.y=t*.5}else if(a.kind==='pulse')o.material.opacity=.5+Math.sin(t*2)*.25;else if(a.kind==='rune')o.rotation.z=time*(a.phase?-.06:.06)}}
 return {set,update,get theme(){return theme},group};
}
