// @vitest-environment jsdom
import {expect,it,vi} from 'vitest';
import type {GameModule} from '../src/shared/game';
it('does not load gameplay for discovery, ignores a late route load, and opens the next attempt',async()=>{
 vi.resetModules();localStorage.clear();vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({chess:true,arena:true,'pokemon-skate':true})}));
 let resolve!:(value:{default:GameModule})=>void;const pending=new Promise<{default:GameModule}>(done=>{resolve=done;});const factory=vi.fn(()=>pending);
 vi.doMock('../src/games/guess/index.ts',factory);
 const details=(await import('../src/games/guess/metadata')).default;
 const mount=vi.fn<GameModule['mount']>((host:HTMLElement)=>{host.textContent='Gameplay ready';return vi.fn();});
 document.body.innerHTML='<div id="app"></div>';location.hash='#/';await import('../src/main');
 await vi.waitFor(()=>expect(document.querySelector('#library-grid')).not.toBeNull());expect(factory).not.toHaveBeenCalled();
 location.hash='#/daily';await vi.waitFor(()=>expect(factory).toHaveBeenCalledOnce());
 location.hash='#/trainer';await vi.waitFor(()=>expect(document.querySelector('#profile-form')).not.toBeNull());
 resolve({default:{...details,mount}});await pending;await new Promise(done=>setTimeout(done,20));expect(mount).not.toHaveBeenCalled();expect(document.querySelector('#profile-form')).not.toBeNull();
 location.hash='#/daily';await vi.waitFor(()=>expect(document.querySelector('#game-host')?.textContent).toBe('Gameplay ready'));
 expect(mount).toHaveBeenCalledOnce();expect(mount.mock.calls[0][1]).toMatchObject({challenge:{day:expect.any(String)}});
 window.dispatchEvent(new Event('pagehide'));vi.doUnmock('../src/games/guess/index.ts');vi.unstubAllGlobals();
});

