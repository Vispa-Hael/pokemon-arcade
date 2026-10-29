import {readFileSync} from 'node:fs';
import {runInContext} from 'node:vm';
// @ts-expect-error jsdom is supplied by the test runner without standalone declarations.
import {JSDOM} from 'jsdom';
import {expect,it} from 'vitest';
const root='games/starting-eleven/eleven/dist/';
function game(saved?:unknown,restore=false,extraStorage:Record<string,string>={}){
 const dom=new JSDOM(readFileSync(root+'index.html','utf8'),{url:'https://arcade.test/',runScripts:'outside-only'});
 const context=dom.getInternalVMContext();
 dom.window.fetch=(restore?async()=>({ok:true,json:async()=>JSON.parse(readFileSync(root+'pokemon.json','utf8'))}):()=>new Promise(()=>{})) as typeof fetch;
 if(saved)dom.window.localStorage.setItem('startingXI-v2',JSON.stringify(saved));
 for(const [key,value] of Object.entries(extraStorage))dom.window.localStorage.setItem(key,value);
 for(const file of ['engine.js','chemistry-tags.js','soccer.js','draft.js','app.js'])runInContext(readFileSync(root+file,'utf8'),context);
 const evaluate=(source:string)=>runInContext(source,context);
 if(!restore)evaluate(`data=${readFileSync(root+'pokemon.json','utf8')};newDraft()`);
 return {dom,evaluate};
}
it('drafts exactly eleven starters with one pick per pack and unlocks the season',()=>{
 const {dom,evaluate}=game();
 expect(dom.window.document.querySelector('#bench')).toBeNull();
 expect(evaluate('state.team.length')).toBe(11);
 for(let i=0;i<11;i++){
  evaluate(`place(${i});selected=pool()[0];place(${i})`);
  expect(evaluate('state.kept')).toBe(1);
  if(i<10){
   expect(evaluate('packLimit()')).toBe(1);
   const before=evaluate('state.team.filter(Boolean).length');
   evaluate(`selected=pool()[0];place(${i+1})`);
   expect(evaluate('state.team.filter(Boolean).length')).toBe(before);
   
  }
 }
 expect(dom.window.document.querySelector<HTMLButtonElement>('#simulate')!.disabled).toBe(false);
 expect(dom.window.document.querySelector('#available')!.textContent).toContain('11/11');
 evaluate('simulate()');
 expect(evaluate('state.result.matches.length')).toBe(38);
 expect(JSON.parse(dom.window.localStorage.getItem('startingXI-v2')!).team).toHaveLength(11);
 dom.window.close();
});

it.each([{version:2},{team:Array(11).fill(null),formation:'invalid'}, {team:Array(11).fill(null),formation:'4-3-3',weights:{}}])('recovers malformed draft data instead of reporting a database error: %j',async saved=>{
 const {dom,evaluate}=game(saved,true);
 await new Promise(resolve=>setTimeout(resolve,0));
 expect(dom.window.document.querySelectorAll('#players .slot')).toHaveLength(11);
 expect(dom.window.document.querySelector('#candidates')!.textContent).toContain('Choose an empty pitch position');
 expect(evaluate('state.rulesVersion')).toBe(2);
 expect(dom.window.localStorage.getItem('startingXI-v2-recovery')).toBe(JSON.stringify(saved));
 dom.window.close();
});

it('renders a legacy completed XI even when its three old substitute slots are empty',async()=>{
 const initial=game();
 const old=initial.evaluate('({...state,team:data.slice(0,11).concat([null,null,null])})');
 initial.dom.window.close();
 const {dom}=game(undefined,true,{'startingXI-v1':JSON.stringify(old)});
 await new Promise(resolve=>setTimeout(resolve,0));
 expect(dom.window.document.querySelectorAll('#players .slot')).toHaveLength(11);
 expect(dom.window.document.querySelector<HTMLButtonElement>('#simulate')!.disabled).toBe(false);
 expect(JSON.parse(dom.window.localStorage.getItem('startingXI-v2')!).team).toHaveLength(14);
 dom.window.close();
});

