import {restoreScytherBlades,resetScytherMotion,applyScytherMotion} from '../../battle-shared/scyther-motion';
import {restoreCloysterHead,resetCloysterMotion,applyCloysterMotion} from '../../battle-shared/cloyster-motion';
import {restoreLaprasPaddles,resetLaprasMotion,applyLaprasMotion} from '../../battle-shared/lapras-motion';
import {restoreNinetalesTails,resetNinetalesMotion,applyNinetalesMotion} from '../../battle-shared/ninetales-motion';
import {restorePsyduckArms,resetPsyduckMotion,applyPsyduckMotion} from '../../battle-shared/psyduck-motion';
import {restoreSeviperTail,resetSeviperMotion,applySeviperMotion} from '../../battle-shared/seviper-motion';
import {restoreCharizardWings,resetCharizardMotion,applyCharizardMotion} from '../../battle-shared/charizard-motion';
import {restoreMachampBones,resetMachampMotion,applyMachampMotion} from '../../battle-shared/machamp-motion';
import {shadowStepHidden} from '../../battle-shared/dodges';
import {applyGolemMotion,restoreGolemBones,resetGolemMotion,applySpeciesDodgePose,restoreSquirtleBones,resetSquirtleMotion,applySquirtleMotion} from '../../battle-shared/species-motion';
import * as T from 'three';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import catalog from '../../battle-shared/catalog.json';
import {createModelByteLoader} from '../../battle-shared/model-bytes';
import {speciesHeight} from '../../battle-shared/scale';
const source=catalog.species,loadBytes=createModelByteLoader(document);
const heights=Object.fromEntries(Object.entries(source).map(([name,s])=>[name,speciesHeight(s.heightM)/32]));
export async function loadCharacters(names=Object.keys(source)){
 const loader=new GLTFLoader(),assets=new Map();
 await Promise.all(names.map(async(name)=>{const entry=source[name];if(!entry)throw Error('Unknown model '+name);const bytes=await loadBytes(entry.id);
  const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const root=new T.Group(),pose=new T.Group();root.add(pose);pose.add(gltf.scene);
  const mixer=new T.AnimationMixer(gltf.scene),actions={};
  for(const clip of gltf.animations)actions[clip.name]=mixer.clipAction(clip);
  const upper=gltf.animations.find(a=>a.name==='attack').clone();
  upper.name='strike';
  upper.tracks=upper.tracks.filter(t=>/head|neck|spine|jaw|tongue|ear|eyelid|eyebrow|nose|shoulder|arm|hand|finger|wing|canon|cannon|feeler/i.test(t.name)&&t.name.endsWith('.quaternion'));
  T.AnimationUtils.makeClipAdditive(upper,0,gltf.animations.find(a=>a.name==='idle'));
  actions.strike=mixer.clipAction(upper);
  actions.idle.play();mixer.update(0);
  gltf.scene.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(gltf.scene,true),size=bounds.getSize(new T.Vector3());
  const scale=heights[name]/size.y;
  gltf.scene.position.y-=bounds.min.y;
  gltf.scene.position.x-=(bounds.max.x+bounds.min.x)/2;
  gltf.scene.position.z-=(bounds.max.z+bounds.min.z)/2;
  pose.scale.setScalar(scale);
  let bones=0,skinCount=0,textureCount=0;
  gltf.scene.traverse(o=>{
   if(/^lod[12]$/.test(o.name))o.visible=false;
   if(o.isBone)bones++;
   if(o.isSkinnedMesh){skinCount++;o.frustumCulled=false;}
   if(o.isMesh){o.castShadow=true;o.receiveShadow=true;
    const ms=Array.isArray(o.material)?o.material:[o.material];
    for(const m of ms){if(m.map){textureCount++;m.map.anisotropy=8;}m.envMapIntensity=.4;}
   }
  });
  const rig={name,root,pose,mixer,actions,current:'idle',phase:0,speed:0,attackUntil:0,attackSerial:-1,lastX:null,lastY:null,height:heights[name],width:size.x*scale,depth:size.z*scale,bones,skinCount,textureCount,scale};
  assets.set(name,rig);
 }));
 return assets;
}
function transition(rig,name,duration=.14){
 if(rig.current===name)return;
 const next=rig.actions[name]||rig.actions.idle,previous=rig.actions[rig.current];
 next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();
 if(previous)previous.crossFadeTo(next,duration,true);
 rig.current=name;
}
export function updateCharacter(rig,entity,dt,clock,active,paused){
 const root=rig.root;
 if(rig.entity!==entity){rig.entity=entity;rig.mixer.stopAllAction();rig.actions.idle.reset().play();rig.current='idle';rig.attackSerial=0;rig.attackUntil=0;rig.lastX=entity.x;rig.lastY=entity.y;rig.speed=0;resetGolemMotion(rig);resetSquirtleMotion(rig);resetMachampMotion(rig);resetCharizardMotion(rig);resetSeviperMotion(rig);resetPsyduckMotion(rig);resetNinetalesMotion(rig);resetLaprasMotion(rig);resetScytherMotion(rig);resetCloysterMotion(rig);}
 const dx=rig.lastX===null?0:entity.x-rig.lastX,dy=rig.lastY===null?0:entity.y-rig.lastY;
 const speed=dt>0?Math.hypot(dx,dy)/32/dt:0;
 rig.lastX=entity.x;rig.lastY=entity.y;
 root.position.set((entity.x-550)/32,0,(entity.y-377)/32);
 root.scale.setScalar((entity.visualHeight||rig.height*32)/(rig.height*32));
 root.visible=!shadowStepHidden(entity.dodgeMotion);
 if(paused)return;
 const filter=1-Math.exp(-dt*12);
 rig.speed=entity.dodgeMotion?.kind==='root-retreat'&&entity.dodgeMotion.elapsed>=.22?0:['flicker-step','phase-shift','shadow-step','mind-slip','wing-vault','sky-bank','frost-swoop','cliff-cut','shell-pivot'].includes(entity.dodgeMotion?.kind)?0:T.MathUtils.lerp(rig.speed,Math.min(speed,12),filter);
 let target=active?Math.atan2(entity.dx,entity.dy):(entity.boss?-.35:.3);
 if(entity.dodgeMotion?.kind==='shell-pivot')target=Math.atan2(entity.dodgeMotion.guardDx,entity.dodgeMotion.guardDy)+Math.PI;
 const delta=Math.atan2(Math.sin(target-root.rotation.y),Math.cos(target-root.rotation.y));
 const turnRate=entity.dodgeMotion?.kind==='shell-pivot'?32:entity.boss?5:10;root.rotation.y+=T.MathUtils.clamp(delta,-dt*turnRate,dt*turnRate);
 const attacking=(entity.attackSerial||0)!==rig.attackSerial;
 if(attacking){rig.attackSerial=entity.attackSerial||0;if(entity.name==='Seviper'&&['Poison Tail','Coil'].includes(entity.attackMove)){rig.actions.strike.setEffectiveWeight(0);}else if(entity.attackSerial&&(entity.attackCharged||clock>=rig.attackUntil-.06)){
   const a=rig.actions.strike;
   a.reset().setEffectiveWeight(entity.attackCharged?.85:.65).play();
   a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;
   // Fit a complete skeletal attack into the rapid/charged animation window.
   const window=entity.attackCharged?.8:.55;
   a.setEffectiveTimeScale(a.getClip().duration/window);
   rig.attackUntil=clock+window;
 }}
 {
  const state=rig.speed>3.1?'run':rig.speed>.18?'walk':'idle';
  transition(rig,state,.16);
  const a=rig.actions[state];
  if(state!=='idle'){
   // Match clip cadence to distance travelled: fast small Pokémon take more steps;
   // heavy bosses keep a slower planted gait rather than sliding in idle pose.
   const stride=(entity.name==='Venusaur'?1.8:entity.name==='Charizard'?2.8:entity.boss?1.7:1.35)*root.scale.x;
   const cyclesPerSecond=Math.max(.4,rig.speed/stride);
   a.setEffectiveTimeScale(T.MathUtils.clamp(cyclesPerSecond*a.getClip().duration,.35,3.5));
  }
 }
 if(clock>rig.attackUntil)rig.actions.strike.setEffectiveWeight(0);
 restoreGolemBones(rig);restoreSquirtleBones(rig);restoreMachampBones(rig);restoreCharizardWings(rig);restoreSeviperTail(rig);restorePsyduckArms(rig);restoreNinetalesTails(rig);restoreLaprasPaddles(rig);restoreScytherBlades(rig);restoreCloysterHead(rig);rig.mixer.update(dt);
 // Banking is driven by turns, separate from the authored skeleton and foot cycle.
 const lean=T.MathUtils.clamp(-delta*rig.speed*.012,-.07,.07);
 rig.pose.rotation.z=T.MathUtils.lerp(rig.pose.rotation.z,lean,filter);
 rig.pose.rotation.x=T.MathUtils.lerp(rig.pose.rotation.x,entity.stun>0?-.1:0,filter);
 applyGolemMotion(rig,entity,Math.hypot(dx,dy)/32,dt);
 applySpeciesDodgePose(rig,entity);
 applyCloysterMotion(rig,entity);
 applySquirtleMotion(rig,entity,dt);applyMachampMotion(rig,entity,dt);applyCharizardMotion(rig,entity);applySeviperMotion(rig,entity);applyPsyduckMotion(rig,entity,dt);applyNinetalesMotion(rig,entity,dt);applyLaprasMotion(rig,entity,dt);applyScytherMotion(rig,entity,dt);
}
export function rigDiagnostics(rig){return{name:rig.name,bones:rig.bones,skinnedMeshes:rig.skinCount,texturedMeshes:rig.textureCount,clips:Object.keys(rig.actions),state:rig.current,rollAngle:rig.motion?.angle||0,rollFold:rig.motion?.fold||0,shellFold:rig.shellMotion?.fold||0,guardFold:rig.guardMotion?.fold||0,animationTime:rig.mixer.time};}

export function cloneCharacter(template){
 const root=cloneSkeleton(template.root),pose=root.children[0],scene=pose.children[0],mixer=new T.AnimationMixer(scene),actions={};
 for(const [name,action]of Object.entries(template.actions))actions[name]=mixer.clipAction(action.getClip());
 actions.idle.reset().play();mixer.update(0);
 return {...template,root,pose,mixer,actions,entity:null,motion:undefined,shellMotion:undefined,guardMotion:undefined,wingMotion:undefined,serpentMotion:undefined,mentalMotion:undefined,foxfireMotion:undefined,paddleMotion:undefined,bladeMotion:undefined,clamMotion:undefined,current:'idle',lastX:null,lastY:null,speed:0,attackSerial:0,attackUntil:0};
}
