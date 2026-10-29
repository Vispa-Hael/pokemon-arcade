import {createFrostPatch,updateFrostPatch} from '../../battle-shared/frost-field';
import {createRootPatch,updateRootPatch} from '../../battle-shared/root-field';
import {dodgeLift,mindSlipWard,pivotReady,PIVOT_GUARD_COS} from '../../battle-shared/dodges';
export * as shadows from '../../battle-shared/shadow-step';
import {createEmberFlames,updateEmberFlames} from '../../battle-shared/ember-field';
export * as speciesTactics from '../../battle-shared/species-tactics';
export * as dodges from '../../battle-shared/dodges';
export * as signatures from '../../battle-shared/signature-moves';
import {shotElevation,weakPoint as physicalWeakPoint} from '../../battle-shared/size-combat';
import {BattleSpectator,applyImpactShake} from '../../battle-shared/spectator';
export * as theatre from '../../battle-shared/theatre';
export * as tactics from '../../battle-shared/tactics';
export * as sizeCombat from '../../battle-shared/size-combat';
import {createBattleEnvironment} from '../../battle-shared/environments';
export {default as battleCatalog} from '../../battle-shared/catalog.json';
export * as abilities from '../../battle-shared/abilities';
export {battleScale} from '../../battle-shared/scale';
export * as scenarios from '../../battle-shared/war-scenario';
export * as deployment from '../../battle-shared/deployment';

import * as T from 'three';

import {loadCharacters,updateCharacter,rigDiagnostics,cloneCharacter} from './characters.js';

import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const ARENA_SCALE=Math.sqrt(3);

const mats=new Map();

const material=(color,opts={})=>{const key=color+JSON.stringify(opts);if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color,roughness:.74,...opts}));return mats.get(key)};

const sphere=new T.SphereGeometry(1,24,16), box=new T.BoxGeometry(1,1,1);

function mesh(parent,geo,color,pos=[0,0,0],scale=[1,1,1],opts={}){const m=new T.Mesh(geo,material(color,opts));m.position.set(...pos);m.scale.set(...scale);let effect=false;for(let node=parent;node;node=node.parent)if(node.userData.visualEffect){effect=true;break;}m.castShadow=!effect;m.receiveShadow=!effect;parent.add(m);return m}

const ball=(p,c,x,y,z,sx,sy,sz,opts={})=>mesh(p,sphere,c,[x,y,z],[sx,sy,sz],opts);

const block=(p,c,x,y,z,sx,sy,sz)=>mesh(p,box,c,[x,y,z],[sx,sy,sz]);

function rod(p,a,b,r,c,r2=r){let d=new T.Vector3(...b).sub(new T.Vector3(...a));let m=mesh(p,new T.CylinderGeometry(r2,r,d.length(),12),c);m.position.copy(new T.Vector3(...a).addScaledVector(d,.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m}

function line(p,points,c,r=.025){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),24,r,6,false),c)}

function ring(p,r,t,c,y=0,opts={}){let m=mesh(p,new T.TorusGeometry(r,t,8,72),c,[0,y,0],[1,1,1],opts);m.rotation.x=-Math.PI/2;return m}

const group=p=>{let g=new T.Group();p.add(g);return g};

function seeded(){let s=87942;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}

function groundTexture(){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),r=seeded();x.fillStyle='#9a9b68';x.fillRect(0,0,512,512);for(let i=0;i<18000;i++){x.fillStyle=['#787f50','#b8b47d','#8a925b','#c3ba89'][i%4];x.globalAlpha=.1+r()*.22;let s=1+r()*5;x.fillRect(r()*512,r()*512,s,s)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(6*ARENA_SCALE,4*ARENA_SCALE);return t}

export class View{

constructor(canvas){this.disposed=false;this.canvas=canvas;this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.05;this.scene=new T.Scene();this.scene.background=new T.Color('#9abcb5');this.scene.fog=new T.Fog('#9abcb5',95,190);this.camera=new T.PerspectiveCamera(40,1,.1,280);this.battleCamera=this.camera;this.spectator=new BattleSpectator();this.spectatorMode='battle';this.camera.position.set(0,32,31);this.camera.lookAt(0,0,0);this.scene.add(new T.HemisphereLight('#e7f7ff','#536342',1.5));const sun=new T.DirectionalLight('#ffe5b5',2.3);sun.position.set(-14,24,12).multiplyScalar(ARENA_SCALE);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-44,right:44,top:40,bottom:-40,near:1,far:135});sun.shadow.normalBias=.04;sun.shadow.bias=-.00015;this.scene.add(sun);const rim=new T.DirectionalLight('#a0d9ec',1.4);rim.position.set(15,9,-12);this.scene.add(rim);this.assets=new Map();this.pendingModels=new Map();this.modelQueue=[];this.activeModelLoads=0;this.ready=this.prepare(['Pikachu','Blastoise']);this.instances=new Map();this.models=new Map();this.projectiles=new Map();this.playerFieldViews=new Map();this.castRing=ring(this.scene,1.05,.04,'#ffffff',.1,{emissive:'#ffffff',emissiveIntensity:1.2});this.castRing.material=this.castRing.material.clone();this.castRing.visible=false;this.chargeAura=group(this.scene);for(let i=0;i<3;i++){const halo=ring(this.chargeAura,.42+i*.12,.018,'#ffffff',0,{emissive:'#ffffff',emissiveIntensity:2,transparent:true,opacity:.55,depthWrite:false});halo.material=halo.material.clone();halo.rotation.set(i*.9,.5+i,0);}this.chargeAura.visible=false;this.attackLight=new T.PointLight('#ffffff',0,12,2);this.scene.add(this.attackLight);this.warnings=new Map();this.damage=new Map();this.clock=0;this.impacts=[];this.environment();this.mergeScenery();this.effects=new T.Group();this.effects.userData.visualEffect=true;this.scene.add(this.effects);this.target=ring(this.scene,.9,.024,'#d6fc8b',.08,{emissive:'#9adf52',emissiveIntensity:1.3});this.arrow=mesh(this.scene,new T.ConeGeometry(.11,.35,3),'#ecffb5');this.arrow.rotation.x=Math.PI/2;const pg=new T.BufferGeometry();this.particlePositions=new Float32Array(1800);this.particleColors=new Float32Array(1800);pg.setAttribute('position',new T.BufferAttribute(this.particlePositions,3));pg.setAttribute('color',new T.BufferAttribute(this.particleColors,3));this.particles=new T.Points(pg,new T.PointsMaterial({vertexColors:true,size:.12,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false}));this.scene.add(this.particles);this.temp=new T.Vector3();this.resize();this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas.parentElement);this.onContextLost=e=>{e.preventDefault();if(!this.disposed)document.getElementById('toast').textContent='3D graphics paused — reload the app to restore the renderer.';};canvas.addEventListener('webglcontextlost',this.onContextLost);}

