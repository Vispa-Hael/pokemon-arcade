/** Explicit rail geometry and swept board contact, independent of rendering. */
export interface Rail {id:string;a:{x:number;y:number;z:number};b:{x:number;y:number;z:number}}
interface RiderContact {x:number;y:number;z:number;lastX:number;lastY:number;lastZ:number;vx:number;vy:number;vz:number}
export const railTuning={radius:1.15,heightWindow:.65,boardOffset:.13,minSpeed:.35,minApproach:0,friction:.15,maxImpact:32,sidePop:1.8,catchBuffer:.32,exitCooldown:.25};
export function railFrame(rail:Rail,t:number){const dx=rail.b.x-rail.a.x,dy=rail.b.y-rail.a.y,dz=rail.b.z-rail.a.z,length=Math.hypot(dx,dy,dz);const tx=dx/length,ty=dy/length,tz=dz/length,nLength=Math.max(.001,Math.sqrt(1-ty*ty));return {nx:-ty*tx/nLength,ny:(1-ty*ty)/nLength,nz:-ty*tz/nLength,x:rail.a.x+dx*t,y:rail.a.y+dy*t-railTuning.boardOffset,z:rail.a.z+dz*t,tx:dx/length,ty:dy/length,tz:dz/length,length};}
export function findRailContact(r:RiderContact,rails:Rail[],catchOnly=true){let best: {rail:Rail;t:number;x:number;y:number;z:number;along:number;distance:number}|null=null;
 for(const rail of rails){const dx=rail.b.x-rail.a.x,dz=rail.b.z-rail.a.z,l2=dx*dx+dz*dz,horizontalSpeed=Math.hypot(r.vx,r.vz);if(l2<.01||catchOnly&&(horizontalSpeed<railTuning.minSpeed||r.vy< -railTuning.maxImpact))continue;
  // Swept samples cover high-speed approaches and descending contact between simulation ticks.
  const travel=Math.hypot(r.x-r.lastX,r.y-r.lastY,r.z-r.lastZ),steps=Math.min(16,Math.max(1,Math.ceil(travel/.08))),swept=travel<3;
  for(let sample=0;sample<=steps;sample++){const u=swept?sample/steps:1,x=r.lastX+(r.x-r.lastX)*u,y=r.lastY+(r.y-r.lastY)*u,z=r.lastZ+(r.z-r.lastZ)*u;const t=((x-rail.a.x)*dx+(z-rail.a.z)*dz)/l2;if(t<0||t>1)continue;const p=railFrame(rail,t),distance=Math.hypot(x-p.x,z-p.z),along=r.vx*p.tx+r.vy*p.ty+r.vz*p.tz,alignment=Math.abs((r.vx*dx+r.vz*dz)/Math.sqrt(l2))/horizontalSpeed;
   if(distance>(catchOnly?railTuning.radius:.16)||Math.abs(y-p.y)>(catchOnly?railTuning.heightWindow:.1)||r.lastY<p.y-.65||r.vy>Math.abs(along*p.ty)+1||catchOnly&&(alignment<railTuning.minApproach))continue;
   const metric=distance+Math.abs(y-p.y);if(!best||metric<best.distance)best={rail,t,x:p.x,y:p.y,z:p.z,along,distance:metric};
  }
 }
 return best;
}





