import type {DeviceSnapshot,PlayerProfile} from './contracts';
import type {ViewportSnapshot} from './mobile-contracts';

export const IFRAME_BRIDGE_VERSION = 1 as const;
export const BRIDGE_CHANNEL = 'pokemon-arcade.bridge';
export const BRIDGE_MAX_BYTES = 65536;
export const BRIDGE_CAPABILITIES = ['device','viewport','lifecycle','profile.read','save.read','save.write','navigation'] as const;
export type BridgeCapability=typeof BRIDGE_CAPABILITIES[number];
export type JsonValue=null|boolean|number|string|JsonValue[]|{[key:string]:JsonValue};
export type BridgeStatusKind='waiting'|'ready'|'incompatible'|'timeout'|'disconnected'|'standalone'|'closed';
export interface BridgeStatus {readonly version:1;readonly state:BridgeStatusKind;readonly capabilities:readonly BridgeCapability[]}
export type BridgeNotification=
 |{type:'device';value:DeviceSnapshot}
 |{type:'viewport';value:ViewportSnapshot}
 |{type:'lifecycle';value:{visibility:'visible'|'hidden';focused:boolean;phase:'active'|'leaving'}};
export type BridgeRequest=
 |{method:'profile.get';params:null}
 |{method:'save.load';params:null}
 |{method:'save.store';params:{value:JsonValue}}
 |{method:'navigation.go';params:{target:'library'}|{target:'game';gameId:string}};
export type BridgeErrorCode='forbidden'|'invalid-request'|'invalid-save'|'service-error'|'not-ready'|'timeout'|'disconnected'|'cancelled'|'incompatible'|'busy';
export class BridgeError extends Error {
 constructor(readonly code:BridgeErrorCode){super('Arcade bridge: '+code);this.name='BridgeError';}
}
export interface BridgeTiming {handshakeTimeoutMs?:number;requestTimeoutMs?:number;heartbeatMs?:number;disconnectTimeoutMs?:number}
export interface BridgeHostOptions extends BridgeTiming {
 gameId:string;childOrigin:string;permissions:readonly BridgeCapability[];signal?:AbortSignal;
 handleRequest?:(request:BridgeRequest,signal:AbortSignal)=>unknown|Promise<unknown>;
}
export interface IframeHostBridge {
 readonly version:1;
 status():BridgeStatus;subscribeStatus(listener:(status:BridgeStatus)=>void):()=>void;
 publish(notification:BridgeNotification):boolean;
 reconnect():void;dispose():void;
}
export interface BridgeClientOptions extends BridgeTiming {
 gameId:string;parentOrigin:string;capabilities:readonly BridgeCapability[];signal?:AbortSignal;
 /** Defaults to the actual child window. Injectable for representative-client tests. */
 window?:Window;
}
export interface IframeClientBridge {
 readonly version:1;readonly signal:AbortSignal;
 status():BridgeStatus;subscribeStatus(listener:(status:BridgeStatus)=>void):()=>void;
 subscribe(listener:(notification:BridgeNotification)=>void):()=>void;
 request(request:BridgeRequest,options?:{signal?:AbortSignal}):Promise<unknown>;
 readonly profile:{get():Promise<PlayerProfile>};
 readonly saves:{load<T>(valid:(value:unknown)=>value is T):Promise<T|null>;store(value:JsonValue):Promise<void>};
 readonly navigation:{library():Promise<void>;openGame(gameId:string):Promise<void>};
 reconnect():void;dispose():void;
}
