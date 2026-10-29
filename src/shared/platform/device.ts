import type {DeviceService,DeviceSnapshot} from './contracts';
import type {GameRegistration} from '../registry';

export function createDeviceService(win:Window=window):DeviceService & {dispose():void} {
 const media=(query:string)=>win.matchMedia?.(query);
 const queries={touch:media('(any-pointer: coarse)'),fine:media('(any-pointer: fine)'),hover:media('(any-hover: hover)'),motion:media('(prefers-reduced-motion: reduce)')};
 let keyboard:DeviceSnapshot['input']['keyboard']='unknown',disposed=false;
 const listeners=new Set<(device:DeviceSnapshot)=>void>();
 // Probe once, release the context, and report a capability rather than blocking launch.
 let webgl2=false;
 if('WebGL2RenderingContext' in win){try{const gl=win.document.createElement('canvas').getContext('webgl2');webgl2=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext();}catch{/* Unavailable or blocked. */}}
 const snapshot=():DeviceSnapshot=>{
  const width=win.innerWidth,height=win.innerHeight;
  let gamepad=false;try{gamepad=Array.from(win.navigator.getGamepads?.()??[]).some(p=>p?.connected);}catch{/* Browser policy may block gamepad detection. */}
  return {version:1,viewport:{width,height,layout:width<600?'mobile':width<1000?'tablet':'desktop'},input:{touch:win.navigator.maxTouchPoints>0||!!queries.touch?.matches,finePointer:!!queries.fine?.matches,coarsePointer:!!queries.touch?.matches,hover:!!queries.hover?.matches,gamepad,keyboard},webgl2,fullscreen:!!win.document.documentElement.requestFullscreen,reducedMotion:!!queries.motion?.matches};
 };
 const notify=()=>{if(!disposed)for(const listener of listeners){try{listener(snapshot());}catch(error){console.error('Device subscriber failed',error);}}};
 const key=()=>{if(keyboard==='unknown'){keyboard='observed';notify();}};
 const events=['resize','orientationchange','gamepadconnected','gamepaddisconnected'];
 events.forEach(event=>win.addEventListener(event,notify));win.addEventListener('keydown',key);
 Object.values(queries).forEach(query=>query?.addEventListener?.('change',notify));
 return {version:1,snapshot,subscribe(listener){if(disposed)return ()=>{};listeners.add(listener);return ()=>{listeners.delete(listener);};},dispose(){disposed=true;listeners.clear();events.forEach(event=>win.removeEventListener(event,notify));win.removeEventListener('keydown',key);Object.values(queries).forEach(query=>query?.removeEventListener?.('change',notify));}};
}

/** Input options are alternatives. Viewport size never proves keyboard absence. */
export function deviceAdvice(game:GameRegistration,device:DeviceSnapshot):string[] {
 const advice:string[]=[];
 if(game.requirements?.graphics==='webgl2'&&!device.webgl2)advice.push('WebGL 2 was not detected. This game may not start.');
 const inputs=game.requirements?.inputs;
 if(inputs?.length&&!inputs.includes('touch')&&!inputs.includes('pointer')&&device.input.touch&&device.input.keyboard!=='observed'&&!device.input.gamepad)advice.push('Keyboard or gamepad controls required; touch controls are not provided.');
 return advice;
}
