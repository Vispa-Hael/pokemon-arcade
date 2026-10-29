// @vitest-environment jsdom
import {expect,it,vi} from 'vitest';

it('edits the hub-owned local profile without changing a game save or adding a new save namespace',async()=>{
 localStorage.clear();const saved='{"version":1,"value":{"version":99,"preserve":"existing payload"}}';localStorage.setItem('pokemon-arcade:v1:save:guess',saved);
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({chess:true,arena:true,'pokemon-skate':true})}));
 document.body.innerHTML='<div id="app"></div>';location.hash='#/trainer';await import('../src/main');
 await vi.waitFor(()=>expect(document.querySelector('#profile-form')).not.toBeNull());
 const profileBefore=JSON.parse(localStorage.getItem('pokemon-arcade:v1:profile')!);
 document.querySelector<HTMLInputElement>('#trainer-name')!.value='Misty';document.querySelector('form')!.dispatchEvent(new Event('submit',{cancelable:true}));
 expect(document.querySelector('.profile-panel h1')!.textContent).toBe('Misty');expect(document.querySelector('#profile-status')!.textContent).toContain('saved on this browser');
 const profileAfter=JSON.parse(localStorage.getItem('pokemon-arcade:v1:profile')!);expect(profileAfter.value.id).toBe(profileBefore.value.id);expect(profileAfter.value.displayName).toBe('Misty');expect(localStorage.getItem('pokemon-arcade:v1:save:guess')).toBe(saved);
 window.dispatchEvent(new Event('pagehide'));vi.unstubAllGlobals();
});
