// @vitest-environment jsdom
import {battle} from './helpers/arena-simulation';
import {expect,it,vi} from 'vitest';
import {createRegistry,resolveRegistration} from '../src/shared/registry';
import {filterGames} from '../src/shared/hub';
import arena from '../src/games/arena/metadata';
import war from '../src/games/pokemon-war/metadata';
import {mountArena} from '../src/games/arena/mount';
import type {GameContext} from '../src/shared/game';
it('retains War as a stable alias while exposing one battle game in Action and Strategy',()=>{
 const registry=createRegistry([arena,war]);expect(resolveRegistration(registry,'pokemon-war')?.id).toBe('arena');expect(filterGames([arena,war],'','All','').map(g=>g.id)).toEqual(['arena']);expect(filterGames([arena,war],'War','Strategy','').map(g=>g.id)).toEqual(['arena']);
});
it('rejects missing alias targets and alias chains so launch ownership stays unambiguous',()=>{
 expect(()=>createRegistry([{...arena,aliasOf:'missing'}])).toThrow(/alias/);expect(()=>createRegistry([{...arena,aliasOf:'pokemon-war'},war])).toThrow(/alias/);
});
it('passes the initial army mode to the Arena frame and keeps canonical session ownership',()=>{
 const host=document.createElement('div');document.body.append(host);const startSession=vi.fn(()=>()=>{}),visit=vi.fn();const context={initialBattleMode:'war',legacyAvailable:{arena:true},player:{startSession,visit}} as unknown as GameContext;const cleanup=mountArena(host,context);host.querySelector('button')!.click();const url=new URL(host.querySelector('iframe')!.src);expect(url.pathname).toContain('/legacy/arena/index.html');expect(url.searchParams.get('mode')).toBe('war');expect(startSession).toHaveBeenCalledWith('arena');cleanup?.();host.remove();
});

it('opens the real army deployment from a War entry query without starting combat',()=>{
 const s=battle({launchOnly:true,url:'http://localhost/legacy/arena/index.html?mode=war'});expect(s.run('arenaMode')).toBe('war');expect(s.run('armyDraft.length')).toBe(110);expect(s.run('running')).toBe(false);expect(s.run("$('warPanel').hidden")).toBe(false);
});
