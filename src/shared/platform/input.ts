import type {ActionButton,InputCancelReason,InputOptions,PointerChange,PointerSample,PointerSurface,StickValue,VirtualStick} from './mobile-contracts';

function notify<T>(listeners:Set<(value:T)=>void>,value:T){for(const listener of [...listeners]){try{listener(structuredClone(value));}catch(error){console.error('Input subscriber failed',error);}}}
export function createPointerSurface(element:HTMLElement,options:InputOptions={}):PointerSurface {
 const win=element.ownerDocument.defaultView!;
 const active=new Map<number,PointerSample>(),listeners=new Set<(event:PointerChange)=>void>();
 const previousTouchAction=element.style.touchAction,touchAction=options.touchAction??'none';
 element.style.touchAction=touchAction;
 let disposed=false,enabled=true;
 const snapshot=()=>[...active.values()].map(pointer=>({...pointer}));
 const sample=(event:PointerEvent):PointerSample=>{
  const rect=element.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
  return {id:event.pointerId,pointerType:event.pointerType||'unknown',clientX:event.clientX,clientY:event.clientY,x,y,normalizedX:rect.width?x/rect.width:0,normalizedY:rect.height?y/rect.height:0,buttons:event.buttons,pressure:event.pressure};
 };
 const emit=(type:PointerChange['type'],pointer:PointerSample,reason?:InputCancelReason)=>notify(listeners,{version:1,type,pointer,active:snapshot(),...(reason?{reason}:{})});
 const release=(id:number)=>{try{if(element.hasPointerCapture?.(id))element.releasePointerCapture(id);}catch{/* Capture may already have been released by the browser. */}};
 const end=(id:number,type:'end'|'cancel',reason?:InputCancelReason,latest?:PointerSample)=>{const pointer=active.get(id);if(!pointer)return;active.delete(id);release(id);emit(type,latest??pointer,reason);};
 const cancel=(reason:InputCancelReason='manual')=>{for(const id of [...active.keys()])end(id,'cancel',reason);};
 const down=(event:PointerEvent)=>{
  if(disposed||!enabled||event.defaultPrevented||active.has(event.pointerId)||(event.pointerType==='mouse'&&event.button!==0))return;
  if(event.cancelable)event.preventDefault();const pointer=sample(event);active.set(pointer.id,pointer);
  try{element.setPointerCapture?.(pointer.id);}catch{/* Window listeners still release tracked pointers. */}
  emit('start',pointer);
 };
 const move=(event:PointerEvent)=>{if(!active.has(event.pointerId))return;if(event.cancelable)event.preventDefault();const pointer=sample(event);active.set(pointer.id,pointer);emit('move',pointer);};
 const up=(event:PointerEvent)=>end(event.pointerId,'end',undefined,sample(event));
 const pointerCancel=(event:PointerEvent)=>end(event.pointerId,'cancel','pointercancel',sample(event));
 const lost=(event:PointerEvent)=>end(event.pointerId,'cancel','lostcapture');
 const blur=()=>cancel('blur'),hidden=()=>{if(element.ownerDocument.hidden)cancel('hidden');},abort=()=>dispose('aborted');
 element.addEventListener('pointerdown',down);element.addEventListener('lostpointercapture',lost);
 win.addEventListener('pointermove',move,{passive:false});win.addEventListener('pointerup',up);win.addEventListener('pointercancel',pointerCancel);win.addEventListener('blur',blur);win.addEventListener('pagehide',blur);
 element.ownerDocument.addEventListener('visibilitychange',hidden);
 function dispose(reason:InputCancelReason='disposed'){
  if(disposed)return;disposed=true;cancel(reason);listeners.clear();
  element.removeEventListener('pointerdown',down);element.removeEventListener('lostpointercapture',lost);
  win.removeEventListener('pointermove',move);win.removeEventListener('pointerup',up);win.removeEventListener('pointercancel',pointerCancel);win.removeEventListener('blur',blur);win.removeEventListener('pagehide',blur);element.ownerDocument.removeEventListener('visibilitychange',hidden);options.signal?.removeEventListener('abort',abort);
  if(element.style.touchAction===touchAction)element.style.touchAction=previousTouchAction;
 }
 if(options.signal?.aborted)dispose('aborted');else options.signal?.addEventListener('abort',abort,{once:true});
 return {version:1,snapshot,subscribe(listener){if(disposed)return ()=>{};listeners.add(listener);return ()=>{listeners.delete(listener);};},setEnabled(value){enabled=value;if(!value)cancel('disabled');},cancel,dispose:()=>dispose()};
}
export function createActionButton(element:HTMLElement,options:InputOptions={}):ActionButton {
 const surface=createPointerSurface(element,options),listeners=new Set<(pressed:boolean)=>void>();let pressed=false,disposed=false;
 const off=surface.subscribe(event=>{const next=event.active.length>0;if(next!==pressed){pressed=next;notify(listeners,pressed);}});
 const dispose=()=>{if(disposed)return;disposed=true;surface.dispose();off();listeners.clear();options.signal?.removeEventListener('abort',dispose);};
 if(options.signal?.aborted)dispose();else options.signal?.addEventListener('abort',dispose,{once:true});
 return {version:1,pressed:()=>pressed,subscribe(listener){if(disposed)return ()=>{};listeners.add(listener);return ()=>{listeners.delete(listener);};},setEnabled:surface.setEnabled,cancel:surface.cancel,dispose};
}
export function createVirtualStick(element:HTMLElement,options:InputOptions&{deadZone?:number}={}):VirtualStick {
 const deadZone=options.deadZone??0.15;if(!Number.isFinite(deadZone)||deadZone<0||deadZone>=1)throw Error('Stick deadZone must be in [0, 1)');
 const surface=createPointerSurface(element,options),listeners=new Set<(value:StickValue)=>void>();let owner:number|undefined,value:StickValue={x:0,y:0},disposed=false;
 const set=(next:StickValue)=>{if(next.x!==value.x||next.y!==value.y){value=next;notify(listeners,value);}};
 const off=surface.subscribe(event=>{
  if(event.type==='start'&&owner===undefined)owner=event.pointer.id;
  if(event.pointer.id!==owner)return;
  if(event.type==='end'||event.type==='cancel'){owner=undefined;set({x:0,y:0});return;}
  const x=event.pointer.normalizedX*2-1,y=event.pointer.normalizedY*2-1,magnitude=Math.hypot(x,y);
  if(magnitude<=deadZone){set({x:0,y:0});return;}
  const scale=(Math.min(1,magnitude)-deadZone)/(1-deadZone)/magnitude;set({x:x*scale,y:y*scale});
 });
 const dispose=()=>{if(disposed)return;disposed=true;surface.dispose();off();listeners.clear();options.signal?.removeEventListener('abort',dispose);};
 if(options.signal?.aborted)dispose();else options.signal?.addEventListener('abort',dispose,{once:true});
 return {version:1,value:()=>({...value}),subscribe(listener){if(disposed)return ()=>{};listeners.add(listener);return ()=>{listeners.delete(listener);};},setEnabled:surface.setEnabled,cancel:surface.cancel,dispose};
}
