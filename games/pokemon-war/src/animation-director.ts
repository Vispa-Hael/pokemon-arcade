import * as T from 'three';

export interface MotionState {attackLeft:number;lastCast:number;lastX:number;lastY:number;action?:string}
export const attackDuration=(group:string)=>group==='Artillery'?.85:group==='Defender'?.72:group==='Skirmisher'?.42:.62;

/** Complete one-shot attacks even after the simulation's firing pulse has ended. */
export function directAnimation(state:MotionState,unit:{x:number;y:number;cast?:number;heading?:number},group:string,mixer:T.AnimationMixer|undefined,actions:Record<string,T.AnimationAction>|undefined,dt:number,animate:boolean){
 if(!animate)return;
 const delta=Math.min(.05,Math.max(0,dt)),cast=unit.cast??0;
 const fired=cast>state.lastCast;
 state.attackLeft=fired?attackDuration(group):Math.max(0,state.attackLeft-delta);
 const moving=Math.hypot(unit.x-state.lastX,unit.y-state.lastY)>.08;
 const desired=state.attackLeft>0?'attack':moving?'walk':'idle';
 const name=actions?.[desired]?desired:'idle';
 if(mixer&&actions&&(state.action!==name||(fired&&name==='attack'))){
  const next=actions[name],previous=state.action?actions[state.action]:undefined;
  if(next){next.reset();next.enabled=true;next.setEffectiveWeight(1);next.setEffectiveTimeScale(name==='attack'?next.getClip().duration/attackDuration(group):1);
   next.setLoop(name==='attack'?T.LoopOnce:T.LoopRepeat,name==='attack'?1:Infinity);next.clampWhenFinished=name==='attack';
   if(previous&&previous!==next){previous.fadeOut(.1);next.fadeIn(.1);}next.play();
  }
  state.action=name;
 }
 mixer?.update(delta);state.lastCast=cast;state.lastX=unit.x;state.lastY=unit.y;
}

/** Class-specific body choreography sits outside the imported skeleton and its tracks. */
export function choreograph(body:T.Object3D,left:number,group:string,heading:number,reducedMotion:boolean){
 if(left<=0||reducedMotion)return;
 const t=1-left/attackDuration(group),anticipate=Math.sin(Math.min(1,t/.22)*Math.PI/2);
 const strike=t<.22?-.25*anticipate:Math.sin(Math.min(1,(t-.22)/.78)*Math.PI);
 const reach=group==='Skirmisher'?10:group==='Vanguard'?7:group==='Defender'?4:2;
 body.position.x=Math.sin(heading)*strike*reach;body.position.z=Math.cos(heading)*strike*reach;
 body.rotation.x+=strike*(group==='Artillery'?-.18:.2);
 if(group==='Skirmisher')body.rotation.y+=Math.sin(t*Math.PI*2)*.45;
 if(group==='Artillery'||group==='Support')body.position.y+=Math.sin(t*Math.PI)*5;
 body.scale.set(1+strike*.035,1-strike*.035,1+strike*.035);
}
