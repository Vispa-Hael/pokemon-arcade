import type {GameModule} from './game';
import {legacyMount} from './legacy';
import {connectPlatformIframe} from './platform/platform-iframe';
import type {IframeHostBridge} from './platform/bridge-contracts';

/** Canonical Arena launcher, shared with its retained War route alias. */
export const mountBattle:GameModule['mount']=(host,context)=>{
 const cleanup=legacyMount('arena','0.12.0-unified1',context.initialBattleMode==='war'?{query:{mode:'war'}}:undefined)(host,context);
 let frame:HTMLIFrameElement|null=null,bridge:IframeHostBridge|undefined,disposed=false;
 const connect=()=>{
  if(disposed)return;const next=host.querySelector('iframe');if(next===frame)return;
  bridge?.dispose();frame=next;
  if(frame&&context.platform?.version===1)bridge=connectPlatformIframe(frame,context.platform,{
   childOrigin:new URL(frame.src,location.href).origin,
   permissions:['device','viewport','lifecycle','profile.read','navigation'],allowedGameIds:[],
  });
 };
 const observer=new MutationObserver(connect);observer.observe(host,{childList:true,subtree:true});connect();
 const dispose=()=>{if(disposed)return;disposed=true;observer.disconnect();bridge?.dispose();cleanup?.();context.platform?.lifecycle.signal.removeEventListener('abort',dispose);};
 context.platform?.lifecycle.signal.addEventListener('abort',dispose,{once:true});
 return dispose;
};
