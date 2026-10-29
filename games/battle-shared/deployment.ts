import {speciesHeight} from './scale.ts';
export const FIELD_MARGIN=160,UNIT_GAP=42,MIN_FIELD_WIDTH=1600,MIN_FIELD_HEIGHT=1000;
interface Deployed {id:number;s:number;t:number;x:number;y:number;role?:string}
/** Expand the container, never compress the creatures. Called only during deployment. */
export function fitDeployment(units:Deployed[],roster:{heightM?:number}[],space=true){
 const radius=(u:Deployed)=>Math.max(14,speciesHeight(roster[u.s]?.heightM)*.45);
 if(!space){
  const left=Math.min(FIELD_MARGIN,...units.map(u=>u.x-radius(u))),top=Math.min(FIELD_MARGIN,...units.map(u=>u.y-radius(u)));
  const offsetX=Math.max(0,FIELD_MARGIN-left),offsetY=Math.max(0,FIELD_MARGIN-top);
  const placements=units.map(u=>({id:u.id,x:u.x+offsetX,y:u.y+offsetY}));
  return {width:Math.max(MIN_FIELD_WIDTH,...units.map(u=>u.x+offsetX+radius(u)+FIELD_MARGIN)),height:Math.max(MIN_FIELD_HEIGHT,...units.map(u=>u.y+offsetY+radius(u)+FIELD_MARGIN)),placements};
 }
 const area=units.reduce((n,u)=>n+(radius(u)*2+UNIT_GAP)**2,0);
 const largest=Math.max(14,...units.map(radius));
 const side=Math.max((MIN_FIELD_WIDTH-FIELD_MARGIN*2-160)/2,Math.sqrt(area*.7),largest*2);
 const width=Math.ceil(FIELD_MARGIN*2+160+side*2),placements:{id:number;x:number;y:number}[]=[];
 let height=MIN_FIELD_HEIGHT;
 for(const team of [0,1]){
  let x=0,y=FIELD_MARGIN,rowHeight=0;
  for(const u of units.filter(u=>u.t===team)){
   const r=radius(u),diameter=r*2;
   if(x>0&&x+diameter>side){x=0;y+=rowHeight+UNIT_GAP;rowHeight=0;}
   placements.push({id:u.id,x:team===0?width/2-80-x-r:width/2+80+x+r,y:y+r});
   x+=diameter+UNIT_GAP;rowHeight=Math.max(rowHeight,diameter);height=Math.max(height,y+rowHeight+FIELD_MARGIN);
  }
 }
 return {width,height:Math.ceil(height),placements};
}

export function formDeployment(units:Deployed[],roster:{heightM?:number;class?:string}[],formation:string){
 const radius=(u:Deployed)=>Math.max(14,speciesHeight(roster[u.s]?.heightM)*.45);
 const tier=(u:Deployed)=>formation==='line'?0:['Defender','Vanguard'].includes(u.role||roster[u.s].class||'')?0:(u.role||roster[u.s].class)==='Skirmisher'?1:2;
 const stride=Math.max(110,...units.map(u=>radius(u)*2+100));
 const groups=[0,1].flatMap(team=>[0,1,2].map(rank=>({team,rank,units:units.filter(u=>u.t===team&&tier(u)===rank)})));
 const halfWidth=Math.max(0,...groups.flatMap(group=>group.units.map((u,i)=>80+group.rank*stride+radius(u)*2+(formation==='wedge'?Math.abs(i-(group.units.length-1)/2)*18:0))))+FIELD_MARGIN;
 const width=Math.ceil(Math.max(MIN_FIELD_WIDTH,halfWidth*2));
 const groupHeight=(group:Deployed[])=>group.reduce((sum,u)=>sum+radius(u)*2+UNIT_GAP,0)-UNIT_GAP;
 const height=Math.ceil(Math.max(MIN_FIELD_HEIGHT,...groups.map(g=>groupHeight(g.units)+FIELD_MARGIN*2)));
 const placements:{id:number;x:number;y:number}[]=[];
 for(const group of groups){let y=(height-groupHeight(group.units))/2;for(let i=0;i<group.units.length;i++){const u=group.units[i],r=radius(u),wedge=formation==='wedge'?Math.abs(i-(group.units.length-1)/2)*18:0;
  placements.push({id:u.id,x:width/2+(group.team===0?-1:1)*(80+group.rank*stride+r+wedge),y:y+r});y+=r*2+UNIT_GAP;
 }}
 return {width,height,placements};
}
