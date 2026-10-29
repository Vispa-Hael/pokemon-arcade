import {afterAll,beforeAll,expect,it} from 'vitest';
import {createServer,preview,type ViteDevServer,type PreviewServer} from 'vite';
let dev:ViteDevServer,production:PreviewServer;const urls:string[]=[];
beforeAll(async()=>{dev=await createServer({server:{host:'127.0.0.1',port:0,strictPort:false},logLevel:'silent'});await dev.listen();production=await preview({preview:{host:'127.0.0.1',port:0,strictPort:false},logLevel:'silent'});for(const server of [dev.httpServer!,production.httpServer]){const address=server.address();if(!address||typeof address==='string')throw Error('No server address');urls.push('http://127.0.0.1:'+address.port);}});
afterAll(async()=>{await dev?.close();await new Promise<void>(done=>production?.httpServer.close(()=>done()));});
it('serves the three new games and their local browser dependencies in dev and production',async()=>{
 for(const base of urls){
  if(base===urls[1]){const manifest=await fetch(base+'/legacy/status.json');expect(manifest.status).toBe(200);const available=await manifest.json();for(const id of ['chess','arena','pokemon-skate','pokemon-tank','pokemon-war','starting-eleven'])expect(available[id],id).toBe(true);}
  for(const id of ['pokemon-tank','pokemon-war','starting-eleven']){
   const entry=await fetch(`${base}/legacy/${id}/index.html`);expect(entry.status).toBe(200);const html=await entry.text();
   for(const [,asset] of html.matchAll(/(?:src|href)="([^"#]+\.(?:js|css)(?:\?[^"#]*)?)"/g)){if(/^https?:/.test(asset))continue;expect((await fetch(new URL(asset,`${base}/legacy/${id}/index.html`),{method:'HEAD'})).status).toBe(200);}
  }
  const warEntry=await (await fetch(base+'/legacy/pokemon-war/index.html')).text();expect(warEntry).toContain('../arena/index.html?mode=war');for(const retired of ['game.js','roster.js','assets/war3d.bundle.js','assets/models/25.glb'])expect((await fetch(base+'/legacy/pokemon-war/'+retired)).status).toBe(404);
  const image=await fetch(base+'/legacy/pokemon-tank/art/25.png');expect(image.status).toBe(200);expect(new Uint8Array(await image.arrayBuffer()).slice(0,4)).toEqual(new Uint8Array([137,80,78,71]));
  const data=await fetch(base+'/legacy/starting-eleven/pokemon.json');expect(data.status).toBe(200);expect(Array.isArray(await data.json())).toBe(true);
  for(const file of ['pokemon-tank/../package.json','pokemon-tank/.openai/hosting.json','pokemon-tank/serve.cjs','pokemon-tank/art/%2e%2e%2fpackage.json','pokemon-war/README.md','starting-eleven/../.git/config','starting-eleven/app.numeric-weights.backup.js'])expect((await fetch(base+'/legacy/'+file)).status,file).toBe(404);
 }
},30000);
