// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import raw from '../src/data/catalog.json';
import {CharacterDatabase,type Catalog} from '../src/data/model';
import {PlayerServices} from '../src/shared/player';
import {createRegistry,type GameModule,type GameContext} from '../src/shared/game';
import {validateRegistration} from '../src/shared/registry';
import {createDeviceService,deviceAdvice} from '../src/shared/platform/device';
import {createPlatformServices,createProfileService} from '../src/shared/platform/services';
import {launchGame} from '../src/shared/platform/launch';
import type {DeviceSnapshot,GameLifecycle,GamePlatform} from '../src/shared/platform/contracts';

afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
const snapshot:DeviceSnapshot={version:1,viewport:{width:390,height:844,layout:'mobile'},input:{touch:true,finePointer:false,coarsePointer:true,hover:false,gamepad:false,keyboard:'unknown'},webgl2:false,fullscreen:false,reducedMotion:false};
function setup(launch:'inline'|'iframe'='inline',mount:GameModule['mount']=()=>{}){
 localStorage.clear();const player=new PlayerServices(localStorage),characters=new CharacterDatabase(raw as Catalog);
 const game:GameModule={id:'guess',name:'Test',version:'1.0.0',route:'/games/guess',platformVersion:1,requirements:{inputs:['keyboard'],graphics:'webgl2'},capabilities:{launch,pokemonData:'shared-catalog',saves:'hub'},description:'',instructions:'',status:'Playable',controls:['Keyboard'],icon:'?',mount};
 const device={version:1 as const,snapshot:()=>structuredClone(snapshot),subscribe:vi.fn(()=>vi.fn())};
 const services=createPlatformServices(player,characters,device,createRegistry([game]));
 const context:GameContext={player,characters,legacyAvailable:{},reducedMotion:false};
 const controller=new AbortController();const lifecycle:GameLifecycle={version:1,signal:controller.signal,visibility:()=> 'visible',onVisibilityChange:()=>()=>{}};
 return {player,characters,game,device,services,context,controller,lifecycle};
}
it('declares platform version and device requirements on all existing game adapters',()=>{
 const modules=import.meta.glob<{default:GameModule}>('../src/games/*/index.ts',{eager:true});
 for(const {default:game} of Object.values(modules)){expect(game.platformVersion).toBe(1);expect(game.requirements?.inputs.length).toBeGreaterThan(0);expect(()=>validateRegistration(game)).not.toThrow();}
});
it.each([{platformVersion:2},{requirements:{inputs:[],graphics:'none'}},{requirements:{inputs:['keyboard','keyboard'],graphics:'none'}},{requirements:{inputs:['brain'],graphics:'none'}},{requirements:{inputs:['keyboard'],graphics:'webgpu'}}])('rejects unsupported platform declarations %#',invalid=>{const {game}=setup();expect(()=>validateRegistration({...game,...invalid})).toThrow();});
it('creates one stable local identity, changes its name and leaves existing saves intact',()=>{
 const {player}=setup();player.save('guess',{legacy:true});localStorage.setItem('pokemon-chess-puzzles','untouched');const before=localStorage.getItem('pokemon-arcade:v1:save:guess');
 const profiles=createProfileService(player),profile=profiles.current();expect(profile.id).toMatch(/^local-/);expect(profiles.rename('  Misty  ')).toEqual({...profile,displayName:'Misty'});
 const reloaded=createProfileService(new PlayerServices(localStorage));expect(reloaded.current()).toEqual({...profile,displayName:'Misty'});expect(localStorage.getItem('pokemon-arcade:v1:save:guess')).toBe(before);expect(localStorage.getItem('pokemon-chess-puzzles')).toBe('untouched');expect(()=>profiles.rename(' ')).toThrow();expect(()=>profiles.rename('a'.repeat(33))).toThrow();
});
it('keeps an identity for the session when storage is blocked',()=>{const player=new PlayerServices({getItem(){throw Error();},setItem(){throw Error();},removeItem(){throw Error();}});const profiles=createProfileService(player);const id=profiles.current().id;profiles.rename('Brock');expect(profiles.current().id).toBe(id);expect(player.warning).toContain('session');});
it('scopes v1 saves to existing keys with no payload or envelope migration',()=>{
 const {player,services,lifecycle}=setup();const valid=(v:unknown):v is {version:number;crew:number[]}=>!!v&&typeof v==='object'&&'crew' in v;
 player.save('guess',{version:2,crew:[1,25]});const before=localStorage.getItem('pokemon-arcade:v1:save:guess');const platform=services.forGame('guess',lifecycle);expect(platform.saves.load(valid)).toEqual({version:2,crew:[1,25]});expect(localStorage.getItem('pokemon-arcade:v1:save:guess')).toBe(before);
 platform.saves.save({version:2,crew:[9,25]});expect(player.load('guess',valid)?.crew).toEqual([9,25]);expect(platform.saves.load((v):v is never=>v===false)).toBeNull();
 const daily=services.forGame('guess',lifecycle,{day:'2026-10-24'});daily.saves.save({version:1,test:true});expect(localStorage.getItem('pokemon-arcade:v1:save:guess-daily:2026-10-24')).toContain('test');expect(player.load('guess',valid)?.crew).toEqual([9,25]);expect(()=>services.forGame('missing',lifecycle)).toThrow('Unknown game');
});
it('exposes cloned canonical projections without game-specific stat transforms',()=>{const {services,lifecycle}=setup();const pokemon=services.forGame('guess',lifecycle).pokemon;const form=pokemon.characters.getForm(25,['stats','types'])!;expect(form.stats?.hp).toBe(35);form.types!.push('made-up');expect(pokemon.characters.getForm(25,['types'])!.types).toEqual(['electric']);expect(pokemon.characters.getForm(10026,['speciesId'])!.speciesId).toBe(681);expect(pokemon.characters.getForm(999999,['id'])).toBeUndefined();});
it('adapts local analytics without duplicating records or writing an event stream',()=>{const {services,lifecycle,player}=setup();const analytics=services.forGame('guess',lifecycle).analytics;const finish=analytics.startSession();finish();finish();analytics.recordResult('round',80);analytics.recordResult('round',80);expect(player.activity().guess.launches).toBe(1);expect(player.scores('guess')).toHaveLength(1);expect(analytics.activity().launches).toBe(1);expect(Object.keys(localStorage).some(key=>key.includes('event'))).toBe(false);});
it('launches with v1 services and cleans up, cancels subscriptions and ends a session exactly once',()=>{
 let platform:GamePlatform|undefined;const cleanup=vi.fn();const {game,context,services,device,player}=setup('inline',(_host,ctx)=>{platform=ctx.platform;ctx.platform!.device.subscribe(()=>{});return cleanup;});
 const off=vi.fn();device.subscribe.mockReturnValue(off);const dispose=launchGame(game,document.createElement('div'),context,services);expect(platform?.version).toBe(1);expect(platform?.gameId).toBe('guess');const changed=vi.fn();platform!.lifecycle.onVisibilityChange(changed);document.dispatchEvent(new Event('visibilitychange'));expect(changed).toHaveBeenCalledOnce();dispose();dispose();expect(platform!.lifecycle.signal.aborted).toBe(true);expect(off).toHaveBeenCalledOnce();expect(cleanup).toHaveBeenCalledOnce();document.dispatchEvent(new Event('visibilitychange'));expect(changed).toHaveBeenCalledOnce();expect(player.activity().guess.launches).toBe(1);
});
it('leaves iframe launch/session ownership with its existing adapter',()=>{const {game,context,services,player}=setup('iframe');const dispose=launchGame(game,document.createElement('div'),context,services);expect(player.activity()).toEqual({});dispose();});
it('cancels a failed mount and isolates cleanup errors from hub navigation',()=>{let platform:GamePlatform|undefined;const {game,context,services}=setup('inline',(_host,ctx)=>{platform=ctx.platform;throw Error('mount failed');});expect(()=>launchGame(game,document.createElement('div'),context,services)).toThrow('mount failed');expect(platform?.lifecycle.signal.aborted).toBe(true);const log=vi.spyOn(console,'error').mockImplementation(()=>{});game.mount=()=>()=>{throw Error('cleanup failed');};const dispose=launchGame(game,document.createElement('div'),context,services);expect(dispose).not.toThrow();expect(log).toHaveBeenCalled();});
it('reports requirements as advice and does not equate a small viewport with missing hardware',()=>{const {game}=setup();expect(deviceAdvice(game,snapshot)).toHaveLength(2);expect(deviceAdvice(game,{...snapshot,webgl2:true,input:{...snapshot.input,keyboard:'observed'}})).toEqual([]);expect(deviceAdvice({...game,requirements:{inputs:['touch'],graphics:'none'}},snapshot)).toEqual([]);});
it('updates device snapshots, supports media changes and releases event subscriptions',()=>{
 const media=new EventTarget() as MediaQueryList;Object.defineProperty(media,'matches',{value:true});vi.stubGlobal('matchMedia',()=>media);const device=createDeviceService();vi.spyOn(console,'error').mockImplementation(()=>{});device.subscribe(()=>{throw Error('Subscriber failure');});const listener=vi.fn();const off=device.subscribe(listener);window.dispatchEvent(new KeyboardEvent('keydown',{key:'a'}));expect(device.snapshot().input.keyboard).toBe('observed');window.dispatchEvent(new Event('resize'));media.dispatchEvent(new Event('change'));expect(listener).toHaveBeenCalledTimes(3);expect(device.snapshot().input.touch).toBe(true);expect(device.snapshot().reducedMotion).toBe(true);off();window.dispatchEvent(new Event('resize'));expect(listener).toHaveBeenCalledTimes(3);device.subscribe(listener);device.dispose();window.dispatchEvent(new Event('resize'));expect(listener).toHaveBeenCalledTimes(3);
});
const registeredModules=import.meta.glob<{default:GameModule}>('../src/games/*/index.ts',{eager:true});
it.each(Object.values(registeredModules).map(module=>module.default))('preserves the real $id launch and cleanup adapter through the platform',game=>{
 const {player,characters,device}=setup();
 const canonical=game.aliasOf??game.id,entries=game.aliasOf?[game,registeredModules['../src/games/'+canonical+'/index.ts'].default]:[game];
 const registry=createRegistry(entries),services=createPlatformServices(player,characters,device,registry),forGame=vi.spyOn(services,'forGame');
 const host=document.createElement('section');document.body.replaceChildren(host);
 const dispose=launchGame(game,host,{player,characters,legacyAvailable:{chess:true,arena:true,'pokemon-skate':true,'pokemon-tank':true,'pokemon-war':true,'starting-eleven':true},reducedMotion:true},services);
 if(game.capabilities.launch==='iframe'){
  expect(host.querySelector('iframe')).toBeNull();host.querySelector<HTMLButtonElement>('#launch-legacy')!.click();expect(host.querySelector('iframe')!.src).toContain('/legacy/'+canonical+'/index.html');
 }else expect(host.children.length).toBeGreaterThan(0);
 expect(forGame).toHaveBeenCalledWith(canonical,expect.any(Object),undefined);expect(player.activity()[canonical].launches).toBe(1);dispose();expect(host.querySelector('iframe')).toBeNull();host.remove();
});

