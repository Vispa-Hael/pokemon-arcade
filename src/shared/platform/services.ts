import type {CharacterDatabase} from '../../data/model';
import type {PlayerServices} from '../player';
import type {GameRegistration} from '../registry';
import type {DeviceService,GamePlatform,GameLifecycle,PlayerProfile,ProfileService,PokemonDataService} from './contracts';
import {createMobileServices} from './mobile';

export function createProfileService(player:PlayerServices):ProfileService {
 let profile:PlayerProfile|undefined;
 const valid=(value:unknown):value is PlayerProfile=>{const p=value as PlayerProfile|null;return !!p&&p.version===1&&typeof p.id==='string'&&p.id.startsWith('local-')&&typeof p.displayName==='string'&&p.displayName.trim().length>0&&p.displayName.length<=32;};
 const current=()=>{
  if(!profile){const saved=player.read('profile',valid,null);profile=saved??{version:1,id:'local-'+crypto.randomUUID(),displayName:'Trainer'};if(!saved)player.write('profile',profile);}
  return {...profile};
 };
 return {version:1,current,rename(displayName){const name=displayName.trim();if(!name||name.length>32||/[\u0000-\u001f\u007f]/.test(name))throw Error('Use a trainer name from 1 to 32 characters.');profile={...current(),displayName:name};player.write('profile',profile);return {...profile};}};
}

export function createPlatformServices(player:PlayerServices,characters:CharacterDatabase,device:DeviceService,registry:ReadonlyMap<string,GameRegistration>,profiles:ProfileService=createProfileService(player)) {
 const pokemon:PokemonDataService={version:1,schemaVersion:1,characters:{getSpecies:characters.getSpecies.bind(characters),getForm:characters.getForm.bind(characters),queryForms:characters.queryForms.bind(characters)}};
 return {version:1 as const,profiles,device,pokemon,
  forGame(gameId:string,lifecycle:GameLifecycle,challenge?:{day:string}):GamePlatform {
   if(!registry.has(gameId))throw Error('Unknown game: '+gameId);
   if(challenge&&(gameId!=='guess'||!/^\d{4}-\d{2}-\d{2}$/.test(challenge.day)))throw Error('Unsupported game mode');
   const saveKey=challenge?'guess-daily:'+challenge.day:gameId,resultKey=challenge?'guess-daily':gameId;
   return {version:1,gameId,profiles,pokemon,lifecycle,mobile:createMobileServices(lifecycle),
    device:{version:1,snapshot:device.snapshot,subscribe(listener){if(lifecycle.signal.aborted)return ()=>{};const off=device.subscribe(listener);const dispose=()=>{off();lifecycle.signal.removeEventListener('abort',dispose);};lifecycle.signal.addEventListener('abort',dispose,{once:true});return dispose;}},
    saves:{version:1,load:valid=>player.load(saveKey,valid),save:value=>player.save(saveKey,value)},
    analytics:{version:1,startSession:()=>player.startSession(resultKey),recordResult:(roundId,value)=>player.record(resultKey,roundId,value),activity:()=>({...player.activity()[resultKey]??{launches:0,seconds:0}})},
    navigation:{version:1,library(){location.hash='#/';},openGame(id){const game=registry.get(id);if(!game)throw Error('Unknown game: '+id);location.hash='#'+game.route;}}
   };
  }
 };
}
export type PlatformServices=ReturnType<typeof createPlatformServices>;
