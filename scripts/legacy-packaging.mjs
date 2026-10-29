import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
export const chessFiles=['index.html','boot-local.js','gym-data.js','animation-manifest.js','game.js','engine-client.js','ai-worker-source.js','puzzle-bank.js','rated-puzzles.js','play-modes.js','scene.js','league-app.js','tabletop3d.bundle.js','style.css','scene.css'];
export async function packageChess(source,destination){
 await mkdir(destination,{recursive:true});
 for(const file of chessFiles)await cp(path.join(source,file),path.join(destination,file));
 await cp(path.join(source,'assets'),path.join(destination,'assets'),{recursive:true});
 await cp(path.join(source,'README.md'),path.join(destination,'SOURCE-README.md'));
 const engine=path.join(source,'node_modules/stockfish');
 await mkdir(path.join(destination,'vendor'),{recursive:true});
 for(const file of ['stockfish-19-lite-single.js','stockfish-19-lite-single.wasm'])await cp(path.join(engine,'bin',file),path.join(destination,'vendor',file));
 await cp(path.join(engine,'Copying.txt'),path.join(destination,'vendor','STOCKFISH-LICENSE.txt'));
}
export async function packageArena(source,destination){
 await mkdir(path.join(destination,'assets'),{recursive:true});
 for(const file of ['game.js','style.css'])await cp(path.join(source,file),path.join(destination,file));
 await cp(path.join(source,'README.md'),path.join(destination,'SOURCE-README.md'));
 for(const file of ['THIRD-PARTY-LICENSE.txt','MODEL-CREDITS.md','model-source-readme.md','roster-source.json','type-chart.json','boss-source.json','boss-manifest.json'])await cp(path.join(source,'assets',file),path.join(destination,'assets',file));
 const models=JSON.parse(await readFile(path.join(source,'assets/model-manifest.json'),'utf8'));
 await mkdir(path.join(destination,'assets/models'),{recursive:true});
 await cp(path.join(source,'assets/model-manifest.json'),path.join(destination,'assets/model-manifest.json'));
 for(const model of models.models)await cp(path.join(source,'assets/models',model.id+'.js'),path.join(destination,'assets/models',model.id+'.js'));
 // Ordered script parts preserve the original renderer and file:// support.
 // Each production asset stays below GitHub Pages' 100 MiB file limit.
 const bundle=await readFile(path.join(source,'assets/arena3d.bundle.js'),'utf8');
 const scripts=[],size=48*1024*1024;
 if(bundle.length<size){await cp(path.join(source,'assets/arena3d.bundle.js'),path.join(destination,'assets/arena3d.bundle.js'));scripts.push('assets/arena3d.bundle.js');}
 else for(let start=0;start<bundle.length;start+=size){
  const file=`assets/arena3d.part-${scripts.length+1}.js`;
  let code=(start===0?'globalThis.__arenaBundleParts=[];':'')+'globalThis.__arenaBundleParts.push('+JSON.stringify(bundle.slice(start,start+size))+');\n';
  if(start+size>=bundle.length)code+="(0,eval)(globalThis.__arenaBundleParts.join(''));delete globalThis.__arenaBundleParts;\n";
  await writeFile(path.join(destination,file),code);scripts.push(file);
 }
 const html=await readFile(path.join(source,'index.html'),'utf8');
 if(!html.includes('<script src="assets/arena3d.bundle.js"></script>'))throw Error('Arena renderer entry changed; update packaging explicitly');
 let entry=html.replace('<script src="assets/arena3d.bundle.js"></script>',scripts.map(file=>`<script src="${file}"></script>`).join(''));
 for(const match of [...entry.matchAll(/(?:src|href)="([^"?]+\.(?:js|css))(?:\?[^" ]*)?"/g)]){
  const file=match[1],hash=createHash('sha256').update(await readFile(path.join(destination,file))).digest('hex').slice(0,12);
  entry=entry.replace(match[0],match[0].split('=')[0]+'="'+file+'?v='+hash+'"');
 }
 await writeFile(path.join(destination,'index.html'),entry);
}