ensureCharacter(name){if(this.disposed)return Promise.resolve(undefined);
 if(this.assets.has(name))return Promise.resolve(this.assets.get(name));
 if(!this.pendingModels.has(name)){const request=new Promise((resolve,reject)=>{this.modelQueue.push({name,resolve,reject});});this.pendingModels.set(name,request);this.pumpModels();}
 return this.pendingModels.get(name);
}
pumpModels(){while(!this.disposed&&this.activeModelLoads<2&&this.modelQueue.length){const job=this.modelQueue.shift();this.activeModelLoads++;loadCharacters([job.name]).then(loaded=>{const rig=loaded.get(job.name);this.assets.set(job.name,rig);if(this.disposed){this.releaseModel(job.name);job.resolve(undefined);}else job.resolve(rig);}).catch(job.reject).finally(()=>{this.pendingModels.delete(job.name);this.activeModelLoads--;this.pumpModels();});}}

prepare(names){if(this.disposed)return Promise.resolve(this.assets);this.requestedModels=names;return Promise.all([...new Set(names)].map(name=>this.ensureCharacter(name))).then(()=>{this.trimModels(names);return this.assets})}

trimModels(keep=[]){

 const protectedNames=new Set([...keep,...(this.requestedModels||[]),...[...this.models?.values()||[]].map(m=>m.name),this.inspection?.name]);

 for(const name of this.assets.keys()){if(this.assets.size<=8)break;if(protectedNames.has(name))continue;this.releaseModel(name);}

}

releaseModel(name){

 const rig=this.assets.get(name);if(!rig)return;

 rig.root.removeFromParent();const geometries=new Set(),materials=new Set(),textures=new Set();

 for(const [key,instance]of this.instances||[]){if(instance.name===name){instance.root.removeFromParent();instance.mixer.stopAllAction();this.instances.delete(key);}}

 rig.root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});

 for(const m of materials){for(const v of Object.values(m))if(v?.isTexture)textures.add(v);m.dispose();}

 for(const texture of textures){texture.dispose();texture.source?.data?.close?.();}for(const geometry of geometries)geometry.dispose();rig.mixer.stopAllAction();this.assets.delete(name);

}

resize(viewport){if(this.disposed)return;let w=viewport?.width||this.canvas.clientWidth||1100,h=viewport?.height||this.canvas.clientHeight||690;if(viewport)this.renderer.setPixelRatio(viewport.pixelRatio);this.renderer.setSize(w,h,false);this.battleCamera.aspect=w/h;this.battleCamera.updateProjectionMatrix();this.spectator.resize(w,h,this.fieldWidth||984*ARENA_SCALE,this.fieldHeight||510*ARENA_SCALE);this.setCamera(this.tactical||false);}

environment(){this.scenery=new T.Group();this.scene.add(this.scenery);this.venues=new Map();const s=new T.Group(),r=seeded();s.scale.set(ARENA_SCALE,1,ARENA_SCALE);this.scenery.add(s);mesh(s,new T.CylinderGeometry(24,26,2.5,80),'#647153',[0,-1.6,0],[1,1,.69]);const floor=mesh(s,new T.BoxGeometry(33.4,.35,18.4),'#aba778',[0,-.23,.25],[1,1,1],{map:groundTexture()});floor.receiveShadow=true;floor.castShadow=false;

for(let k=0;k<2;k++){let hw=16.8+k*.28,hz=9.25+k*.28;for(let side of [-1,1]){block(s,'#c8c49b',0,.005,side*hz+.25,hw*2,.055,.07);block(s,'#c8c49b',side*hw,.005,.25,.07,.055,hz*2)}}

ring(s,4.5,.045,'#d6d1a5',.015);ring(s,1.25,.055,'#ddd5ac',.02);block(s,'#d6d1a5',0,.013,.25,33.5,.035,.065);mesh(s,new T.CircleGeometry(1.2,48),'#919b69',[0,.016,0]).rotation.x=-Math.PI/2;

for(let side of [-1,1])for(let i=0;i<30;i++){let x=-17.4+i*1.2;let stone=block(s,i%3?'#7c8774':'#939c83',x,.26,side*10.1,1.12,.62,.75);stone.rotation.z=(r()-.5)*.07;ball(s,'#6c8555',x,.61,side*10.1,.45,.05,.3)}

for(let side of [-1,1])for(let i=0;i<17;i++)block(s,'#7c8774',side*17.8,.23,-9.4+i*1.17,.75,.6,1.1);

for(let i=0;i<44;i++){let a=r()*Math.PI*2,rad=21+r()*9,x=Math.cos(a)*rad,z=Math.sin(a)*rad*.65;if(z>10&&Math.abs(x)<15)continue;let tree=group(s);tree.position.set(x,0,z);let h=2.7+r()*3.8;rod(tree,[0,-.3,0],[0,h*.75,0],.2,'#69523c',.13);for(let j=0;j<3;j++){let a=j*2.1;rod(tree,[0,h*.45,0],[Math.sin(a)*.8,h*.75,Math.cos(a)*.8],.08,'#69523c',.035)}if(i%3===0){for(let j=0;j<3;j++)mesh(tree,new T.ConeGeometry(1.5-j*.28,2.4,9),'#3e6e50',[0,h-1+j*.8,0])}else{for(let j=0;j<5;j++){let a=j*2.4;ball(tree,['#4d8057','#648d59','#73965d'][j%3],Math.sin(a)*.65,h+Math.cos(a)*.45,Math.cos(a)*.65,1.15,1.1,1.15)}}}

for(let i=0;i<130;i++){let x=(r()-.5)*47,z=(r()-.5)*32;if(Math.abs(x)<17.9&&Math.abs(z)<10.7)continue;let rad=.18+r()*.7;let rock=mesh(s,new T.DodecahedronGeometry(rad,0),i%3?'#808e7e':'#a2ab92',[x,rad*.4,z],[1,.7+r(),.8]);rock.rotation.set(r(),r(),r());if(i%4===0)ball(s,'#7f995b',x,.2,z,.8,.3,.7)}

// Ancient spectator terraces, stone pylons, and cloth banners.

for(let side of [-1,1]){for(let j=0;j<3;j++)block(s,'#7e8e7f',side*13.5,.35+j*.38,-13.3-j*.75,6.5,.7,1.2);for(let x of [side*8.6,side*18.7]){let pillar=group(s);pillar.position.set(x,0,-11.2);block(pillar,'#aab09a',0,.2,0,1.2,.4,1.2);mesh(pillar,new T.CylinderGeometry(.34,.46,3.5,8),'#a5ac96',[0,2,0]);block(pillar,'#bdc0a8',0,3.8,0,1,.28,1);ball(pillar,'#b8e4a4',0,4.13,0,.2,.23,.2,{emissive:'#77bc7a',emissiveIntensity:1})}let pole=side*11.4;rod(s,[pole,0,-11.2],[pole,5,-11.2],.055,'#6b604b');let banner=block(s,side<0?'#397b6f':'#c48555',pole+.58,3.9,-11.2,1.15,1.65,.035);block(s,'#e4cc8e',pole+.58,4.65,-11.17,1.15,.07,.04);ring(banner,.27,.035,'#f6dda4',0).rotation.x=0;}

for(let side of [-1,1])for(let z of [-7,6]){let x=side*18.5;block(s,'#8c957c',x,.6,z,.7,1.2,.7);mesh(s,new T.ConeGeometry(.42,.45,6),'#bac5a1',[x,1.4,z]);ball(s,'#ffda7d',x,1.75,z,.2,.32,.2,{emissive:'#ffb64a',emissiveIntensity:2.5})}

// Grass tufts and wildflowers use one instanced draw each.

const grass=new T.InstancedMesh(new T.ConeGeometry(.045,.32,3),material('#6f8c4f'),900),dummy=new T.Object3D();let gi=0;for(let i=0;i<900;i++){let x=(r()-.5)*42,z=(r()-.5)*27;if(Math.abs(x)<16.9&&Math.abs(z)<9.5){x=Math.sign(x||1)*(16.9+r()*.6)}dummy.position.set(x,.15,z);dummy.rotation.set((r()-.5)*.5,r()*6,.2);dummy.scale.setScalar(.6+r());dummy.updateMatrix();grass.setMatrixAt(gi++,dummy.matrix)}s.add(grass);

const flowers=new T.InstancedMesh(sphere,material('#eac6db'),100);for(let i=0;i<100;i++){let side=i%2?1:-1;dummy.position.set(side*(18.5+r()*3),.2,-10+r()*22);dummy.scale.set(.065,.05,.065);dummy.updateMatrix();flowers.setMatrixAt(i,dummy.matrix)}s.add(flowers);

for(let i=0;i<9;i++){let m=mesh(s,new T.ConeGeometry(8+r()*5,10+r()*10,6),'#7e9c8d',[-45+i*11,-1,-38-r()*14]);m.rotation.y=r()*5}

this.fireflies=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:'#e8f4aa',size:.07,transparent:true,opacity:.65,depthWrite:false}));this.fireflyBase=Array.from({length:65},()=>[(r()-.5)*44,1+r()*5,(r()-.5)*28]);this.fireflies.geometry.setAttribute('position',new T.Float32BufferAttribute(this.fireflyBase.flat(),3));s.add(this.fireflies);

}

