import {DuelCamera,type DuelFighter} from './duel-camera';
import * as T from 'three';
import {CameraDirector,type CameraMode} from './camera-director';
interface Fighter extends DuelFighter {uid:number;side:number;x:number;y:number;dx:number;dy:number;hp:number;visualHeight?:number;height?:number;visualWidth?:number;visualDepth?:number;stun?:number;cast?:unknown;windup?:number;dash?:unknown;attackCharged?:boolean}
/** Adapts War's logical-space camera director to Arena's metre-scaled scene. */
export class BattleSpectator {
 readonly director=new CameraDirector();readonly duel=new DuelCamera();private duelEnabled=false;
 private duelView=new T.PerspectiveCamera();private perspective=new T.PerspectiveCamera();private overview=new T.OrthographicCamera();
 private dimensions='';zoom=1;panX=0;panZ=0;
 get mode(){return this.duelEnabled?'duel':this.director.mode;}
 get selected(){return this.director.selected;}
 get camera(){if(this.duelEnabled)return this.duelView;return this.director.camera===this.director.immersive?this.perspective:this.overview;}
 setMode(mode:CameraMode|'duel'){this.duelEnabled=mode==='duel';this.duel.reset();this.director.setMode(mode==='duel'?'drone':mode);this.panX=this.panZ=0;}
 select(uid:number){this.director.select(uid);}
 resetFocus(){this.duel.reset();this.director.setMode(this.director.mode);}
 noteHit(a:number,b:number,heavy=false){if(this.duelEnabled)this.duel.noteHit(a,b,heavy);}
 resize(width:number,height:number,worldWidth:number,worldHeight:number){const key=[width,height,worldWidth,worldHeight].join(':');if(key===this.dimensions)return;this.dimensions=key;this.duel.resize(width,height,worldWidth,worldHeight);this.director.resize(width,height,worldWidth,worldHeight);}
 update(units:Fighter[],dt:number,animate:boolean,worldWidth:number,worldHeight:number,reducedMotion=false){
  if(this.duelEnabled){this.duelView.copy(this.duel.update(units,dt,animate,reducedMotion));return this.duelView;}
  const x=550-worldWidth/2,y=377-worldHeight/2;
  this.director.update(units.map(u=>({id:u.uid,t:u.side,x:u.x-x,y:u.y-y,hp:u.hp,heading:Math.atan2(u.dx,u.dy),modelHeight:u.visualHeight||u.height||40,modelWidth:u.visualWidth,modelDepth:u.visualDepth,flash:Math.min(.2,u.stun||0),cast:u.cast||u.windup||u.dash?1:u.attackCharged?.15:0})),dt,animate,reducedMotion);
  const source=this.director.camera;
  if(source===this.director.immersive){this.perspective.copy(this.director.immersive);this.perspective.near=.03;this.perspective.far=Math.max(280,this.director.immersive.far/32);}
  else{this.overview.copy(this.director.overview);this.overview.left/=32;this.overview.right/=32;this.overview.top/=32;this.overview.bottom/=32;this.overview.near=.03;this.overview.far/=32;}
  const camera=this.camera;camera.position.set((source.position.x+x-550)/32+this.panX,source.position.y/32,(source.position.z+y-377)/32+this.panZ);camera.zoom=this.mode==='soldier'&&this.selected!==undefined?1:this.zoom;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  return camera;
 }
}

/** Called after framing each view so the hit shudder cannot accumulate or move fighters. */
export function applyImpactShake(camera:T.Camera,remaining:number,strength:number,reducedMotion=false){
 if(reducedMotion||remaining<=0)return;const amount=remaining*strength*.65;camera.position.x+=Math.sin(remaining*180)*amount;camera.position.y+=Math.cos(remaining*140)*amount;camera.updateMatrixWorld(true);
}
