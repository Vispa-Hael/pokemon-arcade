// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import type {BridgeNotification,BridgeStatus} from '../src/shared/platform/bridge-contracts';
const wire=vi.hoisted(()=>({notes:new Set<(note:BridgeNotification)=>void>(),statuses:new Set<(status:BridgeStatus)=>void>(),state:'standalone',profile:vi.fn(),navigate:vi.fn(),dispose:vi.fn(),create:vi.fn()}));
vi.mock('../src/shared/platform/iframe-bridge',()=>({createIframeClient:wire.create}));
import {attachArenaMobile} from '../games/arena/src/mobile';
const cleanup:(()=>void)[]=[];
beforeEach(()=>{
 wire.notes.clear();wire.statuses.clear();wire.state='standalone';wire.profile.mockResolvedValue({version:1,id:'local-test',displayName:'Misty'});wire.navigate.mockResolvedValue(undefined);wire.dispose.mockReset();
 wire.create.mockImplementation(()=>({status:()=>({version:1,state:wire.state,capabilities:[]}),subscribe:(fn:(note:BridgeNotification)=>void)=>{wire.notes.add(fn);return ()=>wire.notes.delete(fn);},subscribeStatus:(fn:(status:BridgeStatus)=>void)=>{wire.statuses.add(fn);fn({version:1,state:wire.state as BridgeStatus['state'],capabilities:[]});return ()=>wire.statuses.delete(fn);},profile:{get:wire.profile},navigation:{library:wire.navigate},dispose:wire.dispose,reconnect:vi.fn()}));
 vi.spyOn(document,'hidden','get').mockReturnValue(false);
});
afterEach(()=>{cleanup.splice(0).forEach(fn=>fn());vi.restoreAllMocks();document.body.replaceChildren();});
function setup(){
 document.body.innerHTML='<div class="field"><canvas></canvas></div><button id="backToArcade" hidden>Library</button><span id="trainerIdentity"></span>'+['rotateLeft','rotateRight','zoomIn','zoomOut'].map(id=>`<button id="${id}">${id}</button>`).join('');
 const field=document.querySelector<HTMLElement>('.field')!,canvas=document.querySelector('canvas')!;
 vi.spyOn(field,'getBoundingClientRect').mockReturnValue({width:390,height:312,left:0,top:0} as DOMRect);
 vi.spyOn(canvas,'getBoundingClientRect').mockReturnValue({width:390,height:312,left:0,top:0} as DOMRect);
 canvas.setPointerCapture=vi.fn();canvas.hasPointerCapture=()=>true;canvas.releasePointerCapture=vi.fn();
 let model:{angle:number;zoom:number}|null=null;
 const hooks={canvas,inspection:()=>model,resize:vi.fn(),suspend:vi.fn(),dispose:vi.fn()};const integration=attachArenaMobile(hooks);cleanup.push(integration.dispose);
 return {field,canvas,hooks,integration,inspect(){model={angle:0,zoom:1};field.classList.add('inspecting');integration.syncInspection();return model;},close(){model=null;field.classList.remove('inspecting');integration.syncInspection();}};
}
function pointer(target:EventTarget,type:string,id:number,x:number,y=50,pointerType='touch'){
 const event=new Event(type,{bubbles:true,cancelable:true});Object.assign(event,{pointerId:id,pointerType,clientX:x,clientY:y,button:0,buttons:1,pressure:.5});target.dispatchEvent(event);return event;
}
function status(state:BridgeStatus['state'],capabilities:BridgeStatus['capabilities']=[]){wire.state=state;wire.statuses.forEach(fn=>fn({version:1,state,capabilities}));}
it('uses only the documented same-origin v1 capabilities and never requests save access',()=>{
 const {hooks,integration}=setup();expect(wire.create).toHaveBeenCalledWith(expect.objectContaining({gameId:'arena',parentOrigin:window.location.origin,capabilities:['device','viewport','lifecycle','profile.read','navigation']}));
 expect(integration.viewport.snapshot().pixelRatio).toBeLessThanOrEqual(1.6);expect(hooks.resize).toHaveBeenCalledWith(expect.objectContaining({width:390,height:312}));
});
it('keeps automatic battles scrollable and applies touch ownership only in the inspector',()=>{
 const {canvas,integration,inspect,close}=setup();expect(canvas.style.touchAction).toBe('pan-y');expect(pointer(canvas,'pointerdown',1,50).defaultPrevented).toBe(false);expect(integration.surface.snapshot()).toEqual([]);
 inspect();expect(canvas.style.touchAction).toBe('none');expect(pointer(canvas,'pointerdown',1,50).defaultPrevented).toBe(true);close();expect(integration.surface.snapshot()).toEqual([]);expect(canvas.style.touchAction).toBe('pan-y');
});
it('supports mouse drag/wheel, one-finger rotation, two-finger pinch, and native keyboard-accessible buttons',()=>{
 const {canvas,inspect}=setup(),model=inspect();pointer(canvas,'pointerdown',1,20);pointer(window,'pointermove',1,40);expect(model.angle).toBeCloseTo(.24);
 pointer(canvas,'pointerdown',2,100);pointer(window,'pointermove',2,160);expect(model.zoom).toBe(.7);
 pointer(window,'pointerup',1,40);pointer(window,'pointerup',2,160);pointer(canvas,'pointerdown',3,10,50,'mouse');pointer(window,'pointermove',3,30,50,'mouse');expect(model.angle).toBeGreaterThan(.24);
 canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:100,cancelable:true}));expect(model.zoom).toBeCloseTo(.8);
 document.getElementById('zoomOut')!.click();expect(model.zoom).toBeCloseTo(.92);document.getElementById('rotateLeft')!.click();expect(Number.isFinite(model.angle)).toBe(true);
});
it.each(['pointercancel','lostpointercapture','blur'])('releases active multi-touch on %s and does not jump when a new gesture starts',event=>{
 const {canvas,integration,inspect}=setup(),model=inspect();pointer(canvas,'pointerdown',1,10);pointer(canvas,'pointerdown',2,110);
 if(event==='blur')window.dispatchEvent(new Event('blur'));else{pointer(event==='lostpointercapture'?canvas:window,event,1,10);pointer(event==='lostpointercapture'?canvas:window,event,2,110);}
 expect(integration.surface.snapshot()).toEqual([]);window.dispatchEvent(new Event('focus'));const before=model.angle;pointer(canvas,'pointerdown',4,200);expect(model.angle).toBe(before);
});
it('suspends on bridge visibility/focus, resumes rendering without choosing gameplay pause state, and preserves storage',()=>{
 localStorage.setItem('pokemon-arcade:v1:save:arena','existing bytes');localStorage.setItem('pokemon-chess-session','other game bytes');const before={...localStorage};
 const {hooks,canvas,inspect,integration}=setup();inspect();pointer(canvas,'pointerdown',1,10);
 wire.notes.forEach(fn=>fn({type:'lifecycle',value:{visibility:'hidden',focused:false,phase:'active'}}));expect(hooks.suspend).toHaveBeenLastCalledWith(true);expect(integration.surface.snapshot()).toEqual([]);
 wire.notes.forEach(fn=>fn({type:'lifecycle',value:{visibility:'visible',focused:true,phase:'active'}}));expect(hooks.suspend).toHaveBeenLastCalledWith(false);
 expect({...localStorage}).toEqual(before);
});
it('shows read-only profile and scoped library navigation when granted, and remains local on denial/disconnect',async()=>{
 const {hooks,integration}=setup();status('ready',['profile.read','navigation']);await Promise.resolve();expect(document.getElementById('trainerIdentity')!.textContent).toBe('Misty');
 document.getElementById('backToArcade')!.click();expect(wire.navigate).toHaveBeenCalledOnce();expect(hooks.suspend).toHaveBeenLastCalledWith(true);
 status('disconnected');expect(document.getElementById('backToArcade')!.hidden).toBe(true);expect(hooks.suspend).toHaveBeenLastCalledWith(false);expect(hooks.dispose).not.toHaveBeenCalled();
 integration.dispose();integration.dispose();expect(hooks.dispose).toHaveBeenCalledOnce();expect(wire.notes.size).toBe(0);expect(wire.statuses.size).toBe(0);
});
it('disposes input, viewport, bridge and renderer once on leaving and ignores late notifications',()=>{
 const {hooks,canvas,integration,inspect}=setup();inspect();pointer(canvas,'pointerdown',1,10);wire.notes.forEach(fn=>fn({type:'lifecycle',value:{visibility:'hidden',focused:false,phase:'leaving'}}));
 expect(hooks.dispose).toHaveBeenCalledOnce();expect(integration.surface.snapshot()).toEqual([]);const count=hooks.resize.mock.calls.length;window.dispatchEvent(new Event('resize'));integration.viewport.refresh();expect(hooks.resize).toHaveBeenCalledTimes(count);pointer(canvas,'pointerdown',2,20);expect(integration.surface.snapshot()).toEqual([]);
});
