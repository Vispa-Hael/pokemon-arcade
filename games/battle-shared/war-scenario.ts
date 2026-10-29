import {battleScale} from './scale';
export interface ScenarioUnit {name:string;side:0|1;x:number;y:number;role:string;strategy:string;group:number;kit:string[]}
export interface ScenarioGroup {name:string;side:0|1;role:string;strategy:string}
export interface WarScenario {format:'pokemon-war-setup';version:1;name:string;venue:string;rules:string;terrain:string;formation:string;width:number;height:number;groups:ScenarioGroup[];units:ScenarioUnit[]}
interface Species {heightM:number;movePool:string[]}
const roles=['Vanguard','Defender','Skirmisher','Ranger','Artillery','Support'];
const strategies=['balanced','aggressive','defensive','protect','finish'];
/** Validate the complete document before the live deployment is changed. Never hydrate combat state. */
export function parseWarScenario(text:string,roster:Record<string,Species>):WarScenario {
 if(text.length>262144)throw Error('Setup file is too large.');
 let data;try{data=JSON.parse(text);}catch{throw Error('Choose a valid exported setup file.');}
 const check=(ok:unknown,message:string)=>{if(!ok)throw Error(message);};
 check(data&&data.format==='pokemon-war-setup'&&data.version===1,'This setup format is not supported.');
 check(typeof data.name==='string'&&data.name.trim().length>0&&data.name.length<=60,'Setup name must contain 1–60 characters.');
 for(const [key,values]of Object.entries({venue:['woodland','stadium','lava','water'],rules:['free','skirmish','theatre'],terrain:['open','cover','choke','lanes'],formation:['grid','line','wedge','backline']}))check(values.includes(data[key]),'Unsupported battlefield setting: '+key+'.');
 check(Number.isFinite(data.width)&&data.width>=800&&data.width<=100000&&Number.isFinite(data.height)&&data.height>=600&&data.height<=100000,'Invalid battlefield dimensions.');
 check(Array.isArray(data.units)&&data.units.length<=160,'A setup may contain at most 160 Pokémon.');
 check(Array.isArray(data.groups)&&data.groups.length<=160,'Invalid army groups.');
 const cohorts:ScenarioGroup[]=data.groups.map((g:ScenarioGroup)=>{check(g&&typeof g.name==='string'&&Object.hasOwn(roster,g.name)&&(g.side===0||g.side===1)&&(g.role===''||roles.includes(g.role))&&strategies.includes(g.strategy),'Invalid army group defaults.');return {name:g.name,side:g.side,role:g.role,strategy:g.strategy};});
 const groups=new Map<number,string>();
 const units:ScenarioUnit[]=data.units.map((u:ScenarioUnit)=>{
  check(u&&typeof u.name==='string'&&Object.hasOwn(roster,u.name),'Setup contains an unknown Pokémon.');
  check(u.side===0||u.side===1,'Each Pokémon needs a Blue or Red team.');
  check(roles.includes(u.role)&&strategies.includes(u.strategy),'Setup contains an unsupported role or strategy.');
  check(Number.isInteger(u.group)&&u.group>=0&&u.group<cohorts.length,'Invalid army group.');
  check(cohorts[u.group].name===u.name&&cohorts[u.group].side===u.side,'An army group must use one species and team.');
  const key=u.name+':'+u.side;check(!groups.has(u.group)||groups.get(u.group)===key,'An army group must use one species and team.');groups.set(u.group,key);
  const r=battleScale(roster[u.name].heightM,'war').r,left=550-data.width/2,top=377-data.height/2;
  check(Number.isFinite(u.x)&&Number.isFinite(u.y)&&u.x>=left+r-1e-6&&u.x<=left+data.width-r+1e-6&&u.y>=top+r-1e-6&&u.y<=top+data.height-r+1e-6,'A Pokémon is outside the battlefield.');
  check(u.side===0?u.x<=550-r-15+1e-6:u.x>=550+r+15-1e-6,'A Pokémon is on the opposing deployment half.');
  check(Array.isArray(u.kit)&&u.kit.length===4&&new Set(u.kit).size===4&&u.kit.every(n=>typeof n==='string'&&roster[u.name].movePool.includes(n)),'A Pokémon has an invalid move loadout.');
  return {name:u.name,side:u.side,x:u.x,y:u.y,role:u.role,strategy:u.strategy,group:u.group,kit:[...u.kit]};
 });
 return {format:'pokemon-war-setup',version:1,name:data.name.trim(),venue:data.venue,rules:data.rules,terrain:data.terrain,formation:data.formation,width:data.width,height:data.height,groups:cohorts,units};
}
