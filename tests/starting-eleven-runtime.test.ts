import {afterAll,beforeAll,expect,it} from 'vitest';
import {createServer,type ViteDevServer} from 'vite';
// @ts-expect-error jsdom is supplied by the test runner without standalone declarations.
import {JSDOM,ResourceLoader,VirtualConsole} from 'jsdom';
let server:ViteDevServer,base:string;
beforeAll(async()=>{server=await createServer({server:{host:'127.0.0.1',port:0,strictPort:false},logLevel:'silent'});await server.listen();const address=server.httpServer!.address();if(!address||typeof address==='string')throw Error('No server address');base=`http://127.0.0.1:${address.port}`;});
afterAll(async()=>{await server?.close();});
it('loads the served game and completes a real DOM draft, refresh, season and new run',async()=>{
 const errors:unknown[]=[];
 class LocalResources extends ResourceLoader{fetch(url:string,options:unknown){return url.startsWith(base)?super.fetch(url,options):null}}
 const virtualConsole=new VirtualConsole();virtualConsole.on('jsdomError',(error:unknown)=>errors.push(error));
 const load=async(saved?:string)=>{
  const dom=await JSDOM.fromURL(base+'/legacy/starting-eleven/index.html',{resources:new LocalResources(),runScripts:'dangerously',virtualConsole,beforeParse(window:Window){window.fetch=((input:string,options?:RequestInit)=>fetch(new URL(input,window.location.href),options)) as typeof fetch;window.confirm=()=>true;if(saved)window.localStorage.setItem('startingXI-v2',saved);window.addEventListener('error',event=>errors.push(event.error));}});
  const deadline=Date.now()+15000;while(dom.window.document.querySelectorAll('#players .slot').length!==11&&Date.now()<deadline)await new Promise(r=>setTimeout(r,20));
  expect(dom.window.document.querySelectorAll('#players .slot')).toHaveLength(11);return dom;
 };
 let dom=await load();
 try{
  for(let i=0;i<11;i++){
   dom.window.document.querySelectorAll<HTMLButtonElement>('#players .slot')[i]!.click();
   expect(dom.window.document.querySelectorAll('.candidate')).toHaveLength(5);
   dom.window.document.querySelector<HTMLButtonElement>('.candidate:not(:disabled)')!.click();
   dom.window.document.querySelectorAll<HTMLButtonElement>('#players .slot')[i]!.click();
   expect(JSON.parse(dom.window.localStorage.getItem('startingXI-v2')!).team.filter(Boolean)).toHaveLength(i+1);
  }
  const saved=dom.window.localStorage.getItem('startingXI-v2')!;dom.window.close();dom=await load(saved);
  expect(dom.window.document.querySelector<HTMLButtonElement>('#simulate')!.disabled).toBe(false);
  dom.window.document.querySelector<HTMLButtonElement>('#simulate')!.click();
  expect(dom.window.document.querySelectorAll('.match')).toHaveLength(38);
  expect(dom.window.document.querySelectorAll('#results tbody tr')).toHaveLength(20);
  const season=JSON.parse(dom.window.localStorage.getItem('startingXI-v2')!).result;
  expect(season.clubs.every((c:{p:number;w:number;d:number;l:number;pts:number})=>c.p===38&&c.w+c.d+c.l===38&&c.pts===3*c.w+c.d)).toBe(true);
  const finalSave=dom.window.localStorage.getItem('startingXI-v2')!;dom.window.close();dom=await load(finalSave);
  dom.window.document.querySelector<HTMLButtonElement>('nav [data-tab="season"]')!.click();
  expect(dom.window.document.querySelectorAll('.match')).toHaveLength(38);
  dom.window.document.querySelector<HTMLButtonElement>('#new')!.click();
  expect(JSON.parse(dom.window.localStorage.getItem('startingXI-v2')!).team.every((p:unknown)=>p===null)).toBe(true);
  expect(dom.window.document.querySelectorAll('#results .match')).toHaveLength(0);
  expect(errors).toEqual([]);
 }finally{dom.window.close()}
},30000);
