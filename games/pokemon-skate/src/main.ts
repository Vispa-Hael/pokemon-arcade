import game from './game';
import raw from './data/catalog.json';
import {CharacterDatabase} from './data/model';
import {PlayerServices} from './shared/player';
import './style.css';
let storage:Storage;try{storage=localStorage;}catch{storage={getItem(){return null;},setItem(){throw Error('Storage unavailable');}} as unknown as Storage;}
const app=document.querySelector<HTMLElement>('#app')!;
app.innerHTML='<header><a href="./">◒ POKÉMON <b>SKATE</b></a><span>3D PARK / LOCAL PLAY</span></header><main><details><summary>Controls & session guide</summary><p id="instructions"></p></details><section id="game-host" aria-label="Pokémon Skate"></section></main><footer>Unofficial fan project · Keyboard and standard gamepad · No account required</footer>';
document.querySelector('#instructions')!.textContent=game.instructions;
const cleanup=game.mount(document.querySelector('#game-host')!,{characters:new CharacterDatabase(raw),player:new PlayerServices(storage),legacyAvailable:{},reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});
window.addEventListener('pagehide',()=>cleanup?.(),{once:true});
