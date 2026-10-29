import * as scenarios from '../../games/battle-shared/war-scenario';
import * as shadows from '../../games/battle-shared/shadow-step';
import * as speciesTactics from '../../games/battle-shared/species-tactics';
import * as dodges from '../../games/battle-shared/dodges';
import * as signatures from '../../games/battle-shared/signature-moves';
import * as theatre from '../../games/battle-shared/theatre';
import * as tactics from '../../games/battle-shared/tactics';
import * as sizeCombat from '../../games/battle-shared/size-combat';
import * as abilities from '../../games/battle-shared/abilities';
import {battleScale} from '../../games/battle-shared/scale';
import * as deployment from '../../games/battle-shared/deployment';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// @ts-expect-error jsdom is supplied without standalone declarations.
import {JSDOM} from 'jsdom';

// Run the real battle simulation; replace only browser rendering and DOM plumbing.
export function battle(options:{launchOnly?:boolean;url?:string}={}){
 const dom=new JSDOM(readFileSync('games/arena/index.html','utf8'),{runScripts:'outside-only',url:options.url||'http://localhost/legacy/arena/'});
 const context=dom.getInternalVMContext();
 Object.assign(dom.window,{Arena3D:{scenarios,shadows,speciesTactics,dodges,signatures,theatre,tactics,sizeCombat,abilities,battleScale,deployment,battleCatalog:JSON.parse(readFileSync('games/battle-shared/catalog.json','utf8')),View:class{render(){}setCamera(){}dispose(){}}},requestAnimationFrame:()=>1,cancelAnimationFrame(){}});
 const run=(code:string)=>vm.runInContext(code,context);
 run(readFileSync('games/arena/game.js','utf8'));
 if(!options.launchOnly)run("arenaMode='boss';selected='Pikachu';$('boss').value='Blastoise';loadout();start(false);bossCD=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;b.x=1000;b.y=600;");
 return {run,key:(type:string,key:string,extra={})=>type==='blur'?dom.window.dispatchEvent(new dom.window.Event(type)):dom.window.document.activeElement!.dispatchEvent(new dom.window.KeyboardEvent(type,{key,bubbles:true,...extra})),step:(n=1)=>run(`for(let i=0;i<${n};i++)update(1/60)`)};
}