mergeScenery(){

 this.scene.updateMatrixWorld(true);

 const batches=new Map(),remove=[];

 this.scenery.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh){const key=o.material; if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o.geometry.clone().applyMatrix4(o.matrixWorld));remove.push(o)}});

 for(const o of remove)o.removeFromParent();

 for(const [mat,list]of batches){const geometry=mergeGeometries(list,false);for(const g of list)g.dispose();if(!geometry)throw new Error('Scenery geometry could not be merged');const m=new T.Mesh(geometry,mat);m.castShadow=true;m.receiveShadow=true;this.scenery.add(m)}

}

updateBattlefield(field){
 if(this.battlefield===field)return;this.battlefield=field;
 if(this.terrainView)this.disposeEffect(this.terrainView);this.terrainView=group(this.effects);
 if(!field)return;
 for(const c of field.covers){const wall=block(this.terrainView,'#687d81',(c.x+c.w/2-550)/32,c.height/64,(c.y+c.h/2-377)/32,c.w/32,c.height/32,c.h/32);wall.castShadow=true;wall.receiveShadow=true;}
 for(const point of field.points){const marker=ring(this.terrainView,point.r/32,.045,'#e4d78c',.06,{transparent:true,opacity:.6});marker.position.x=(point.x-550)/32;marker.position.z=(point.y-377)/32;marker.material=marker.material.clone();marker.userData.ownedMaterial=true;marker.userData.controlPoint=point;}
}
fieldPoint(clientX,clientY){const rect=this.canvas.getBoundingClientRect();if(!rect.width||!rect.height)return null;const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2),this.camera);const point=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());return point?{x:point.x*32+550,y:point.z*32+377}:null;}
setFieldSize(width,height){this.fieldWidth=width;this.fieldHeight=height;const x=width/(984*ARENA_SCALE),z=height/(510*ARENA_SCALE);this.scenery.scale.set(x,1,z);for(const group of this.venues.values())group.scale.set(x,1,z);this.camera.far=Math.max(280,Math.max(width,height)/32*6);this.camera.updateProjectionMatrix();}

setEnvironment(venue='woodland'){
 if(this.disposed)return;
 this.scenery.visible=venue==='woodland';for(const group of this.venues.values())group.visible=false;
 if(venue!=='woodland'){
  if(!['stadium','lava','water'].includes(venue))return this.setEnvironment('woodland');
  if(!this.venues.has(venue)){const group=createBattleEnvironment(venue);this.venues.set(venue,group);this.scene.add(group);}
  this.venues.get(venue).visible=true;if(this.fieldWidth)this.setFieldSize(this.fieldWidth,this.fieldHeight);
 }
 const color=venue==='lava'?'#332536':venue==='water'?'#b2dae5':venue==='stadium'?'#233647':'#9abcb5';
 this.scene.background.set(color);this.scene.fog.color.set(color);this.venue=venue;
}

