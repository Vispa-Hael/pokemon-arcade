/** Shared game physics only. Coordinates are a horizontal x/y plane, with optional z height. */
export interface CombatBody {x:number;y:number;vx:number;vy:number;r:number;weight?:number;z?:number;vz?:number}
export interface CombatBounds {x:number;y:number;w:number;h:number}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const mass=(body:CombatBody)=>clamp(body.weight??50,5,400);
export function applyKnockback(target:CombatBody,direction:{x:number;y:number},power:number,options:{attackerMass?:number;guard?:boolean;lift?:number}={}){
 const length=Math.hypot(direction.x,direction.y);if(!length||!Number.isFinite(length)||!Number.isFinite(power))return 0;
 const impulse=clamp(power,0,800)*clamp(Math.sqrt(clamp(options.attackerMass??50,5,400)/mass(target)),.4,2)*(options.guard?.55:1);
 target.vx+=direction.x/length*impulse;target.vy+=direction.y/length*impulse;
 const speed=Math.hypot(target.vx,target.vy);if(speed>900){target.vx*=900/speed;target.vy*=900/speed;}
 if(options.lift){target.z=Math.max(0,target.z??0);target.vz=Math.max(target.vz??0,clamp(options.lift,0,400));}
 return impulse;
}
export function stepCombatBody(body:CombatBody,seconds:number,bounds:CombatBounds,drag=8){
 const dt=clamp(Number.isFinite(seconds)?seconds:0,0,.05);body.x+=body.vx*dt;body.y+=body.vy*dt;
 const minX=bounds.x+body.r,maxX=Math.max(minX,bounds.x+bounds.w-body.r),minY=bounds.y+body.r,maxY=Math.max(minY,bounds.y+bounds.h-body.r);
 if(body.x<minX){body.x=minX;if(body.vx<0)body.vx*=-.16;}if(body.x>maxX){body.x=maxX;if(body.vx>0)body.vx*=-.16;}
 if(body.y<minY){body.y=minY;if(body.vy<0)body.vy*=-.16;}if(body.y>maxY){body.y=maxY;if(body.vy>0)body.vy*=-.16;}
 const damping=Math.exp(-Math.max(0,drag)*dt);body.vx*=damping;body.vy*=damping;
 if((body.z??0)>0||(body.vz??0)>0){body.z=Math.max(0,(body.z??0)+(body.vz??0)*dt);body.vz=(body.vz??0)-950*dt;if(body.z===0)body.vz=0;}
}
/** Resolves penetration along the true contact normal; heavier bodies yield less. */
export function separateCombatBodies(a:CombatBody,b:CombatBody){
 const dx=b.x-a.x,dy=b.y-a.y,distance=Math.hypot(dx,dy),overlap=a.r+b.r-distance;
 if(overlap<=0||Math.abs((a.z??0)-(b.z??0))>a.r+b.r)return false;
 const nx=distance?dx/distance:1,ny=distance?dy/distance:0,share=mass(b)/(mass(a)+mass(b));
 a.x-=nx*overlap*share;a.y-=ny*overlap*share;b.x+=nx*overlap*(1-share);b.y+=ny*overlap*(1-share);return true;
}
