import {afterAll,beforeAll,expect,it} from 'vitest';
import {createServer,preview,type ViteDevServer,type PreviewServer} from 'vite';
import {readFileSync,realpathSync,existsSync} from 'node:fs';
import path from 'node:path';
let dev:ViteDevServer,production:PreviewServer;
const urls:string[]=[];
beforeAll(async()=>{
 dev=await createServer({server:{host:'127.0.0.1',port:0,strictPort:false},logLevel:'silent'});await dev.listen();
 production=await preview({preview:{host:'127.0.0.1',port:0,strictPort:false},logLevel:'silent'});
 for(const server of [dev.httpServer!,production.httpServer]){const address=server.address();if(!address||typeof address==='string')throw Error('Missing server address');urls.push(`http://127.0.0.1:${address.port}`);}
});
afterAll(async()=>{await dev?.close();await new Promise<void>(resolve=>production?.httpServer.close(()=>resolve()));});
it('owns all three external source projects under Arcade without nested Git repositories',()=>{
 const root=realpathSync('games');
 for(const id of ['chess','arena','pokemon-skate']){
  const directory=path.join('games',id);
  expect(realpathSync(directory).startsWith(root+path.sep)).toBe(true);
  expect(existsSync(path.join(directory,'.git'))).toBe(false);
  expect(JSON.parse(readFileSync(path.join(directory,'package.json'),'utf8')).name).toBe('pokemon-'+id.replace('pokemon-',''));
 }
});
it('launches current Chess, Arena and Skate assets in both development and production preview',async()=>{
 for(const base of urls){
  expect(await (await fetch(base+'/api/legacy-status')).json()).toEqual({chess:true,arena:true,'pokemon-skate':true,'pokemon-tank':true,'pokemon-war':true,'starting-eleven':true});
  for(const id of ['chess','arena','pokemon-skate']){
   const entry=await fetch(`${base}/legacy/${id}/index.html`);expect(entry.status).toBe(200);const html=await entry.text();
   for(const [,asset] of html.matchAll(/(?:src|href)="([^"#]+\.(?:js|css)(?:\?[^"#]*)?)"/g)){
    const response=await fetch(new URL(asset,`${base}/legacy/${id}/index.html`),{method:'HEAD'});expect(response.status,`${id}: ${asset}`).toBe(200);
   }
  }
  for(const file of ['stockfish-19-lite-single.js','stockfish-19-lite-single.wasm']){
   const response=await fetch(`${base}/legacy/chess/vendor/${file}`,{method:'HEAD'});expect(response.status).toBe(200);if(file.endsWith('.wasm'))expect(response.headers.get('content-type')).toBe('application/wasm');
  }
  const engine=await (await fetch(base+'/legacy/chess/engine-client.js')).text();expect(engine).toContain("new URL('vendor/stockfish-19-lite-single.js', document.baseURI)");
  for(const file of ['package.json','server.cjs','node_modules/stockfish/package.json','vendor/../../package.json'])expect((await fetch(base+'/legacy/chess/'+file)).status).toBe(404);
 }
},20000);