makeProjectile(shot){let g=group(this.effects),color={Electric:'#ffde52',Fire:'#ff782c',Water:'#5edbff',Grass:'#a0ef72',Normal:'#e8e7d2',Ghost:'#aa75f5',Poison:'#de77e5',Psychic:'#ff80cf',Fighting:'#ff9c5e',Steel:'#bce7ee',Flying:'#c6dfff',Dark:'#9974b5',Ice:'#a3e9fb',Rock:'#c5b08c',Ground:'#d3ad73',Bug:'#b3d875',Dragon:'#ad9bea'}[shot.m.type]||'#ecedd0',r=shot.r/32;
if(this.largeBattle){g.userData.simple=true;if(shot.m.kind==='melee'||shot.m.kind==='radial'){const arc=ring(g,(shot.m.reach||100)/32,.025,color,.03,{transparent:true,opacity:.35});arc.material=arc.material.clone();arc.userData.ownedMaterial=true;}else if(shot.m.visual==='beam')block(g,color,0,0,-.55,.1,.1,1.5,{emissive:color,emissiveIntensity:1});else ball(g,color,0,0,0,Math.min(.17,r),Math.min(.17,r),Math.min(.4,r*2),{emissive:color,emissiveIntensity:.5});return g;}

if(shot.m.kind==='melee'||shot.m.kind==='radial'){

 const reach=shot.m.reach/32;

 const arc=mesh(g,new T.TorusGeometry(reach*.72,.055,7,40,shot.m.kind==='radial'?Math.PI*2:Math.PI*.85),color,[0,0,0],[1,1,1],{emissive:color,emissiveIntensity:2,transparent:true,opacity:.8,depthWrite:false});arc.rotation.x=-Math.PI/2;arc.rotation.z=shot.m.kind==='radial'?0:.25;g.userData.melee=true;g.userData.arc=arc;return g;

}

ball(g,'#fff8dd',0,0,0,r*.64,r*.64,r*.64,{emissive:color,emissiveIntensity:3,roughness:.1});ball(g,color,0,0,0,r,r,r,{emissive:color,emissiveIntensity:1.8,transparent:true,opacity:.3,depthWrite:false});g.userData.r=r;g.userData.arcs=[];g.userData.history=[];

if(shot.charged){for(let i=0;i<2;i++){const shell=ball(g,color,0,0,-r*.3,r*(1.5+i*.35),r*(1.5+i*.35),r*(1.8+i*.4),{emissive:color,emissiveIntensity:2,transparent:true,opacity:.1,depthWrite:false,blending:T.AdditiveBlending});shell.castShadow=false;} }

if(['Psychic','Ghost','Poison'].includes(shot.m.type)){for(let i=0;i<3;i++){const halo=ring(g,r*(1.5+i*.3),.018,color,0,{emissive:color,emissiveIntensity:2,transparent:true,opacity:.5,depthWrite:false});halo.rotation.set(i,Math.PI/3*i,.4);}}

for(let i=0;i<2;i++){let hoop=ring(g,r*(1.3+i*.3),.018,color,0,{emissive:color,emissiveIntensity:2.5});hoop.rotation.set(i*.7,.7+i,0);g.userData['hoop'+i]=hoop}

for(let i=0;i<7;i++){let trail=ball(g,color,0,0,-i*r*.65,r*(1-i*.09),r*(1-i*.09),r*.75,{emissive:color,emissiveIntensity:1.6,transparent:true,opacity:.35*(1-i/8),depthWrite:false});g.userData['trail'+i]=trail}

if(shot.m.type==='Electric'){for(let i=0;i<3;i++){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(42),3));let arc=new T.Line(geo,new T.LineBasicMaterial({color:'#fffbd6',transparent:true,opacity:.85}));g.add(arc);g.userData.arcs.push(arc)}}

if(shot.m.type==='Water'){let curl=ring(g,r*1.9,.035,'#a2ecff',0,{emissive:'#51b8e8',emissiveIntensity:2,transparent:true,opacity:.7});g.userData.curl=curl}

g.userData.elementParts=[];

if(shot.m.visual==='leaf'||shot.m.visual==='slash'){for(let i=0;i<2;i++){let blade=ball(g,color,0,0,0,r*(i?2.5:.5),r*.16,r*(i?.5:2.5),{emissive:color,emissiveIntensity:.6});blade.rotation.z=.25;}}

if(shot.m.visual==='star'){let sh=new T.Shape();for(let i=0;i<10;i++){let a=i*Math.PI/5,rad=i%2?r*.65:r*1.8;const x=Math.sin(a)*rad,y=Math.cos(a)*rad;i?sh.lineTo(x,y):sh.moveTo(x,y);}sh.closePath();let star=mesh(g,new T.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:false}),color,[0,0,0],[1,1,1],{emissive:color,emissiveIntensity:1.2});g.userData.star=star;}

if(shot.m.visual==='beam'){g.scale.set(.7,.7,2.4);const core=mesh(g,new T.CylinderGeometry(r*.32,r*.32,r*8,10),'#fff9e7',[0,0,-r*3],[1,1,1],{emissive:color,emissiveIntensity:3});core.rotation.x=Math.PI/2;}

if(shot.m.type==='Fire'){for(let i=0;i<5;i++){let a=i*Math.PI*2/5;let f=ball(g,i%2?'#ffde5e':'#ff7c25',Math.sin(a)*r,.05,Math.cos(a)*r,r*.4,r*.85,r*.35,{emissive:'#ff7524',emissiveIntensity:2});f.rotation.x=-.5;f.userData.baseY=f.scale.y;g.userData.elementParts.push(f)}}

if(shot.m.type==='Water'){for(let i=0;i<5;i++){let a=i*Math.PI*2/5;let drop=ball(g,'#c1f3ff',Math.sin(a)*r*1.7,Math.cos(a)*r*1.7,0,r*.22,r*.38,r*.2,{emissive:'#59c5ea',emissiveIntensity:1.1,roughness:.1});drop.userData.baseY=drop.scale.y;g.userData.elementParts.push(drop)}}

return g}

impact(x,y,color,n){if(n<12)return;let g=group(this.effects);g.position.set((x-550)/32,.08,(y-377)/32);ring(g,.35,.035,color,.02,{emissive:color,emissiveIntensity:1.7,transparent:true,opacity:.85,depthWrite:false});ring(g,.6,.018,color,.04,{emissive:color,emissiveIntensity:1.7,transparent:true,opacity:.55,depthWrite:false});

const dome=mesh(g,new T.SphereGeometry(.35,16,10,0,Math.PI*2,0,Math.PI/2),color,[0,0,0],[1,1,1],{emissive:color,emissiveIntensity:2,transparent:true,opacity:.22,depthWrite:false,wireframe:true});dome.castShadow=false;

for(let i=0;i<(n>30?12:6);i++){const a=i*Math.PI*2/(n>30?12:6),shard=mesh(g,new T.ConeGeometry(.035,.35,4),color,[Math.cos(a)*.18,.13,Math.sin(a)*.18],[1,1,1],{emissive:color,emissiveIntensity:2,transparent:true,opacity:.8,depthWrite:false});shard.rotation.set(Math.sin(a),a,Math.cos(a));shard.castShadow=false;}

this.attackLight.color.set(color);this.attackLight.position.copy(g.position).add(new T.Vector3(0,1,0));this.attackLight.intensity=n>30?45:20;

g.children.forEach(m=>{m.material=m.material.clone();m.userData.ownedMaterial=true});this.impacts.push({g,life:.45,max:.45,large:n>30})}

disposeEffect(g){g.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&o.geometry!==sphere&&o.geometry!==box)o.geometry.dispose();if(o.material?.isLineBasicMaterial||o.userData.ownedMaterial)o.material.dispose()});this.effects.remove(g)}

