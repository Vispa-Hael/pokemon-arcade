import {cp,mkdir,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {packageArena,packageChess} from './legacy-packaging.mjs';
import {standaloneGames,standaloneFileAllowed} from './standalone-games.ts';
const root=fileURLToPath(new URL('../',import.meta.url));
const target=path.join(root,process.argv.includes('--snapshot')?'vendor/legacy':'dist/legacy');
await packageChess(path.join(root,'games/chess'),path.join(target,'chess'));
await packageArena(path.join(root,'games/arena'),path.join(target,'arena'));
await mkdir(target,{recursive:true});
await cp(path.join(root,'games/pokemon-skate/dist'),path.join(target,'pokemon-skate'),{recursive:true});
for(const [id,project] of Object.entries(standaloneGames)){
 const destination=path.resolve(target,id);
 if(id==='pokemon-war'){
  // This is generated output only. Verify the exact workspace-owned compatibility directory before clearing stale payloads.
  const permitted=['dist/legacy/pokemon-war','vendor/legacy/pokemon-war'].map(relative=>path.resolve(root,relative));
  if(!permitted.includes(destination))throw Error('Refusing to reset unexpected War output: '+destination);
  await rm(destination,{recursive:true,force:true});
 }
 await mkdir(destination,{recursive:true});
 for(const file of project.files)await cp(path.join(root,project.root,file),path.join(destination,file));
 if(project.art)await cp(path.join(root,project.root,'art'),path.join(destination,'art'),{recursive:true,filter:source=>path.basename(source)==='art'||standaloneFileAllowed(id,'art/'+path.basename(source))});
}
await writeFile(path.join(target,'status.json'),JSON.stringify({chess:true,arena:true,'pokemon-skate':true,...Object.fromEntries(Object.keys(standaloneGames).map(id=>[id,true]))}));
if(!process.argv.includes('--snapshot'))await writeFile(path.join(root,'dist/.nojekyll'),'');
console.log('Packaged five iframe games and the War compatibility entry (no sibling or snapshot fallback).');
