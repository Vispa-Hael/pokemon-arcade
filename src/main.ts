import {assetUrl} from './shared/urls';
import {createDeviceService,deviceAdvice} from './shared/platform/device';
import {createPlatformServices,createProfileService,type PlatformServices} from './shared/platform/services';
import {launchGame} from './shared/platform/launch';
import './style.css';
import {createCharacterLoader} from './data/loader';
import {catalogCounts} from './data/counts';

import {PlayerServices} from './shared/player';
import {createRegistry,routeGame,resolveRegistration} from './shared/registry';
import type {GameDetails,GameModule} from './shared/game';
import {loadRegisteredGame} from './shared/game-loader';
import {dayKey,dailyStreak} from './shared/daily';
import {trainerSummary,filterGames} from './shared/hub';
import {mountPlayControls} from './shared/play-controls';
const modules=import.meta.glob<{default:GameDetails}>('./games/*/metadata.ts',{eager:true});
const gameLoaders=import.meta.glob<{default:GameModule}>('./games/*/index.ts');
const registry=createRegistry(Object.values(modules).map(m=>m.default));
const games=[...registry.values()].filter(game=>!game.aliasOf);
const characterData=createCharacterLoader();
let storage:Storage;try{storage=window.localStorage}catch{storage={getItem(){throw Error('Storage blocked')},setItem(){throw Error('Storage blocked')}} as unknown as Storage;}
const player=new PlayerServices(storage);
const device=createDeviceService();
const profiles=createProfileService(player);
let services:PlatformServices|undefined;
const app=document.querySelector<HTMLDivElement>('#app')!;
let cleanup:(()=>void)|undefined,revision=0,category='All',control='All',search='';
const safe=(text:string)=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const legacy=(g:GameDetails)=>g.capabilities.launch==='iframe';
function updateDeviceHints(){
 document.querySelectorAll<HTMLElement>('[data-game-advice]').forEach(el=>{
  const game=registry.get(el.dataset.gameAdvice!);
  const messages=game?deviceAdvice(game,device.snapshot()):[];
  el.textContent=messages.join(' ');el.hidden=!messages.length;
 });
}
const offDevice=device.subscribe(updateDeviceHints);
function previews(root:HTMLElement){root.querySelectorAll<HTMLImageElement>('img[data-preview]').forEach(img=>{const loaded=()=>img.parentElement!.classList.add('preview-ready');img.onload=loaded;img.onerror=()=>{img.hidden=true;};if(img.complete&&img.naturalWidth)loaded();});}
function trainerMarkup(full=false){
 const stats=trainerSummary(player,games),daily=dailyStreak(player.scores('guess-daily'));
 const bests=games.flatMap(g=>{const rows=(g.scoreKeys??[g.id]).map(key=>player.progress(key));const count=rows.reduce((n,r)=>n+r.results,0);return count?[`<li><span>${safe(g.name)}</span><strong>${Math.max(...rows.map(r=>r.best)).toLocaleString()}</strong></li>`]:[];});
 if(player.progress('guess-daily').results)bests.push(`<li><span>Daily mystery</span><strong>${player.progress('guess-daily').best}</strong></li>`);
 return `<section class="trainer-section" aria-label="Trainer dashboard"><div class="section-heading"><div><span class="eyebrow">YOUR ARCADE, YOUR RECORD</span><h2>Trainer dashboard</h2></div>${full?'':'<a class="subtle-link" href="#/trainer">View your record ↗</a>'}</div><div class="trainer-metrics"><div><strong>${stats.launches}</strong><span>Game launches</span></div><div><strong>${stats.played.length}</strong><span>Games explored</span></div><div><strong>${stats.mysteries}</strong><span>Mysteries solved</span></div><div><strong>${daily.current}</strong><span>Daily win streak</span></div></div><div class="trainer-columns"><article class="panel"><span class="eyebrow">PERSONAL BESTS</span><ul class="best-list">${bests.length?bests.join(''):'<li>Finish a scored game to set your first best.</li>'}</ul><p class="muted">Scores stay on this browser. Games without score reporting are not ranked.</p></article><article class="panel"><span class="eyebrow">RECENT ACHIEVEMENTS</span><div class="achievements">${stats.achievements.filter(a=>full||a.earned).slice(0,full?99:3).map(a=>`<div class="achievement ${a.earned?'earned':'locked'}"><span aria-hidden="true">${a.earned?'★':'◇'}</span><div><strong>${a.name}</strong><small>${a.description}${a.earned?' Unlocked.':' Not yet unlocked.'}</small></div></div>`).join('')||'<p class="muted">Launch a game to unlock Press start.</p>'}</div></article></div>${full?`<p class="muted">${stats.minutes} minutes recorded across completed play sessions · best daily streak ${daily.best}. Launch tracking starts with this upgrade; existing saved scores are included.</p>`:''}</section>`;
}
function card(game:GameDetails,available:Record<string,boolean>){
 const unavailable=legacy(game)&&!available[game.id];
 return `<a class="game-card card-${game.id}" href="#${game.route}" aria-label="Open ${safe(game.name)}"><div class="card-visual screenshot-visual"><span class="game-icon" aria-hidden="true">${game.icon}</span>${game.thumbnail?`<img data-preview src="${safe(assetUrl(game.thumbnail))}" alt="${safe(game.name)} gameplay preview" loading="lazy">`:''}<span class="preview-category">${[game.category,...(game.secondaryCategories??[])].filter(Boolean).join(' / ')||'Arcade'}</span><span class="preview-open" aria-hidden="true">↗</span></div><div class="card-copy"><div class="card-meta"><span class="pill ${game.status==='Prototype'?'prototype':''}">${unavailable?'Unavailable locally':game.status}</span><small>v${game.version}</small></div><h3>${safe(game.name)}</h3><p>${safe(game.description)}</p><small>${safe(game.controls.join(' · '))}</small><small class="device-advice" data-game-advice="${game.id}" hidden></small><span class="card-play">${unavailable?'VIEW REQUIREMENTS':'EXPLORE GAME'} <b>↗</b></span></div></a>`;
}
async function render(){
 const current=++revision;cleanup?.();cleanup=undefined;
 const dailyMode=location.hash==='#/daily',id=dailyMode?'guess':routeGame(location.hash),game=id?resolveRegistration(registry,id):undefined;
 app.innerHTML=`<header class="site-header"><a class="brand" href="#/">◒ <span>POKÉMON <b>ARCADE</b></span></a><nav aria-label="Arcade navigation"><a href="#/" ${location.hash==='#/'||!location.hash?'aria-current="page"':''}>Game library</a><a href="#/daily" ${dailyMode?'aria-current="page"':''}>Daily mystery</a><a href="#/trainer" ${location.hash==='#/trainer'?'aria-current="page"':''}>Trainer record</a><span class="local-dot">LOCAL PLAY</span></nav></header><main id="content"><p role="status">Opening the arcade…</p></main><footer>AN UNOFFICIAL FAN PROJECT <span>Made for the love of the game.</span><a href="#/about">Data & settings</a></footer>`;
 const content=app.querySelector<HTMLElement>('#content')!;
 let available:Record<string,boolean>={};try{const response=await fetch(import.meta.env.PROD?assetUrl('legacy/status.json'):'/api/legacy-status');if(response.ok)available=await response.json();}catch{/* Native games remain available. */}
 if(current!==revision)return;
 const settings=player.settings('arcade');document.documentElement.classList.toggle('reduce-motion',!!settings.reducedMotion);
 if(location.hash==='#/about'){
  content.innerHTML=`<a class="back" href="#/">← Back to arcade</a><h1>Behind the arcade.</h1><p>${catalogCounts.species} species · ${catalogCounts.forms} forms · offline character data and portraits.</p><p>Data: <a href="https://pokeapi.co/docs/v2">PokéAPI</a>. Pokémon characters and artwork belong to their respective owners. Asset sources and retained notices are in public/characters/ASSET-SOURCES.md and public/capsule/ASSET-SOURCES.md. Game previews are captured from the local games.</p><p>The shared catalog includes stats, types, measurements and species relationships. Move metadata, comprehensive learnsets, cosmetic forms and full evolution conditions remain incomplete. Games are packaged with the arcade for both desktop and hosted play.</p><p>Daily challenges change at midnight in America/Denver (Mountain Time). Each date has one locally saved attempt, separate from free play. Streaks track consecutive daily wins on this browser; there are no online rankings or accounts.</p><label class="setting"><input id="motion" type="checkbox" ${settings.reducedMotion?'checked':''}> Reduce decorative motion</label><p id="storage" role="status">${safe(player.warning)}</p>`;
  content.querySelector<HTMLInputElement>('#motion')!.onchange=e=>{player.setSettings('arcade',{...settings,reducedMotion:(e.target as HTMLInputElement).checked});document.documentElement.classList.toggle('reduce-motion',(e.target as HTMLInputElement).checked);content.querySelector('#storage')!.textContent=player.warning;};return;
 }
 if(location.hash==='#/trainer'){
  const profile=profiles.current();
  content.innerHTML='<a class="back" href="#/">← Back to arcade</a>'+`<section class="profile-panel"><span class="eyebrow">YOUR LOCAL TRAINER</span><h1>${safe(profile.displayName)}</h1><form id="profile-form"><label for="trainer-name">Trainer name</label><div class="profile-input"><input id="trainer-name" value="${safe(profile.displayName)}" maxlength="32" required autocomplete="nickname"><button class="primary">Save name</button></div><p id="profile-status" role="status">This profile and your saves stay on this browser. No account or cloud sync.</p></form></section>`+trainerMarkup(true);
  if(player.warning)content.querySelector('#profile-status')!.textContent=player.warning;
  content.querySelector<HTMLFormElement>('#profile-form')!.onsubmit=event=>{
   event.preventDefault();
   try{const renamed=profiles.rename(content.querySelector<HTMLInputElement>('#trainer-name')!.value);content.querySelector('.profile-panel h1')!.textContent=renamed.displayName;content.querySelector('#profile-status')!.textContent=player.warning||'Trainer name saved on this browser.';}
   catch(error){content.querySelector('#profile-status')!.textContent=(error as Error).message;}
  };
  return;
 }
 if(!id&&(!location.hash||location.hash==='#/'||location.hash==='#')){
  const today=dayKey(),daily=dailyStreak(player.scores('guess-daily'),today);
  const savedCandidates=games.some(g=>g.resume&&player.load(g.id,(value):value is object=>!!value&&typeof value==='object')!==null);
  const emptyContinue='<div class="empty-continue"><strong>Your next save starts here.</strong><p>Unfinished mysteries, active Capsule matches and saved Caravan crews appear here automatically.</p></div>';
  const recent=player.recent().map(id=>registry.get(id)).filter((g):g is GameDetails=>!!g);
  content.innerHTML=`<section id="game-library" class="gallery-first"><div class="section-heading"><div><span class="eyebrow">CHOOSE YOUR CHALLENGE</span><h1>Game gallery <span class="count" id="library-count">${games.length}</span></h1></div><label class="library-search">Search games<input id="search-games" type="search" placeholder="Find your next favorite…" value="${safe(search)}"></label></div><div class="library-filters"><div role="group" aria-label="Game category">${['All','Puzzle','Strategy','Action'].map(c=>`<button data-category="${c}" aria-pressed="${category===c}">${c}</button>`).join('')}</div><label>Controls <select id="control-filter">${['All','Keyboard','Touch','Mouse','Gamepad'].map(c=>`<option ${control===c?'selected':''}>${c}</option>`).join('')}</select></label></div><p class="sr-only" id="filter-status" role="status"></p><div class="game-grid" id="library-grid"></div></section><section class="continue-section"><div class="section-heading"><div><span class="eyebrow">RIGHT WHERE YOU LEFT OFF</span><h2>Continue playing</h2></div><span class="muted">Saved on this browser</span></div><div class="continue-grid" id="continue-games">${savedCandidates?'<p role="status">Checking your saved games…</p>':emptyContinue}</div>${recent.length?`<div class="recent-strip"><span>Recently opened</span>${recent.slice(0,4).map(g=>`<a href="#${g.route}">${safe(g.name)} ↗</a>`).join('')}</div>`:''}</section><section class="gallery-daily" aria-label="Daily mystery"><article class="daily-card"><div class="daily-top"><span class="eyebrow">A NEW MYSTERY EVERY DAY</span><span class="daily-symbol" aria-hidden="true">?</span></div><div><span class="pill">${daily.completed?'TODAY’S CHALLENGE COMPLETE':'TODAY’S CHALLENGE'}</span><h2>One Pokémon.<br>One daily shot.</h2><p>A shared mystery, your own deductions. Build a streak one discovery at a time.</p></div><div class="daily-footer"><div><strong>${daily.current} <small>day streak</small></strong><span>${today} · resets midnight MT</span></div><a class="button" href="#/daily">${daily.completed?'View result':'Play daily'} ↗</a></div></article></section>${trainerMarkup()}<p class="muted" role="status">${safe(player.warning)}</p>`;
  let galleryClosed=false;cleanup=()=>{galleryClosed=true;};
  if(savedCandidates){
   const refreshContinue=async()=>{
    try{
     const characters=await characterData.load();if(galleryClosed||current!==revision)return;
     const resume=games.flatMap(g=>{try{const entry=g.resume?.(player,characters);return entry?[{game:g,...entry}]:[];}catch{return [];}});
     content.querySelector('#continue-games')!.innerHTML=resume.length?resume.map(r=>`<a class="continue-card" href="#${r.game.route}"><span class="continue-icon" aria-hidden="true">${r.game.icon}</span><div><strong>${safe(r.game.name)}</strong><small>${safe(r.detail)}</small><b>${r.label} →</b></div></a>`).join(''):emptyContinue;
    }catch{
     if(galleryClosed||current!==revision)return;
     const panel=content.querySelector('#continue-games')!;panel.innerHTML='<p role="status">Saved games could not be checked. Your saves are still here.</p><button type="button">Try again</button>';
     panel.querySelector('button')!.onclick=()=>{panel.innerHTML='<p role="status">Checking your saved games…</p>';void refreshContinue();};
    }
   };void refreshContinue();
  }
  const update=()=>{const filtered=filterGames(games,search,category,control);content.querySelector('#library-grid')!.innerHTML=filtered.length?filtered.map(g=>card(g,available)).join(''):'<div class="empty-results"><h3>No games match those filters.</h3><p>Try another category, control type, or search term.</p><button id="clear-filters">Clear filters</button></div>';content.querySelector('#library-count')!.textContent=String(filtered.length);content.querySelector('#filter-status')!.textContent=`${filtered.length} games shown`;content.querySelectorAll<HTMLButtonElement>('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(category===b.dataset.category)));const clear=content.querySelector<HTMLButtonElement>('#clear-filters');if(clear)clear.onclick=()=>{category=control='All';search='';content.querySelector<HTMLInputElement>('#search-games')!.value='';content.querySelector<HTMLSelectElement>('#control-filter')!.value='All';update();};previews(content);updateDeviceHints();};
  content.querySelector<HTMLInputElement>('#search-games')!.oninput=e=>{search=(e.target as HTMLInputElement).value;update();};
  content.querySelector<HTMLSelectElement>('#control-filter')!.onchange=e=>{control=(e.target as HTMLSelectElement).value;update();};
  content.querySelectorAll<HTMLButtonElement>('[data-category]').forEach(b=>b.onclick=()=>{category=b.dataset.category!;update();});update();previews(content);updateDeviceHints();return;
 }
 if(!game){content.innerHTML='<h1>Uncharted territory.</h1><p>This game route does not exist.</p><a class="button primary" href="#/">Return to library</a>';return;}
 player.visit(game.id);
 const day=dayKey();
 content.innerHTML=`<div class="game-heading compact-heading"><div><span class="eyebrow">${dailyMode?'DAILY / '+day+' / MOUNTAIN TIME':game.status.toUpperCase()+' / V'+game.version}</span><h1>${dailyMode?'Daily Pokémon Mystery':safe(game.name)}</h1><p>${dailyMode?'One attempt per day. Your free-play mystery is saved separately.':safe(game.description)}</p></div></div><details class="instructions"><summary>How to play · ${safe(game.controls.join(' / '))}</summary><p>${safe(game.instructions)}</p></details><p class="device-advice launch-advice" role="note" data-game-advice="${game.id}" hidden></p><section class="play-shell" id="play-shell"><div class="play-toolbar"><a href="#/">← Arcade library</a><div><button data-focus aria-pressed="false">Focus view</button><button data-fullscreen>Fullscreen</button></div><span class="sr-only" role="status" data-play-status></span></div><section id="game-host" aria-label="${safe(game.name)}"></section></section>`;
 const shell=content.querySelector<HTMLElement>('#play-shell')!,controlsCleanup=mountPlayControls(shell);
 updateDeviceHints();
 let gameCleanup:void|(()=>void),cancelled=false,attempt=0;
 const gameHost=content.querySelector<HTMLElement>('#game-host')!;
 cleanup=()=>{cancelled=true;try{gameCleanup?.();}finally{controlsCleanup();}};
 const start=async()=>{
  const ticket=++attempt;gameHost.innerHTML='<p role="status">Opening your game…</p>';
  try{
   const [loaded,characters]=await Promise.all([loadRegisteredGame(game,gameLoaders[`./games/${game.id}/index.ts`]),characterData.load()]);
   if(cancelled||current!==revision||ticket!==attempt)return;
   services??=createPlatformServices(player,characters,device,registry,profiles);
   gameCleanup=launchGame(loaded,gameHost,{characters,player,legacyAvailable:available,reducedMotion:!!settings.reducedMotion,...(dailyMode?{challenge:{day}}:{}),...(id==='pokemon-war'?{initialBattleMode:'war' as const}:{})},services);
  }catch(error){
   if(cancelled||current!==revision||ticket!==attempt)return;console.error(error);
   gameHost.innerHTML='<div class="notice"><h2>Game could not start</h2><p>The game could not open. You can try again or return to the library. Your saved progress has not been reset.</p><button type="button" data-retry-load>Try again</button></div>';
   gameHost.querySelector<HTMLButtonElement>('[data-retry-load]')!.onclick=()=>{void start();};
  }
 };
 await start();
}
window.addEventListener('hashchange',()=>void render());
let calendarDay=dayKey();
const calendarTimer=setInterval(()=>{const today=dayKey();if(today!==calendarDay){calendarDay=today;if(!routeGame(location.hash))void render();}},30000);
window.addEventListener('pagehide',event=>{cleanup?.();if(!event.persisted){clearInterval(calendarTimer);offDevice();device.dispose();}});
window.addEventListener('pageshow',event=>{if(event.persisted)void render();});
void render();




