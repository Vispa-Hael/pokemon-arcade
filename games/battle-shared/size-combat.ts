import {speciesHeight} from './scale.ts';
export interface SizedBody {x:number;y:number;z?:number;heading?:number;height?:number;r:number}
export function bodyProfile(heightM?:number){
 const height=speciesHeight(heightM);
 return {height,r:Math.max(5,height*.24),reach:height*.35,agility:Math.max(.55,Math.min(1.4,Math.sqrt(40/height)))};
}
export function weakPoint(body:SizedBody){
 const height=body.height??38,heading=body.heading??0;
 return {x:body.x+Math.sin(heading)*body.r*.55,y:body.y+Math.cos(heading)*body.r*.55,z:(body.z??0)+height*.78,r:Math.max(3,height*.14)};
}
/** Swept projectile vs a sized cylindrical body, then its smaller spherical head region. */
export function projectileContact(from:{x:number;y:number;z:number},to:{x:number;y:number;z:number},body:SizedBody,projectileRadius=3){
 const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,length=dx*dx+dy*dy;
 let entry=0,exit=1;const ox=from.x-body.x,oy=from.y-body.y,c=ox*ox+oy*oy-(body.r+projectileRadius)**2;
 if(length<1e-8){if(c>0)return null;}
 else{const b=2*(ox*dx+oy*dy),discriminant=b*b-4*length*c;if(discriminant<0)return null;const root=Math.sqrt(discriminant);entry=Math.max(0,(-b-root)/(2*length));exit=Math.min(1,(-b+root)/(2*length));}
 const bottom=(body.z??0)-projectileRadius,top=(body.z??0)+(body.height??38)+projectileRadius;
 if(Math.abs(dz)<1e-8){if(from.z<bottom||from.z>top)return null;}
 else{const a=(bottom-from.z)/dz,b=(top-from.z)/dz;entry=Math.max(entry,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));}
 if(entry>exit)return null;
 const head=weakPoint(body),headT=Math.max(entry,Math.min(exit,((head.x-from.x)*dx+(head.y-from.y)*dy+(head.z-from.z)*dz)/(length+dz*dz||1)));
 const critical=Math.hypot(from.x+dx*headT-head.x,from.y+dy*headT-head.y,from.z+dz*headT-head.z)<=head.r+projectileRadius;
 return {critical,t:entry};
}
export function sizeDamage(amount:number,attackerHeight:number,targetHeight:number,critical=false){
 const ratio=targetHeight/attackerHeight;
 if(critical)return amount*(ratio>2?2.5:1.75);
 if(ratio>2)return amount/Math.min(6,ratio*.5);
 return amount*Math.min(2.2,Math.max(1,Math.sqrt(1/ratio)));
}

/** The collision fallback and renderer use the same legacy trainer projectile altitude. */
export function shotElevation(shot:{z?:number;charged?:boolean;age?:number;maxLife?:number;m:{kind?:string;visual?:string}}){
 if(Number.isFinite(shot.z))return shot.z!;
 const base=shot.m.kind==='radial'?.08:shot.m.kind==='melee'?.7:shot.charged?1.1:.9;
 return 32*(base+(shot.m.visual==='lob'?Math.sin(Math.min(1,(shot.age||0)/(shot.maxLife||1))*Math.PI)*2:0));
}
