import {expect,it} from 'vitest';
import {Tactics} from '../src/tactics';
import {createBattlefield,routeWaypoint,clearPath,resolveCover,updateControl} from '../src/theatre';
import {formDeployment} from '../src/battlefield-layout';
const roster=[{class:'Vanguard',hp:100,range:70},{class:'Ranger',hp:70,range:160},{class:'Support',hp:80,range:90},{class:'Skirmisher',hp:70,range:100}];
const fighter=(id:number,t:number,x:number,y:number,s=0)=>({id,t,x,y,s,r:10,hp:roster[s].hp,cool:0,height:30});
it('distributes engagements instead of swarming the same nearest opponent',()=>{
 const units=[fighter(1,0,100,100),fighter(2,0,100,110),fighter(3,0,100,120),fighter(4,1,200,100),fighter(5,1,210,110),fighter(6,1,220,120)];
 const plans=new Tactics().plan(units,roster,0);expect(new Set([1,2,3].map(id=>plans.get(id)!.target)).size).toBe(3);
});
it('keeps its opponent through minor proximity changes and reacquires after a knockout',()=>{
 const brain=new Tactics(),u=fighter(1,0,100,100),a=fighter(2,1,200,100),b=fighter(3,1,250,100);
 expect(brain.plan([u,a,b],roster,0).get(1)!.target).toBe(2);b.x=120;
 expect(brain.plan([u,a,b],roster,1).get(1)!.target).toBe(2);a.hp=0;
 expect(brain.plan([u,a,b],roster,1.1).get(1)!.target).toBe(3);
});
it('flanks with skirmishers and avoids firing a ranger through allies',()=>{
 const flank=new Tactics().plan([fighter(1,0,100,100,3),fighter(2,1,220,100)],roster,0).get(1)!;expect(Math.abs(flank.dy)).toBeGreaterThan(.1);expect(flank.intent).toBe('Flank');
 const ranger=new Tactics().plan([fighter(1,0,100,100,1),fighter(2,0,160,100),fighter(3,1,240,100)],roster,0).get(1)!;expect(ranger.fire).toBe(false);expect(ranger.intent).toBe('Find clear shot');
});
it('routes around expanded cover corners and resolves solid-body overlap',()=>{
 const covers=[{x:150,y:70,w:40,h:60,height:65}],start={x:100,y:100},goal={x:240,y:100};
 expect(clearPath(start,goal,covers,10)).toBe(false);const waypoint=routeWaypoint(start,goal,covers,10);expect(waypoint).not.toEqual(goal);expect(clearPath(start,waypoint,covers,10)).toBe(true);
 const body={x:160,y:100,r:10,hp:100,t:0};expect(resolveCover(body,covers)).toBe(true);expect(body.x<=140||body.x>=200||body.y<=60||body.y>=140).toBe(true);
 expect(routeWaypoint(body,goal,covers,10)).not.toEqual(body);
});
it('captures and scores only uncontested control points',()=>{
 const points=createBattlefield('open',1600,1000).points,scores=[0,0],p=points[0],blue=fighter(1,0,p.x,p.y),red=fighter(2,1,p.x,p.y);
 updateControl(points,[blue,red],scores,4);expect(p.contested).toBe(true);expect(scores).toEqual([0,0]);
 updateControl(points,[blue],scores,4);expect(p.owner).toBe(0);expect(scores[0]).toBe(4);
});
it('puts a protected ranged backline behind frontliners without changing model scale',()=>{
 const roster=[{heightM:1,class:'Vanguard'},{heightM:1,class:'Ranger'}],units=[{...fighter(1,0,0,0),s:0},{...fighter(2,0,0,0),s:1}];
 const result=formDeployment(units,roster,'screen');expect(result.placements.find(p=>p.id===1)!.x).toBeGreaterThan(result.placements.find(p=>p.id===2)!.x);expect(units[0].height).toBe(30);
});
it('expands a large wedge without placing any footprint beyond the field margin',()=>{
 const units=Array.from({length:160},(_,id)=>({...fighter(id,id%2,0,0),s:0})),roster=[{heightM:.4,class:'Vanguard'}],result=formDeployment(units,roster,'wedge');
 for(const p of result.placements){expect(p.x-14).toBeGreaterThanOrEqual(160);expect(p.x+14).toBeLessThanOrEqual(result.width-160);}
});
