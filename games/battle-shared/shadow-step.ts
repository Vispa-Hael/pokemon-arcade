interface Point {x:number;y:number}
interface Body extends Point {uid:number;r:number;hp:number}
interface Cover extends Point {w:number;h:number}
/** Ghosts may cross obstacles, but their destination must fit a real body. */
export function findShadowLanding(actor:Body,range:number,direction:Point,bounds:Point&{w:number;h:number},covers:Cover[],bodies:Body[]){
 const radius=actor.r+2,to={x:Math.max(bounds.x+radius,Math.min(bounds.x+bounds.w-radius,actor.x+direction.x*Math.min(1000,range))),y:Math.max(bounds.y+radius,Math.min(bounds.y+bounds.h-radius,actor.y+direction.y*Math.min(1000,range)))},dx=to.x-actor.x,dy=to.y-actor.y,distance=Math.hypot(dx,dy);
 for(let travel=distance;;travel=Math.max(0,travel-4)){
  const p={x:actor.x+dx*(distance?travel/distance:0),y:actor.y+dy*(distance?travel/distance:0)};
  const solid=covers.some(c=>p.x>c.x-radius&&p.x<c.x+c.w+radius&&p.y>c.y-radius&&p.y<c.y+c.h+radius),occupied=bodies.some(b=>b.uid!==actor.uid&&b.hp>0&&Math.hypot(p.x-b.x,p.y-b.y)<radius+b.r);
  if(!solid&&!occupied)return p;if(travel===0)return {x:actor.x,y:actor.y};
 }
}
