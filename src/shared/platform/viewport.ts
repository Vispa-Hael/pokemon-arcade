import type {ViewportAdapter,ViewportOptions,ViewportSnapshot} from './mobile-contracts';

export function createViewportAdapter(element:HTMLElement,options:ViewportOptions={}):ViewportAdapter {
 const win=element.ownerDocument.defaultView!,maxPixelRatio=options.maxPixelRatio??2;
 if(!Number.isFinite(maxPixelRatio)||maxPixelRatio<=0||maxPixelRatio>8)throw Error('maxPixelRatio must be positive and at most 8');
 const listeners=new Set<(viewport:ViewportSnapshot)=>void>();let disposed=false,frame:number|undefined,resolution:MediaQueryList|undefined,watchedRatio=0;
 const probe=element.ownerDocument.createElement('div');probe.setAttribute('aria-hidden','true');probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;contain:strict;padding-top:env(safe-area-inset-top,0px);padding-right:env(safe-area-inset-right,0px);padding-bottom:env(safe-area-inset-bottom,0px);padding-left:env(safe-area-inset-left,0px)';
 (element.ownerDocument.body??element).append(probe);
 const measure=():ViewportSnapshot=>{
  const rect=element.getBoundingClientRect(),raw=win.devicePixelRatio||1,devicePixelRatio=Number.isFinite(raw)&&raw>0?raw:1,pixelRatio=Math.min(devicePixelRatio,maxPixelRatio),style=win.getComputedStyle(probe),visual=win.visualViewport,orientation=win.screen.orientation;
  const px=(value:string)=>Math.max(0,Number.parseFloat(value)||0),width=Math.max(0,rect.width),height=Math.max(0,rect.height);
  return {version:1,width,height,devicePixelRatio,pixelRatio,pixelWidth:Math.round(width*pixelRatio),pixelHeight:Math.round(height*pixelRatio),orientation:width===height?'square':width>height?'landscape':'portrait',screenOrientation:{type:orientation?.type??null,angle:orientation?.angle??0},safeArea:{top:px(style.paddingTop),right:px(style.paddingRight),bottom:px(style.paddingBottom),left:px(style.paddingLeft)},visualViewport:visual?{width:visual.width,height:visual.height,offsetLeft:visual.offsetLeft,offsetTop:visual.offsetTop,scale:visual.scale}:null};
 };
 let current=measure();
 const watchRatio=(ratio:number)=>{if(watchedRatio===ratio)return;resolution?.removeEventListener?.('change',schedule);watchedRatio=ratio;resolution=win.matchMedia?.(`(resolution: ${watchedRatio}dppx)`);resolution?.addEventListener?.('change',schedule);};
 function refresh(){
  if(disposed)return structuredClone(current);const next=measure();watchRatio(next.devicePixelRatio);
  if(JSON.stringify(next)!==JSON.stringify(current)){current=next;for(const listener of [...listeners]){try{listener(structuredClone(current));}catch(error){console.error('Viewport subscriber failed',error);}}}
  return structuredClone(current);
 }
 function schedule(){if(disposed||frame!==undefined)return;frame=win.requestAnimationFrame(()=>{frame=undefined;refresh();});}
 const ResizeObserverCtor=(win as Window&{ResizeObserver?:typeof ResizeObserver}).ResizeObserver;
 const observer=ResizeObserverCtor?new ResizeObserverCtor(schedule):undefined;observer?.observe(element);
 const events=['resize','orientationchange','pageshow'];events.forEach(event=>win.addEventListener(event,schedule));win.visualViewport?.addEventListener('resize',schedule);win.visualViewport?.addEventListener('scroll',schedule);win.screen.orientation?.addEventListener?.('change',schedule);watchRatio(current.devicePixelRatio);
 const dispose=()=>{if(disposed)return;disposed=true;if(frame!==undefined)win.cancelAnimationFrame(frame);observer?.disconnect();events.forEach(event=>win.removeEventListener(event,schedule));win.visualViewport?.removeEventListener('resize',schedule);win.visualViewport?.removeEventListener('scroll',schedule);win.screen.orientation?.removeEventListener?.('change',schedule);resolution?.removeEventListener?.('change',schedule);probe.remove();listeners.clear();options.signal?.removeEventListener('abort',dispose);};
 if(options.signal?.aborted)dispose();else options.signal?.addEventListener('abort',dispose,{once:true});
 return {version:1,snapshot:()=>structuredClone(current),refresh,subscribe(listener){if(disposed)return ()=>{};listeners.add(listener);return ()=>{listeners.delete(listener);};},resizeCanvas(canvas,{cssSize=false}={}){if(disposed)return false;const state=refresh();let changed=false;if(canvas.width!==state.pixelWidth){canvas.width=state.pixelWidth;changed=true;}if(canvas.height!==state.pixelHeight){canvas.height=state.pixelHeight;changed=true;}if(cssSize){canvas.style.width=state.width+'px';canvas.style.height=state.height+'px';}return changed;},dispose};
}
