import type {InputKind} from './platform/contracts';
/** Metadata only: registration never launches a game or accesses player storage. */
export interface GameCapabilities {
 readonly launch: 'inline' | 'iframe';
 readonly pokemonData: 'shared-catalog' | 'independent';
 /** Ownership of existing persistence, not a promise of resumable gameplay. */
 readonly saves: 'hub' | 'game' | 'none';
}
export interface GameRegistration {
 /** Persistent identity used by routes and existing storage; never derive from the name. */
 readonly id: string;
 /** Retained route identity; launch and discovery use this direct canonical target. */
 readonly aliasOf?:string;
 readonly name: string;
 readonly version: string;
 readonly route: `/games/${string}`;
 readonly capabilities: GameCapabilities;
 /** Omission preserves older mount adapters. New integrations declare version 1. */
 readonly platformVersion?:1;
 readonly requirements?:{readonly inputs:readonly InputKind[]; readonly graphics:'none'|'webgl2'};
}
const idPattern=/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const versionPattern=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
export function validateRegistration(value:unknown):asserts value is GameRegistration {
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid game registration: expected an object');
 const game=value as Record<string,unknown>;
 const invalid=(field:string):never=>{throw Error('Invalid game registration '+String(game.id??'(unknown)')+': '+field);};
 if(typeof game.id!=='string'||!idPattern.test(game.id))invalid('id');
 if(game.aliasOf!==undefined&&(typeof game.aliasOf!=='string'||!idPattern.test(game.aliasOf)||game.aliasOf===game.id))invalid('aliasOf');
 if(typeof game.name!=='string'||!game.name.trim())invalid('name');
 if(typeof game.version!=='string'||!versionPattern.test(game.version))invalid('version');
 if(game.route!==`/games/${game.id}`)invalid('route must match the stable id');
 if(game.platformVersion!==undefined&&game.platformVersion!==1)invalid('unsupported platformVersion');
 if(game.requirements!==undefined){
  const requirements=game.requirements as Record<string,unknown>;
  if(!requirements||!Array.isArray(requirements.inputs)||requirements.inputs.length===0||requirements.inputs.some(input=>!['keyboard','pointer','touch','gamepad'].includes(input))||new Set(requirements.inputs).size!==requirements.inputs.length||!['none','webgl2'].includes(requirements.graphics as string))invalid('requirements');
 }
 const capabilities=game.capabilities;
 if(!capabilities||typeof capabilities!=='object'||Array.isArray(capabilities))invalid('capabilities');
 const caps=capabilities as Record<string,unknown>;
 for(const [key,allowed] of Object.entries({launch:['inline','iframe'],pokemonData:['shared-catalog','independent'],saves:['hub','game','none']})){
  if(!allowed.includes(caps[key] as string))invalid('capabilities.'+key);
 }
}
export function createRegistry<T extends GameRegistration>(games:readonly T[]):ReadonlyMap<string,T> {
 const registry=new Map<string,T>();
 for(const game of games){
  validateRegistration(game);
  if(registry.has(game.id))throw Error('Duplicate game registration: '+game.id);
  registry.set(game.id,game);
 }
 for(const game of registry.values())if(game.aliasOf){const target=registry.get(game.aliasOf);if(!target||target.aliasOf)throw Error('Invalid game alias '+game.id+': canonical target missing or also an alias');}
 return registry;
}
export function resolveRegistration<T extends GameRegistration>(registry:ReadonlyMap<string,T>,id:string){const game=registry.get(id);return game?.aliasOf?registry.get(game.aliasOf):game;}
export function routeGame(hash:string):string|null {
 const id=/^#\/games\/([^/]+)$/.exec(hash)?.[1];
 return id&&idPattern.test(id)?id:null;
}
