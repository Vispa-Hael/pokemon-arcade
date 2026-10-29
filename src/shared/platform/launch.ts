import type {GameContext,GameModule} from '../game';
import type {GameLifecycle} from './contracts';
import type {PlatformServices} from './services';

/** Synchronous mount contract; async game work observes signal and disposes its own renderer. */
export function launchGame(game:GameModule,host:HTMLElement,context:GameContext,services:PlatformServices):()=>void {
 const controller=new AbortController();
 const listeners=new Set<(visibility:'visible'|'hidden')=>void>();
 const lifecycle:GameLifecycle={version:1,signal:controller.signal,visibility:()=>document.hidden?'hidden':'visible',onVisibilityChange(listener){if(controller.signal.aborted)return ()=>{};listeners.add(listener);return ()=>{listeners.delete(listener);};}};
 const visibility=()=>{for(const listener of listeners){try{listener(lifecycle.visibility());}catch(error){console.error('Game visibility handler failed',error);}}};
 const platform=services.forGame(game.aliasOf??game.id,lifecycle,context.challenge);
 let cleanup:void|(()=>void),finishSession:(()=>void)|undefined,disposed=false;
 const dispose=()=>{
  if(disposed)return;disposed=true;controller.abort();listeners.clear();document.removeEventListener('visibilitychange',visibility);
  try{cleanup?.();}catch(error){console.error('Game cleanup failed',error);}finally{finishSession?.();}
 };
 document.addEventListener('visibilitychange',visibility);
 try{
  // Iframe adapters retain their deferred Launch button and existing session ownership.
  if(game.capabilities.launch==='inline')finishSession=platform.analytics.startSession();
  cleanup=game.mount(host,{...context,platform});
  if(cleanup!==undefined&&typeof cleanup!=='function'){cleanup=undefined;throw Error('Game mount must return a cleanup function or nothing');}
 }catch(error){dispose();throw error;}
 return dispose;
}
