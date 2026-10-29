import battleModels from './games/battle-shared/assets/model-manifest.json';
import {defineConfig, type Plugin} from 'vite';
import {realpath,stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import type {IncomingMessage,ServerResponse} from 'node:http';
import catalog from './src/data/catalog.json';
import {standaloneGames,standaloneFileAllowed} from './scripts/standalone-games';
const chessFiles=new Set(['index.html','boot-local.js','gym-data.js','animation-manifest.js','game.js','engine-client.js','ai-worker-source.js','puzzle-bank.js','rated-puzzles.js','play-modes.js','scene.js','league-app.js','tabletop3d.bundle.js','style.css','scene.css']);
const engines=new Set(['vendor/stockfish-19-lite-single.js','vendor/stockfish-19-lite-single.wasm']);
const arenaFiles=new Set(['assets/model-manifest.json',...battleModels.models.map(model=>'assets/models/'+model.id+'.js'),'index.html','style.css','game.js','assets/arena3d.bundle.js','assets/THIRD-PARTY-LICENSE.txt','assets/MODEL-CREDITS.md','assets/model-source-readme.md','assets/roster-source.json','assets/type-chart.json','assets/boss-source.json','assets/boss-manifest.json']);
const skateFiles=new Set(['index.html','models/25.glb','models/7.glb']);
function legacy():Plugin {
 const middleware=(preview=false)=>async(req:IncomingMessage,res:ServerResponse,next:()=>void)=>{
 const roots:Record<string,string>=preview?{chess:path.resolve('dist/legacy/chess'),arena:path.resolve('dist/legacy/arena'),'pokemon-skate':path.resolve('dist/legacy/pokemon-skate')}:{chess:path.resolve('games/chess'),arena:path.resolve('games/arena'),'pokemon-skate':path.resolve('games/pokemon-skate/dist')};
 for(const [id,project] of Object.entries(standaloneGames))roots[id]=path.resolve(preview?'dist/legacy/'+id:project.root);
 const url=new URL(req.url??'/','http://localhost');
 if(url.pathname==='/api/arcade-health'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({app:'pokemon-arcade',version:1}));return;}
 if(url.pathname==='/api/legacy-status'){
 const required:Record<string,readonly string[]>={chess:[...chessFiles],arena:['index.html','style.css','game.js','assets/arena3d.bundle.js'],'pokemon-skate':[...skateFiles],...Object.fromEntries(Object.entries(standaloneGames).map(([id,project])=>[id,project.files]))};
 const status=Object.fromEntries(await Promise.all(Object.entries(roots).map(async([id,root])=>{try{await Promise.all(required[id as keyof typeof required].map(f=>stat(path.join(root,f))));return [id,true];}catch{return [id,false];}})));
 res.setHeader('Content-Type','application/json');res.end(JSON.stringify(status));return;
 }
 // The production hub reads this packaged manifest before launching iframe games.
 if(preview&&url.pathname==='/legacy/status.json'){res.setHeader('Cache-Control','no-cache');next();return;}
 if(!url.pathname.startsWith('/legacy/')){next();return;}
 try{
 const [, ,game,...parts]=decodeURIComponent(url.pathname).split('/'),file=parts.join('/')||'index.html';
 if(file.split('/').some(segment=>!segment||segment==='.'||segment==='..'||segment.includes('\\')))throw Error('Invalid path');
 const allowed=game==='chess'?(chessFiles.has(file)||engines.has(file)||/^assets\/[a-zA-Z0-9_./-]+\.(png|webp|jpg|glb|gltf|bin|json)$/.test(file)):game==='arena'?(arenaFiles.has(file)||(preview&&/^assets\/arena3d\.part-\d+\.js$/.test(file))):game==='pokemon-skate'?(skateFiles.has(file)||/^assets\/[a-zA-Z0-9_-]+\.(js|css)$/.test(file)):standaloneFileAllowed(game,file);
 if(!allowed)throw Error('Not allowed');
 const root=await realpath(roots[game]);
 const engine=game==='chess'&&engines.has(file)&&!preview;
 const servedRoot=engine?await realpath(path.join(root,'node_modules/stockfish/bin')):root;
 const target=await realpath(path.resolve(servedRoot,engine?path.basename(file):file));
 if(!target.startsWith(servedRoot+path.sep))throw Error('Outside root');
 const info=await stat(target);if(!info.isFile())throw Error('Not a file');
 const mime:Record<string,string>={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.glb':'model/gltf-binary','.gltf':'model/gltf+json'};
 res.setHeader('Content-Type',mime[path.extname(target)]??'application/octet-stream');res.setHeader('Content-Length',info.size);res.setHeader('Cache-Control','no-cache');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method==='HEAD')res.end();else createReadStream(target).on('error',()=>res.destroy()).pipe(res);
 }catch{res.statusCode=404;res.end('Local game file unavailable');}
 };
 return {name:'read-only-local-games',configureServer(s){s.middlewares.use(middleware())},configurePreviewServer(s){s.middlewares.use(middleware(true))}};
}
export default defineConfig({define:{__CATALOG_COUNTS__:JSON.stringify({species:catalog.species.length,forms:catalog.forms.length})},base:process.env.ARCADE_BASE_PATH??'/',cacheDir:'.cache/vite',optimizeDeps:{noDiscovery:true,include:[]},plugins:[legacy()],server:{port:4173,strictPort:true},preview:{port:4173,strictPort:true}});

