import {AnimationMixer,LoopRepeat,LoopOnce,PropertyBinding} from 'three';
export function createAuthoredAnimator(body,clips=[],phase=0){
 const names=new Set();body.traverse(o=>names.add(o.name));
 const mixer=new AnimationMixer(body),actions={};let active=null;
 for(const clip of clips){const key=/attack/i.test(clip.name)?'attack':/walk|run/i.test(clip.name)?'walk':/idle/i.test(clip.name)?'idle':null;if(!key||actions[key])continue;const copy=clip.clone();copy.tracks=copy.tracks.filter(t=>{try{return names.has(PropertyBinding.parseTrackName(t.name).nodeName)}catch{return false}});if(!copy.tracks.length)continue;const action=mixer.clipAction(copy);action.setLoop(key==='attack'?LoopOnce:LoopRepeat,Infinity);action.clampWhenFinished=key==='attack';if(key==='attack')action.setDuration(.7);if(key==='walk')action.setDuration(.8);actions[key]=action}
 if(!actions.idle)return null;
 return {update(delta,{moving=false,attack=0,reduced=false}={}){if(reduced){mixer.stopAllAction();active=null;return}const key=attack>.15&&actions.attack?'attack':moving&&actions.walk?'walk':'idle';if(key!==active){const next=actions[key];next.reset().setEffectiveWeight(1).fadeIn(.18).play();if(key==='idle')next.time=phase%next.getClip().duration;if(active)actions[active].fadeOut(.18);active=key}mixer.update(Math.min(.05,Math.max(0,delta)))},stop(){mixer.stopAllAction();mixer.uncacheRoot(body)},actions};
}
