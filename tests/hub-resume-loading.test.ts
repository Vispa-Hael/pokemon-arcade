// @vitest-environment jsdom
import {expect,it,vi} from 'vitest';
import raw from '../src/data/catalog.json';
import {CharacterDatabase,type Catalog} from '../src/data/model';
import {PlayerServices} from '../src/shared/player';
import {newRound} from '../src/games/guess/rules';
it('retries saved-game validation without rewriting saves or reviving a page left during loading',async()=>{
 vi.resetModules();localStorage.clear();const player=new PlayerServices(localStorage);player.save('guess',newRound([25]));player.save('jungle-caravan',{version:2,seed:'river-30',crew:[25,25,25,25,25,25]});
 const saved=localStorage.getItem('pokemon-arcade:v1:save:guess'),invalid=localStorage.getItem('pokemon-arcade:v1:save:jungle-caravan');let resolve!:(db:CharacterDatabase)=>void;
 const pending=new Promise<CharacterDatabase>(done=>{resolve=done;}),load=vi.fn().mockRejectedValueOnce(Error('offline')).mockImplementation(()=>pending);
 vi.doMock('../src/data/loader',()=>({createCharacterLoader:()=>({load})}));vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({})}));
 document.body.innerHTML='<div id="app"></div>';location.hash='#/';await import('../src/main');await vi.waitFor(()=>expect(document.querySelector('#continue-games')?.textContent).toContain('could not be checked'));expect(document.querySelectorAll('.game-card')).toHaveLength(8);
 document.querySelector<HTMLButtonElement>('#continue-games button')!.click();await vi.waitFor(()=>expect(load).toHaveBeenCalledTimes(2));expect(localStorage.getItem('pokemon-arcade:v1:save:guess')).toBe(saved);
 location.hash='#/trainer';await vi.waitFor(()=>expect(document.querySelector('#profile-form')).not.toBeNull());resolve(new CharacterDatabase(raw as Catalog));await pending;await new Promise(done=>setTimeout(done,20));expect(document.querySelector('#continue-games')).toBeNull();
 location.hash='#/';await vi.waitFor(()=>expect(document.querySelectorAll('.continue-card')).toHaveLength(1));expect(document.querySelector('.continue-card')?.textContent).toContain('5 guesses left');expect(document.querySelector('.continue-card')?.getAttribute('href')).toBe('#/games/guess');
 expect(localStorage.getItem('pokemon-arcade:v1:save:guess')).toBe(saved);expect(localStorage.getItem('pokemon-arcade:v1:save:jungle-caravan')).toBe(invalid);
 window.dispatchEvent(new Event('pagehide'));vi.doUnmock('../src/data/loader');vi.unstubAllGlobals();
});

