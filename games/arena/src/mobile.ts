import {createPointerSurface} from '../../../src/shared/platform/input';
import {createViewportAdapter} from '../../../src/shared/platform/viewport';
import {createIframeClient} from '../../../src/shared/platform/iframe-bridge';
import type {IframeClientBridge} from '../../../src/shared/platform/bridge-contracts';
import type {ViewportSnapshot} from '../../../src/shared/platform/mobile-contracts';

export interface ArenaMobileHooks {
 canvas:HTMLCanvasElement;
 inspection():{angle:number;zoom:number}|null|undefined;
 deployment?():boolean;
 resize(viewport:ViewportSnapshot):void;
 suspend(hidden:boolean):void;
 dispose():void;
}

/** Game-owned gestures using platform v1 primitives; no gameplay or storage adapter. */
export function attachArenaMobile(hooks:ArenaMobileHooks) {
 const canvas=hooks.canvas,doc=canvas.ownerDocument,win=doc.defaultView!;
 const abort=new AbortController(),off:(()=>void)[]=[],previousAction=canvas.style.touchAction;
 let disposed=false,localHidden=doc.hidden,parentHidden=false;
 let previous:{count:number;x:number;distance:number}|null=null;
 let bridge:IframeClientBridge|undefined;
 const surface=createPointerSurface(canvas,{signal:abort.signal,touchAction:'none'});
 surface.setEnabled(false);canvas.style.touchAction='pan-y';
 const viewport=createViewportAdapter(canvas,{signal:abort.signal,maxPixelRatio:1.6});
 const resize=(value:ViewportSnapshot)=>{if(value.width>0&&value.height>0)hooks.resize(value);};
 off.push(viewport.subscribe(resize));resize(viewport.snapshot());
 const cancel=()=>{previous=null;surface.cancel();};
 const suspend=()=>{const hidden=localHidden||parentHidden;if(hidden)cancel();hooks.suspend(hidden);};
 function syncInspection(){
  const enabled=!!hooks.inspection()&&!disposed&&!localHidden&&!parentHidden;
  surface.setEnabled(enabled);canvas.style.touchAction=enabled||hooks.deployment?.()&&!disposed&&!localHidden&&!parentHidden?'none':'pan-y';
  if(!enabled)previous=null;
 }
 off.push(surface.subscribe(event=>{
  const model=hooks.inspection(),points=event.active.slice(0,2);
  if(!model||!points.length||event.type==='cancel'){previous=null;return;}
  const x=points.reduce((sum,p)=>sum+p.clientX,0)/points.length;
  const distance=points.length===2?Math.hypot(points[1].clientX-points[0].clientX,points[1].clientY-points[0].clientY):0;
  if(event.type==='move'&&previous?.count===points.length){
   model.angle+=(x-previous.x)*.012;
   if(points.length===2&&distance>4&&previous.distance>4)model.zoom=Math.max(.7,Math.min(1.7,model.zoom*previous.distance/distance));
  }
  previous={count:points.length,x,distance};
 }));
 const wheel=(event:WheelEvent)=>{const model=hooks.inspection();if(!model)return;event.preventDefault();model.zoom=Math.max(.7,Math.min(1.7,model.zoom+event.deltaY*.001));};
 canvas.addEventListener('wheel',wheel,{passive:false});off.push(()=>canvas.removeEventListener('wheel',wheel));
 const controls:Record<string,(model:{angle:number;zoom:number})=>void>={
  rotateLeft:m=>{m.angle-=.3;},rotateRight:m=>{m.angle+=.3;},
  zoomIn:m=>{m.zoom=Math.max(.7,m.zoom-.12);},zoomOut:m=>{m.zoom=Math.min(1.7,m.zoom+.12);},
 };
 for(const [id,action] of Object.entries(controls)){
  const button=doc.getElementById(id);const click=()=>{const model=hooks.inspection();if(model)action(model);};
  button?.addEventListener('click',click);off.push(()=>button?.removeEventListener('click',click));
 }
 const observer=new win.MutationObserver(syncInspection);observer.observe(canvas.parentElement!,{attributes:true,attributeFilter:['class']});off.push(()=>observer.disconnect());
 const visibility=()=>{localHidden=doc.hidden;suspend();syncInspection();};
 const blur=()=>{localHidden=true;suspend();syncInspection();};
 const focus=()=>{localHidden=doc.hidden;suspend();syncInspection();viewport.refresh();};
 doc.addEventListener('visibilitychange',visibility);win.addEventListener('blur',blur);win.addEventListener('focus',focus);
 off.push(()=>doc.removeEventListener('visibilitychange',visibility),()=>win.removeEventListener('blur',blur),()=>win.removeEventListener('focus',focus));
 const back=doc.getElementById('backToArcade') as HTMLButtonElement|null;
 const profile=doc.getElementById('trainerIdentity');
 // Deployment is same-origin /legacy/arena. Never derive trust from query/referrer.
 // file:// Electron/direct-file play has no supported bridge origin and stays local.
 function connectBridge(){if(win.location.protocol!=='http:'&&win.location.protocol!=='https:')return;
  bridge=createIframeClient({gameId:'arena',parentOrigin:win.location.origin,capabilities:['device','viewport','lifecycle','profile.read','navigation'],signal:abort.signal,window:win});
  off.push(bridge.subscribe(note=>{
   if(note.type==='lifecycle'){
    if(note.value.phase==='leaving'){dispose();return;}
    parentHidden=note.value.visibility==='hidden'||!note.value.focused;suspend();syncInspection();
   }else if(note.type==='device'){
    doc.documentElement.dataset.arenaTouch=String(note.value.input.touch);
    doc.documentElement.dataset.reducedMotion=String(note.value.reducedMotion);
   }else if(note.type==='viewport'){
    // Parent dimensions are hints only; the local adapter owns canvas sizing.
    doc.documentElement.dataset.parentOrientation=note.value.orientation;viewport.refresh();
   }
  }));
  off.push(bridge.subscribeStatus(status=>{
   if(back)back.hidden=status.state!=='ready'||!status.capabilities.includes('navigation');
   if(status.state==='ready'&&status.capabilities.includes('profile.read')){
    void bridge!.profile.get().then(identity=>{if(!disposed&&profile)profile.textContent=identity.displayName;}).catch(()=>{});
   }
   if(['disconnected','timeout','incompatible','standalone'].includes(status.state)){parentHidden=false;suspend();syncInspection();}
  }));
 }
 connectBridge();
 const navigate=()=>{if(!bridge||bridge.status().state!=='ready')return;cancel();hooks.suspend(true);void bridge.navigation.library().catch(()=>{suspend();});};
 back?.addEventListener('click',navigate);off.push(()=>back?.removeEventListener('click',navigate));
 function dispose(){
  if(disposed)return;disposed=true;cancel();off.splice(0).forEach(cleanup=>cleanup());surface.dispose();viewport.dispose();bridge?.dispose();abort.abort();canvas.style.touchAction=previousAction;win.removeEventListener('pagehide',pagehide);win.removeEventListener('pageshow',pageshow);hooks.dispose();
 }
 const pagehide=(event:PageTransitionEvent)=>{if(event.persisted){localHidden=true;suspend();syncInspection();}else dispose();};
 const pageshow=(event:PageTransitionEvent)=>{if(event.persisted&&!disposed){localHidden=doc.hidden;parentHidden=false;if(bridge?.status().state==='closed')connectBridge();else bridge?.reconnect();suspend();syncInspection();viewport.refresh();}};
 win.addEventListener('pagehide',pagehide);win.addEventListener('pageshow',pageshow);syncInspection();suspend();
 return {dispose,syncInspection,viewport,surface,bridge};
}
