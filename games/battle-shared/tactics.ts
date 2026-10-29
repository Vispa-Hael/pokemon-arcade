import {clearPath,routeWaypoint,type Cover,type ControlPoint} from './theatre.ts';
interface Fighter {id:number;s:number;t:number;x:number;y:number;r:number;height?:number;hp:number;cool:number;role?:string;strategy?:string;targetId?:number;intent?:string}
interface Species {class:string;hp:number;range:number;type?:string}
interface Memory {target:number;until:number;angle:number}
export interface TacticalPlan {target:number;dx:number;dy:number;fire:boolean;intent:string}
export class Tactics {
 private memory=new Map<number,Memory>();
 reset(){this.memory.clear();}
 plan(units:Fighter[],roster:Species[],time:number,options:{covers?:Cover[];points?:ControlPoint[];theatre?:boolean}={}){
  const alive=units.filter(u=>u.hp>0),plans=new Map<number,TacticalPlan>(),pressure=new Map<number,number>();
  for(const id of this.memory.keys())if(!alive.some(u=>u.id===id))this.memory.delete(id);
  for(const u of [...alive].sort((a,b)=>a.id-b.id)){
   const species=roster[u.s],role=u.role||species.class,enemies=alive.filter(v=>v.t!==u.t);if(!enemies.length)continue;
   const old=this.memory.get(u.id);let target=enemies.find(v=>v.id===old?.target);
   if(!target||!old||old.until<time){
    let score=Infinity;
    for(const v of enemies){const distance=Math.hypot(v.x-u.x,v.y-u.y),assigned=pressure.get(v.id)??0,capacity=(v.height??38)>100?3:1;
     const cost=distance+Math.max(0,assigned-capacity+1)*400+(v.targetId===u.id?-65:0)+(u.strategy==='finish'?v.hp/roster[v.s].hp*100:0);
     if(cost<score){score=cost;target=v;}
    }
    if(!target)continue;const angle=Math.atan2(u.y-target.y,u.x-target.x)+(role==='Skirmisher'?(u.id%2?1:-1)*.65:0);this.memory.set(u.id,{target:target.id,until:time+2.8+(u.id%4)*.2,angle});
   }
   if(!target)continue;const memory=this.memory.get(u.id)!;pressure.set(target.id,(pressure.get(target.id)??0)+1);
   const distance=Math.hypot(target.x-u.x,target.y-u.y),reach=species.range+u.r+target.r+(u.height??0)*.35;
   const backline=role==='Ranger'||role==='Artillery'||role==='Support',baseDistance=backline?Math.max(u.r+target.r+25,reach*(role==='Artillery'?.9:.75)):Math.max(u.r+target.r+8,Math.min(reach*.7,u.r+target.r+45)),desired=Math.max(u.r+target.r+6,baseDistance*(u.strategy==='aggressive'?.82:1));
   let goal={x:target.x+Math.cos(memory.angle)*desired,y:target.y+Math.sin(memory.angle)*desired},intent=role==='Skirmisher'?'Flank':backline?'Keep distance':'Duel';
   if(role==='Support'||role==='Defender'){
    const ally=alive.filter(v=>v.t===u.t&&v.id!==u.id).sort((a,b)=>a.hp/roster[a.s].hp-b.hp/roster[b.s].hp)[0];
    if(ally&&(ally.hp<roster[ally.s].hp*.8||u.strategy==='protect')){const d=Math.hypot(ally.x-target.x,ally.y-target.y)||1,sign=role==='Defender'?-1:1;goal={x:ally.x+(ally.x-target.x)/d*sign*65,y:ally.y+(ally.y-target.y)/d*sign*65};intent=role==='Support'?'Support ally':'Screen ally';}
   }
   if(u.strategy==='defensive'&&distance>reach*1.5){goal={x:u.x,y:u.y};intent='Hold position';}
   if(options.theatre&&options.points?.length){
    const available=options.points.filter(p=>p.owner!==u.t||p.contested),point=(available.length?available:options.points).slice().sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y))[u.id%Math.min(available.length||options.points.length,2)];
    if(point&&distance>reach*1.05){goal={x:point.x+(u.t===0?-1:1)*(backline?55:20),y:point.y+(u.id%3-1)*25};intent=role==='Defender'?'Hold objective':'Take objective';}
   }
   const covers=options.covers??[];
   const blocked=backline&&role!=='Artillery'&&((!clearPath(u,target,covers))||alive.some(ally=>{if(ally.t!==u.t||ally.id===u.id)return false;const dx=target!.x-u.x,dy=target!.y-u.y,t=((ally.x-u.x)*dx+(ally.y-u.y)*dy)/(dx*dx+dy*dy||1);return t>.1&&t<.9&&Math.hypot(ally.x-u.x-dx*t,ally.y-u.y-dy*t)<ally.r+8;}));
   if(blocked){const dx=target.x-u.x,dy=target.y-u.y,d=Math.hypot(dx,dy)||1,side=u.id%2?1:-1;goal={x:u.x-dy/d*side*70,y:u.y+dx/d*side*70};intent='Find clear shot';}
   const waypoint=routeWaypoint(u,goal,covers,u.r);let dx=waypoint.x-u.x,dy=waypoint.y-u.y,d=Math.hypot(dx,dy);
   if(d<8){dx=0;dy=0;}else{dx/=d;dy/=d;}
   for(const ally of alive){if(ally.id===u.id||ally.t!==u.t)continue;const ax=u.x-ally.x,ay=u.y-ally.y,ad=Math.hypot(ax,ay),safe=u.r+ally.r+24;if(ad>0&&ad<safe){dx+=ax/ad*(1-ad/safe)*1.8;dy+=ay/ad*(1-ad/safe)*1.8;}}
   d=Math.hypot(dx,dy);if(d>1){dx/=d;dy/=d;}
   plans.set(u.id,{target:target.id,dx,dy,fire:!blocked&&distance<=reach,intent});
  }
  return plans;
 }
}
