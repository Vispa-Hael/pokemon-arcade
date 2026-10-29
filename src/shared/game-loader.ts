import type {GameDetails,GameModule} from './game';
import {validateRegistration} from './registry';
export type GameLoader=()=>Promise<{default:GameModule}>;
/** Load without mounting: callers must recheck route/lifecycle ownership after await. */
export async function loadRegisteredGame(details:GameDetails,loader:GameLoader|undefined):Promise<GameModule>{
 if(!loader)throw Error('No game loader registered for '+details.id);
 const {default:game}=await loader();validateRegistration(game);
 if(game.id!==details.id||game.aliasOf!==details.aliasOf||game.route!==details.route||game.version!==details.version||game.saveVersion!==details.saveVersion||(['launch','pokemonData','saves'] as const).some(key=>game.capabilities[key]!==details.capabilities[key])||typeof game.mount!=='function')throw Error('Game implementation does not match registration: '+details.id);
 return game;
}
