export interface Cover {x:number;y:number;w:number;h:number;height:number}
export interface ControlPoint {x:number;y:number;r:number;progress:number;owner:number;contested:boolean}
interface Body {x:number;y:number;r:number;z?:number;vx?:number;vy?:number;t:number;hp:number}
export function createBattlefield(preset:string,width:number,height:number){
 const box=(x:number,y:number,w:number,h:number):Cover=>({x:x*width,y:y*height,w:w*width,h:h*height,height:65});
 const covers=preset==='choke'?[box(.485,.08,.03,.31),box(.485,.61,.03,.31)]:preset==='lanes'?[box(.36,.485,.28,.03)]:preset==='cover'?[box(.42,.24,.05,.17),box(.53,.59,.05,.17)]:[];
 const positions=preset==='choke'?[[.36,.5],[.5,.5],[.64,.5]]:preset==='lanes'?[[.5,.25],[.28,.5],[.5,.75]]:[[.5,.25],[.5,.5],[.5,.75]];
 return {covers,points:positions.map(([x,y])=>({x:x*width,y:y*height,r:85,progress:0,owner:-1,contested:false}))};
}
/** Slab intersection is shared by cover routing and swept projectiles. */
export function coverIntersection(a:{x:number;y:number},b:{x:number;y:number},cover:Cover,padding=0){
 let near=0,far=1;
 for(const [start,delta,min,max] of [[a.x,b.x-a.x,cover.x-padding,cover.x+cover.w+padding],[a.y,b.y-a.y,cover.y-padding,cover.y+cover.h+padding]]){
  if(Math.abs(delta)<1e-8){if(start<min||start>max)return null;continue;}
  let t0=(min-start)/delta,t1=(max-start)/delta;if(t0>t1)[t0,t1]=[t1,t0];near=Math.max(near,t0);far=Math.min(far,t1);if(near>far)return null;
 }
 return near;
}
export function clearPath(a:{x:number;y:number},b:{x:number;y:number},covers:Cover[],padding=0){return covers.every(c=>coverIntersection(a,b,c,padding)===null);}
/** Small visibility graph: routes around corners rather than pushing forever into a wall. */
export function routeWaypoint(start:{x:number;y:number},goal:{x:number;y:number},covers:Cover[],radius:number){
 const pad=radius+5;goal={...goal};
 for(const c of covers)if(goal.x>c.x-pad&&goal.x<c.x+c.w+pad&&goal.y>c.y-pad&&goal.y<c.y+c.h+pad){const exits=[{x:c.x-pad-1,y:goal.y},{x:c.x+c.w+pad+1,y:goal.y},{x:goal.x,y:c.y-pad-1},{x:goal.x,y:c.y+c.h+pad+1}].sort((a,b)=>Math.hypot(a.x-goal.x,a.y-goal.y)-Math.hypot(b.x-goal.x,b.y-goal.y));goal=exits[0];}
 if(clearPath(start,goal,covers,pad))return goal;
 const nodes=[start,goal,...covers.flatMap(c=>[{x:c.x-pad-1,y:c.y-pad-1},{x:c.x+c.w+pad+1,y:c.y-pad-1},{x:c.x-pad-1,y:c.y+c.h+pad+1},{x:c.x+c.w+pad+1,y:c.y+c.h+pad+1}])];
 const distances=nodes.map(()=>Infinity),previous=nodes.map(()=>-1),visited=new Set<number>();distances[0]=0;
 for(let n=0;n<nodes.length;n++){
  let u=-1;for(let i=0;i<nodes.length;i++)if(!visited.has(i)&&(u===-1||distances[i]<distances[u]))u=i;
  if(u<0||!Number.isFinite(distances[u])||u===1)break;visited.add(u);
  for(let v=1;v<nodes.length;v++){if(visited.has(v)||!clearPath(nodes[u],nodes[v],covers,pad))continue;const cost=distances[u]+Math.hypot(nodes[u].x-nodes[v].x,nodes[u].y-nodes[v].y);if(cost<distances[v]){distances[v]=cost;previous[v]=u;}}
 }
 if(previous[1]<0)return start;let next=1;while(previous[next]>0)next=previous[next];return nodes[next];
}
export function resolveCover(body:Body,covers:Cover[]){
 let collided=false;
 for(const c of covers){if((body.z??0)>c.height)continue;const px=Math.max(c.x,Math.min(c.x+c.w,body.x)),py=Math.max(c.y,Math.min(c.y+c.h,body.y)),dx=body.x-px,dy=body.y-py,d=Math.hypot(dx,dy);
  const clearance=body.r+8;if(d>=clearance)continue;collided=true;
  if(d>0){body.x+=dx/d*(clearance-d);body.y+=dy/d*(clearance-d);}
  else{const edges=[{d:body.x-c.x,x:c.x-clearance,y:body.y},{d:c.x+c.w-body.x,x:c.x+c.w+clearance,y:body.y},{d:body.y-c.y,x:body.x,y:c.y-clearance},{d:c.y+c.h-body.y,x:body.x,y:c.y+c.h+clearance}].sort((a,b)=>a.d-b.d);body.x=edges[0].x;body.y=edges[0].y;}
  if(body.vx!==undefined)body.vx*=.2;if(body.vy!==undefined)body.vy*=.2;
 }
 return collided;
}
export function updateControl(points:ControlPoint[],units:Body[],scores:number[],dt:number){
 for(const p of points){const blue=units.some(u=>u.hp>0&&u.t===0&&Math.hypot(u.x-p.x,u.y-p.y)<p.r+u.r),red=units.some(u=>u.hp>0&&u.t===1&&Math.hypot(u.x-p.x,u.y-p.y)<p.r+u.r);p.contested=blue&&red;if(blue===red)continue;
  const side=blue?0:1;p.progress=Math.max(-1,Math.min(1,p.progress+(side===0?-1:1)*dt/3));
  p.owner=p.progress<=-1?0:p.progress>=1?1:-1;if(p.owner===side)scores[side]+=dt;
 }
}