renderDodgeVines(actors){
 this.dodgeVines??=new Map();const visible=new Set();
 for(const [,actor]of actors){const dodge=actor.dodgeMotion;if(dodge?.kind!=='vine-vault'||!dodge.anchor||dodge.tetherClear===false)continue;visible.add(actor.uid);
  let g=this.dodgeVines.get(actor.uid);if(!g){g=group(this.effects);g.userData.vine=mesh(g,new T.CylinderGeometry(.045,.045,1,8),'#83bc53',[0,0,0],[1,1,1],{emissive:'#71984e',emissiveIntensity:.35});g.userData.anchor=ring(g,.18,.035,'#c0e68d',0,{emissive:'#83bc53',emissiveIntensity:.6});this.dodgeVines.set(actor.uid,g);}
  const height=actor.visualHeight||actor.height||40,from=new T.Vector3((actor.x-550-actor.dx*height*.15)/32,height*.75/32,(actor.y-377-actor.dy*height*.15)/32),to=new T.Vector3((dodge.anchor.x-550)/32,.08,(dodge.anchor.y-377)/32),delta=to.clone().sub(from),length=delta.length();
  g.userData.vine.position.copy(from).add(to).multiplyScalar(.5);g.userData.vine.scale.y=Math.max(.001,length);if(length>0)g.userData.vine.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());g.userData.anchor.position.copy(to);
 }
 for(const [uid,g]of this.dodgeVines)if(!visible.has(uid)){this.disposeEffect(g);this.dodgeVines.delete(uid);}
}

renderShellPivots(actors){
 this.shellPivots??=new Map();const visible=new Set(),half=Math.acos(PIVOT_GUARD_COS);
 for(const [,actor]of actors){const dodge=actor.dodgeMotion;if(!pivotReady(dodge))continue;visible.add(actor.uid);let g=this.shellPivots.get(actor.uid);
  if(!g){g=group(this.effects);g.userData.arc=mesh(g,new T.TorusGeometry(Math.max(.65,actor.r/32*1.55),.045,6,36,half*2),'#9cd9ef',[0,0,0],[1,1,1],{emissive:'#6dbad9',emissiveIntensity:.8});g.userData.arc.rotation.x=-Math.PI/2;this.shellPivots.set(actor.uid,g);}
  g.position.set((actor.x-550)/32,.07,(actor.y-377)/32);g.rotation.y=-Math.atan2(dodge.guardDy,dodge.guardDx)-half;
 }
 for(const [uid,g]of this.shellPivots)if(!visible.has(uid)){this.disposeEffect(g);this.shellPivots.delete(uid);}
}

renderMindWards(actors){
 this.mindWards??=new Map();const visible=new Set();
 for(const [,actor]of actors){const dodge=actor.dodgeMotion;if(dodge?.kind!=='mind-slip')continue;visible.add(actor.uid);let g=this.mindWards.get(actor.uid);
  if(!g){g=group(this.effects);g.userData.ward=ring(g,Math.max(.35,actor.r/32*1.3),.035,'#ed9bdf',0,{emissive:'#d777cb',emissiveIntensity:.7,transparent:true,opacity:.8});g.userData.ward.rotation.x=0;this.mindWards.set(actor.uid,g);}
  g.position.set((actor.x-550)/32,(actor.visualHeight||actor.height||40)*.55/32,(actor.y-377)/32);g.rotation.y=Math.atan2(actor.dx,actor.dy);g.userData.ward.position.z=actor.r/32;g.userData.ward.material.opacity=mindSlipWard(dodge)?.8:.15;
 }
 for(const [uid,g]of this.mindWards)if(!visible.has(uid)){this.disposeEffect(g);this.mindWards.delete(uid);}
}

renderShadowSteps(actors){
 this.shadowSteps??=new Map();const visible=new Set();
 for(const [,actor]of actors){const dodge=actor.dodgeMotion;if(dodge?.kind!=='shadow-step'||!dodge.origin||!dodge.anchor)continue;visible.add(actor.uid);let g=this.shadowSteps.get(actor.uid);
  if(!g){g=group(this.effects);const r=Math.max(.18,actor.r/32*1.15);g.userData.departure=ring(g,r,.035,'#9874c6',.055,{emissive:'#7043a8',emissiveIntensity:.6,transparent:true,opacity:.65});g.userData.arrival=ring(g,r,.045,'#e0bbff',.06,{emissive:'#ac78ec',emissiveIntensity:1,transparent:true,opacity:.85});this.shadowSteps.set(actor.uid,g);}
  g.userData.departure.position.set((dodge.origin.x-550)/32,.055,(dodge.origin.y-377)/32);g.userData.arrival.position.set((dodge.anchor.x-550)/32,.06,(dodge.anchor.y-377)/32);
 }
 for(const [uid,g]of this.shadowSteps)if(!visible.has(uid)){this.disposeEffect(g);this.shadowSteps.delete(uid);}
}

render(state,dt){if(this.disposed)return;if(this.inspection){this.renderInspection(dt);return;}const {p,b,shots,zones,sparks,texts,playerFields=[],playerCast=null,time,running}=state;this.largeBattle=!!state.largeBattle;this.updateBattlefield(state.battlefield||null);for(const marker of this.terrainView.children){const point=marker.userData.controlPoint;if(point)marker.material.color.set(point.contested?'#fff5b5':point.owner===0?'#7dcfff':point.owner===1?'#ff9b88':'#e4d78c');}const paused=state.paused||state.impactFrozen;if(!state.paused)this.cameraShake=Math.max(0,(this.cameraShake||0)-dt);if(!paused)this.clock+=dt;let clock=this.clock;const surface=this.venues.get(this.venue)?.userData.surface;if(surface?.map&&!paused){surface.map.offset.x+=dt*.008;surface.map.offset.y+=dt*.004;}this.cameraAnimating=!paused&&running;this.updateCamera(p,b,dt,false,state.fighters);const actors=state.fighters?state.fighters.map(e=>['fighter:'+e.uid,e]):[['player',p],['boss',b]];this.renderDodgeVines(actors);this.renderShadowSteps(actors);this.renderMindWards(actors);this.renderShellPivots(actors);const roles=new Set(actors.map(([role])=>role));for(const [role,current]of this.models)if(!roles.has(role)){current.mesh.removeFromParent();current.rig.mixer.stopAllAction();this.instances.delete(current.instanceKey);current.mesh.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();});if(current.marker){current.marker.removeFromParent();current.marker.traverse(o=>{if(o.geometry&&o.geometry!==box&&o.geometry!==sphere)o.geometry.dispose();if(o.userData.ownedMaterial)o.material.dispose();});}this.models.delete(role);}
const expectedInstances=new Set(actors.map(([role,e])=>role+':'+e.name));for(const [key,rig]of this.instances)if(!expectedInstances.has(key)){rig.root.removeFromParent();rig.mixer.stopAllAction();const skeletons=new Set();rig.root.traverse(o=>{if(o.isSkinnedMesh)skeletons.add(o.skeleton);});for(const skeleton of skeletons)skeleton.dispose();this.instances.delete(key);}this.trimModels(actors.map(([,e])=>e.name));
for(const [role,e]of actors){

 if(!e||!this.assets.has(e.name))continue;

 let current=this.models.get(role);

 if(!current||current.name!==e.name){if(current)this.scene.remove(current.mesh);const key=role+':'+e.name;let rig=this.instances.get(key);if(!rig){rig=cloneCharacter(this.assets.get(e.name));this.instances.set(key,rig);}this.scene.add(rig.root);rig.lastX=null;rig.lastY=null;rig.speed=0;current={name:e.name,mesh:rig.root,rig,instanceKey:key};if(state.fighters){current.marker=group(this.scene);current.teamRing=ring(current.marker,.85,.035,e.side?'#ff9b88':'#7dcfff',.04);current.teamRing.material=current.teamRing.material.clone();current.teamRing.userData.ownedMaterial=true;current.weak=ring(current.marker,1,.025,'#ffe599',.02,{emissive:'#ffe599',emissiveIntensity:.8,transparent:true,opacity:.8});current.weak.material=current.weak.material.clone();current.weak.userData.ownedMaterial=true;current.health=group(current.marker);block(current.health,'#142329',0,0,0,1.4,.13,.06);current.healthFill=block(current.health,e.side?'#ff9b88':'#a8e57d',0,0,.04,1.3,.08,.04);}this.models.set(role,current)}

 if(current.largeBattle!==this.largeBattle){current.mesh.traverse(o=>{if(o.isMesh)o.castShadow=!this.largeBattle;});current.largeBattle=this.largeBattle;}
 updateCharacter(current.rig,e,dt,clock,running||time>0,paused);if(current.marker){current.marker.visible=true;const weak=physicalWeakPoint({...e,z:(e.z||0)+dodgeLift(e.dodgeMotion,e.height),heading:Math.atan2(e.dx,e.dy)});current.weak.visible=this.largeBattle&&state.fighters.some(u=>u.side!==e.side&&e.height>u.height*2);current.weak.position.set((weak.x-e.x)/32,weak.z/32,(weak.y-e.y)/32);current.weak.scale.setScalar(weak.r/32);current.marker.position.set((e.x-550)/32,0,(e.y-377)/32);current.teamRing.material.color.set(e===p?'#ddff63':e.side?'#ff9b88':'#7dcfff');current.health.position.y=current.rig.height*current.rig.root.scale.x+dodgeLift(e.dodgeMotion,e.visualHeight||e.height)/32+(e.name==='Seviper'?current.rig.pose.position.y*current.rig.root.scale.y:0)+.35;current.health.quaternion.copy(this.camera.quaternion);current.healthFill.scale.x=1.3*Math.max(0,e.hp/e.max);current.healthFill.position.x=-.65*(1-Math.max(0,e.hp/e.max));}

}



