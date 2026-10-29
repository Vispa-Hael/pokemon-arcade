export interface Score {roundId:string;value:number;at:string}
export interface StorageAdapter {getItem(key:string):string|null;setItem(key:string,value:string):void;removeItem(key:string):void}
/** Standalone game-owned persistence. Browser storage failure keeps the current session playable. */
export class PlayerServices {
 warning='';private memory=new Map<string,string>();
 constructor(private storage:StorageAdapter){}
 private read<T>(key:string,validate:(value:unknown)=>value is T,fallback:T):T {try{const raw=this.memory.get(key)??this.storage.getItem('pokemon-skate:v1:'+key);if(!raw)return fallback;const envelope=JSON.parse(raw);return envelope.version===1&&validate(envelope.value)?envelope.value:fallback;}catch{this.warning='Browser storage is unavailable; records stay in this session.';return fallback;}}
 private write(key:string,value:unknown){const raw=JSON.stringify({version:1,value});this.memory.set(key,raw);try{this.storage.setItem('pokemon-skate:v1:'+key,raw);}catch{this.warning='Browser storage is unavailable; records stay in this session.';}}
 scores(mode:string){return this.read('scores:'+mode,(v):v is Score[]=>Array.isArray(v)&&v.every(s=>typeof s.roundId==='string'&&Number.isFinite(s.value)&&typeof s.at==='string'),[]);}
 record(mode:string,roundId:string,value:number){if(!Number.isFinite(value))return;const all=this.scores(mode);if(!all.some(s=>s.roundId===roundId))this.write('scores:'+mode,[{roundId,value,at:new Date().toISOString()},...all].slice(0,100));}
 settings(game:string){return this.read('settings:'+game,(v):v is Record<string,boolean>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.values(v).every(x=>typeof x==='boolean'),{});}
 setSettings(game:string,settings:Record<string,boolean>){this.write('settings:'+game,settings);}
}
