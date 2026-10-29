import {readFileSync} from 'node:fs';
import {runInContext} from 'node:vm';
// @ts-expect-error jsdom is supplied by the test runner without standalone declarations.
import {JSDOM} from 'jsdom';
import {expect,it} from 'vitest';
import * as physics from '../src/shared/combat-physics';
function war(){
 const html=readFileSync('games/pokemon-war/index.html','utf8');
 const dom=new JSDOM(html,{url:'https://arcade.test/',runScripts:'outside-only'});
 const ctx=new Proxy({},{get:()=>()=>{},set:()=>true});
 dom.window.HTMLCanvasElement.prototype.getContext=(()=>ctx) as never;
 dom.window.requestAnimationFrame=()=>1;
 dom.window.ResizeObserver=class {observe(){} disconnect(){} unobserve(){}};
 let rect={width:800,height:480};
 dom.window.document.querySelector('#field')!.getBoundingClientRect=(()=>rect) as never;
 const context=dom.getInternalVMContext(),evaluate=(source:string)=>runInContext(source,context);
 Object.assign(dom.window,{War3D:{physics}});
 evaluate(readFileSync('games/pokemon-war/roster.js','utf8'));
 evaluate(readFileSync('games/pokemon-war/game.js','utf8')); 
 return {dom,evaluate,setRect:(width:number,height:number)=>{rect={width,height};evaluate('resize()');}};
}
it('pauses on blur and hidden, preserves battle state, and requires explicit resume',()=>{
 const {dom,evaluate}=war();evaluate('toggleBattle();frame(100);frame(200)');
 const before=evaluate('JSON.stringify({units,shots,elapsed})');
 dom.window.dispatchEvent(new dom.window.Event('blur'));
 expect(evaluate('mode')).toBe('paused');
 evaluate('frame(10000)');
 expect(evaluate('JSON.stringify({units,shots,elapsed})')).toBe(before);
 dom.window.dispatchEvent(new dom.window.Event('focus'));
 expect(evaluate('mode')).toBe('paused');
 evaluate('toggleBattle()');expect(evaluate('mode')).toBe('running');
 Object.defineProperty(dom.window.document,'hidden',{value:true,configurable:true});
 dom.window.document.dispatchEvent(new dom.window.Event('visibilitychange'));
 expect(evaluate('mode')).toBe('paused');
 Object.defineProperty(dom.window.document,'hidden',{value:false,configurable:true});
 dom.window.document.dispatchEvent(new dom.window.Event('visibilitychange'));
 expect(evaluate('mode')).toBe('paused');dom.window.close();
});
it('Escape pauses/resumes an active battle without starting a setup or completed battle',()=>{
 const {dom,evaluate}=war(),key=()=>dom.window.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',cancelable:true}));
 key();expect(evaluate('mode')).toBe('setup');evaluate('toggleBattle()');key();expect(evaluate('mode')).toBe('paused');key();expect(evaluate('mode')).toBe('running');
 expect(dom.window.document.querySelector('#log')!.textContent!.match(/The battle begins!/g)).toHaveLength(1);
 evaluate('mode="done"');key();expect(evaluate('mode')).toBe('done');dom.window.close();
});
it('preserves world-space units and shots through viewport resize and ignores transient zero dimensions',()=>{
 const {dom,evaluate,setRect}=war();evaluate('units=[{x:200,y:120}];shots=[{x:400,y:240}];particles=[{x:600,y:360}]');
 setRect(400,240);
 expect(evaluate('JSON.stringify([units[0].x,units[0].y,shots[0].x,shots[0].y,particles[0].x,particles[0].y])')).toBe('[200,120,400,240,600,360]');
 setRect(0,0);expect(evaluate('W')).toBe(1600);expect(evaluate('H')).toBe(1000);
 setRect(800,480);expect(evaluate('units[0].x===200&&units[0].y===120')).toBe(true);dom.window.close();
});

it('retains elemental damage and can finish a battle after pause/resume',()=>{
 const {dom,evaluate}=war();
 expect(evaluate('multiplier("Fire","Grass")')).toBe(1.6);
 expect(evaluate('multiplier("Grass","Fire")')).toBe(.65);
 evaluate('reset();add(1,0,300,200);add(3,1,330,200);units[1].hp=1;toggleBattle()');
 dom.window.dispatchEvent(new dom.window.Event('blur'));
 expect(evaluate('mode')).toBe('paused');evaluate('toggleBattle();for(let i=0;i<1000&&mode==="running";i++)step(.02)');
 expect(evaluate('mode')).toBe('done');
 expect(dom.window.document.querySelector('#winner')!.textContent).toBe('BLUE TEAM WINS');
 dom.window.close();
});
it('filters the fifty-Pokémon roster by class and name without changing the selected team',()=>{
 const {dom,evaluate}=war(),filter=dom.window.document.querySelector<HTMLSelectElement>('#classFilter')!,search=dom.window.document.querySelector<HTMLInputElement>('#search')!;
 expect(dom.window.document.querySelectorAll('.unit')).toHaveLength(50);filter.value='Defender';filter.dispatchEvent(new dom.window.Event('change'));expect(dom.window.document.querySelectorAll('.unit')).toHaveLength(8);search.value='Golem';search.dispatchEvent(new dom.window.Event('input'));expect(dom.window.document.querySelectorAll('.unit')).toHaveLength(1);dom.window.document.querySelector<HTMLButtonElement>('.unit')!.click();expect(evaluate('species[selected].name')).toBe('Golem');expect(evaluate('team')).toBe(0);dom.window.close();
});
it('automatically sidesteps an incoming directional shot so it can genuinely miss',()=>{
 const {dom,evaluate}=war();evaluate('reset();add(0,0,300,200);add(1,1,600,200);units.forEach(u=>{u.cool=999;u.dodgeCD=999});units[0].dodgeCD=0;shots=[{x:395,y:200,z:14,dx:-1,dy:0,age:0,life:3,speed:320,kind:"direct",attacker:units[1],color:"red"}];toggleBattle();step(.04)');
 expect(evaluate('units[0].dodgeCD')).toBeGreaterThan(0);expect(evaluate('Math.abs(units[0].vy)')).toBeGreaterThan(0);evaluate('for(let i=0;i<20;i++)step(.04)');expect(evaluate('units[0].hp')).toBe(65);dom.window.close();
});
it('applies directional knockback and lift and lets support heal an injured ally',()=>{
 const {dom,evaluate}=war();evaluate('reset();add(0,0,300,200);add(1,1,350,200);damage(units[1],10,units[0],units[0],120)');expect(evaluate('units[1].vx')).toBeGreaterThan(0);expect(evaluate('units[1].vz')).toBe(120);evaluate('reset();add(3,0,300,200);add(0,0,320,200);add(1,1,650,200);units.forEach(u=>u.cool=999);units[1].hp=20;units[0].healCD=0;step(.02)');expect(evaluate('units[1].hp')).toBeGreaterThan(20);dom.window.close();
});