it('ignores a damaged best-score record without preventing a valid squad from loading',async()=>{
 const initial=game();const saved=initial.evaluate('state');initial.dom.window.close();
 const {dom}=game(saved,true,{'startingXI-best-soccer-v2':'not-json'});
 await new Promise(resolve=>setTimeout(resolve,0));
 expect(dom.window.document.querySelector('#candidates')!.textContent).toContain('Choose an empty pitch position');
 expect(dom.window.document.querySelectorAll('#players .slot')).toHaveLength(11);
 dom.window.close();
});

it('recovers a damaged saved season without throwing away its completed squad',async()=>{
 const initial=game();const saved=initial.evaluate('({...state,team:data.slice(130,141),result:{}})');initial.dom.window.close();
 const {dom,evaluate}=game(saved,true);
 await new Promise(resolve=>setTimeout(resolve,0));
 expect(dom.window.document.querySelector('#candidates')!.textContent).toContain('Your eleven are ready');
 expect(evaluate('state.team.map(p=>p.id).join()')).toBe(saved.team.map((p:{id:number})=>p.id).join());
 expect(evaluate('state.result')).toBeNull();
 dom.window.document.querySelector<HTMLButtonElement>('#simulate')!.click();
 expect(dom.window.document.querySelectorAll('.match')).toHaveLength(38);
 dom.window.close();
});
it('ignores retained legacy reserves in ratings without deleting their data',()=>{
 const {dom,evaluate}=game();
 evaluate('state.team=data.slice(0,14)');
 expect(evaluate('JSON.stringify(Engine.ratings(state.team,state.formation,state.weights))')).toBe(evaluate('JSON.stringify(Engine.ratings(state.team.slice(0,11),state.formation,state.weights))'));
 evaluate('save();render()');
 expect(JSON.parse(dom.window.localStorage.getItem('startingXI-v2')!).team).toHaveLength(14);
 expect(dom.window.document.querySelectorAll('#players .slot')).toHaveLength(11);
 expect(dom.window.document.querySelector<HTMLButtonElement>('#simulate')!.disabled).toBe(false);
 dom.window.close();
});


it('keeps offers fixed while changing targets and blocks rerolls',()=>{
 const {dom,evaluate}=game();
 evaluate('place(0)');
 const pack=evaluate('JSON.stringify(state.pack.map(p=>p.id))');
 evaluate('place(1);nextPack()');
 expect(evaluate('JSON.stringify(state.pack.map(p=>p.id))')).toBe(pack);
 expect(evaluate('state.packNumber')).toBe(1);
 expect(dom.window.document.querySelector<HTMLSelectElement>('#formation')!.disabled).toBe(true);
 dom.window.close();
});

it('restores the original scouting position and exact offer through real bootstrap',async()=>{
 const first=game();first.evaluate('place(10)');
 const saved=JSON.parse(first.dom.window.localStorage.getItem('startingXI-v2')!);
 first.dom.window.close();
 const restored=game(saved,true);
 await new Promise(resolve=>setTimeout(resolve,0));
 expect(restored.evaluate('target')).toBe(10);
 expect(restored.evaluate('JSON.stringify(state.pack.map(p=>p.id))')).toBe(JSON.stringify(saved.pack.map((p:{id:number})=>p.id)));
 expect(restored.dom.window.document.querySelectorAll('.candidate')).toHaveLength(5);
 expect(restored.dom.window.document.querySelector('#candidates')!.textContent).toContain('Watch');
 expect(restored.dom.window.document.querySelector('#candidates')!.textContent).not.toContain('team +');
 expect(restored.dom.window.document.querySelector('#selection')!.textContent).toContain('Scouting GK');
 restored.dom.window.close();
});