if(p){this.target.position.set((p.x-550)/32,.06,(p.y-377)/32);this.target.scale.setScalar(1+Math.sin(clock*3)*.025);this.arrow.position.set((p.x-550)/32+p.dx*1.3,.13,(p.y-377)/32+p.dy*1.3);this.arrow.rotation.set(Math.PI/2,0,-Math.atan2(p.dx,p.dy));this.arrow.visible=false}

for(let [shot,g]of this.projectiles)if(!shots.includes(shot)){this.disposeEffect(g);this.projectiles.delete(shot)}for(let shot of shots){let g=this.projectiles.get(shot);if(!g){g=this.makeProjectile(shot);this.projectiles.set(shot,g)}g.visible=!(shot.delay>0);g.position.set((shot.x-550)/32,shotElevation(shot)/32,(shot.y-377)/32);g.rotation.y=Math.atan2(shot.dx,shot.dy);if(g.userData.simple)continue;if(g.userData.melee){g.userData.arc.rotation.z+=(paused?0:dt*8);continue;}if(g.userData.star)g.userData.star.rotation.z=clock*8;for(let i=0;i<2;i++){let h=g.userData['hoop'+i];h.rotation.z=clock*(i?4:-6)}if(!paused){g.userData.history.unshift({x:g.position.x,z:g.position.z});g.userData.history.length=Math.min(16,g.userData.history.length);}for(let i=0;i<7;i++){const trail=g.userData['trail'+i],h=g.userData.history[Math.min(g.userData.history.length-1,i*2)];if(h){const x=h.x-g.position.x,z=h.z-g.position.z,a=g.rotation.y;trail.position.x=x*Math.cos(a)-z*Math.sin(a);trail.position.z=x*Math.sin(a)+z*Math.cos(a);}trail.position.y=Math.sin(clock*12+i)*g.userData.r*.2;}if(g.userData.curl)g.userData.curl.rotation.z=clock*8;for(const part of g.userData.elementParts)part.scale.y=part.userData.baseY*(1+Math.sin(clock*20)*.12);for(let [j,arc]of g.userData.arcs.entries()){let attr=arc.geometry.attributes.position,r=g.userData.r*1.5;for(let i=0;i<14;i++){let a=i/13*Math.PI*2+clock*4+j*2;let jag=1+Math.sin(i*19+Math.floor(clock*15))* .25;attr.setXYZ(i,Math.cos(a)*r*jag,Math.sin(a)*r*jag,Math.sin(a*3+j)*r*.5)}attr.needsUpdate=true}}

for(let [z,g]of this.warnings)if(!zones.includes(z)){this.disposeEffect(g);this.warnings.delete(z)}for(let z of zones){let g=this.warnings.get(z);if(!g){g=group(this.effects);if(z.kind==='blast'){let disc=mesh(g,new T.CircleGeometry(z.r/32,64),'#ef654c',[0,0,0],[1,1,1],{transparent:true,opacity:.22,depthWrite:false,emissive:'#f33c28',emissiveIntensity:.5});disc.rotation.x=-Math.PI/2;ring(g,z.r/32,.04,'#ffb077',.02,{emissive:'#fb5438',emissiveIntensity:2});g.userData.fill=ring(g,z.r/32,.025,'#fff0a0',.03,{emissive:'#ff9f59',emissiveIntensity:2})}else if(z.lane){let lane=mesh(g,new T.PlaneGeometry((z.length||600)/32,(z.width||80)/32),'#ff7955',[(z.length||600)/64,0,0],[1,1,1],{transparent:true,opacity:.25,depthWrite:false,side:T.DoubleSide,emissive:'#f86a35',emissiveIntensity:.5});lane.rotation.x=-Math.PI/2;}else{let shape=new T.Shape();shape.moveTo(0,0);shape.absarc(0,0,18,-.36,.36,false);shape.lineTo(0,0);let cone=mesh(g,new T.ShapeGeometry(shape),'#ff7955',[0,0,0],[1,1,1],{transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide,emissive:'#f86a35',emissiveIntensity:.4});cone.rotation.x=-Math.PI/2}this.warnings.set(z,g)}g.visible=!(z.delay>0);g.position.set((z.x-550)/32,.045,(z.y-377)/32);if(z.kind==='blast')g.userData.fill.scale.setScalar(Math.max(.015,1-z.t/z.total));else g.rotation.y=-z.a;}

let count=Math.min(sparks.length,500),color=new T.Color();for(let i=0;i<count;i++){let sp=sparks[i];this.particlePositions[i*3]=(sp.x-550)/32;this.particlePositions[i*3+1]=.5+Math.sin(sp.life*5)*.6;this.particlePositions[i*3+2]=(sp.y-377)/32;color.set(sp.c);this.particleColors[i*3]=color.r;this.particleColors[i*3+1]=color.g;this.particleColors[i*3+2]=color.b}this.particles.geometry.setDrawRange(0,count);this.particles.geometry.attributes.position.needsUpdate=true;this.particles.geometry.attributes.color.needsUpdate=true;

