import {BRIDGE_CHANNEL,BridgeError,type BridgeCapability,type BridgeClientOptions,type BridgeHostOptions,type BridgeNotification,type BridgeRequest,type BridgeStatus,type BridgeStatusKind,type BridgeTiming,type IframeClientBridge,type IframeHostBridge} from './bridge-contracts';
import type {PlayerProfile} from './contracts';
import {bounded,capabilities,exactOrigin,gameId,packet,requestPermission,validNotification,validRequest,validResult} from './bridge-schema';

function timing(options:BridgeTiming){
 const value={handshake:options.handshakeTimeoutMs??5000,request:options.requestTimeoutMs??5000,heartbeat:options.heartbeatMs??10000,disconnect:options.disconnectTimeoutMs??30000};
 if(Object.values(value).some(n=>!Number.isFinite(n)||n<10||n>300000)||value.disconnect<value.heartbeat*2)throw Error('Invalid bridge timeouts');
 return value;
}
function emit<T>(listeners:Set<(value:T)=>void>,value:T){for(const listener of [...listeners]){try{listener(structuredClone(value));}catch(error){console.error('Bridge subscriber failed',error);}}}
function validateOptions(id:string,caps:readonly BridgeCapability[]){if(!gameId(id)||!capabilities(caps))throw Error('Invalid bridge identity or capabilities');}

export function createIframeHostBridge(frame:HTMLIFrameElement,options:BridgeHostOptions):IframeHostBridge {
 validateOptions(options.gameId,options.permissions);const origin=exactOrigin(options.childOrigin),win=frame.ownerDocument.defaultView!,timeouts=timing(options);
 if(!frame.contentWindow||new URL(frame.src,frame.ownerDocument.baseURI).origin!==origin)throw Error('Iframe must have an HTTP(S) URL matching childOrigin');
 const statusListeners=new Set<(status:BridgeStatus)=>void>(),allowed=[...options.permissions];
 let disposed=false,state:BridgeStatusKind='waiting',granted:BridgeCapability[]=[],session='',handshake:number|undefined,heartbeat:number|undefined,lastPong=0,sequence=0,lastRequest=0,inflight=0,scope=new AbortController();
 const status=():BridgeStatus=>({version:1,state,capabilities:[...granted]});
 const change=(next:BridgeStatusKind)=>{state=next;emit(statusListeners,status());};
 const post=(value:unknown)=>{if(!bounded(value))return false;try{frame.contentWindow?.postMessage(value,origin);return true;}catch{return false;}};
 const message=(kind:string,extra:Record<string,unknown>={})=>({channel:BRIDGE_CHANNEL,gameId:options.gameId,version:1,session,kind,...extra});
 const stopTimers=()=>{win.clearTimeout(handshake);win.clearInterval(heartbeat);handshake=heartbeat=undefined;};
 const disconnect=(next:BridgeStatusKind)=>{stopTimers();scope.abort();granted=[];change(next);};
 const offer=()=>post({channel:BRIDGE_CHANNEL,gameId:options.gameId,kind:'offer',session,versions:[1],capabilities:allowed});
 const begin=()=>{
  if(disposed)return;stopTimers();scope.abort();scope=new AbortController();session=crypto.randomUUID();granted=[];sequence=lastRequest=inflight=0;change('waiting');
  handshake=win.setTimeout(()=>disconnect('timeout'),timeouts.handshake);offer();
 };
 const onMessage=(event:MessageEvent)=>{
  if(disposed||event.origin!==origin||event.source!==frame.contentWindow||!packet(event.data)||event.data.gameId!==options.gameId)return;
  const data=event.data;
  if(data.kind==='announce'){if(state!=='waiting')begin();else offer();return;}
  if(data.session!==session)return;
  if(data.kind==='reject'){disconnect('incompatible');return;}
  if(data.kind==='accept'){
   const selected=data.capabilities as BridgeCapability[];
   if(!selected.every(cap=>allowed.includes(cap))){disconnect('incompatible');return;}
   if(state==='ready'){if(JSON.stringify(selected)===JSON.stringify(granted))post(message('ready',{capabilities:granted}));return;}
   if(state!=='waiting')return;win.clearTimeout(handshake);granted=[...selected];lastPong=Date.now();state='ready';post(message('ready',{capabilities:granted}));emit(statusListeners,status());
   heartbeat=win.setInterval(()=>{if(Date.now()-lastPong>timeouts.disconnect){post(message('close'));disconnect('disconnected');}else post(message('ping'));},timeouts.heartbeat);return;
  }
  if(state!=='ready')return;
  if(data.kind==='pong'){lastPong=Date.now();return;}
  if(data.kind==='close'){disconnect('disconnected');return;}
  if(data.kind!=='request')return;
  const request=data.request as BridgeRequest,id=data.id as string,number=Number(id.slice(1));
  if(number<=lastRequest)return;lastRequest=number;
  const reply=(ok:boolean,value:unknown)=>{const response=message('response',ok?{id,ok:true,value}:{id,ok:false,error:value});post(bounded(response)?response:message('response',{id,ok:false,error:'service-error'}));};
  if(!granted.includes(requestPermission(request))){reply(false,'forbidden');return;}
  if(inflight>=32){reply(false,'busy');return;}
  if(!options.handleRequest){reply(false,'forbidden');return;}
  const activeScope=scope,activeSession=session;inflight++;
  void Promise.resolve().then(()=>{if(activeScope.signal.aborted)throw new BridgeError('disconnected');return options.handleRequest!(request,activeScope.signal);}).then(value=>{
   if(!activeScope.signal.aborted&&state==='ready'&&session===activeSession)reply(validResult(request,value),validResult(request,value)?value:'service-error');
  }).catch(error=>{if(!activeScope.signal.aborted&&state==='ready'&&session===activeSession)reply(false,error instanceof BridgeError?error.code:'service-error');}).finally(()=>{if(session===activeSession)inflight--;});
 };
 const publish=(notification:BridgeNotification)=>{
  if(disposed||state!=='ready'||!validNotification(notification)||!bounded(notification)||!granted.includes(notification.type))return false;
  return post(message('notification',{sequence:++sequence,notification}));
 };
 const dispose=()=>{if(disposed)return;if(state==='ready')post(message('close'));disposed=true;stopTimers();scope.abort();granted=[];change('closed');statusListeners.clear();win.removeEventListener('message',onMessage);win.removeEventListener('pagehide',dispose);frame.removeEventListener('load',begin);observer?.disconnect();options.signal?.removeEventListener('abort',dispose);};
 const Observer=(win as Window&{MutationObserver?:typeof MutationObserver}).MutationObserver;
 const observer=Observer?new Observer(()=>{if(!frame.isConnected)dispose();}):undefined;
 win.addEventListener('message',onMessage);win.addEventListener('pagehide',dispose);frame.addEventListener('load',begin);observer?.observe(frame.ownerDocument.documentElement,{childList:true,subtree:true});
 if(options.signal?.aborted)dispose();else{options.signal?.addEventListener('abort',dispose,{once:true});begin();}
 return {version:1,status,subscribeStatus(listener){if(disposed)return ()=>{};statusListeners.add(listener);emit(new Set([listener]),status());return ()=>{statusListeners.delete(listener);};},publish,reconnect:begin,dispose};
}

