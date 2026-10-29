import type {CharacterDatabase} from '../../data/model';
import type {Activity} from '../player';
import type {MobileServices} from './mobile-contracts';

export const PLATFORM_VERSION = 1 as const;
export type InputKind = 'keyboard' | 'pointer' | 'touch' | 'gamepad';
export interface DeviceSnapshot {
 readonly version: 1;
 readonly viewport: {readonly width:number; readonly height:number; readonly layout:'mobile'|'tablet'|'desktop'};
 readonly input: {readonly touch:boolean; readonly finePointer:boolean; readonly coarsePointer:boolean; readonly hover:boolean; readonly gamepad:boolean; readonly keyboard:'unknown'|'observed'};
 readonly webgl2:boolean;
 readonly fullscreen:boolean;
 readonly reducedMotion:boolean;
}
export interface DeviceService {
 readonly version:1;
 snapshot():DeviceSnapshot;
 subscribe(listener:(device:DeviceSnapshot)=>void):()=>void;
}
export interface PlayerProfile {readonly version:1; readonly id:string; readonly displayName:string}
export interface ProfileService {
 readonly version:1;
 current():PlayerProfile;
 rename(displayName:string):PlayerProfile;
}
/** Canonical facts only. Consumers own derived stats, roster eligibility and balance. */
export interface PokemonDataService {
 readonly version:1;
 readonly schemaVersion:1;
 readonly characters:Pick<CharacterDatabase,'getSpecies'|'getForm'|'queryForms'>;
}
/** Bound to an existing game/mode save key. Game validators own payload versions. */
export interface GameSaveService {
 readonly version:1;
 load<T>(valid:(value:unknown)=>value is T):T|null;
 save<T>(value:T):void;
}
/** Adapter to existing local records; no network telemetry or additional event log. */
export interface GameAnalyticsService {
 readonly version:1;
 startSession():()=>void;
 recordResult(roundId:string,value:number):void;
 activity():Activity;
}
export interface GameLifecycle {
 readonly version:1;
 readonly signal:AbortSignal;
 visibility():'visible'|'hidden';
 onVisibilityChange(listener:(visibility:'visible'|'hidden')=>void):()=>void;
}
export interface GamePlatform {
 readonly version:1;
 readonly gameId:string;
 readonly device:DeviceService;
 readonly profiles:ProfileService;
 readonly pokemon:PokemonDataService;
 readonly saves:GameSaveService;
 readonly analytics:GameAnalyticsService;
 readonly lifecycle:GameLifecycle;
 /** Additive v1 extension. Older manually constructed platform contexts remain valid. */
 readonly mobile?:MobileServices;
 readonly navigation:{readonly version:1; library():void; openGame(id:string):void};
}
