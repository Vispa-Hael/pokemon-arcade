import {BRIDGE_CAPABILITIES,BRIDGE_CHANNEL,BRIDGE_MAX_BYTES,type BridgeCapability,type BridgeErrorCode,type BridgeNotification,type BridgeRequest,type JsonValue} from './bridge-contracts';

export const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export const keys=(v:Record<string,unknown>,expected:readonly string[])=>Object.keys(v).length===expected.length&&expected.every(key=>Object.hasOwn(v,key));
export const gameId=(v:unknown):v is string=>typeof v==='string'&&/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(v)&&v.length<=80;
export const token=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9-]{1,128}$/.test(v);
export const versions=(v:unknown):v is number[]=>Array.isArray(v)&&v.length>0&&v.length<=8&&v.every(n=>Number.isInteger(n)&&n>0&&n<65536)&&new Set(v).size===v.length;
export const capabilities=(v:unknown):v is BridgeCapability[]=>Array.isArray(v)&&v.length<=BRIDGE_CAPABILITIES.length&&v.every(c=>BRIDGE_CAPABILITIES.includes(c))&&new Set(v).size===v.length;
export function json(value:unknown,depth=0,budget={remaining:8192}):value is JsonValue {
 if(depth>20||--budget.remaining<0)return false;if(value===null||typeof value==='boolean')return true;
 if(typeof value==='number')return Number.isFinite(value);
 if(typeof value==='string')return value.length<=BRIDGE_MAX_BYTES;
 if(Array.isArray(value))return value.length<=4096&&value.every(v=>json(v,depth+1,budget));
 if(!object(value)||Object.prototype.toString.call(value)!=='[object Object]')return false;
 const names=Object.keys(value);return names.length<=4096&&names.every(key=>!['__proto__','constructor','prototype'].includes(key)&&json(value[key],depth+1,budget));
}
export function bounded(value:unknown):boolean {try{return json(value)&&new TextEncoder().encode(JSON.stringify(value)).byteLength<=BRIDGE_MAX_BYTES;}catch{return false;}}
export function exactOrigin(value:string):string {
 let url:URL;try{url=new URL(value);}catch{throw Error('Bridge origin must be an exact HTTP(S) origin');}
 if(!['http:','https:'].includes(url.protocol)||url.origin==='null'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error('Bridge origin must be an exact HTTP(S) origin');
 return url.origin;
}
export function validRequest(value:unknown):value is BridgeRequest {
 if(!object(value)||!keys(value,['method','params']))return false;
 if(['profile.get','save.load'].includes(value.method as string))return value.params===null;
 if(value.method==='save.store')return object(value.params)&&keys(value.params,['value'])&&bounded(value.params.value);
 if(value.method==='navigation.go')return object(value.params)&&((keys(value.params,['target'])&&value.params.target==='library')||(keys(value.params,['target','gameId'])&&value.params.target==='game'&&gameId(value.params.gameId)));
 return false;
}
export const requestPermission=(request:BridgeRequest):BridgeCapability=>({'profile.get':'profile.read','save.load':'save.read','save.store':'save.write','navigation.go':'navigation'} as const)[request.method];
const finite=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1e7;
export function validNotification(value:unknown):value is BridgeNotification {
 if(!object(value)||!keys(value,['type','value'])||!object(value.value))return false;const s=value.value;
 if(value.type==='lifecycle')return keys(s,['visibility','focused','phase'])&&['visible','hidden'].includes(s.visibility as string)&&typeof s.focused==='boolean'&&['active','leaving'].includes(s.phase as string);
 if(value.type==='device')return keys(s,['version','viewport','input','webgl2','fullscreen','reducedMotion'])&&s.version===1&&object(s.viewport)&&keys(s.viewport,['width','height','layout'])&&finite(s.viewport.width)&&finite(s.viewport.height)&&['mobile','tablet','desktop'].includes(s.viewport.layout as string)&&object(s.input)&&keys(s.input,['touch','finePointer','coarsePointer','hover','gamepad','keyboard'])&&['touch','finePointer','coarsePointer','hover','gamepad'].every(key=>typeof (s.input as Record<string,unknown>)[key]==='boolean')&&['unknown','observed'].includes(s.input.keyboard as string)&&['webgl2','fullscreen','reducedMotion'].every(key=>typeof s[key]==='boolean');
 if(value.type!=='viewport')return false;
 return keys(s,['version','width','height','devicePixelRatio','pixelRatio','pixelWidth','pixelHeight','orientation','screenOrientation','safeArea','visualViewport'])&&s.version===1&&['width','height','pixelWidth','pixelHeight'].every(key=>finite(s[key]))&&finite(s.devicePixelRatio)&&Number(s.devicePixelRatio)>0&&finite(s.pixelRatio)&&Number(s.pixelRatio)>0&&['portrait','landscape','square'].includes(s.orientation as string)&&object(s.screenOrientation)&&keys(s.screenOrientation,['type','angle'])&&(s.screenOrientation.type===null||(typeof s.screenOrientation.type==='string'&&s.screenOrientation.type.length<=64))&&typeof s.screenOrientation.angle==='number'&&Number.isFinite(s.screenOrientation.angle)&&object(s.safeArea)&&keys(s.safeArea,['top','right','bottom','left'])&&Object.values(s.safeArea).every(finite)&&(s.visualViewport===null||(object(s.visualViewport)&&keys(s.visualViewport,['width','height','offsetLeft','offsetTop','scale'])&&['width','height','scale'].every(key=>finite((s.visualViewport as Record<string,unknown>)[key]))&&['offsetLeft','offsetTop'].every(key=>typeof (s.visualViewport as Record<string,unknown>)[key]==='number'&&Number.isFinite((s.visualViewport as Record<string,unknown>)[key]))));
}
export function validResult(request:BridgeRequest,value:unknown):boolean {
 if(request.method==='profile.get')return object(value)&&keys(value,['version','id','displayName'])&&value.version===1&&typeof value.id==='string'&&value.id.length>0&&value.id.length<=128&&typeof value.displayName==='string'&&value.displayName.trim().length>0&&value.displayName.length<=32;
 if(request.method==='save.load')return bounded(value);
 return value===null;
}
export const errorCode=(v:unknown):v is BridgeErrorCode=>['forbidden','invalid-request','invalid-save','service-error','not-ready','timeout','disconnected','cancelled','incompatible','busy'].includes(v as string);
/** Envelope validation occurs before origin-bound messages are interpreted. */
export function packet(value:unknown):value is Record<string,unknown> {
 if(!bounded(value)||!object(value)||value.channel!==BRIDGE_CHANNEL||!gameId(value.gameId))return false;
 const base=['channel','gameId','kind'];
 if(value.kind==='announce')return keys(value,[...base,'versions','capabilities'])&&versions(value.versions)&&capabilities(value.capabilities);
 if(value.kind==='offer')return keys(value,[...base,'versions','capabilities','session'])&&versions(value.versions)&&capabilities(value.capabilities)&&token(value.session);
 if(value.kind==='reject')return keys(value,[...base,'session','versions'])&&token(value.session)&&versions(value.versions);
 if(value.version!==1||!token(value.session))return false;
 const session=[...base,'version','session'];
 if(value.kind==='accept'||value.kind==='ready')return keys(value,[...session,'capabilities'])&&capabilities(value.capabilities);
 if(['ping','pong','close'].includes(value.kind as string))return keys(value,session);
 if(value.kind==='request')return keys(value,[...session,'id','request'])&&typeof value.id==='string'&&/^r[1-9]\d{0,8}$/.test(value.id)&&validRequest(value.request);
 if(value.kind==='response')return typeof value.id==='string'&&/^r[1-9]\d{0,8}$/.test(value.id)&&((keys(value,[...session,'id','ok','value'])&&value.ok===true&&bounded(value.value))||(keys(value,[...session,'id','ok','error'])&&value.ok===false&&errorCode(value.error)));
 if(value.kind==='notification')return keys(value,[...session,'sequence','notification'])&&Number.isSafeInteger(value.sequence)&&Number(value.sequence)>0&&validNotification(value.notification);
 return false;
}
