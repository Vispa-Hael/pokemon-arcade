import {readFileSync} from 'node:fs';
import {runInContext} from 'node:vm';
// @ts-expect-error jsdom is provided by the root test environment.
import {JSDOM} from 'jsdom';
import * as physics from '../../../src/shared/combat-physics';
import * as layout from '../src/battlefield-layout';
import * as sizeCombat from '../src/size-combat';
import * as moves from '../src/signature-moves';
import * as tactics from '../src/tactics';
import * as theatre from '../src/theatre';
import * as trainer from '../src/trainer';
export function game(){
 const dom=new JSDOM(readFileSync('games/pokemon-war/index.html','utf8'),{url:'https://war.test',runScripts:'outside-only'});
 dom.window.HTMLCanvasElement.prototype.getContext=(()=>new Proxy({},{get:()=>()=>{}})) as never;
 dom.window.requestAnimationFrame=()=>1;dom.window.ResizeObserver=class{observe(){}disconnect(){}unobserve(){}};
 let rect={width:1400,height:900};dom.window.document.querySelector('#field')!.getBoundingClientRect=(()=>rect) as never;
 Object.assign(dom.window,{War3D:{physics,layout,sizeCombat,moves,tactics,theatre,trainer}});
 const context=dom.getInternalVMContext(),evaluate=(code:string)=>runInContext(code,context);evaluate('let randomSeed=73;Math.random=()=>((randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0)/4294967296)');
 evaluate(readFileSync('games/pokemon-war/roster.js','utf8'));evaluate(readFileSync('games/pokemon-war/game.js','utf8'));
 return {dom,evaluate,resize:(width:number,height:number)=>{rect={width,height};evaluate('resize()');}};
}
