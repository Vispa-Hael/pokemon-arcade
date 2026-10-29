// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {legacyMount} from '../src/shared/legacy';
import {PlayerServices} from '../src/shared/player';
import {CharacterDatabase,type Catalog} from '../src/data/model';
import raw from '../src/data/catalog.json';
const disposals:(()=>void)[]=[];
afterEach(()=>{disposals.splice(0).forEach(off=>off());document.body.replaceChildren();vi.restoreAllMocks();vi.useRealTimers();});
function setup(){
 const host=document.createElement('div');document.body.append(host);localStorage.clear();const player=new PlayerServices(localStorage);
 const cleanup=legacyMount('chess')(host,{player,characters:new CharacterDatabase(raw as Catalog),reducedMotion:false,legacyAvailable:{chess:true}});if(cleanup)disposals.push(cleanup);
 host.querySelector<HTMLButtonElement>('#launch-legacy')!.click();return {host,player};
}
it('offers a non-destructive retry for a slow load without counting another game launch',()=>{
 vi.useFakeTimers();const {host,player}=setup(),first=host.querySelector('iframe')!;
 vi.advanceTimersByTime(20000);expect(host.querySelector('[role=status]')?.textContent).toContain('keep waiting');
 const retry=host.querySelector<HTMLButtonElement>('[data-retry-game]')!;expect(retry.hidden).toBe(false);retry.click();
 expect(first.isConnected).toBe(false);expect(host.querySelector('iframe')).not.toBe(first);expect(player.activity().chess.launches).toBe(1);
});
it('focuses a loaded game but never steals focus from another hub control',()=>{
 const {host}=setup(),frame=host.querySelector('iframe')!,focus=vi.spyOn(frame,'focus');frame.dispatchEvent(new Event('load'));expect(focus).toHaveBeenCalledOnce();
 const back=document.createElement('button');document.body.append(back);back.focus();frame.dispatchEvent(new Event('load'));expect(focus).toHaveBeenCalledOnce();
});
it('ignores late events and clears pending timers after leaving during a load',()=>{
 vi.useFakeTimers();const {host}=setup(),frame=host.querySelector('iframe')!,focus=vi.spyOn(frame,'focus');disposals.splice(0).forEach(off=>off());
 frame.dispatchEvent(new Event('load'));vi.advanceTimersByTime(20000);expect(focus).not.toHaveBeenCalled();expect(host.querySelector('iframe')).toBeNull();expect(vi.getTimerCount()).toBe(0);
});
it('recovers from a frame error and ignores callbacks from a replaced frame',()=>{
 vi.useFakeTimers();const {host}=setup(),first=host.querySelector('iframe')!,lateLoad=first.onload!;
 first.dispatchEvent(new Event('error'));const retry=host.querySelector<HTMLButtonElement>('[data-retry-game]')!;expect(retry.hidden).toBe(false);expect(host.querySelector('[role=status]')?.textContent).toContain('could not open');
 retry.click();lateLoad.call(first,new Event('load'));expect(host.querySelector('[role=status]')?.textContent).toBe('Opening your game…');
 host.querySelector('iframe')!.dispatchEvent(new Event('load'));vi.advanceTimersByTime(20000);expect(host.querySelector<HTMLButtonElement>('[data-retry-game]')!.hidden).toBe(true);expect(host.querySelector('[role=status]')?.textContent).toBe('Game page opened.');
});
