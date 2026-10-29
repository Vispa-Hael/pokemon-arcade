import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {expect,it} from 'vitest';
const root='games/starting-eleven/eleven/dist/';
const context=createContext({});
for(const file of ['engine.js','chemistry-tags.js','soccer.js'])runInContext(readFileSync(root+file,'utf8'),context);
runInContext(`const data=${readFileSync(root+'pokemon.json','utf8')}`,context);
const evaluate=(code:string)=>runInContext(code,context);
it('has finite bounded fits and removes only globally unsuitable draft options',()=>{
 expect(evaluate('data.every(p=>Object.keys(Soccer.defaults).every(role=>Number.isFinite(Soccer.fit(p,role))&&Soccer.fit(p,role)>=0&&Soccer.fit(p,role)<=100))')).toBe(true);
 expect(evaluate('data.filter(p=>!Soccer.isDraftEligible(p)).length')).toBeGreaterThan(0);
 expect(evaluate('data.length')).toBe(1025);
});
it('offers five deterministic eligible distinct options with credible positional fits',()=>{
 expect(evaluate(`Object.entries(Soccer.formations).every(([formation,slots])=>slots.every((slot,i)=>Array.from({length:3},(_,seed)=>{const team=Array(11).fill(null),a=Soccer.drawOffers(data,team,seed,1,formation,i),b=Soccer.drawOffers(data,team,seed,1,formation,i);return a.length===5&&new Set(a.map(p=>p.id)).size===5&&a.every(p=>Soccer.isDraftEligible(p))&&JSON.stringify(a)===JSON.stringify(b)&&Math.max(...a.map(p=>Soccer.fit(p,slot[1])))>=60}).every(Boolean)))`)).toBe(true);
},15000);
it('uses exactly 20/40/30/10 defense contributions, with adjustments explicit',()=>{
 expect(evaluate(`Object.keys(Soccer.formations).every(formation=>{const r=Soccer.ratings(data.slice(130,141),formation);return Math.abs(r.defenceContributions.goalkeeper-r.lines.goalkeeping*.2)<1e-9&&Math.abs(r.defenceContributions.backLine-r.lines.defence*.4)<1e-9&&Math.abs(r.defenceContributions.midfield-r.lines.midfield*.3)<1e-9&&Math.abs(r.defenceContributions.frontline-r.lines.front*.1)<1e-9&&Math.abs(r.def-Math.max(0,Math.min(100,r.defenceBase+r.chemistry*.02-r.penalty)))<1e-9})`)).toBe(true);
});
it('rewards reptilian and winged links and handles unclassified families neutrally',()=>{
 expect(evaluate('Soccer.connectionDetails(data.find(p=>p.id===4),data.find(p=>p.id===7)).animal.includes("reptilian")')).toBe(true);
 expect(evaluate('Soccer.connectionDetails(data.find(p=>p.id===6),data.find(p=>p.id===149)).body.includes("winged")')).toBe(true);
 expect(evaluate('Number.isFinite(Soccer.connection({id:9999,region:1,types:["normal"]},{id:9998,region:1,types:["normal"]}))')).toBe(true);
});
it('respects roster exclusions and the three-legend cap',()=>{
 expect(evaluate(`(()=>{const team=data.filter(p=>p.legend).slice(0,3).concat(Array(8).fill(null));const offers=Soccer.drawOffers(data,team,42,4,'4-3-3',3);return offers.every(p=>!p.legend&&!team.some(t=>t?.id===p.id))})()`)).toBe(true);
});

