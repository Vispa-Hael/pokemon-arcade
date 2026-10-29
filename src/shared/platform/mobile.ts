import type {GameLifecycle} from './contracts';
import type {MobileServices} from './mobile-contracts';
import {createActionButton,createPointerSurface,createVirtualStick} from './input';
import {createViewportAdapter} from './viewport';

/** Every resource is cancelled by both the game lifecycle and any caller-provided signal. */
export function createMobileServices(lifecycle:GameLifecycle):MobileServices {
 function scoped<T extends {dispose():void},O extends {signal?:AbortSignal}>(factory:(options:O)=>T,options:O):T {
  const controller=new AbortController(),sources=[lifecycle.signal,options.signal].filter((signal):signal is AbortSignal=>!!signal);
  const off=()=>sources.forEach(signal=>signal.removeEventListener('abort',abort));
  const abort=()=>{controller.abort();off();};
  sources.forEach(signal=>signal.addEventListener('abort',abort,{once:true}));
  if(sources.some(signal=>signal.aborted))abort();
  let resource:T;try{resource=factory({...options,signal:controller.signal});}catch(error){off();throw error;}
  return {...resource,dispose(){resource.dispose();off();}};
 }
 return {version:1,pointers:(element,options={})=>scoped(opts=>createPointerSurface(element,opts),options),button:(element,options={})=>scoped(opts=>createActionButton(element,opts),options),stick:(element,options={})=>scoped(opts=>createVirtualStick(element,opts),options),viewport:(element,options={})=>scoped(opts=>createViewportAdapter(element,opts),options)};
}
