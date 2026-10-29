// @vitest-environment jsdom
import {expect,it,vi} from 'vitest';
import raw from '../src/data/catalog.json';
import {CharacterDatabase,type Catalog} from '../src/data/model';
import type {GameModule} from '../src/shared/game';
it('keeps empty discovery, About and trainer independent of the catalog and shares the renamed profile with a game',async()=>{
 vi.resetModules();localStorage.clear();const db=new CharacterDatabase(raw as Catalog),load=vi.fn().mockResolvedValue(db);
 vi.doMock('../src/data/loader',()=>({createCharacterLoader:()=>({load})}));vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({})}));
 const details=(await import('../src/games/guess/metadata')).default;const mount=vi.fn<GameModule['mount']>((host,context)=>{host.textContent=context.platform!.profiles.current().displayName;});
 vi.doMock('../src/games/guess/index.ts',()=>({default:{...details,mount}}));
 document.body.innerHTML='<div id="app"></div>';location.hash='#/';await import('../src/main');await vi.waitFor(()=>expect(document.querySelector('#library-grid')).not.toBeNull());expect(load).not.toHaveBeenCalled();
 location.hash='#/about';await vi.waitFor(()=>expect(document.body.textContent).toContain(raw.species.length+' species'));expect(load).not.toHaveBeenCalled();
 location.hash='#/trainer';await vi.waitFor(()=>expect(document.querySelector('#profile-form')).not.toBeNull());document.querySelector<HTMLInputElement>('#trainer-name')!.value='Misty';document.querySelector('form')!.dispatchEvent(new Event('submit',{cancelable:true}));expect(load).not.toHaveBeenCalled();
 location.hash='#/games/guess';await vi.waitFor(()=>expect(document.querySelector('#game-host')?.textContent).toBe('Misty'));expect(load).toHaveBeenCalledOnce();
 window.dispatchEvent(new Event('pagehide'));vi.doUnmock('../src/data/loader');vi.doUnmock('../src/games/guess/index.ts');vi.unstubAllGlobals();
});
