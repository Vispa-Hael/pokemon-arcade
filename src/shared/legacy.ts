import {assetUrl} from './urls';
import type {GameModule} from './game';

export function legacyMount(id:string,revision?:string,presentation?:{title?:string;intro?:string;saveNote?:string;query?:Record<string,string>}):GameModule['mount'] {return (host,context)=>{
 if(!context.legacyAvailable[id]){host.innerHTML='<div class="notice"><h2>Local game unavailable</h2><p>This game is not available in this copy of the arcade. Try reopening the arcade after its games have finished building.</p></div>';return;}
 host.innerHTML='<div class="notice"></div><button class="primary" id="launch-legacy">Launch game ↗</button><div id="legacy-frame"></div>';
 host.querySelector('.notice')!.textContent=(presentation?.intro??(id==='pokemon-skate'?'A 3D skate park.':id==='arena'?'Choose your team and watch the battle unfold.':'Play a friend, challenge the computer, or solve a puzzle.'))+' '+(presentation?.saveNote??'Your existing saves and settings stay with this game.');
 const win=host.ownerDocument.defaultView!,launch=host.querySelector<HTMLButtonElement>('#launch-legacy')!,holder=host.querySelector<HTMLElement>('#legacy-frame')!;
 let finishSession:(()=>void)|undefined,frame:HTMLIFrameElement|undefined,timer:number|undefined,disposed=false;
 const clearFrame=()=>{win.clearTimeout(timer);timer=undefined;if(frame){frame.onload=null;frame.onerror=null;frame.remove();frame=undefined;}};
 const start=()=>{
  if(disposed)return;clearFrame();
  if(!finishSession){finishSession=context.player.startSession(id);context.player.visit(id);}
  (host.querySelector('.notice') as HTMLElement).hidden=true;launch.hidden=true;
  const next=document.createElement('iframe');frame=next;next.title=presentation?.title??(id==='pokemon-skate'?'Pokémon Skate':id==='chess'?'Pokémon Chess':'Pokémon Arena');next.tabIndex=0;
  const query=new URLSearchParams(presentation?.query);if(revision)query.set('v',revision);next.src=assetUrl(`legacy/${id}/index.html`)+(query.size?'?'+query.toString():'');next.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups');next.allow='fullscreen';
  const loading=document.createElement('p');loading.textContent='Opening your game…';loading.role='status';
  const retry=document.createElement('button');retry.type='button';retry.dataset.retryGame='';retry.textContent='Try again';retry.hidden=true;retry.onclick=start;
  const current=()=>!disposed&&frame===next;
  next.onload=()=>{
   if(!current())return;win.clearTimeout(timer);timer=undefined;loading.textContent='Game page opened.';loading.className='sr-only';retry.hidden=true;
   const active=host.ownerDocument.activeElement;
   if(host.isConnected&&(active===host.ownerDocument.body||active===launch||active===retry||active===next))next.focus();
  };
  next.onerror=()=>{if(!current())return;win.clearTimeout(timer);timer=undefined;loading.className='';loading.textContent='The game could not open. Try again when you’re ready.';retry.hidden=false;};
  timer=win.setTimeout(()=>{timer=undefined;if(!current())return;loading.textContent='This is taking a little longer. You can keep waiting or try again.';retry.hidden=false;},15000);
  holder.replaceChildren(loading,retry,next);
 };
 launch.onclick=start;
 const dispose=()=>{if(disposed)return;disposed=true;launch.onclick=null;clearFrame();holder.replaceChildren();finishSession?.();context.platform?.lifecycle.signal.removeEventListener('abort',dispose);};
 if(context.platform?.lifecycle.signal.aborted)dispose();else context.platform?.lifecycle.signal.addEventListener('abort',dispose,{once:true});
 return dispose;
};}
