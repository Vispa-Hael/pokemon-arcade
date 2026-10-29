// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import type {GameContext} from '../src/shared/game';
const bridge=vi.hoisted(()=>({connect:vi.fn(),dispose:vi.fn()}));
vi.mock('../src/shared/platform/platform-iframe',()=>({connectPlatformIframe:bridge.connect}));
import {mountArena} from '../src/games/arena/mount';
afterEach(()=>{vi.restoreAllMocks();document.body.replaceChildren();bridge.connect.mockReset();bridge.dispose.mockReset();});
it('retains deferred launch/session ownership and grants only Arena service permissions',async()=>{
 bridge.connect.mockReturnValue({dispose:bridge.dispose});const abort=new AbortController(),finish=vi.fn(),startSession=vi.fn(()=>finish),visit=vi.fn();
 const context={legacyAvailable:{arena:true},player:{startSession,visit},platform:{version:1,gameId:'arena',lifecycle:{signal:abort.signal}}} as unknown as GameContext;
 const host=document.createElement('div');document.body.append(host);const cleanup=mountArena(host,context);expect(bridge.connect).not.toHaveBeenCalled();host.querySelector('button')!.click();await Promise.resolve();
 expect(startSession).toHaveBeenCalledOnce();expect(visit).toHaveBeenCalledWith('arena');expect(host.querySelector('iframe')!.src).toContain('v=0.12.0-unified1');
 expect(bridge.connect).toHaveBeenCalledWith(host.querySelector('iframe'),context.platform,expect.objectContaining({childOrigin:window.location.origin,permissions:['device','viewport','lifecycle','profile.read','navigation'],allowedGameIds:[]}));
 abort.abort();cleanup?.();expect(bridge.dispose).toHaveBeenCalledOnce();expect(finish).toHaveBeenCalledOnce();expect(host.querySelector('iframe')).toBeNull();
});
it('still launches without platform services and does not inject an unsupported protocol',async()=>{
 const host=document.createElement('div'),context={legacyAvailable:{arena:true},player:{startSession:()=>()=>{},visit:()=>{}}} as unknown as GameContext;
 document.body.append(host);const cleanup=mountArena(host,context);host.querySelector('button')!.click();await Promise.resolve();expect(host.querySelector('iframe')).not.toBeNull();expect(bridge.connect).not.toHaveBeenCalled();cleanup?.();
});
