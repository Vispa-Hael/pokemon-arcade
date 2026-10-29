// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import raw from '../src/data/catalog.json';
import {CharacterDatabase,type Catalog} from '../src/data/model';
import {PlayerServices} from '../src/shared/player';
import {SimulationClock,type Input} from '../src/game/engine';
import game from '../src/game';
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();document.body.innerHTML='';localStorage.clear();});
it.each(['#sk-rider','#sk-debug-toggle','#sk-replay'])('releases held keys after focus moves to %s',selector=>{
 let frame:FrameRequestCallback=()=>{},now=0;const inputs:Input[]=[];
 vi.stubGlobal('requestAnimationFrame',vi.fn(cb=>{frame=cb;return 1;}));vi.stubGlobal('cancelAnimationFrame',vi.fn());
 vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(null);
 const original=SimulationClock.prototype.advance;
 vi.spyOn(SimulationClock.prototype,'advance').mockImplementation(function(this:SimulationClock,dt,run,read){return original.call(this,dt,run,tick=>{const input=read(tick);inputs.push(input);return input;});});
 const host=document.createElement('div');document.body.append(host);
 const dispose=game.mount(host,{characters:new CharacterDatabase(raw as Catalog),player:new PlayerServices(localStorage),legacyAvailable:{},reducedMotion:true});
 try{
  host.querySelector<HTMLButtonElement>('#sk-start')!.click();
  const canvas=host.querySelector('canvas')!,control=host.querySelector<HTMLElement>(selector)!;
  const advance=()=>{for(let i=0;i<3;i++)frame(now+=100);};
  canvas.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}));advance();
  expect(inputs.at(-1)!.held.has('up')).toBe(true);
  control.focus();control.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true}));advance();
  expect(inputs.at(-1)!.held.has('up')).toBe(false);
  expect(inputs.some(i=>i.released.has('up'))).toBe(true);
  inputs.length=0;control.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}));advance();
  expect(inputs.every(i=>!i.held.has('up'))).toBe(true);
  canvas.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}));
  canvas.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowUp',bubbles:true}));advance();
  control.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true}));advance();
  expect(inputs.at(-1)!.held.has('up')).toBe(true);
  control.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowUp',bubbles:true}));advance();
  expect(inputs.at(-1)!.held.has('up')).toBe(false);
 }finally{dispose?.();}
});
