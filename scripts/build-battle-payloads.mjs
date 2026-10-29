import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),assets=new URL('games/battle-shared/assets/',root),target=new URL('games/arena/assets/models/',root);
const manifest=JSON.parse(await readFile(new URL('model-manifest.json',assets),'utf8'));
await mkdir(target,{recursive:true});
for(const model of manifest.models){
 const bytes=await readFile(new URL(model.file,assets));if(createHash('sha256').update(bytes).digest('hex')!==model.sha256)throw Error('Model integrity mismatch: '+model.name);
 await writeFile(new URL(model.id+'.js',target),`(globalThis.__pokemonModelPayloads ||= {})[${model.id}]=${JSON.stringify(bytes.toString('base64'))};\n`);
}
await writeFile(new URL('games/arena/assets/model-manifest.json',root),JSON.stringify(manifest,null,2)+'\n');
console.log(`Built ${manifest.models.length} independently loadable offline model payloads.`);
