// @vitest-environment jsdom
import type {GameModule} from '../src/shared/game';
import {expect,it} from 'vitest';
import tank from '../src/games/pokemon-tank';
import arena from '../src/games/arena/metadata';
import war from '../src/games/pokemon-war';
import eleven from '../src/games/starting-eleven';
import {PlayerServices} from '../src/shared/player';
import {CharacterDatabase,type Catalog} from '../src/data/model';
import raw from '../src/data/catalog.json';
const standalone:GameModule[]=[tank,war,eleven];
it.each(standalone)('launches $id only on request and preserves game-owned storage',game=>{
 localStorage.clear();localStorage.setItem('pokemon-tank.best.v1','420');localStorage.setItem('startingXI-v2','existing draft bytes');const player=new PlayerServices(localStorage),host=document.createElement('div');document.body.append(host);
 const canonical=game.aliasOf??game.id;if(game.aliasOf)player.startSession(game.id)();
 const dispose=game.mount(host,{player,characters:new CharacterDatabase(raw as Catalog),legacyAvailable:{[canonical]:true},reducedMotion:false});expect(host.querySelector('iframe')).toBeNull();
 host.querySelector<HTMLButtonElement>('#launch-legacy')!.click();expect(host.querySelector('iframe')!.title).toBe(game.aliasOf?arena.name:game.name);expect(host.querySelector('iframe')!.src).toContain('/legacy/'+canonical+'/index.html');expect(player.activity()[canonical].launches).toBe(1);
 if(game.aliasOf){expect(player.activity()[game.id].launches).toBe(1);expect(new URL(host.querySelector('iframe')!.src).searchParams.get('mode')).toBe('war');}
 dispose?.();dispose?.();expect(host.querySelector('iframe')).toBeNull();expect(localStorage.getItem('pokemon-tank.best.v1')).toBe('420');expect(localStorage.getItem('startingXI-v2')).toBe('existing draft bytes');host.remove();
});
