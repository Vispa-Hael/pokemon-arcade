/** Additive mobile APIs. These do not change the existing platform-v1 contracts. */
export const MOBILE_API_VERSION = 1 as const;
export type InputCancelReason = 'manual'|'pointercancel'|'lostcapture'|'blur'|'hidden'|'aborted'|'disposed'|'disabled';
export interface PointerSample {
 readonly id:number; readonly pointerType:string;
 readonly clientX:number; readonly clientY:number;
 readonly x:number; readonly y:number; readonly normalizedX:number; readonly normalizedY:number;
 readonly buttons:number; readonly pressure:number;
}
export interface PointerChange {
 readonly version:1; readonly type:'start'|'move'|'end'|'cancel';
 readonly pointer:PointerSample; readonly active:readonly PointerSample[]; readonly reason?:InputCancelReason;
}
export interface InputOptions {signal?:AbortSignal; touchAction?:'none'|'auto'|'pan-x'|'pan-y'}
export interface PointerSurface {
 readonly version:1;
 snapshot():readonly PointerSample[];
 subscribe(listener:(event:PointerChange)=>void):()=>void;
 setEnabled(enabled:boolean):void;
 cancel(reason?:InputCancelReason):void;
 dispose():void;
}
export interface ActionButton {
 readonly version:1; pressed():boolean;
 subscribe(listener:(pressed:boolean)=>void):()=>void;
 setEnabled(enabled:boolean):void; cancel(reason?:InputCancelReason):void; dispose():void;
}
export interface StickValue {readonly x:number; readonly y:number}
export interface VirtualStick {
 readonly version:1; value():StickValue;
 subscribe(listener:(value:StickValue)=>void):()=>void;
 setEnabled(enabled:boolean):void; cancel(reason?:InputCancelReason):void; dispose():void;
}
export interface SafeArea {readonly top:number; readonly right:number; readonly bottom:number; readonly left:number}
export interface ViewportSnapshot {
 readonly version:1; readonly width:number; readonly height:number;
 readonly devicePixelRatio:number; readonly pixelRatio:number;
 readonly pixelWidth:number; readonly pixelHeight:number;
 readonly orientation:'portrait'|'landscape'|'square';
 readonly screenOrientation:{readonly type:string|null; readonly angle:number};
 readonly safeArea:SafeArea;
 readonly visualViewport:{readonly width:number; readonly height:number; readonly offsetLeft:number; readonly offsetTop:number; readonly scale:number}|null;
}
export interface ViewportOptions {signal?:AbortSignal; maxPixelRatio?:number}
export interface ViewportAdapter {
 readonly version:1; snapshot():ViewportSnapshot; refresh():ViewportSnapshot;
 subscribe(listener:(viewport:ViewportSnapshot)=>void):()=>void;
 /** Explicit operation: never changes a renderer automatically. CSS size is preserved by default. */
 resizeCanvas(canvas:HTMLCanvasElement,options?:{cssSize?:boolean}):boolean;
 dispose():void;
}
export interface MobileServices {
 readonly version:1;
 pointers(element:HTMLElement,options?:InputOptions):PointerSurface;
 button(element:HTMLElement,options?:InputOptions):ActionButton;
 stick(element:HTMLElement,options?:InputOptions&{deadZone?:number}):VirtualStick;
 viewport(element:HTMLElement,options?:ViewportOptions):ViewportAdapter;
}
