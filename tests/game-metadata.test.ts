import {expect,it} from 'vitest';
import type {GameDetails,GameModule} from '../src/shared/game';
const details=import.meta.glob<{default:GameDetails}>('../src/games/*/metadata.ts',{eager:true});
const modules=import.meta.glob<{default:GameModule}>('../src/games/*/index.ts',{eager:true});
it.each(Object.entries(details))('keeps discovery identical to the playable module: %s',(file,{default:metadata})=>{
 const game=modules[file.replace('/metadata.ts','/index.ts')]?.default;expect(game).toBeDefined();
 expect({...game,mount:undefined}).toEqual({...metadata,mount:undefined});
});