for(const [f,g]of this.playerFieldViews)if(!playerFields.includes(f)){this.disposeEffect(g);this.playerFieldViews.delete(f);}

for(const f of playerFields){let g=this.playerFieldViews.get(f);if(!g){g=group(this.effects);const c={Fire:'#ffa15f',Grass:'#a3e582',Poison:'#ce8ce9',Water:'#80def4',Ice:'#b8efff'}[f.m.type]||'#bbebd1';const disc=mesh(g,new T.CircleGeometry(f.r/32,48),c,[0,.025,0],[1,1,1],{transparent:true,opacity:.2,depthWrite:false,emissive:c,emissiveIntensity:.6});disc.rotation.x=-Math.PI/2;disc.castShadow=false;ring(g,f.r/32,.025,c,.035,{emissive:c,emissiveIntensity:1});if(f.source==='glacial-glide'){g.userData.frostPatch=createFrostPatch(f.r/32);g.add(g.userData.frostPatch);}if(f.source==='root-retreat'){g.userData.rootPatch=createRootPatch(f.r/32);g.add(g.userData.rootPatch);}if(f.source==='ember-step'){g.userData.emberFlames=createEmberFlames(f.r/32);g.add(g.userData.emberFlames);}this.playerFieldViews.set(f,g);}g.position.set((f.x-550)/32,.04,(f.y-377)/32);if(g.userData.frostPatch)updateFrostPatch(g.userData.frostPatch,f.remaining);if(g.userData.rootPatch)updateRootPatch(g.userData.rootPatch,f.r/32,f.total-f.remaining,f.remaining,!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);if(g.userData.emberFlames)updateEmberFlames(g.userData.emberFlames,f.r/32,clock,!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);}

this.chargeAura.visible=!!playerCast;this.castRing.visible=!!playerCast;if(playerCast&&p){this.castRing.position.set((p.x-550)/32,.1,(p.y-377)/32);this.castRing.scale.setScalar(1+(1-playerCast.t/playerCast.total)*.4);this.castRing.material.color.set({Electric:'#ffe16d',Fire:'#ff9d60',Water:'#8be0f7',Psychic:'#f7a2e4',Grass:'#bbef8f',Poison:'#de86ee'}[playerCast.move.type]||'#ffffff');this.castRing.material.emissive.copy(this.castRing.material.color);const growth=1-playerCast.t/playerCast.total;this.chargeAura.position.set((p.x-550+p.dx*35)/32,1.1,(p.y-377+p.dy*35)/32);this.chargeAura.scale.setScalar(.4+growth*1.4);this.chargeAura.children.forEach((halo,i)=>{halo.rotation.x=clock*(2+i);halo.rotation.z=-clock*(1+i);halo.material.color.copy(this.castRing.material.color);halo.material.emissive.copy(this.castRing.material.color);});}

if(!paused)this.attackLight.intensity*=Math.exp(-dt*9);

let fp=this.fireflies.geometry.attributes.position;for(let i=0;i<this.fireflyBase.length;i++){let [x,y,z]=this.fireflyBase[i];fp.setXYZ(i,x+Math.sin(clock*.3+i),y+Math.sin(clock*.6+i)*.3,z+Math.cos(clock*.25+i)*.5)}fp.needsUpdate=true;

const layer=document.getElementById('combatText');for(let [t,node]of this.damage)if(!texts.includes(t)){node.remove();this.damage.delete(t)}for(let t of texts){let node=this.damage.get(t);if(!node){node=document.createElement('span');node.textContent=t.text;node.style.color=t.c;layer.append(node);this.damage.set(t,node)}this.temp.set((t.x-550)/32,2.2+(1-t.life), (t.y+38-377)/32).project(this.camera);node.style.left=(this.temp.x*.5+.5)*100+'%';node.style.top=(-this.temp.y*.5+.5)*100+'%';node.style.opacity=Math.max(0,t.life)}

for(const impact of this.impacts){if(!paused)impact.life-=dt;let progress=1-impact.life/impact.max;impact.g.scale.setScalar(1+progress*(impact.large?9:4));impact.g.children.forEach(m=>m.material.opacity=Math.max(0,impact.life/impact.max)*.7);if(impact.life<=0)this.disposeEffect(impact.g)}this.impacts=this.impacts.filter(i=>i.life>0);

if(this.spectatorMode==='soldier'&&this.spectator.selected!==undefined){const current=this.models.get('fighter:'+this.spectator.selected);if(current){current.mesh.visible=false;if(current.marker)current.marker.visible=false;}}this.renderer.render(this.scene,this.camera);}

inspect(name,clip='idle'){if(this.disposed)return;

 const rig=this.assets.get(name);if(!rig)return this.prepare([name]).then(()=>this.inspect(name,clip));

 if(!this.inspector){

 const scene=new T.Scene();scene.background=new T.Color('#142329');scene.fog=new T.Fog('#142329',18,40);

 scene.add(new T.HemisphereLight('#d7e8ff','#343a31',2));

 const key=new T.DirectionalLight('#ffdfb3',2.7);key.position.set(-4,7,5);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-6,right:6,top:8,bottom:-5,near:.1,far:30});key.shadow.normalBias=.015;scene.add(key);

 const rim=new T.DirectionalLight('#7bb9e8',2.5);rim.position.set(5,4,-5);scene.add(rim);

 mesh(scene,new T.CylinderGeometry(3.2,3.4,.25,96),'#36454b',[0,-.17,0]);ring(scene,3.05,.018,'#a9d6d1',-.025,{emissive:'#5b9996',emissiveIntensity:.5});

 const camera=new T.PerspectiveCamera(34,this.camera.aspect,.1,80);this.inspector={scene,camera};

 }

 if(this.inspection)this.inspection.rig.root.removeFromParent();

 rig.mixer.stopAllAction();rig.actions[clip].reset().setEffectiveTimeScale(1).setEffectiveWeight(1).setLoop(T.LoopRepeat,Infinity).play();

 rig.entity=null;rig.pose.rotation.set(0,0,0);rig.root.position.set(0,0,0);rig.root.scale.setScalar(3/rig.height);rig.root.visible=true;

 this.inspector.scene.add(rig.root);this.inspection={name,clip,rig,angle:.4,zoom:1};

 for(const m of this.models.values())if(m.mesh.parent===this.scene)this.scene.remove(m.mesh);this.models.clear();

}

