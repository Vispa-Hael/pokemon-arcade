import type {CharacterDatabase} from '../data/model';
import type {PlayerServices} from './player';
export interface GameContext {characters:CharacterDatabase;player:PlayerServices;legacyAvailable:Record<string,boolean>;reducedMotion:boolean}
export interface GameModule {id:string;name:string;description:string;instructions:string;version:string;route:string;status:'Playable'|'Prototype';controls:string[];icon:string;saveVersion:number;mount:(host:HTMLElement,context:GameContext)=>void|(()=>void)}
