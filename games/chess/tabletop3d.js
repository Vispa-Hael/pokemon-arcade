import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import models from './models-data.json';
import {createRig,animateRig,battlePose,locomotionPose,motionProfile,DUEL_TIMING,defenderPose} from './figure-animation.mjs';
import {measureFigure} from './model-sizing.mjs';
import {createBattleEffects,attackStyles} from './battle-effects.mjs';
import {createGymArena} from './gym-arena.mjs';
import {createAuthoredAnimator} from './authored-animation.mjs';

const host=document.querySelector('.tabletop-scene');
const note=document.createElement('div');note.className='model-status';note.setAttribute('role','status');note.textContent='Preparing 3D figures…';host.append(note);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
renderer.domElement.setAttribute('aria-label','3D Pokémon chessboard. Select a figure, then a highlighted square.');host.append(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,100);
scene.add(new THREE.HemisphereLight(0xd8eaff,0x4c4231,2));
const key=new THREE.DirectionalLight(0xfff3df,3.3);key.position.set(-4,10,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.5,far:30});key.shadow.bias=-.0005;key.shadow.normalBias=.025;scene.add(key);
const rim=new THREE.DirectionalLight(0x95bdff,1.8);rim.position.set(5,5,-7);scene.add(rim);
const mat=(color,metalness=0,roughness=.5)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
function box(w,h,d,material,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
box(10.5,.25,11.5,mat(0x24313b,.1,.8),0,-.6,0);
box(8.7,.25,8.7,mat(0x292820,.25,.4),0,-.27,0);
box(8.58,.08,8.58,mat(0xab8b4d,.75,.28),0,-.11,0);
box(8.4,.12,8.4,mat(0x51432d,.4,.35),0,-.04,0);
const squares=[],light=mat(0xdedccc,.08,.32),dark=mat(0x365651,.15,.35),gold=mat(0xb8994e,.7,.24);
for(let i=0;i<64;i++){const row=i>>3,col=i%8;const m=box(.995,.045,.995,(row+col)%2?dark.clone():light.clone(),col-3.5,.045,row-3.5);m.userData.square=i;squares.push(m)}
let coachArrow=null;
const gymArena=createGymArena(scene,squares);let themeSignature='',lastTheme='',lastFrame=0;
const roleTextures=new Map();
function addRoleMarker(group,p){const key=(p===p.toUpperCase()?'w':'b')+p.toUpperCase();if(!roleTextures.has(key)){const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;const ctx=canvas.getContext('2d');ctx.fillStyle=key[0]==='w'?'#f5e7c1':'#182e40';ctx.fillRect(0,0,64,64);ctx.fillStyle=key[0]==='w'?'#3c4a4d':'#e6d59a';ctx.font='bold 43px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.toUpperCase(),32,34);roleTextures.set(key,new THREE.CanvasTexture(canvas))}const marker=new THREE.Sprite(new THREE.SpriteMaterial({map:roleTextures.get(key),depthTest:false}));marker.position.set(0,.25,.33);marker.scale.set(.16,.16,1);marker.renderOrder=4;group.add(marker)}
const figures=new THREE.Group();scene.add(figures);const templates=new Map();const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let entries=[],last='',loaded=false;
const ids={K:150,Q:151,R:9,B:3,N:6,P:25,k:149,q:38,r:143,b:65,n:94,p:133};
// Species are calibrated once at load time, using upright height and body centering.
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const ghosts=[];const effects=[];let battleUntil=0;let cinematic=null;
const actionEffects=createBattleEffects(scene);
const actionControl=document.getElementById('battle-style');
actionControl.value='theatrical';try{actionControl.value=localStorage.getItem('pokemon-chess-duel-style')||'theatrical'}catch{}
const cinematicEnabled=()=>!reducedMotion.matches&&['cinematic','theatrical'].includes(actionControl.value);
actionControl.onchange=()=>{clearBattle();for(const e of entries)e.motion=null;try{localStorage.setItem('pokemon-chess-duel-style',actionControl.value)}catch{}};
const battleNotice=document.createElement('div');battleNotice.className='model-status battle-callout';battleNotice.hidden=true;battleNotice.setAttribute('role','status');host.append(battleNotice);const skipDuel=document.createElement('button');skipDuel.className='skip-duel';skipDuel.textContent='Skip duel ›';skipDuel.hidden=true;skipDuel.onclick=()=>{clearBattle();for(const e of entries)e.motion=null};host.append(skipDuel);const frameOverlay=document.createElement('div');frameOverlay.className='duel-frame';frameOverlay.setAttribute('aria-hidden','true');host.append(frameOverlay);
const attackColors={3:0x7add87,6:0xff9543,9:0x70caff,25:0xffdf45,38:0xffaa67,65:0xd8a1ff,94:0xae72ff,133:0xffdeb0,143:0xd9e7fa,149:0xffba65,150:0xd1a2ff,151:0xffbde1};
function spawnImpact(index,id,now){window.dispatchEvent(new CustomEvent('chess-sound',{detail:{kind:'impact',id}}));
 if(cinematicEnabled()){actionEffects.impact(index,id,now);return}
 const group=new THREE.Group();group.position.set(index%8-3.5,.5,(index>>3)-3.5);
 const material=new THREE.MeshBasicMaterial({color:attackColors[id]||attackStyles[id]?.[1]||0xffdfaa,transparent:true,opacity:1,depthWrite:false});
 for(let n=0;n<12;n++){const spark=new THREE.Mesh(new THREE.OctahedronGeometry(.065),material);const angle=n/12*Math.PI*2;spark.userData.direction=new THREE.Vector3(Math.cos(angle),.3+(n%3)*.4,Math.sin(angle));group.add(spark)}
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.16,.025,6,32),material);ring.rotation.x=Math.PI/2;group.add(ring);scene.add(group);effects.push({group,material,ring,start:now});
}
function clearBattle(){window.chessSceneBusyUntil=0;host.classList.remove('duel-active');skipDuel.hidden=true;actionEffects.clear();cinematic=null;for(const g of ghosts){figures.remove(g.group);releaseFigure(g.group)}ghosts.length=0;for(const e of effects){scene.remove(e.group);e.group.traverse(o=>o.geometry?.dispose());e.material.dispose()}effects.length=0;battleUntil=0;battleNotice.hidden=true}

function releaseFigure(group){group.userData.animator?.stop();
 for(const child of group.children.slice(0,2))child.geometry?.dispose();
 group.traverse(o=>{if(o.isMesh||o.isSprite)for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m&&m!==gold)m.dispose()});
}
function animateFigures(now){
 const delta=Math.min(.05,(now-lastFrame)/1000||.033);lastFrame=now;gymArena.update(now/1000);
 const selected=window.chessView?.().selected;
 for(const e of entries){
  const id=ids[e.p],phase=now*.001+e.index*.31;
  const motion=e.motion,elapsed=motion?now-motion.start:0;
  const pose=motion?.battle?battlePose(elapsed,motion.theatrical,motion.distance):null;
  const gait=motion?locomotionPose(elapsed,motion.battle?(motion.theatrical?DUEL_TIMING.duration:1100):motion.duration,id,motion.distance):null;
  if(motion?.theatrical){const planted=elapsed<500||elapsed>=1450&&elapsed<3150;const step=locomotionPose(Math.max(0,elapsed<1450?elapsed-500:elapsed-3150),elapsed<1450?950:650,id,motion.distance);gait.effort=planted?0:step.effort;gait.gaitPhase=step.gaitPhase;gait.lift=planted?0:step.lift;gait.lean=planted?0:step.lean;gait.roll=planted?0:step.roll;}
  const quiet=reducedMotion.matches;
  if(motion?.theatrical){const label=pose.phase==='The clash'?(attackStyles[id]?.[0]+'!'):pose.phase;if(battleNotice.textContent!==label)battleNotice.textContent=label;}
  if(!e.animator)animateRig(e.rig,phase,{moving:!!motion,attack:quiet?0:pose?.attack||0,reduced:quiet,locomotion:quiet?0:gait?.effort||0,gaitPhase:gait?.gaitPhase||0,profile:motionProfile(id)});if(e.animator)e.animator.update(delta,{moving:!!motion&&gait.effort>.04,attack:pose?.attack||0,reduced:quiet});
  if(pose&&motion.theatrical&&!motion.charged&&elapsed>=DUEL_TIMING.charge&&!quiet){motion.charged=true;window.dispatchEvent(new CustomEvent('chess-sound',{detail:{kind:'charge',id}}));actionEffects.charge(e.group.position.clone().add(new THREE.Vector3(0,.6,0)),id,now)}
  if(pose&&cinematicEnabled()&&!motion.trail&&elapsed>=(motion.theatrical?DUEL_TIMING.projectile:175)){motion.trail=true;actionEffects.projectile(motion.theatrical?e.group.position.clone():new THREE.Vector3(motion.x,.02,motion.z),new THREE.Vector3(e.index%8-3.5,.02,(e.index>>3)-3.5),id,now)}
  if(pose?.impact&&!motion.hit&&!quiet){motion.hit=true;spawnImpact(motion.target,id,now)}
  const base=.02; // The pedestal stays on the board; only the Pokémon moves vertically.
  e.pivot.rotation.x=quiet?0:(gait?.lean||0)-(pose?.attack||0)*.10;
  e.pivot.rotation.y=e.facing;
  if(motion&&!quiet){const target=Math.atan2(e.index%8-3.5-motion.x,(e.index>>3)-3.5-motion.z);const difference=Math.atan2(Math.sin(target-e.facing),Math.cos(target-e.facing));e.pivot.rotation.y+=difference*(motion.theatrical?pose.turn:gait.turn)}
  e.pivot.rotation.z=quiet?0:gait?.roll||0;
  const hovering=motionProfile(id)==='float';
  e.pivot.position.y=quiet?0:(gait?.lift||0)+(hovering?.025+Math.sin(phase*1.6)*.008:0)+(e.index===selected?.025:0);
  e.pivot.scale.setScalar(1);e.pivot.visible=true;
  if(motion?.theatrical&&!quiet){if([92,93,94].includes(id)){e.pivot.visible=elapsed<700||elapsed>=1550;if(elapsed>=650&&!motion.vanish){motion.vanish=true;actionEffects.charge(e.group.position.clone().add(new THREE.Vector3(0,.45,0)),id,now)}}if(id===143){e.pivot.rotation.x-=(pose?.attack||0)*.18;e.pivot.position.y+=Math.sin(Math.PI*Math.max(0,Math.min(1,(elapsed-1950)/150)))*.15}}
  if(motion&&!quiet){
   const travel=pose?pose.travel:gait.travel;
   e.group.position.set(THREE.MathUtils.lerp(motion.x,e.index%8-3.5,travel),base,THREE.MathUtils.lerp(motion.z,(e.index>>3)-3.5,travel));
   if((pose||gait).t===1){e.motion=null;e.pivot.rotation.x=0;e.pivot.rotation.y=e.facing;e.pivot.rotation.z=0;}
  }else{e.motion=null;e.group.position.set(e.index%8-3.5,base,(e.index>>3)-3.5)}
 }
 for(let i=ghosts.length-1;i>=0;i--){
 const g=ghosts[i],elapsed=now-g.start;
 if(g.theatrical&&!reducedMotion.matches){
  const reaction=defenderPose(elapsed);
  if(g.group.userData.animator)g.group.userData.animator.update(delta,{moving:false,attack:0});else animateRig(g.rig,now*.001,{attack:-reaction.guard,reduced:false,locomotion:0});
  const face=Math.atan2(-g.dx,-g.dz),turn=Math.atan2(Math.sin(face-g.facing),Math.cos(face-g.facing));g.pivot.rotation.y=g.facing+turn*Math.min(1,elapsed/400);g.pivot.rotation.x=reaction.fall*1.2;g.pivot.position.y=-reaction.fall*.15+Math.sin(reaction.recoil*Math.PI)*.10;
  g.group.position.set(g.x+g.dx*(reaction.recoil*.16+reaction.fall*.22),.02,g.z+g.dz*(reaction.recoil*.16+reaction.fall*.22));
  g.group.scale.setScalar(Math.max(.001,1-reaction.fade));
  if(elapsed>=DUEL_TIMING.fall&&!g.shattered){g.shattered=true;actionEffects.debris(g.index,g.id,now)}
  if(reaction.fade===1){figures.remove(g.group);releaseFigure(g.group);ghosts.splice(i,1)}
 }else{
 const t=reducedMotion.matches?1:Math.max(0,Math.min(1,(elapsed-580)/380));g.group.scale.setScalar(Math.max(.001,1-t*t));g.group.position.y=.02-t*.25;
 if(cinematicEnabled()){const recoil=Math.max(0,Math.min(1,(elapsed-460)/230));g.group.position.x=g.x+g.dx*recoil*.28;g.group.position.z=g.z+g.dz*recoil*.28;}
 if(t>=1){figures.remove(g.group);releaseFigure(g.group);ghosts.splice(i,1)}
 }}
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];const t=Math.min(1,(now-e.start)/420);e.material.opacity=1-t;for(const child of e.group.children){if(child===e.ring){child.scale.setScalar(1+t*5);continue}child.position.copy(child.userData.direction).multiplyScalar(t*.7);child.scale.setScalar(1-t*.8)}if(t===1){scene.remove(e.group);e.group.traverse(o=>o.geometry?.dispose());e.material.dispose();effects.splice(i,1)}}
 actionEffects.update(now);if(reducedMotion.matches)actionEffects.clear();
 if(now>=battleUntil){battleNotice.hidden=true;cinematic=null;window.chessSceneBusyUntil=0;host.classList.remove('duel-active');skipDuel.hidden=true;}
}
function sync(){if(!loaded||!window.chessView)return;Object.assign(ids,window.chessSpecies||{});themeSignature=(window.activeGym||'classic')+String(!!window.badgeFinish)+JSON.stringify(ids);gymArena.set(window.activeGym||'classic');const missing=[...new Set(Object.values(ids))].filter(id=>!templates.has(id));if(missing.length){note.textContent='Preparing gym team…';host.append(note);Promise.all(missing.map(loadSpecies)).then(()=>{note.remove();sync()}).catch(e=>{console.error(e);note.textContent='Gym models could not load. Reopen the local app.'});return}const v=window.chessView();if(coachArrow){scene.remove(coachArrow);coachArrow.dispose();coachArrow=null}if(window.coachMove){const m=window.coachMove,a=new THREE.Vector3(m.from%8-3.5,.21,(m.from>>3)-3.5),b=new THREE.Vector3(m.to%8-3.5,.21,(m.to>>3)-3.5),direction=b.clone().sub(a);coachArrow=new THREE.ArrowHelper(direction.clone().normalize(),a,direction.length(),0xffe3a3,.25,.14);scene.add(coachArrow)}const signature=v.state.b.join('');if(signature!==last||themeSignature!==lastTheme){
clearBattle();const old=entries;const used=new Set();const matches=new Map();
const forward=!!(themeSignature===lastTheme&&last&&v.state.last&&last[v.state.last[0]]!=='.'&&v.state.b[v.state.last[0]]==='.');
for(let i=0;i<64;i++){const found=old.find(e=>e.index===i&&e.p===v.state.b[i]);if(found){matches.set(i,found);used.add(found)}}
if(forward)for(let i=0;i<64;i++){const p=v.state.b[i];if(p==='.'||matches.has(i))continue;let found=old.find(e=>!used.has(e)&&e.p===p);if(!found&&i===v.state.last[1])found=old.find(e=>e.index===v.state.last[0]);if(found){matches.set(i,found);used.add(found)}}
const capturing=forward&&old.some(e=>!used.has(e));
if(capturing&&!reducedMotion.matches){const theatrical=actionControl.value==='theatrical';battleUntil=performance.now()+(theatrical?DUEL_TIMING.duration:1100);window.chessSceneBusyUntil=battleUntil;host.classList.toggle('duel-active',theatrical);skipDuel.hidden=!theatrical;const move=v.state.last;const id=ids[last[move[0]]];cinematic={theatrical,duration:theatrical?DUEL_TIMING.duration:1100,start:performance.now(),target:new THREE.Vector3(move[1]%8-3.5,.3,(move[1]>>3)-3.5)};battleNotice.textContent=attackStyles[id]?.[0]+'!';battleNotice.hidden=false}
for(const e of old){figures.remove(e.group);if(forward&&!used.has(e)&&!reducedMotion.matches){e.group.userData.square=undefined;figures.add(e.group);const from=v.state.last[0],dx=e.index%8-from%8,dz=(e.index>>3)-(from>>3),length=Math.hypot(dx,dz)||1;ghosts.push({group:e.group,pivot:e.pivot,rig:e.rig,facing:e.facing,index:e.index,id:ids[e.p],theatrical:actionControl.value==='theatrical',start:performance.now(),x:e.group.position.x,z:e.group.position.z,dx:dx/length,dz:dz/length})}else releaseFigure(e.group)}
entries=[];for(let i=0;i<64;i++){const p=v.state.b[i];if(p==='.')continue;const group=new THREE.Group();const white=p===p.toUpperCase();const plinth=new THREE.Mesh(new THREE.CylinderGeometry(.33,.36,.12,40),mat(white?0xeee4c8:0x253947,.25,.3));plinth.position.y=.12;plinth.castShadow=true;plinth.receiveShadow=true;group.add(plinth);const ring=new THREE.Mesh(new THREE.TorusGeometry(.32,.018,8,40),window.badgeFinish?new THREE.MeshStandardMaterial({color:0xffe39a,metalness:.95,roughness:.16,emissive:0x62400b,emissiveIntensity:.45}):gold);ring.rotation.x=Math.PI/2;ring.position.y=.18;group.add(ring);addRoleMarker(group,p);const body=clone(templates.get(ids[p]).scene);const fit=templates.get(ids[p]).fits[p.toLowerCase()];body.scale.setScalar(fit.scale);body.position.set(fit.x,fit.y,fit.z);const pivot=new THREE.Group();pivot.add(body);pivot.rotation.y=white?Math.PI:0;group.add(pivot);body.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;if(o.material){const convert=m=>new THREE.MeshStandardMaterial({color:m.color||0xffffff,map:m.map,alphaMap:m.alphaMap,transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,side:m.side,metalness:.03,roughness:.62});o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);}}});group.position.set(i%8-3.5,.02,(i>>3)-3.5);group.userData.square=i;figures.add(group);const previousEntry=matches.get(i);const motion=forward&&previousEntry&&previousEntry.index!==i?{start:performance.now(),x:previousEntry.group.position.x,z:previousEntry.group.position.z,distance:Math.hypot(i%8-previousEntry.index%8,(i>>3)-(previousEntry.index>>3)),duration:motionProfile(ids[p])==='heavy'?800:700,battle:capturing&&i===v.state.last[1],theatrical:actionControl.value==='theatrical'&&capturing&&i===v.state.last[1],target:i}:null;if(motion)group.position.set(motion.x,.02,motion.z);const animator=createAuthoredAnimator(body,templates.get(ids[p]).clips,i*.37);group.userData.animator=animator;entries.push({group,animator,pivot,facing:white?Math.PI:0,index:i,p,motion,rig:createRig(body,ids[p])});}last=signature;lastTheme=themeSignature;}
for(let i=0;i<64;i++){const m=squares[i];const base=m.userData.baseColor??(((i>>3)+i%8)%2?0x365651:0xdedccc);const legal=v.choices.some(c=>c.to===i);m.material.color.setHex(v.selected===i?0xd7b765:legal?0xa5ae67:base);m.material.emissive.setHex(v.selected===i?0x594012:legal?0x283617:0);m.material.emissiveIntensity=.35;}for(const e of entries)e.group.position.y=.02;}
function cameraUpdate(now){const tilt=Number(document.getElementById('camera-tilt').value);const orbit=Number(document.getElementById('camera-orbit').value)*Math.PI/180;const flipped=window.chessView?.().flipped;const azimuth=orbit+(flipped?Math.PI:0);const elevation=(document.getElementById('overhead-view')?.checked?80:90-tilt)*Math.PI/180;const distance=15.9;camera.position.set(Math.sin(azimuth)*Math.cos(elevation)*distance,Math.sin(elevation)*distance,Math.cos(azimuth)*Math.cos(elevation)*distance);const focus=new THREE.Vector3(0,.15,0);
if(cinematic&&cinematicEnabled()){const elapsed=now-cinematic.start;const envelope=Math.sin(Math.PI*Math.max(0,Math.min(1,elapsed/cinematic.duration)));camera.position.multiplyScalar(1-envelope*(cinematic.theatrical?.19:.075));focus.lerp(cinematic.target,envelope*(cinematic.theatrical?.56:.22));if(cinematic.theatrical)camera.position.applyAxisAngle(new THREE.Vector3(0,1,0),Math.sin(Math.PI*elapsed/cinematic.duration)*.06);const impact=Math.max(0,1-Math.abs(elapsed-(cinematic.theatrical?DUEL_TIMING.impact+25:490))/160);camera.position.x+=Math.sin(elapsed*.09)*impact*.035;camera.position.y+=Math.cos(elapsed*.07)*impact*.018;}
camera.lookAt(focus);const warm=document.documentElement.dataset.light==='warm';key.color.set(warm?0xffd092:0xfff3df);rim.color.set(warm?0xe3b8a2:0x95bdff);}
function resize(){const w=host.clientWidth;renderer.setSize(w,w*.91);camera.aspect=1/.91;camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe(host);resize();
renderer.domElement.addEventListener('click',e=>{if(!loaded||performance.now()<battleUntil)return;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);let hits=ray.intersectObjects([figures,...squares],true);for(const h of hits){let o=h.object;while(o&&o.userData.square===undefined)o=o.parent;if(o){const v=window.chessView();const k=v.flipped?63-o.userData.square:o.userData.square;document.getElementById('board').children[k].click();return}}});
renderer.domElement.addEventListener('pointermove',event=>{if(!loaded||performance.now()<battleUntil)return;const rect=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);for(const hit of ray.intersectObjects([figures,...squares],true)){let object=hit.object;while(object&&object.userData.square===undefined)object=object.parent;if(!object)continue;const index=object.userData.square,p=window.chessView().state.b[index];const role={k:'King',q:'Queen',r:'Rook',b:'Bishop',n:'Knight',p:'Pawn'}[p?.toLowerCase()];renderer.domElement.title=p==='.'?'abcdefgh'[index%8]+(8-(index>>3)):(window.speciesNames?.[ids[p]]||'Pokémon')+' · '+role+' · '+(p===p.toUpperCase()?'White':'Black');return}});
window.addEventListener('chess-render',sync);window.addEventListener('gym-theme',sync);
const speciesLoading=new Map();
async function loadSpecies(id){if(templates.has(id))return templates.get(id);if(speciesLoading.has(id))return speciesLoading.get(id);const promise=(async()=>{const loader=new GLTFLoader();let gltf;if(models[id]){const bytes=Uint8Array.from(atob(models[id]),c=>c.charCodeAt(0));gltf=await loader.parseAsync(bytes.buffer,'')}else gltf=await loader.loadAsync('assets/models/'+id+'.glb');gltf.figureFit=measureFigure(gltf.scene,id);gltf.clips=[];if(location.protocol!=='file:'&&window.animationModels?.includes(id)){try{gltf.clips=(await loader.loadAsync('assets/animations/'+id+'.glb')).animations}catch(e){console.warn('Animation fallback',id,e)}}const reference=clone(gltf.scene),referenceAnimation=createAuthoredAnimator(reference,gltf.clips);if(referenceAnimation)for(let i=0;i<18;i++)referenceAnimation.update(.033,{});const ordinary=measureFigure(reference,id,'q');gltf.fits={k:measureFigure(reference,id,'k'),p:measureFigure(reference,id,'p'),q:ordinary,r:ordinary,b:ordinary,n:ordinary};referenceAnimation?.stop();templates.set(id,gltf);return gltf})();speciesLoading.set(id,promise);return promise}
async function load(){let count=0;await Promise.all(Object.keys(models).map(async id=>{await loadSpecies(Number(id));note.textContent='Preparing animated figures… '+(++count)+'/12'}));loaded=true;document.documentElement.classList.add('real-3d');note.textContent='3D figures ready';setTimeout(()=>note.remove(),2500);sync();}
load().catch(error=>{console.error(error);renderer.domElement.remove();note.textContent='3D unavailable — showing original pieces.';});
let previous=0;function frame(now){requestAnimationFrame(frame);if(now-previous<32)return;previous=now;animateFigures(now);cameraUpdate(now);renderer.render(scene,camera)}requestAnimationFrame(frame);

