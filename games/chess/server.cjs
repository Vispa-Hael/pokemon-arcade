const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname,port=Number(process.env.POKEMON_CHESS_PORT)||41782,migrationToken=require('node:crypto').randomBytes(20).toString('hex');
let migration={};
let lastRequest=Date.now();
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.glb':'model/gltf-binary','.png':'image/png','.ico':'image/x-icon'};
const server=http.createServer((req,res)=>{
 lastRequest=Date.now();
 if(req.headers.origin==='null'){res.setHeader('Access-Control-Allow-Origin','null');res.setHeader('Access-Control-Allow-Headers','Content-Type, X-Migration-Token');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS')}
 if(req.method==='OPTIONS'){res.writeHead(req.headers.origin==='null'?204:403);res.end();return}
 let url;try{url=new URL(req.url,'http://127.0.0.1');}catch{res.writeHead(400);res.end();return}
 if(url.pathname==='/migrate'&&req.method==='POST'){
  if(req.headers.origin!=='null'||req.headers['x-migration-token']!==migrationToken){res.writeHead(403);res.end();return}
  let data='',tooLarge=false;req.on('data',chunk=>{data+=chunk;if(data.length>2e6){tooLarge=true;req.destroy()}});req.on('end',()=>{if(tooLarge)return;try{const parsed=JSON.parse(data);const allowed=['pokemon-chess-puzzles','pokemon-chess-badges','pokemon-chess-session','pokemon-chess-camera','pokemon-chess-duel-style'];for(const key of allowed)if(typeof parsed[key]==='string')migration[key]=parsed[key];res.end('ok')}catch{res.writeHead(400);res.end()}});return;
 }
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return}
 if(url.pathname==='/health'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({app:'pokemon-chess',version:2,migrationToken:req.headers.origin==='null'?migrationToken:undefined}));return}
 let relative;try{relative=decodeURIComponent(url.pathname).replace(/^\/+/, '')||'index.html'}catch{res.writeHead(400);res.end();return}
 if(relative.startsWith('vendor/')){const file=relative.slice(7);if(!['stockfish-19-lite-single.js','stockfish-19-lite-single.wasm'].includes(file)){res.writeHead(404);res.end();return}relative='node_modules/stockfish/bin/'+file}
 const file=path.resolve(root,relative),ext=path.extname(file);
 const isPublic=!relative.startsWith('node_modules/')||relative.startsWith('node_modules/stockfish/bin/');
 if(relative.includes('\\')||!file.startsWith(root+path.sep)||!types[ext]||!isPublic||relative.startsWith('.')||relative.includes('package')){res.writeHead(404);res.end();return}
 fs.stat(file,(error,stat)=>{if(error||!stat.isFile()){res.writeHead(404);res.end();return}res.setHeader('Content-Type',types[ext]);res.setHeader('Cache-Control','no-cache');res.setHeader('X-Content-Type-Options','nosniff');
 if(relative==='index.html'&&Object.keys(migration).length){const json=JSON.stringify(migration).replace(/</g,'\\u003c');const code=`<script>(()=>{const data=${json};for(const [key,value] of Object.entries(data)){try{if(!localStorage.getItem(key))localStorage.setItem(key,value);else if(key==='pokemon-chess-puzzles'){const a=JSON.parse(localStorage.getItem(key)),b=JSON.parse(value);a.solved=[...new Set([...(a.solved||[]),...(b.solved||[])])];localStorage.setItem(key,JSON.stringify(a))}}catch{}}})()</script>`;fs.readFile(file,'utf8',(e,text)=>{if(e){res.writeHead(500);res.end();return}res.end(text.replace('<!--LOCAL_MIGRATION-->',code))});return}
 res.setHeader('Content-Length',stat.size);if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res)});
});
server.on('error',e=>{if(e.code==='EADDRINUSE')process.exit(0);console.error(e);process.exit(1)});
server.listen(port,'127.0.0.1',()=>console.log(`Pokemon Chess: http://127.0.0.1:${port}`));
setInterval(()=>{if(Date.now()-lastRequest>15*60*1000)server.close(()=>process.exit(0))},60000).unref();
