import {CharacterDatabase,type Catalog} from './model';
/** One validated, read-only catalog per browser session; failed attempts are retryable. */
export function createCharacterLoader(load:()=>Promise<{default:unknown}>=()=>import('./catalog.json')){
 let pending:Promise<CharacterDatabase>|undefined;
 return {load(){
  if(!pending)pending=load().then(module=>new CharacterDatabase(module.default as Catalog)).catch(error=>{pending=undefined;throw error;});
  return pending;
 }};
}
