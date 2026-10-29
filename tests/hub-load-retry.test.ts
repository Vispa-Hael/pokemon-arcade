// @vitest-environment jsdom
import {expect,it,vi} from 'vitest';
import {PlayerServices} from '../src/shared/player';
import {newRound} from '../src/games/guess/rules';
it('offers a retry after a chunk load fails, keeps the saved round, and starts the real game',async()=>{
 vi.resetModules();localStorage.clear();new PlayerServices(localStorage).save('guess',newRound([25]));const saved=localStorage.getItem('pokemon-arcade:v1:save:guess');
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({})}));const log=vi.spyOn(console,'error').mockImplementation(()=>{});
 vi.doMock('../src/shared/game-loader',async original=>{
  const actual=await original<typeof import('../src/shared/game-loader')>();let first=true;
  return {...actual,loadRegisteredGame:async(...args:Parameters<typeof actual.loadRegisteredGame>)=>{if(first){first=false;throw Error('offline');}return actual.loadRegisteredGame(...args);}};
 });
 document.body.innerHTML='<div id="app"></div>';location.hash='#/';await import('../src/main');await vi.waitFor(()=>expect(document.querySelector('#library-grid')).not.toBeNull());
 location.hash='#/games/guess';await vi.waitFor(()=>expect(document.querySelector('[data-retry-load]')).not.toBeNull());
 expect(localStorage.getItem('pokemon-arcade:v1:save:guess')).toBe(saved);document.querySelector<HTMLButtonElement>('[data-retry-load]')!.click();
 await vi.waitFor(()=>expect(document.querySelector('#game-host form')).not.toBeNull());expect(localStorage.getItem('pokemon-arcade:v1:save:guess')).toBe(saved);
 window.dispatchEvent(new Event('pagehide'));vi.doUnmock('../src/shared/game-loader');vi.unstubAllGlobals();log.mockRestore();
});