renderInspection(dt){if(this.disposed)return;const i=this.inspection,{scene,camera}=this.inspector;camera.aspect=this.battleCamera.aspect;const dist=Math.max(7.5,i.rig.height*i.rig.root.scale.x*2.9,(i.rig.width||0)*i.rig.root.scale.x*1.25)*i.zoom;camera.position.set(0,2.75,dist);camera.lookAt(0,i.rig.height*i.rig.root.scale.x*.47,0);camera.updateProjectionMatrix();i.rig.root.rotation.set(0,i.angle,0);i.rig.mixer.update(Math.min(dt,.04));this.renderer.render(scene,camera)}

closeInspection(){if(this.inspection){this.inspection.rig.root.removeFromParent();this.inspection.rig.entity=null;}this.inspection=null;this.models.clear()}

setSpectatorMode(mode){this.spectatorMode=mode;if(mode!=='battle')this.spectator.setMode(mode);else this.camera=this.battleCamera;if(this.lastFighters?.length)this.updateCamera(null,null,0,true,this.lastFighters);}
selectPOV(uid){this.spectator.select(uid);}
pickFighter(clientX,clientY){const rect=this.canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2),this.camera);const roots=[...this.models.values()].map(m=>m.mesh),hits=ray.intersectObjects(roots,true);for(const hit of hits){let node=hit.object;while(node&&!roots.includes(node))node=node.parent;const current=[...this.models.values()].find(m=>m.mesh===node);if(current)return current.rig.entity?.uid;}return undefined;}
setCamera(tactical){this.tactical=tactical;this.battleCamera.fov=tactical?40:36;this.cameraCenter??=new T.Vector3();this.cameraZoom=tactical?ARENA_SCALE:1;this.updateCamera(null,null,0,true);this.camera.updateProjectionMatrix()}

battleMoment(a,b,heavy=false){this.spectator.noteHit(a,b,heavy);}
impactKick(strength){if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){this.cameraShake=.22;this.shakeStrength=strength;}}

updateCamera(p,b,dt,instant=false,fighters){
 if(fighters)this.lastFighters=fighters;
 if(this.spectatorMode!=='battle'){
  const width=this.fieldWidth||984*ARENA_SCALE,height=this.fieldHeight||510*ARENA_SCALE;this.spectator.resize(this.canvas.clientWidth||1100,this.canvas.clientHeight||690,width,height);
  const subjects=(fighters||this.lastFighters||[p,b].filter(Boolean)).map(u=>{const rig=this.assets.get(u.name),scale=rig?(u.visualHeight||rig.height*32)/(rig.height*32):1;return {...u,visualWidth:rig?rig.width*scale*32:u.height,visualDepth:rig?rig.depth*scale*32:u.height};});
  this.camera=this.spectator.update(subjects,dt,!!this.cameraAnimating,width,height,!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);applyImpactShake(this.camera,this.cameraShake||0,this.shakeStrength||0,!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);return;
 }
 this.camera=this.battleCamera;this.camera.zoom=this.spectator.zoom;this.camera.updateProjectionMatrix();

 const center=new T.Vector3();let zoom=this.tactical?Math.max(ARENA_SCALE,(this.fieldWidth||0)/32/34,(this.fieldHeight||0)/32/20):1;

 if(!this.tactical&&fighters?.length){const minX=Math.min(...fighters.map(u=>u.x)),maxX=Math.max(...fighters.map(u=>u.x)),minY=Math.min(...fighters.map(u=>u.y)),maxY=Math.max(...fighters.map(u=>u.y));center.set(((minX+maxX)/2-550)/32,0,((minY+maxY)/2-377)/32);const tallest=Math.max(...fighters.map(u=>(u.visualHeight||40)/32));center.y=tallest*.25;zoom=Math.max(.85,(maxX-minX+160)/32/23,(maxY-minY+160)/32/12,tallest/8);}
 else if(!this.tactical&&p&&b){center.set(((p.x+b.x)/2-550)/32,0,((p.y+b.y)/2-377)/32);zoom=Math.max(1,Math.abs(p.x-b.x)/32/23,Math.abs(p.y-b.y)/32/12);zoom=Math.min(ARENA_SCALE*1.15,zoom);}

 const alpha=instant?1:1-Math.exp(-dt*4);this.cameraCenter.lerp(center,alpha);this.cameraZoom+=(zoom-this.cameraZoom)*alpha;

 const narrow=this.camera.aspect<1.4?1.25:1;

 this.camera.position.copy(this.cameraCenter).add(new T.Vector3(0,this.tactical?40:27,this.tactical?24:34).multiplyScalar(this.cameraZoom*narrow));this.camera.lookAt(this.cameraCenter);applyImpactShake(this.camera,this.cameraShake||0,this.shakeStrength||0,!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

}



reset(){for(const g of this.shellPivots?.values()||[])this.disposeEffect(g);this.shellPivots?.clear();for(const g of this.mindWards?.values()||[])this.disposeEffect(g);this.mindWards?.clear();for(const g of this.shadowSteps?.values()||[])this.disposeEffect(g);this.shadowSteps?.clear();for(const g of this.dodgeVines?.values()||[])this.disposeEffect(g);this.dodgeVines?.clear();this.lastFighters=null;this.spectator.resetFocus();this.cameraShake=0;this.chargeAura.visible=false;this.attackLight.intensity=0;for(const [,g]of this.playerFieldViews)this.disposeEffect(g);this.playerFieldViews.clear();this.castRing.visible=false;for(const [,g]of this.projectiles)this.disposeEffect(g);this.projectiles.clear();for(const [,g]of this.warnings)this.disposeEffect(g);this.warnings.clear();for(const i of this.impacts)this.disposeEffect(i.g);this.impacts=[];for(const [,n]of this.damage)n.remove();this.damage.clear()}

dispose(){if(this.disposed)return;this.disposed=true;for(const job of this.modelQueue.splice(0))job.resolve(undefined);this.observer?.disconnect();this.canvas.removeEventListener('webglcontextlost',this.onContextLost);this.reset();for(const name of [...this.assets.keys()])this.releaseModel(name);this.instances.clear();this.models.clear();const geometries=new Set(),materials=new Set(mats.values()),textures=new Set();mats.clear();for(const scene of [this.scene,this.inspector?.scene])scene?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);o.shadow?.dispose?.();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});for(const m of materials){for(const value of Object.values(m))if(value?.isTexture)textures.add(value);m.dispose();}for(const texture of textures)texture.dispose();for(const geometry of geometries)geometry.dispose();this.scene.clear();this.renderer.renderLists.dispose();this.renderer.dispose();this.renderer.forceContextLoss();}

diagnostics(){return{engine:'Three.js / WebGL2',models:[...this.models.values()].map(m=>m.name),rigs:[...this.models.values()].map(m=>rigDiagnostics(m.rig)),loadedModels:this.assets.size,drawCalls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,geometries:this.renderer.info.memory.geometries,webgl:!!this.renderer.getContext(),cameraMode:this.spectatorMode,cameraFollow:this.spectator.selected,width:this.canvas.width,height:this.canvas.height}}

}


export {attachArenaMobile} from './mobile';
