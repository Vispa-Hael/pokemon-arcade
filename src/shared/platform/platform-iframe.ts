import type {GamePlatform} from './contracts';
import {BridgeError,type BridgeHostOptions,type BridgeNotification,type IframeHostBridge} from './bridge-contracts';
import type {ViewportAdapter} from './mobile-contracts';
import {createIframeHostBridge} from './iframe-bridge';
import {createViewportAdapter} from './viewport';
import {bounded} from './bridge-schema';

export interface PlatformIframeOptions extends Omit<BridgeHostOptions,'gameId'|'handleRequest'|'signal'> {
 signal?:AbortSignal;
 /** Required for any scoped-save permission. No migration of a game's standalone keys. */
 validateSave?:(value:unknown)=>boolean;
 allowedGameIds?:readonly string[];
 viewport?:ViewportAdapter;
}
/** Same adapter for every registered game; privileges are explicitly granted by the parent. */
export function connectPlatformIframe(frame:HTMLIFrameElement,platform:GamePlatform,options:PlatformIframeOptions):IframeHostBridge {
 if(options.permissions.some(cap=>cap==='save.read'||cap==='save.write')&&!options.validateSave)throw Error('Scoped save access requires a parent-side validateSave function');
 const win=frame.ownerDocument.defaultView!,ownsViewport=!options.viewport;
 const bridge=createIframeHostBridge(frame,{...options,gameId:platform.gameId,signal:platform.lifecycle.signal,handleRequest(request,signal){
  if(signal.aborted)throw new BridgeError('disconnected');
  if(request.method==='profile.get')return platform.profiles.current();
  if(request.method==='save.load'){
   const value=platform.saves.load((value):value is unknown=>bounded(value)&&!!options.validateSave?.(value));return value??null;
  }
  if(request.method==='save.store'){
   if(!options.validateSave?.(request.params.value))throw new BridgeError('invalid-save');platform.saves.save(request.params.value);return null;
  }
  if(request.params.target==='library')platform.navigation.library();
  else{if(!options.allowedGameIds?.includes(request.params.gameId))throw new BridgeError('forbidden');platform.navigation.openGame(request.params.gameId);}
  return null;
 }});
 if(bridge.status().state==='closed')return bridge;
 let viewport:ViewportAdapter|undefined;
 try{viewport=options.permissions.includes('viewport')?(options.viewport??createViewportAdapter(frame,{signal:platform.lifecycle.signal})):undefined;}
 catch(error){bridge.dispose();throw error;}
 let disposed=false;const off:(()=>void)[]=[];
 const lifecycle=(phase:'active'|'leaving'='active'):BridgeNotification=>({type:'lifecycle',value:{visibility:platform.lifecycle.visibility(),focused:frame.ownerDocument.hasFocus(),phase}});
 const publishLifecycle=()=>{bridge.publish(lifecycle());};
 const dispose=()=>{if(disposed)return;disposed=true;bridge.publish(lifecycle('leaving'));bridge.dispose();off.splice(0).forEach(cleanup=>cleanup());if(ownsViewport)viewport?.dispose();options.signal?.removeEventListener('abort',dispose);platform.lifecycle.signal.removeEventListener('abort',dispose);win.removeEventListener('focus',publishLifecycle);win.removeEventListener('blur',publishLifecycle);};
 off.push(bridge.subscribeStatus(status=>{if(status.state==='ready'){bridge.publish({type:'device',value:platform.device.snapshot()});if(viewport)bridge.publish({type:'viewport',value:viewport.refresh()});publishLifecycle();}else if(status.state==='closed')dispose();}));
 off.push(platform.device.subscribe(value=>{bridge.publish({type:'device',value});}));
 off.push(platform.lifecycle.onVisibilityChange(publishLifecycle));
 if(viewport)off.push(viewport.subscribe(value=>{bridge.publish({type:'viewport',value});}));
 win.addEventListener('focus',publishLifecycle);win.addEventListener('blur',publishLifecycle);
 options.signal?.addEventListener('abort',dispose,{once:true});platform.lifecycle.signal.addEventListener('abort',dispose,{once:true});
 if(options.signal?.aborted||platform.lifecycle.signal.aborted||bridge.status().state==='closed')dispose();
 return {...bridge,dispose};
}