export function createIframeClient(options:BridgeClientOptions):IframeClientBridge {
 validateOptions(options.gameId,options.capabilities);const origin=exactOrigin(options.parentOrigin),win=options.window??window,timeouts=timing(options),parent=win.parent;
 const statusListeners=new Set<(status:BridgeStatus)=>void>(),listeners=new Set<(notification:BridgeNotification)=>void>();
 type Pending={request:BridgeRequest;resolve:(value:unknown)=>void;reject:(error:BridgeError)=>void;timer:number;off:()=>void};
 const pending=new Map<string,Pending>();
 let disposed=false,state:BridgeStatusKind=parent===win?'standalone':'waiting',granted:BridgeCapability[]=[],offered:BridgeCapability[]=[],session='',counter=0,sequence=0,lastInbound=0,handshake:number|undefined,heartbeat:number|undefined,scope=new AbortController();
 const status=():BridgeStatus=>({version:1,state,capabilities:[...granted]});
 const change=(next:BridgeStatusKind)=>{state=next;emit(statusListeners,status());};
 const post=(value:unknown)=>{if(!bounded(value))return;try{parent.postMessage(value,origin);}catch{/* Parent may be closing. Timeout/disconnect is reported through status. */}};
 const message=(kind:string,extra:Record<string,unknown>={})=>({channel:BRIDGE_CHANNEL,gameId:options.gameId,version:1,session,kind,...extra});
 const failPending=(code:'disconnected'|'incompatible'|'timeout')=>{for(const item of pending.values()){win.clearTimeout(item.timer);item.off();item.reject(new BridgeError(code));}pending.clear();};
 const stop=()=>{win.clearTimeout(handshake);win.clearInterval(heartbeat);handshake=heartbeat=undefined;};
 const disconnect=(next:'disconnected'|'incompatible'|'timeout')=>{stop();scope.abort();granted=[];failPending(next);change(next);};
 const begin=()=>{
  if(disposed||parent===win)return;stop();scope.abort();scope=new AbortController();failPending('disconnected');session='';counter=sequence=0;granted=[];offered=[];change('waiting');
  handshake=win.setTimeout(()=>disconnect('timeout'),timeouts.handshake);post({channel:BRIDGE_CHANNEL,gameId:options.gameId,kind:'announce',versions:[1],capabilities:[...options.capabilities]});
 };
 const onMessage=(event:MessageEvent)=>{
  if(disposed||event.origin!==origin||event.source!==parent||!packet(event.data)||event.data.gameId!==options.gameId)return;
  const data=event.data;
  if(data.kind==='offer'){
   if(!(data.versions as number[]).includes(1)){post({channel:BRIDGE_CHANNEL,gameId:options.gameId,kind:'reject',session:data.session,versions:[1]});disconnect('incompatible');return;}
   if(data.session!==session){stop();scope.abort();scope=new AbortController();failPending('disconnected');session=data.session as string;counter=sequence=0;granted=[];change('waiting');handshake=win.setTimeout(()=>disconnect('timeout'),timeouts.handshake);}
   else if(state==='ready')return;
   offered=(data.capabilities as BridgeCapability[]).filter(cap=>options.capabilities.includes(cap));post(message('accept',{capabilities:offered}));return;
  }
  if(data.session!==session||!session)return;
  if(data.kind==='ready'){
   if(JSON.stringify(data.capabilities)!==JSON.stringify(offered)){disconnect('incompatible');return;}
   if(state!=='waiting')return;win.clearTimeout(handshake);granted=[...offered];lastInbound=Date.now();change('ready');heartbeat=win.setInterval(()=>{if(Date.now()-lastInbound>timeouts.disconnect)disconnect('disconnected');},timeouts.heartbeat);return;
  }
  if(state!=='ready')return;lastInbound=Date.now();
  if(data.kind==='ping'){post(message('pong'));return;}
  if(data.kind==='close'){disconnect('disconnected');return;}
  if(data.kind==='notification'){
   const notification=data.notification as BridgeNotification;if(Number(data.sequence)<=sequence||!granted.includes(notification.type))return;sequence=Number(data.sequence);emit(listeners,notification);return;
  }
  if(data.kind!=='response')return;
  const item=pending.get(data.id as string);if(!item)return;pending.delete(data.id as string);win.clearTimeout(item.timer);item.off();
  if(data.ok===false)item.reject(new BridgeError(data.error as BridgeError['code']));else if(!validResult(item.request,data.value))item.reject(new BridgeError('invalid-request'));else item.resolve(data.value);
 };
 const request=(value:BridgeRequest,opts:{signal?:AbortSignal}={}):Promise<unknown>=>{
  if(!validRequest(value)||!bounded(value))return Promise.reject(new BridgeError('invalid-request'));
  if(disposed||state!=='ready')return Promise.reject(new BridgeError('not-ready'));
  if(!granted.includes(requestPermission(value)))return Promise.reject(new BridgeError('forbidden'));
  if(opts.signal?.aborted)return Promise.reject(new BridgeError('cancelled'));
  if(pending.size>=32||counter>=999999999)return Promise.reject(new BridgeError('busy'));
  const id='r'+(++counter);
  if(!bounded(message('request',{id,request:value})))return Promise.reject(new BridgeError('invalid-request'));
  return new Promise((resolve,reject)=>{
   const cancel=()=>{const item=pending.get(id);if(!item)return;pending.delete(id);win.clearTimeout(item.timer);item.off();reject(new BridgeError('cancelled'));};
   const timer=win.setTimeout(()=>{pending.delete(id);opts.signal?.removeEventListener('abort',cancel);reject(new BridgeError('timeout'));},timeouts.request);
   const off=()=>opts.signal?.removeEventListener('abort',cancel);pending.set(id,{request:value,resolve,reject,timer,off});opts.signal?.addEventListener('abort',cancel,{once:true});post(message('request',{id,request:value}));
  });
 };
 const dispose=()=>{if(disposed)return;if(state==='ready')post(message('close'));disposed=true;stop();scope.abort();failPending('disconnected');granted=[];change('closed');listeners.clear();statusListeners.clear();win.removeEventListener('message',onMessage);win.removeEventListener('pagehide',dispose);options.signal?.removeEventListener('abort',dispose);};
 if(parent!==win){win.addEventListener('message',onMessage);win.addEventListener('pagehide',dispose);}
 if(options.signal?.aborted)dispose();else{options.signal?.addEventListener('abort',dispose,{once:true});begin();}
 return {version:1,get signal(){return scope.signal;},status,subscribeStatus(listener){if(disposed)return ()=>{};statusListeners.add(listener);emit(new Set([listener]),status());return ()=>{statusListeners.delete(listener);};},subscribe(listener){if(disposed)return ()=>{};listeners.add(listener);return ()=>{listeners.delete(listener);};},request,
  profile:{get:()=>request({method:'profile.get',params:null}) as Promise<PlayerProfile>},
  saves:{async load<T>(valid:(value:unknown)=>value is T){const value=await request({method:'save.load',params:null});return valid(value)?value:null;},async store(value){await request({method:'save.store',params:{value}});}},
  navigation:{async library(){await request({method:'navigation.go',params:{target:'library'}});},async openGame(id){await request({method:'navigation.go',params:{target:'game',gameId:id}});}},reconnect:begin,dispose};
}
