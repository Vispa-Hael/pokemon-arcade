'use strict';
// Soccer-specific game interpretations of canonical Pokémon facts. Legacy Engine stays intact.
const Soccer=(()=>{
 const clamp=(n,a=0,b=100)=>Math.max(a,Math.min(b,n)),avg=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:0;
 const defaults={GK:[10,0,10,10,25,25,20,0],CB:[10,5,30,5,15,15,10,10],FB:[15,5,20,20,10,25,0,5],DM:[15,5,25,20,20,10,0,5],CM:[10,5,10,35,25,15,0,0],W:[10,10,0,30,10,35,0,5],ST:[10,30,0,20,15,15,5,5]};
 const critical={GK:[4,5,6],CB:[2,4,5],FB:[0,2,5],DM:[2,3,4],CM:[3,4],W:[3,5],ST:[1,3,4]};
 const typeHints={GK:['water','ice','psychic'],CB:['steel','rock','ground'],FB:['electric','flying','fighting'],DM:['steel','psychic','grass'],CM:['psychic','fairy','normal'],W:['electric','flying','dark'],ST:['fighting','fire','dragon']};
 const attributeNames=['Stamina','Power','Tackling','Technique','Composure','Pace','Reach','Strength'];
 const attrCache=new WeakMap();
 function scale(n){const points=[[0,0],[30,18],[50,35],[70,52],[90,68],[110,82],[140,94],[180,100]];n=Math.max(0,Number(n)||0);for(let i=1;i<points.length;i++)if(n<=points[i][0]){const [x,y]=points[i],[a,b]=points[i-1];return b+(n-a)/(x-a)*(y-b)}return 100}
 function attributes(p){
  if(!p)return Array(8).fill(0);if(attrCache.has(p))return attrCache.get(p).slice();
  const [hp,atk,def,spa,spd,spe]=p.stats.map(scale),mass=Math.max(.1,p.weight||.1),burden=clamp(Math.log2(mass/100)*2.5,0,14);
  const result=[.8*hp+.2*def,.8*atk+.2*hp,.65*def+.2*atk+.15*spe,.65*spa+.2*spe+.15*spd,.8*spd+.2*hp,clamp(spe-burden),clamp((p.height||0)/1.9*85,8,100),.55*atk+.45*clamp(Math.log1p(mass)/Math.log1p(400)*100)];
  attrCache.set(p,result);return result.slice();
 }
 function weighted(values,weights){const row=weights?.map(n=>Number.isFinite(n)&&n>0?n:0),total=row?.reduce((s,n)=>s+n,0)||0;return total?values.reduce((s,n,i)=>s+n*(row[i]||0),0)/total:0}
 function explainFit(p,role,weights=defaults){
  if(!defaults[role])throw Error('Unknown soccer role');if(!p)return {score:0,base:0,penalty:0,typeBonus:0,attributes:Array(8).fill(0),weakness:'Unfilled position'};
  const values=attributes(p),core=weighted(values,defaults[role]),custom=weighted(values,weights[role])||core;
  const low=critical[role].map(i=>({i,value:values[i]})).sort((a,b)=>a.value-b.value)[0],penalty=Math.max(0,45-low.value)*.18;
  const typeBonus=Math.max(0,...(p.types||[]).map(type=>{const i=typeHints[role].indexOf(type.toLowerCase());return i<0?0:2.5-i*.6;}));
  const base=.8*core+.2*custom;return {score:clamp(base*1.04+4-penalty+typeBonus),base,penalty,typeBonus,attributes:values,weakness:attributeNames[low.i]};
 }
 const fit=(p,role,weights=defaults)=>explainFit(p,role,weights).score;
 const pace=speed=>scale(speed);
 function traits(p){const table=typeof ChemistryTraits==='undefined'?null:ChemistryTraits;return {family:table?.family[p?.id]||[],body:table?.body[p?.id]||[]};}
 function connectionDetails(a,b){
  if(!a||!b)return {score:0,reasons:[],animal:[],body:[]};const x=traits(a),y=traits(b),type=(a.types||[]).filter(t=>(b.types||[]).includes(t)),sameRegion=a.region>0&&a.region===b.region,animal=x.family.filter(t=>y.family.includes(t)),body=x.body.filter(t=>y.body.includes(t));
  const animalKnown=x.family.length&&y.family.length,bodyKnown=x.body.length&&y.body.length,maximum=3+(animalKnown?1.5:0)+(bodyKnown?.5:0);
  const earned=(type.length?2:0)+(sameRegion?1:0)+(animal.length?1.5:0)+(body.length?.5:0),reasons=[];
  if(type.length)reasons.push('Type: '+type.join('/'));if(sameRegion)reasons.push('Region: '+Engine.regions[a.region]);if(animal.length)reasons.push('Family: '+animal.join('/'));if(body.length)reasons.push('Body: '+body.join('/'));
  return {score:earned/maximum,reasons,animal,body};
 }
 const connection=(a,b)=>connectionDetails(a,b).score;
 const passing=(p,chemistry=0)=>{const a=attributes(p);return p?clamp((.65*a[3]+.25*a[4]+.1*a[5])*(.9+.15*clamp(chemistry,0,1))):0;};
 function chemistryDetails(team,formation){const edges=Engine.links(formation),local=team.slice(0,11).map((p,i)=>{const neighbors=edges.filter(e=>e.includes(i)).map(e=>e[0]===i?e[1]:e[0]);return avg(neighbors.map(j=>connection(p,team[j])))});return {edges,local,chemistry:avg(edges.map(([a,b])=>connection(team[a],team[b])))*100,passing:avg(local.map((c,i)=>passing(team[i],c)))}}
 function ratings(team,formation,weights=defaults){
  const slots=Engine.formations[formation];if(!slots)throw Error('Unknown formation');const fits=slots.map((s,i)=>fit(team[i],s[1],weights));
  const group=roles=>avg(fits.filter((_,i)=>roles.includes(slots[i][1]))),chem=chemistryDetails(team,formation),weakest=fits.map((value,i)=>({i,value})).sort((a,b)=>a.value-b.value).slice(0,3),weak=avg(weakest.map(x=>x.value));
  const penalty=Math.max(0,55-weak)*.22;
  const front=group(['W','ST']),midfield=group(['CM','DM']),defence=group(['CB','FB']),goalkeeping=group(['GK']);
  const atk=clamp(.92*(.5*front+.35*midfield+.15*defence)+.08*chem.passing-penalty);
  const defenceContributions={goalkeeper:.20*goalkeeping,backLine:.40*defence,midfield:.30*midfield,frontline:.10*front};
  const defenceBase=Object.values(defenceContributions).reduce((s,n)=>s+n,0);
  const def=clamp(defenceBase+chem.chemistry*.02-penalty);
  const priorities={GK:1.25,CB:1.1,FB:1,DM:1.1,CM:1.15,W:1,ST:1.25},denom=slots.reduce((s,p)=>s+priorities[p[1]],0),positional=fits.reduce((s,n,i)=>s+n*priorities[slots[i][1]],0)/denom;
  return {atk,def,overall:clamp(.65*positional+.25*(atk+def)/2+.1*weak-penalty*.4),chemistry:chem.chemistry,passing:chem.passing,localChemistry:chem.local,bench:0,fits,penalty,bonus:0,weakest,lines:{front,midfield,defence,goalkeeping},defenceBase,defenceContributions,model:2};
 }
 function drawOffers(data,team,seed,round,formation,slot,weights=defaults){
  const positions=Engine.formations[formation];if(!positions||!Number.isInteger(slot)||slot<0||slot>10||team[slot])throw Error('Scout an empty position');
  const legends=team.filter(p=>p?.legend).length,pool=data.filter(p=>isDraftEligible(p)&&!team.some(t=>t?.id===p.id)&&(!p.legend||legends<3));
  if(pool.length<5)throw Error('Not enough eligible players');
  const random=Engine.rng((seed^Math.imul(round,2654435761)^Math.imul(slot+1,1597334677))>>>0),roles=[positions[slot][1]];
  const rank=pool.map(p=>({p,grade:Math.max(...roles.map(role=>fit(p,role,weights)))})).sort((a,b)=>b.grade-a.grade||a.p.id-b.p.id),used=new Set(),result=[];
  function take(list){const available=list.filter(x=>!used.has(x.p.id));if(!available.length)return false;const item=available[Math.floor(random()*available.length)];used.add(item.p.id);result.push(item.p);return true;}
  // Two credible positional options, one flexible profile, one link, one wildcard.
  take(rank.slice(Math.floor(rank.length*.06),Math.max(1,Math.floor(rank.length*.28))));
  take(rank.slice(Math.floor(rank.length*.22),Math.max(2,Math.floor(rank.length*.48))));
  const topHalf=rank.slice(0,Math.ceil(rank.length*.55));
  take(topHalf.map(x=>({...x,flex:avg(Object.keys(defaults).map(role=>fit(x.p,role,weights)).sort((a,b)=>b-a).slice(0,3))})).sort((a,b)=>b.flex-a.flex).slice(0,Math.max(8,Math.floor(topHalf.length*.35))));
  const partners=slot<11?Engine.links(formation).filter(e=>e.includes(slot)).map(e=>team[e[0]===slot?e[1]:e[0]]).filter(Boolean):team.slice(0,11).filter(Boolean);
  const linked=topHalf.map(x=>({...x,link:avg(partners.map(p=>connection(x.p,p)))})).filter(x=>x.link>0).sort((a,b)=>b.link-a.link||b.grade-a.grade);
  if(!take(linked.slice(0,Math.max(6,Math.floor(linked.length*.3)))))take(topHalf);
  take(rank.slice(Math.floor(rank.length*.25),Math.ceil(rank.length*.65)));
  for(const item of rank)if(result.length<5&&!used.has(item.p.id)){used.add(item.p.id);result.push(item.p);} // Small-pool safety.
  for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;
 }
 function season(rating,seed){return Engine.season(rating,seed);}
 const eligibleCache=new WeakMap();
 function isDraftEligible(p){if(!p)return false;if(!eligibleCache.has(p))eligibleCache.set(p,Object.keys(defaults).some(role=>fit(p,role,defaults)>=50));return eligibleCache.get(p);}
 function fitBand(score){return score>=80?'Excellent':score>=70?'Strong':score>=60?'Useful':score>=50?'Risky':'Poor fit';}
 return {...Engine,defaults,attributeNames,attributes,fit,explainFit,pace,passing,traits,connection,connectionDetails,chemistryDetails,ratings,drawOffers,isDraftEligible,season,fitBand,modelVersion:2};
})();
if(typeof module!=='undefined')module.exports=Soccer;
