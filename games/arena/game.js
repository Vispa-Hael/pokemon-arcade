'use strict';

const combatInputCleanup=[];
const $=id=>document.getElementById(id),canvas=$('game');

let view,gameDisposed=false,renderSuspended=false,frameHandle=null,mobileIntegration;

try{view=new Arena3D.View(canvas);}catch(error){$('overlay').querySelector('h2').textContent='3D graphics could not start';$('overlay').querySelector('p').textContent='This game needs WebGL 2. Update your graphics driver and restart.';throw error;}

const {species,moves,typeChart}=Arena3D.battleCatalog;for(const [name,m]of Object.entries(moves)){m.name=name;if(!Number.isFinite(m.cooldown))m.cooldown=m.kind==='heal'?18:m.cost?6.5:m.kind==='melee'?1.8:1.1;}

const colors={Electric:'#ffe76f',Fire:'#ff9761',Water:'#8de5ff',Grass:'#bcf28d',Normal:'#f0eee1',Ghost:'#b78bff',Poison:'#de86ee',Psychic:'#ff8fd2',Fighting:'#ffad77',Steel:'#b7e5ef',Flying:'#c2e1ff',Dark:'#b6a0d5',Ice:'#a6efff',Rock:'#c8af86',Ground:'#dbb47c',Bug:'#c9eb8d',Dragon:'#b5a0fa'};

let impactStop=0,nextArmyImpact=0,entitySerial=0,multiMatch=null,activeSlots=1,opponentSource='trainer';
let customOpponents=['Eevee','Squirtle','Bulbasaur','Charmander','Alakazam','Snorlax'];
let armyGroupSerial=2,armyGroups=[{id:1,name:'Psyduck',side:0,count:100,role:'',strategy:'balanced'},{id:2,name:'Seviper',side:1,count:10,role:'',strategy:'balanced'}],armyDraft=[],armyPicked=null,armyDrag=null;
let selected='Pikachu',p,b,shots=[],waterTrails=[],sparks=[],zones=[],texts=[],running=false,paused=false,demo=false,time=0,bossCD=2.2,toastTime=0,last=0,phase=1,demoClock=0,shotId=0,inspectResume=false;

// Exhibition squads use the locally modeled roster, not historical game lineups.
const trainerCatalog=[
 {id:'brock',name:'Brock',title:'Pewter Gym Leader',badge:'Boulder',style:'Rock-solid pressure',team:['Golem','Rhydon','Aerodactyl']},
 {id:'misty',name:'Misty',title:'Cerulean Gym Leader',badge:'Cascade',style:'Water control',team:['Vaporeon','Lapras','Blastoise']},
 {id:'surge',name:'Lt. Surge',title:'Vermilion Gym Leader',badge:'Thunder',style:'Fast electric offense',team:['Pikachu','Electabuzz','Raichu']},
 {id:'erika',name:'Erika',title:'Celadon Gym Leader',badge:'Rainbow',style:'Grass sustain',team:['Bulbasaur','Venusaur']},
 {id:'koga',name:'Koga',title:'Fuchsia Gym Leader',badge:'Soul',style:'Poison and ambushes',team:['Gengar','Nidoqueen','Nidoking']},
 {id:'sabrina',name:'Sabrina',title:'Saffron Gym Leader',badge:'Marsh',style:'Psychic precision',team:['Alakazam','Gengar']},
 {id:'blaine',name:'Blaine',title:'Cinnabar Gym Leader',badge:'Volcano',style:'Relentless fire',team:['Ninetales','Rapidash','Arcanine']},
 {id:'giovanni',name:'Giovanni',title:'Viridian Gym Leader',badge:'Earth',style:'Heavy ground attacks',team:['Nidoqueen','Nidoking','Rhydon']},
 {id:'bug',name:'Bug Catcher',title:'Forest Trainer',style:'Fast close-range attacks',team:['Scyther','Pinsir']},
 {id:'hiker',name:'Hiker',title:'Mountain Trainer',style:'Bulky rock defenses',team:['Golem','Rhydon']},
 {id:'lass',name:'Lass',title:'Route Trainer',style:'Agile skirmishers',team:['Eevee','Ninetales']},
 {id:'swimmer',name:'Swimmer',title:'Coastal Trainer',style:'Water volleys',team:['Squirtle','Vaporeon','Gyarados']},
 {id:'blackbelt',name:'Black Belt',title:'Dojo Trainer',style:'Physical pressure',team:['Machamp','Pinsir','Snorlax']},
 {id:'ace',name:'Ace Trainer',title:'Elite Exhibition',style:'Mixed-type coverage',team:['Jolteon','Lapras','Dragonite']},
 {id:'rival',name:'Rival',title:'Starter Showdown',style:'Three fully evolved starters',team:['Venusaur','Charizard','Blastoise']}
];
const initialBattleMode=typeof URLSearchParams==='function'?new URLSearchParams(window.location?.search||'').get('mode'):null;
let arenaMode=initialBattleMode==='war'?'war':'teams',squad=['Pikachu','Charizard','Blastoise','Venusaur','Machamp','Gengar'],editMember=0,trainerId='brock',teamLoading=false,matchSerial=0;
const earnedBadges=new Set();
function chosenTrainer(){return trainerCatalog.find(t=>t.id===trainerId)||trainerCatalog[0];}
function teamInterface(){
 syncMultiSetup();armyInterface();
 $('battleMode').value=arenaMode;$('editMemberPanel').hidden=!['teams','raid'].includes(arenaMode);$('editPokemon').innerHTML=squad.map((n,i)=>`<option value="${i}">${i+1}. ${n}</option>`).join('');$('editPokemon').value=String(editMember);$('editPokemon').disabled=running||teamLoading;$('teamPanel').hidden=!['teams','raid'].includes(arenaMode);$('trainerPanel').hidden=arenaMode!=='teams'||opponentSource==='custom';$('bossPanel').hidden=arenaMode==='teams';
 for(let i=0;i<6;i++){$('teamSlot'+i).innerHTML=(i?'<option value="">Empty slot</option>':'')+Object.keys(species).filter(n=>!species[n].bossOnly).map(n=>`<option value="${n}">${n}</option>`).join('');$('teamSlot'+i).value=squad[i]||'';$('teamSlot'+i).disabled=running||teamLoading;}
 const trainer=chosenTrainer();$('trainer').value=trainer.id;$('trainer').disabled=running||teamLoading;$('battleMode').disabled=running||teamLoading;$('venue').disabled=running||teamLoading;
 $('trainerInfo').textContent=trainer.title+' - '+trainer.style;
 $('trainerTeam').textContent=trainer.team.join(' → ');
 $('badgeCase').textContent='Gym badges this session: '+(earnedBadges.size?Array.from(earnedBadges).join(' · '):'0 / 8');
 $('teamSummary').textContent=arenaMode==='boss'?selected:squad.join(' · ');
 $('opponentSummary').textContent=arenaMode==='teams'?trainer.name+': '+opponentParty().join(' · '):$('boss').value+' · boss';
 if(!multiMatch){if(arenaMode==='raid'){$('teamSummary').textContent=squad.join(' · ');$('opponentSummary').textContent=$('boss').value+' · raid boss';}else if(arenaMode==='teams'&&opponentSource==='custom'){$('teamSummary').textContent=squad.join(' · ');$('opponentSummary').textContent=customOpponents.join(' · ');}}
}
function changeTeamSlot(index,name){if(running||teamLoading)return;const previous=squad[index];const other=squad.indexOf(name);if(other>=0&&other!==index)squad[other]=previous||'';squad[index]=name;squad=squad.filter(Boolean);editMember=Math.min(index,squad.length-1);selected=squad[editMember];loadout();}
const arenaScale=Math.sqrt(3);

const bounds={x:550-492*arenaScale,y:377-255*arenaScale,w:984*arenaScale,h:510*arenaScale};

function effectiveness(type,types){return types.reduce((n,t)=>n*(typeChart[type]?.[t]??1),1);}

function entity(name,x,y,boss=false,side=boss?1:0){const s=species[name],st=s.stats;return{name,...s,uid:++entitySerial,side,kit:[...(savedKits[name]||s.kit||[...s.rapid,...s.charged])].slice(0,4),cast:null,pulses:[],castLock:0,dodgeCooldown:0,x,y,dx:1,dy:0,vx:0,vy:0,moveX:0,moveY:0,hp:(st[0]+75)*(boss&&arenaMode==='boss'?3:1),max:(st[0]+75)*(boss&&arenaMode==='boss'?3:1),stamina:100,staminaRest:0,healCD:2,cooldowns:[0,0,0,0],guard:0,guardMax:1,haste:0,root:0,burn:0,burnTick:1,marks:{},combo:0,comboUntil:0,stun:0,inv:0,slow:0,poison:0,poisonTick:1,attackSerial:0,...Arena3D.battleScale(s.heightM,arenaMode==='war'?'war':arenaMode==='raid'?'raid':'trainer'),boss,speed:(160+st[5]*1.25)*Arena3D.battleScale(s.heightM).agility,attackCount:0};}

function setup(){multiMatch=null;Object.assign(bounds,{x:550-492*arenaScale,y:377-255*arenaScale,w:984*arenaScale,h:510*arenaScale});view.setFieldSize?.(bounds.w,bounds.h);impactStop=nextArmyImpact=0;view.reset?.();p=entity(selected,310,390);b=entity($('boss').value,815,370,true);shots=[];sparks=[];zones=[];texts=[];time=0;castLock=0;playerCast=null;playerPulses=[];playerFields=[];waterTrails=[];dodgeCD=0;bossCD=2.2;phase=1;demoClock=0;$('pause').textContent='Ⅱ';hud();}

function roster(){

 $('roster').innerHTML='';

 for(const [name,s]of Object.entries(species).filter(([,s])=>!s.bossOnly)){const el=document.createElement('button');el.textContent=name;el.style.setProperty?.('--fighter',s.color);el.title=name+' · '+s.role;el.setAttribute('aria-label',name);el.setAttribute('aria-pressed',String(name===selected));el.className=name===selected?'active':'';el.onclick=()=>{if(running||teamLoading)return;if(['teams','raid'].includes(arenaMode))changeTeamSlot(editMember,name);else{selected=name;loadout();}};$('roster').append(el);}

}

let modelRequest=0;

function prepareBattleModels(){if(!view.prepare)return;const request=++modelRequest;const needed=[...new Set([selected,arenaMode==='teams'?squad[0]:selected,$('boss').value])];if(needed.every(n=>view.assets.has(n))){for(const id of ['start','demo','overlayStart'])$(id).disabled=false;return;}for(const id of ['start','demo','overlayStart'])$(id).disabled=true;showOverlay('Preparing your opponent…','Loading its local model and animation rig.');view.ready=view.prepare(needed).then(()=>{if(gameDisposed||request!==modelRequest)return;for(const id of ['start','demo','overlayStart'])$(id).disabled=false;showOverlay(arenaMode==='teams'?'Challenge '+chosenTrainer().name+'?':'Ready for '+$('boss').value+'?',arenaMode==='teams'?'Elimination match. The next teammate enters after a knockout.':species[$('boss').value].description);}).catch(error=>{if(!gameDisposed&&request===modelRequest)showOverlay('Model could not load',error.message);});}

const moveKeys=['1','2','3','4'];

const savedKits={};

let equipped=[],playerFields=[];
// Legacy duel-facing names resolve to the selected fighter; state belongs to each entity.
for(const [name,field] of Object.entries({castLock:'castLock',playerCast:'cast',playerPulses:'pulses',dodgeCD:'dodgeCooldown'}))Object.defineProperty(globalThis,name,{configurable:true,get:()=>p?.[field]??(name==='playerPulses'?[]:name==='playerCast'?null:0),set:value=>{if(p)p[field]=value;}});

function refreshFighter(){roster();const s=species[selected];equipped=[...(savedKits[selected]||s.kit)];$('fighterName').textContent=selected;$('type').textContent=s.type.join(' / ').toUpperCase();$('fighterStyle').textContent=s.role+' · '+s.description+' Ability: '+(s.ability||'none').replaceAll('-',' ');$('stats').innerHTML=s.stats.map((v,i)=>`<div>${['HP','ATTACK','DEFENSE','SP. ATK','SP. DEF','SPEED'][i]}<b>${v}</b></div>`).join('');

 for(let slot=0;slot<4;slot++){$('move'+slot).innerHTML=(s.movePool||s.kit).map(n=>`<option>${n}</option>`).join('');$('move'+slot).value=equipped[slot];}

}
function loadout(){multiMatch=null;if(view.inspection)closeModelView();matchSerial++;running=false;paused=false;demo=false;teamLoading=false;if(arenaMode==='teams')$('boss').value=opponentParty()[0];refreshFighter();teamInterface();
 setup();if(arenaMode==='war'){prepareArmyPreview(!armyDraft.length);return;}matchup();showOverlay('Choose the matchup. Watch it unfold.',species[selected].role+'<br>Control movement and four moves, or enable Auto battle.');$('state').textContent='READY WHEN YOU ARE';$('bossStyle').textContent=species[$('boss').value].description+' Patterns: '+species[$('boss').value].bossProfile.patterns.join(' · ');prepareBattleModels();}

function matchup(){

 const types=multiMatch?.war?b.type:species[$('boss').value].type;

 $('matchup').textContent=equipped.map((n,i)=>moveKeys[i]+': '+n+' '+(moves[n].kind==='heal'?'HEAL':effectiveness(moves[n].type,types)+'×')).join(' · ');

 for(let i=0;i<4;i++){const m=moveFor(p,equipped[i]);$('moveHint'+i).textContent=m.description+' · '+m.cooldown+'s cooldown';$('abilityName'+i).textContent=equipped[i];$('ability'+i).style.setProperty?.('--ability-color',colors[m.type]||'#eee');}

}

function rearrangeMove(slot,name){if(running){$('move'+slot).value=equipped[slot];return;}const previous=equipped[slot],other=equipped.indexOf(name);equipped[slot]=name;if(other>=0&&other!==slot){equipped[other]=previous;$('move'+other).value=previous;}savedKits[selected]=[...equipped];matchup();hud();}

function start(auto=true){if(gameDisposed||teamLoading)return;clearCombatInput();if(view.inspection)closeModelView();startMulti(auto);}


function showOverlay(title,desc){$('overlay').style.display='flex';$('overlay').querySelector('h2').textContent=title;$('overlay').querySelector('p').innerHTML=desc;$('overlayStart').textContent='Start manual battle';}

function notify(text){if(gameDisposed)return;$('toast').textContent=text;toastTime=3;}

function hud(){if(!p)return;if(multiMatch)syncMultiHud();if(document.documentElement)document.documentElement.dataset.arenaRunning=String(running);$('playerLabel').textContent=p.name.toUpperCase();$('bossLabel').innerHTML=b.name.toUpperCase()+' <b>'+(arenaMode==='teams'?(opponentSource==='custom'?'OPPONENT':chosenTrainer().name.toUpperCase()):'BOSS')+'</b>';$('playerHP').textContent=`${Math.ceil(p.hp)} / ${p.max} HP`;$('bossHP').textContent=`${Math.ceil(b.hp)} / ${b.max} HP`;$('playerBar').style.width=p.hp/p.max*100+'%';$('bossBar').style.width=b.hp/b.max*100+'%';$('guardBar').style.width=(p.dodgeMotion?.kind==='shell-skid'||Arena3D.dodges.pivotReady(p.dodgeMotion)?100:p.guard>0?p.guard/p.guardMax*100:0)+'%';

 $('staminaValue').textContent=Math.ceil(p.stamina)+' / 100';$('staminaBar').style.width=p.stamina+'%';$('autoBattle').textContent=arenaMode==='war'?(running?'Army simulation':'Start army simulation'):demo?'Take control':'Auto battle';$('autoBattle').disabled=arenaMode==='war'&&running;$('autoBattle').setAttribute('aria-pressed',String(demo));
 $('statusText').textContent=(p.dodgeMotion?.kind==='tidal-turn'?'TIDAL TURN · ':p.dodgeMotion?.kind==='claw-feint'?'CLAW FEINT · ':p.dodgeMotion?.kind==='pollen-hop'?'POLLEN HOP · ':p.dodgeMotion?.kind==='tail-pivot'?'TAIL PIVOT · ':p.dodgeMotion?.kind==='cliff-cut'?'CLIFF CUT · ':p.dodgeMotion?.kind==='frost-swoop'?'FROST SWOOP · ':p.dodgeMotion?.kind==='phase-shift'?'PHASE SHIFT · ':p.dodgeMotion?.kind==='sky-bank'?'SKY BANK · ':p.dodgeMotion?.kind==='serpent-turn'?'SERPENT TURN · ':p.dodgeMotion?.kind==='blade-feint'?'BLADE FEINT · ':p.dodgeMotion?.kind==='glacial-glide'?'GLACIAL GLIDE · ':p.dodgeMotion?.kind==='foxfire-feint'?'FOXFIRE FEINT · ':p.dodgeMotion?.kind==='pursuit-swerve'?'PURSUIT SWERVE · ':p.dodgeMotion?.kind==='root-retreat'?'ROOT RETREAT · ':p.dodgeMotion?.kind==='shell-pivot'?'SHELL PIVOT · ':p.dodgeMotion?.kind==='wing-vault'?'WING VAULT · ':p.dodgeMotion?.kind==='mind-slip'?'MIND SLIP · ':p.dodgeMotion?.kind==='belly-sway'?'BELLY SWAY · ':p.dodgeMotion?.kind==='weave'?'WEAVE · ':p.dodgeMotion?.kind==='shadow-step'?'SHADOW STEP · ':p.dodgeMotion?.kind==='double-bound'?'DOUBLE BOUND · ':p.dodgeMotion?.kind==='ember-step'?'EMBER STEP · ':p.dodgeMotion?.kind==='vine-vault'?'VINE VAULT · ':p.charge?'WATERFALL · ':playerCast?'CASTING '+playerCast.name+' · ':p.recovery>0?'RECOVERING '+p.recovery.toFixed(1)+'s · ':'')+'DODGE '+(dodgeCD>0?dodgeCD.toFixed(1)+'s':'READY')+(p.dodgeMotion?.kind==='shell-skid'?' · SHELL GUARD':Arena3D.dodges.pivotReady(p.dodgeMotion)?' · SHELL ARC':p.guard>0?' · GUARDED':'')+(p.foxfireReady>0?' · FOXFIRE READY':'')+(p.haste>0?' · HASTE':'')+(p.slow>0?' · SLOWED':'')+(p.root>0?' · ROOTED':'')+(p.poison>0?' · POISONED':'')+(p.disabledUntil>time?' · DISABLED':'')+(p.burn>0?' · BURNING':'')+(p.combo>0&&p.comboUntil>=time?' · COMBO '+p.combo:'')+((p.counterOpenings?.get(b.uid)||0)>time?' · COUNTER OPENING':'')+(p.name==='Charmeleon'&&b.marks.heat?.expires>=time?' · HEAT '+b.marks.heat.stacks+'/3':'')+(p.name==='Psyduck'&&psyduckDaze(p,b)>0?' · DAZE '+psyduckDaze(p,b)+'/2':'')+(p.name==='Scyther'&&scytherCuts(p,b)>0?' · CUTS '+scytherCuts(p,b)+'/3':'')+(b.name==='Scyther'&&scytherCuts(b,p)>0?' · BLADE MARK '+scytherCuts(b,p)+'/3':'');

 if(Arena3D.dodges.shoulderBraced(p.dodgeMotion))$('statusText').textContent='SHOULDER BRACE · 30% damage reduction';
 if(p.attackWeakenUntil>time)$('statusText').textContent+=' · WEAKENED';
 if(b.attackWeakenUntil>time)$('statusText').textContent+=' · TARGET WEAKENED';
 if(p.dodgeMotion?.kind==='shell-shunt'&&p.dodgeMotion.elapsed>=.1&&p.dodgeMotion.elapsed<.42)$('statusText').textContent+=' · SHELL TUCK';
 $('phase').textContent=(multiMatch&&!multiMatch.raid?'STYLE':'PHASE '+phase)+' · '+(b.dash?'DASHING':b.charge?'WATERFALL':b.moveState||b.role.toUpperCase())+(b.raidBoss&&b.inv>0?' · PROTECTED '+b.inv.toFixed(1)+'s':'')+(b.slow>0?' · SLOWED':'')+(b.poison>0?' · POISONED':'')+(b.burn>0?' · BURNING':'')+(b.root>0?' · ROOTED':'')+Object.entries(b.marks).filter(([,m])=>m.expires>=time).map(([name,m])=>' · '+name.toUpperCase()+' '+m.stacks).join('');

 for(let i=0;i<4;i++){const m=moveFor(p,equipped[i]),cd=p.cooldowns[i]||0,casting=playerCast?.slot===i;$('abilityState'+i).textContent=casting?'CASTING':p.charge?'CHARGING':p.recovery>0?'RECOVERING':cd>0?cd.toFixed(1)+'s':!running?'READY':p.stun>0?'STAGGERED':'READY';$('ability'+i).style.setProperty?.('--cooldown',Math.max(0,Math.min(100,cd/m.cooldown*100))+'%');$('ability'+i).setAttribute('aria-label',moveKeys[i]+': '+equipped[i]+(cd>0?', cooldown '+cd.toFixed(1)+' seconds':', ready'));$('ability'+i).setAttribute('role',demo?'status':'button');$('ability'+i).setAttribute('tabindex',demo?'-1':'0');$('move'+i).disabled=running;}
 if(multiMatch?.war){const armies=[0,1].map(side=>multiMatch.units.filter(u=>u.side===side));$('teamSummary').textContent='Blue · '+armies[0].filter(u=>u.hp>0).length+' Pokémon';$('opponentSummary').textContent='Red · '+armies[1].filter(u=>u.hp>0).length+' Pokémon';if(demo){for(const [side,label,hp,bar] of [[0,'playerLabel','playerHP','playerBar'],[1,'bossLabel','bossHP','bossBar']]){const total=armies[side].reduce((n,u)=>n+Math.max(0,u.hp),0),max=armies[side].reduce((n,u)=>n+u.max,0);$(label).textContent=(side?'RED ARMY':'BLUE ARMY')+' · '+armies[side].filter(u=>u.hp>0).length;$(hp).textContent=Math.ceil(total)+' / '+max+' HP';$(bar).style.width=(max?total/max*100:0)+'%';}$('phase').textContent=multiMatch.rules==='theatre'?'CONTROL '+Math.floor(multiMatch.scores[0])+' / '+Math.floor(multiMatch.scores[1])+' · first to 100':'WAR · '+multiMatch.rules;}}
 document.querySelector('.ability-bar').hidden=!!multiMatch?.war&&demo;document.querySelector('.manual-controls').hidden=!!multiMatch?.war&&demo;$('controlPanel').hidden=!multiMatch||(!!multiMatch.war&&(demo||!running));

}

// Keyboard movement offers eight directions; assist only within the facing cone.

function playerAim(m,actor=p,enemy=opponentFor(actor)){

 const assist=actor.ability==='compound-eyes'?Math.PI/4:['keen-eye','illuminate'].includes(actor.ability)?Math.PI/5:Math.PI/6;
 const facing=Math.atan2(actor.dy,actor.dx),distance=Math.hypot(enemy.x-actor.x,enemy.y-actor.y);

 if(m.kind==='melee'||m.kind==='radial'||m.kind==='heal'||!m.speed||distance>Math.min(850,m.speed*(m.life||1.25)))return {dx:actor.dx,dy:actor.dy};

 const direct=Math.atan2(enemy.y-actor.y,enemy.x-actor.x),difference=Math.atan2(Math.sin(direct-facing),Math.cos(direct-facing));

 if(Math.abs(difference)>assist)return {dx:actor.dx,dy:actor.dy};

 const travel=Math.min(.65,distance/m.speed),mobile=!(enemy.stun>0||enemy.root>0),leadX=mobile?(enemy.moveX||0)*travel:0,leadY=mobile?(enemy.moveY||0)*travel:0;

 const predicted=Math.atan2(enemy.y+leadY-actor.y,enemy.x+leadX-actor.x),delta=Math.atan2(Math.sin(predicted-facing),Math.cos(predicted-facing));

 const angle=facing+Math.max(-assist,Math.min(assist,delta));

 return {dx:Math.cos(angle),dy:Math.sin(angle)};

}

function moveFor(actor,name){return {...moves[name],...Arena3D.signatures.signatureMove(actor.name,name)};}
function castAbility(slot,actor=p,enemy=opponentFor(actor)){

 if(!running||paused||view.inspection||actor.hp<=0||!enemy||actor.stun>0||slot<0||slot>3||actor.cooldowns[slot]>0||actor.castLock>0||actor.cast||actor.charge||actor.dodgeMotion||actor.recovery>0)return false;

 const name=(actor===p?equipped:actor.kit)[slot],m=moveFor(actor,name),aim=playerAim(m,actor,enemy),heavy=m.heavyProtection!==false&&(m.power>=75||!!m.windup);if(!spendStamina(m.staminaCost??(m.kind==='heal'?18:heavy?24:m.dash?16:9),actor))return false;actor.cooldowns[slot]=m.cooldown;actor.lastMoveSlot=slot;actor.castLock=.1;if(actor.name==='Wartortle'&&name==='Aqua Tail')actor.aquaCommitUntil=time+.4;if(actor.name==='Charmeleon'&&name==='Metal Claw')actor.heatClawUntil=time+.35;if(actor.name==='Raichu'&&name==='Iron Tail')actor.tailCommitUntil=time+.4;if(actor.name==='Scyther'&&name==='X-Scissor')actor.crossPose=.5;if(actor.name==='Arcanine'&&name==='Crunch')actor.biteCommitUntil=time+.5;if(actor.name==='Charmander'&&name==='Scratch')actor.clawCommitUntil=time+.22;if(heavy)actor.inv=Math.max(actor.inv,.5);

 if(actor.name==='Beedrill'&&['Poison Jab','X-Scissor'].includes(name))actor.stingerCommitUntil=time+(m.windup||0)+.35;
 if(actor.name==='Pidgeot'&&['Wing Attack','Double-Edge'].includes(name))actor.galeCommitUntil=time+(m.windup||0)+.35;
 if(actor.name==='Fearow'&&['Aerial Ace','Drill Peck'].includes(name))actor.beakCommitUntil=time+(m.windup||0)+.35;
 if(actor.name==='Nidoqueen'&&name==='Poison Jab')actor.queenCommitUntil=time+(m.windup||0)+.35;
 if(actor.name==='Nidoking'&&['Horn Attack','Poison Jab','Megahorn'].includes(name))actor.kingCommitUntil=time+(m.windup||0)+.35;
 if(actor.name==='Machop'&&m.kind==='melee')actor.chopCommitUntil=time+(m.windup||0)+.35;
 if(actor.name==='Machoke'&&m.kind==='melee')actor.gripCommitUntil=time+(m.windup||0)+.4;
 if(actor.name==='Haunter'&&name==='Shadow Punch')actor.specterCommitUntil=time+(m.windup||0)+.4;
 if(actor.name==='Onix'&&name==='Double-Edge')actor.coilCommitUntil=time+(m.windup||0)+.4;
 if((actor.name==='Rhyhorn'&&name==='Horn Attack')||(actor.name==='Rhydon'&&['Horn Attack','Megahorn'].includes(name)))actor.hornCommitUntil=time+(m.windup||0)+.4;
 if(actor.name==='Electabuzz'&&name==='Brick Break')actor.sparkCommitUntil=time+(m.windup||0)+.4;
 if(actor.name==='Pinsir'&&m.kind==='melee')actor.pincerCommitUntil=time+(m.windup||0)+.4;
 if(actor.name==='Geodude'&&m.kind==='melee')actor.pebbleCommitUntil=time+(m.windup||0)+.4;
 if(actor.name==='Rapidash'&&m.kind==='melee')actor.hoofCommitUntil=time+(m.windup||0)+.4;
 if(m.windup){if(m.stationaryWindup)actor.vx=actor.vy=0;actor.cast={name,slot,move:m,t:m.windup,total:m.windup,dx:aim.dx,dy:aim.dy};actor.attackSerial++;actor.attackMove=name;actor.attackCharged=!!heavy;if(m.signature==='waterfall')zones.push({kind:'volley',owner:actor,type:'Water',x:actor.x,y:actor.y,a:Math.atan2(aim.dy,aim.dx),lane:true,width:actor.r*2,length:m.reach,t:m.windup,total:m.windup,delay:0,follow:true,warningOnly:true});}

 else releaseAbility(name,slot,m,aim.dx,aim.dy,actor);

 return true;

}

function releaseAbility(name,slot,m,dx,dy,actor=p){

 if(m.signature==='waterfall'){beginWaterfall(actor,m,dx,dy);return;}
 const oldDx=actor.dx,oldDy=actor.dy;actor.dx=dx;actor.dy=dy;emitMove(actor,m,m.heavyProtection!==false&&(slot>=2||m.power>=75||!!m.windup));actor.dx=oldDx;actor.dy=oldDy;if(m.signature==='hyper-beam'){actor.recovery=m.recovery;actor.lastSignature=m.signature;}

 if(m.recovery&&m.kind!=='heal')actor.recovery=Math.max(actor.recovery||0,m.recovery);
 if(m.pulses)for(let i=1;i<m.pulses;i++)actor.pulses.push({name,slot,m,dx,dy,t:i*m.pulseInterval});

}

function updatePlayerAbilities(dt,actor=p){

 actor.castLock=Math.max(0,actor.castLock-dt);actor.cooldowns=actor.cooldowns.map(c=>Math.max(0,c-dt));

 if(actor.cast){if(actor.stun>.08){actor.cooldowns[actor.cast.slot]=Math.min(actor.cooldowns[actor.cast.slot],Math.max(1.5,actor.cast.move.cooldown*.35));notify(actor.cast.name+' interrupted!');zones=zones.filter(z=>!z.warningOnly||z.owner!==actor);actor.cast=null;}else{actor.cast.t-=dt;if(actor.cast.t<=0){const cast=actor.cast;actor.cast=null;releaseAbility(cast.name,cast.slot,cast.move,cast.dx,cast.dy,actor);}}}

 for(const pulse of actor.pulses){pulse.t-=dt;if(pulse.t<=0&&actor.stun<=0){const dx=actor.dx,dy=actor.dy;actor.dx=pulse.dx;actor.dy=pulse.dy;emitMove(actor,pulse.m,true);actor.dx=dx;actor.dy=dy;}}

 actor.pulses=actor.pulses.filter(pulse=>pulse.t>0);

}

function addPlayerField(shot){if((!multiMatch&&shot.owner!==p)||!shot.m.field||shot.fieldSpawned)return;shot.fieldSpawned=true;const f=shot.m.field;playerFields.push({x:shot.x,y:shot.y,r:f.r,remaining:f.duration,total:f.duration,tick:.4,m:{...f,field:undefined,kind:undefined},owner:shot.owner});burst(shot.x,shot.y,colors[f.type]||'#fff',18);}

function scytherCuts(actor,target){const mark=actor.bladeMarks?.get(target.uid);return mark&&mark.expires>=time?mark.stacks:0;}
function machopRhythm(actor,target){const mark=actor.chopMarks?.get(target.uid);return mark&&mark.expires>=time?mark.stacks:0;}
function machokeGrip(actor,target){return (actor.gripOpenings?.get(target.uid)||0)>time;}
function psyduckDaze(actor,target){const mark=target?.dazeMarks?.get(actor.uid);return mark&&mark.expires>=time?mark.stacks:0;}
function applyDisable(owner,target,m){
 if(target.inv>0||(target.disableResistUntil||0)>time||target.raidBoss&&(target.interruptCD||0)>0||Math.hypot(target.x-owner.x,target.y-owner.y)>(m.reach||500)+target.r||m.dazeDisable&&multiMatch?.war&&!Arena3D.theatre.clearPath(owner,target,multiMatch.field.covers))return false;
 const empowered=m.dazeDisable&&psyduckDaze(owner,target)>=2,lock=m.disable+(empowered?1.2:0),slot=target.cast?.slot??target.lastMoveSlot??0;
 target.cooldowns[slot]=Math.max(target.cooldowns[slot],lock);target.disabledUntil=Math.max(target.disabledUntil||0,time+lock);target.disableResistUntil=time+(target.raidBoss?7:empowered?4.5:3.5);if(target.raidBoss)bossCD=Math.max(bossCD,lock);
 if(empowered){
  if(owner.raidBoss&&owner.name==='Psyduck')owner.psychicFollowup=target.uid;if(target.raidBoss)target.interruptCD=Math.max(target.interruptCD||0,7);
  target.dazeMarks.delete(owner.uid);target.slow=Math.max(target.slow,1.6);if(target.ability!=='inner-focus')target.stun=Math.max(target.stun,.25);target.recovery=Math.max(target.recovery||0,.55);target.cast=null;target.pulses=[];target.castLock=Math.max(target.castLock,.25);
  if(target.charge)endWaterfall(target);target.dash=null;target.windup=0;zones=zones.filter(z=>z.owner!==target||z.event==='mine');
 }
 if(!multiMatch?.war||texts.length<8)texts.push({x:target.x,y:target.y-38,text:empowered?'DISABLED · OPENING':'DISABLED',c:colors.Psychic,life:1});return true;
}

function pollenAffects(target){return target.inv<=0&&!target.type.some(t=>['Grass','Poison','Steel'].includes(t))&&target.ability!=='immunity'&&Arena3D.dodges.dodgeLift(target.dodgeMotion,target.height)<=8;}
function applyPollen(target,duration){if(!pollenAffects(target))return false;const fresh=target.poison<=0;target.poison=Math.max(target.poison,duration);if(fresh)target.poisonTick=1;return true;}
function leavePollenCloud(actor){
 playerFields=playerFields.filter(f=>f.source!=='pollen-hop'||f.owner!==actor);const clouds=playerFields.filter(f=>f.source==='pollen-hop');if(clouds.length>=64)playerFields.splice(playerFields.indexOf(clouds[0]),1);
 playerFields.push({source:'pollen-hop',requiresSight:true,x:actor.x,y:actor.y,r:55,remaining:2.2,total:2.2,tick:.1,caught:new Set(),m:{type:'Poison'},owner:actor});
}

function updatePlayerFields(dt){
 for(const f of playerFields){f.remaining-=dt;f.tick-=dt;if(f.tick>0||f.remaining<=0)continue;
  const roots=f.source==='root-retreat',frost=f.source==='glacial-glide',pollen=f.source==='pollen-hop';f.tick=roots||frost||pollen?.1:.65;
  for(const target of enemiesOf(f.owner)){
   if(Math.hypot(target.x-f.x,target.y-f.y)>f.r+target.r||f.requiresSight&&multiMatch.war&&!Arena3D.theatre.clearPath(f,target,multiMatch.field.covers))continue;
   if(pollen){if(!f.caught.has(target.uid)&&applyPollen(target,2.4)){f.caught.add(target.uid);burst(target.x,target.y,colors.Poison,4);}continue;}
   if(frost){if(target.inv>0||target.type.includes('Ice')||f.caught.has(target.uid)||Arena3D.dodges.dodgeLift(target.dodgeMotion,target.height)>8)continue;target.slow=Math.max(target.slow,1.6);f.caught.add(target.uid);burst(target.x,target.y,colors.Ice,4);continue;}
   if(roots){
    if(target.inv>0||f.caught.has(target.uid)||Arena3D.dodges.dodgeLift(target.dodgeMotion,target.height)>8)continue;
    target.root=Math.max(target.root,.35);target.slow=Math.max(target.slow,1.6);f.caught.add(target.uid);burst(target.x,target.y,colors.Grass,6);continue;
   }
   const a=Math.atan2(target.y-f.y,target.x-f.x);hit(target,{owner:f.owner,m:f.m,charged:false,damageScale:1,fieldTick:true,dx:Math.cos(a),dy:Math.sin(a)});
  }
 }
 playerFields=playerFields.filter(f=>f.remaining>0);
}

function emitMove(owner,m,charged){
 if(!owner.raidBoss)owner.staminaRest=Math.max(owner.staminaRest,.6);

 if(owner.name==='Ninetales'&&m.name==='Hex'){owner.spiritPose=.4;if(owner.foxfireReady>0){owner.foxfireReady=0;m={...m,power:m.power*1.25,homing:3.2,slow:1.6};texts.push({x:owner.x,y:owner.y-50,text:'FOXFIRE HEX',c:colors.Ghost,life:.8});}}
 if(owner.name==='Scyther'){if(m.name==='Fury Cutter'){owner.cutArm=-(owner.cutArm||1);owner.cutPose=.28;}if(m.name==='X-Scissor')owner.crossPose=.45;}
 owner.attackSerial++;owner.attackCharged=charged;owner.attackMove=m.name;
 if(owner.name==='Psyduck'&&['Confusion','Disable'].includes(m.name))owner.psychicPose=.45;
 if(owner.name==='Seviper'){if(m.name==='Poison Tail')owner.tailSwing=.32;if(m.name==='Coil')owner.coilPose=.7;}

 if(m.cleanse){owner.poison=0;owner.burn=0;owner.slow=0;owner.root=0;owner.attackWeakenUntil=0;}

 if(m.guard){owner.guard=m.guard;owner.guardMax=m.guard;}

 if(m.haste)owner.haste=m.haste;

 if(m.blink){burst(owner.x,owner.y,colors[m.type]||'#fff',16);if(owner.name==='Gengar'){const foe=opponentFor(owner),d=foe?Math.hypot(foe.x-owner.x,foe.y-owner.y):0,forward=foe&&d?((foe.x-owner.x)*owner.dx+(foe.y-owner.y)*owner.dy)/d:0,range=forward>.5?Math.min(m.blink,Math.max(0,d-owner.r-foe.r-12)):m.blink,landing=shadowLanding(owner,range);owner.x=landing.x;owner.y=landing.y;}else{owner.x=Math.max(bounds.x+owner.r,Math.min(bounds.x+bounds.w-owner.r,owner.x+owner.dx*m.blink));owner.y=Math.max(bounds.y+owner.r,Math.min(bounds.y+bounds.h-owner.r,owner.y+owner.dy*m.blink));}burst(owner.x,owner.y,colors[m.type]||'#fff',16);}

 if(m.evade)owner.inv=Math.max(owner.inv,m.evade);

 if(m.backstep){owner.vx-=owner.dx*m.backstep;owner.vy-=owner.dy*m.backstep;}

 const target=opponentFor(owner);
 if(m.buff)owner.attackBuffUntil=time+m.buff;
 if(m.kind==='utility'){
  if(target&&Math.hypot(target.x-owner.x,target.y-owner.y)<=(m.reach||500)+target.r){
   if(m.disable)applyDisable(owner,target,m);
   if(m.targetPoison){if(m.powder){if(!multiMatch.war||Arena3D.theatre.clearPath(owner,target,multiMatch.field.covers))applyPollen(target,m.targetPoison);}else if(!target.type.includes('Poison')&&!target.type.includes('Steel')&&target.ability!=='immunity'){target.poison=m.targetPoison;target.poisonTick=1;}}
  }
  burst(owner.x,owner.y,colors[m.visualType||m.type]||'#fff',18);return;
 }

 if(m.kind==='heal'){

  const restored=Math.min(owner.max-owner.hp,owner.max*m.heal);owner.hp+=restored;owner.stun=Math.max(owner.stun,m.recovery||.25);texts.push({x:owner.x,y:owner.y-38,text:'+'+Math.round(restored)+' HP',c:'#b9ffb5',life:1});burst(owner.x,owner.y,'#aaf0aa',24);return;

 }

 if(m.dash){owner.vx+=owner.dx*m.dash;owner.vy+=owner.dy*m.dash;if(owner.name==='Golem')owner.rollTime=.45;}

 const count=m.count||1;

 for(let i=0;i<count;i++){

  const angle=Math.atan2(owner.dy,owner.dx)+(m.radialBurst?i*Math.PI*2/count:m.spread?(i-(count-1)/2)*m.spread:0);

  const melee=m.kind==='melee'||m.kind==='radial';

  const aerialLob=!!m.aerialLob,origin=Arena3D.signatures.signatureOrigin(owner,m),muzzle=multiMatch?.war?Math.max(12,owner.r+5):30,z=origin?.z??(multiMatch?.war||aerialLob?owner.height*.55:undefined),sx=origin?.x??owner.x+owner.dx*muzzle,sy=origin?.y??owner.y+owner.dy*muzzle;
  const aim=(multiMatch?.war||origin||aerialLob)&&target?(multiMatch?.war&&target.height>owner.height*2?Arena3D.sizeCombat.weakPoint({...target,z:(target.z||0)+Arena3D.dodges.dodgeLift(target.dodgeMotion,target.height),heading:Math.atan2(target.dx,target.dy)}):{x:target.x,y:target.y,z:(target.z||0)+Arena3D.dodges.dodgeLift(target.dodgeMotion,target.height)+target.height*.55}):null;
  const horizontal=aim?Math.max(1,Math.hypot(aim.x-sx,aim.y-sy)):1,vz=aim?(aim.z-z)/horizontal*(m.speed||500):0;
  shots.push({id:++shotId,z,vz,launchZ:z,arcTime:horizontal/(m.speed||500),lobHeight:multiMatch?.war&&m.visual==='lob'||aerialLob?100:0,x:melee?owner.x:sx,y:melee?owner.y:sy,dx:Math.cos(angle),dy:Math.sin(angle),speed:melee?0:m.speed||500,r:m.size||(charged?14:7),life:melee?.17:(m.life||(charged?1.8:1.25)),maxLife:m.life||(charged?1.8:1.25),m,owner,charged,delay:(m.interval||0)*i,age:0,damageScale:(m.perProjectile?1:1/count)/(m.pulses||1),hits:new Set(),target});

 }

 burst(owner.x+owner.dx*30,owner.y+owner.dy*30,colors[m.type]||'#fff',7);

}

function spendStamina(cost,actor=p){if(actor.stamina<cost)return false;actor.stamina-=cost;actor.staminaRest=.6;return true;}
function shadowLanding(actor,range,dx=actor.dx,dy=actor.dy){return Arena3D.shadows.findShadowLanding(actor,range,{x:dx,y:dy},bounds,multiMatch?.war?multiMatch.field.covers:[],liveFighters());}
function leaveEmberPatch(actor){
 playerFields=playerFields.filter(f=>f.source!=='ember-step'||f.owner!==actor);
 const existing=playerFields.filter(f=>f.source==='ember-step');if(existing.length>=64)playerFields.splice(playerFields.indexOf(existing[0]),1);
 playerFields.push({source:'ember-step',requiresSight:true,x:actor.x,y:actor.y,r:32,remaining:1.25,total:1.25,tick:.35,m:{type:'Fire',power:10,burn:1},owner:actor});
}
function leaveFrostWake(actor,motion){
 const patches=playerFields.filter(f=>f.source==='glacial-glide');if(patches.length>=96)playerFields.splice(playerFields.indexOf(patches[0]),1);
 playerFields.push({source:'glacial-glide',requiresSight:true,x:actor.x,y:actor.y,r:32,remaining:1.8,total:1.8,tick:.12,caught:motion.catches,m:{type:'Ice'},owner:actor});
}
function dodge(actor=p){
 const profile=Arena3D.dodges.dodgeProfile(actor.name);
 if(!running||paused||view.inspection||actor.dodgeCooldown>0||actor.hp<=0||actor.stun>0||actor.root>0||actor.cast||actor.charge||actor.dodgeMotion||actor.recovery>0||!spendStamina(profile?.cost??28,actor))return false;
 actor.inv=profile?.immunity??.3;actor.dodgeCooldown=profile?.cooldown??.65;
 actor.dodgeMotion=Arena3D.dodges.beginSpeciesDodge(actor.name,actor.dx,actor.dy);
 if(actor.dodgeMotion?.kind==='ripple-dive'){
  waterTrails=waterTrails.filter(f=>f.source!=='ripple-dive'||f.owner!==actor);
  waterTrails.push({source:'ripple-dive',x:actor.x,y:actor.y,r:55,life:3.5,remaining:3.5,total:3.5,m:{type:'Water'},owner:actor});
  if(waterTrails.length>96)waterTrails.shift();actor.vx=actor.vy=0;
 }
 if(actor.dodgeMotion?.kind==='pollen-hop')leavePollenCloud(actor);
 if(actor.dodgeMotion?.kind==='glacial-glide'){actor.vx=actor.vy=0;playerFields=playerFields.filter(f=>f.source!=='glacial-glide'||f.owner!==actor);actor.dodgeMotion.catches=new Set();actor.dodgeMotion.trail=.14;leaveFrostWake(actor,actor.dodgeMotion);}
 if(actor.dodgeMotion?.kind==='root-retreat'){
  actor.vx=actor.vy=0;playerFields=playerFields.filter(f=>f.source!=='root-retreat'||f.owner!==actor);
  playerFields.push({source:'root-retreat',requiresSight:true,x:actor.x,y:actor.y,r:62,remaining:2.4,total:2.4,tick:.15,caught:new Set(),m:{type:'Grass'},owner:actor});
 }
 if(actor.dodgeMotion?.kind==='shell-pivot'){const enemy=opponentFor(actor),dx=enemy?enemy.x-actor.x:actor.dx,dy=enemy?enemy.y-actor.y:actor.dy,length=Math.hypot(dx,dy)||1;actor.dodgeMotion.guardDx=dx/length;actor.dodgeMotion.guardDy=dy/length;actor.vx=actor.vy=0;}
 if(actor.dodgeMotion&&Number.isFinite(Arena3D.dodges.dodgeBlinkTime(actor.dodgeMotion))){const motion=actor.dodgeMotion;motion.origin={x:actor.x,y:actor.y};motion.anchor=shadowLanding(actor,motion.distance,motion.dx,motion.dy);const dx=motion.anchor.x-actor.x,dy=motion.anchor.y-actor.y;motion.distance=Math.hypot(dx,dy);if(motion.distance>0){motion.dx=dx/motion.distance;motion.dy=dy/motion.distance;}actor.vx=actor.vy=0;}
 if(['mind-slip','wing-vault','sky-bank','frost-swoop','cliff-cut'].includes(actor.dodgeMotion?.kind))actor.vx=actor.vy=0;
 if(actor.dodgeMotion?.kind==='ember-step')leaveEmberPatch(actor);
 if(actor.dodgeMotion?.kind==='vine-vault'){
  const motion=actor.dodgeMotion,to={x:Math.max(bounds.x+actor.r,Math.min(bounds.x+bounds.w-actor.r,actor.x+motion.dx*motion.distance)),y:Math.max(bounds.y+actor.r,Math.min(bounds.y+bounds.h-actor.r,actor.y+motion.dy*motion.distance))};let travel=1;
  if(multiMatch.war)for(const cover of multiMatch.field.covers){const t=Arena3D.theatre.coverIntersection(actor,to,cover,actor.r);if(t!==null)travel=Math.min(travel,Math.max(0,t-.001));}
  motion.anchor={x:actor.x+(to.x-actor.x)*travel,y:actor.y+(to.y-actor.y)*travel};const dx=motion.anchor.x-actor.x,dy=motion.anchor.y-actor.y;motion.distance=Math.hypot(dx,dy);if(motion.distance>0){motion.dx=dx/motion.distance;motion.dy=dy/motion.distance;}motion.catches=new Set();motion.tetherClear=true;
 }
 if(actor.dodgeMotion){actor.moveX=actor.moveY=0;}else{actor.vx=actor.dx*740;actor.vy=actor.dy*740;}
 if(actor.name==='Golem')actor.rollTime=.3;burst(actor.x,actor.y,actor.name==='Pikachu'?colors.Electric:['Charmander','Charizard'].includes(actor.name)?colors.Fire:actor.name==='Blastoise'?colors.Water:actor.name==='Venusaur'?colors.Grass:actor.name==='Gengar'?colors.Ghost:['Mewtwo','Alakazam'].includes(actor.name)?colors.Psychic:actor.name==='Machamp'?colors.Fighting:'#efffbc',['Gengar','Machamp','Alakazam','Charizard','Blastoise','Venusaur'].includes(actor.name)?6:12);return true;
}

function burst(x,y,c,n){if(multiMatch?.war){n=Math.min(n,4);if(sparks.length>320)return;}else view.impact?.(x,y,c,n);for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=30+Math.random()*130;sparks.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,c,life:.25+Math.random()*.35});}}

function hit(target,shot){

 if(target.hp<=0)return 0;
 if(target.inv>0){
  if(target.name==='Ninetales'&&target.dodgeMotion?.kind==='foxfire-feint'&&Arena3D.dodges.dodgeProtection(target.dodgeMotion)>0&&!shot.fieldTick&&!shot.areaHit&&!['melee','radial'].includes(shot.m.kind)&&shot.owner.side!==target.side&&shot.owner.hp>0&&shot.m.power>0&&effectiveness(shot.m.type,target.type)>0&&!(shot.m.type==='Fire'&&target.ability==='flash-fire'))target.foxfireReady=1.8;
  if(target.name==='Machamp'&&target.dodgeMotion?.kind==='weave'&&Arena3D.dodges.dodgeProtection(target.dodgeMotion)>0&&!shot.fieldTick&&shot.owner.side!==target.side&&shot.owner.hp>0&&shot.m.power>0&&effectiveness(shot.m.type,target.type)>0){target.counterOpenings??=new Map();for(const [uid,expiry]of target.counterOpenings)if(expiry<=time)target.counterOpenings.delete(uid);target.counterOpenings.set(shot.owner.uid,time+.75);}
  return 0;
 }

 if(target.name==='Alakazam'&&Arena3D.dodges.mindSlipWard(target.dodgeMotion)&&shot.hits instanceof Set&&!shot.fieldTick&&!['melee','radial'].includes(shot.m.kind)&&shot.owner.side!==target.side&&shot.m.power>0){
  target.dodgeMotion.wardSpent=true;shot.life=0;shot.blocked=true;
  if(effectiveness('Psychic',shot.owner.type)>0){const mark=shot.owner.marks.focus;shot.owner.marks.focus={stacks:Math.min(3,(mark&&mark.expires>=time?mark.stacks:0)+1),expires:time+4.5};}
  burst(target.x,target.y,colors.Psychic,6);if(!multiMatch?.war||texts.length<8)texts.push({x:target.x,y:target.y-64,text:'MIND WARD',c:colors.Psychic,life:.7});return 0;
 }

 const lift=Arena3D.dodges.dodgeLift(target.dodgeMotion,target.height);
 if(((shot.fieldTick||shot.m.groundOnly)&&lift>8)||(shot.m.kind==='melee'&&shot.m.type!=='Flying'&&lift>shot.owner.height*.65))return 0;
 const rootedStance=Arena3D.dodges.rootPlanted(target.dodgeMotion);
 const queenBrace=Arena3D.dodges.shoulderBraced(target.dodgeMotion);
 const clamTuck=target.dodgeMotion?.kind==='shell-shunt'&&target.dodgeMotion.elapsed>=.1&&target.dodgeMotion.elapsed<.42&&!shot.areaHit&&!shot.fieldTick&&shot.m.kind!=='radial';
 const beltBrace=target.dodgeMotion?.kind==='belt-slip'&&target.dodgeMotion.elapsed>=.14&&target.dodgeMotion.elapsed<.48&&shot.m.kind==='melee'&&!shot.fieldTick&&!shot.areaHit;
 const shellPivot=!shot.areaHit&&!shot.fieldTick&&shot.m.kind!=='radial'&&Arena3D.dodges.pivotGuard(target.dodgeMotion,shot);
 const shellGuard=target.dodgeMotion?.kind==='shell-skid',bellyBrace=target.dodgeMotion?.kind==='belly-sway'&&target.dodgeMotion.elapsed>=.08&&target.dodgeMotion.elapsed<.4;
 const a=shot.owner,m=shot.m,mult=effectiveness(m.type,target.type),stab=a.type.includes(m.type)?1.5:1,atk=a.stats[m.physical?1:3]+20,def=target.stats[m.physical?2:4]+20;

 let damage=((22*m.power*atk/def)/50+2)*stab*mult*(a.boss&&arenaMode==='boss'?.48:.7)*(shot.damageScale??1);

 if(multiMatch?.war)damage=Arena3D.sizeCombat.sizeDamage(damage,a.height,target.height,!!shot.critical);
 if(shot.charged&&m.name==='Electro Ball')damage*=Math.min(1.5,Math.max(.65,a.stats[5]/target.stats[5]));

 damage=Arena3D.abilities.abilityDamage(damage,target,a,m.type,time,mult!==0&&['melee','radial'].includes(m.kind),!!shot.critical);
 if(mult===0||damage===0){texts.push({x:target.x,y:target.y-38,text:'IMMUNE',c:'#d3c5e7',life:1});return 0;}

 if(shellPivot||clamTuck)damage*=.4;else if(target.guard>0||shellGuard)damage*=.55;else if(bellyBrace)damage*=.8;else if(queenBrace)damage*=.7;else if(beltBrace)damage*=.75;if(a.attackBuffUntil>time)damage*=1.2;

 const status=target.poison>0||target.burn>0||target.slow>0||target.root>0;

 if(a.attackWeakenUntil>time&&!shot.fieldTick)damage*=.8;
 const exploit=(m.exploit==='status'&&status)||(m.exploit==='burn'&&target.burn>0)||(m.exploit==='slow'&&(target.slow>0||target.root>0))||(m.exploit==='recovery'&&target.recovery>0)||(m.exploit==='haste'&&a.haste>0)||(m.exploit==='poison'&&target.poison>0)||(m.exploit==='guard'&&a.guard>0)||(m.exploit==='weaken'&&target.attackWeakenUntil>time);

 if(exploit)damage*=m.exploit==='poison'?1.6:m.exploit==='burn'||m.exploit==='recovery'?1.35:m.exploit==='status'?1.3:m.exploit==='haste'?1.2:1.25;

 const cuts=a.name==='Scyther'?scytherCuts(a,target):0;if(cuts&&['Fury Cutter','X-Scissor'].includes(m.name))damage*=1+cuts*.2;
 const rhythm=a.name==='Machop'?machopRhythm(a,target):0;if(rhythm===2&&m.name==='Cross Chop')damage*=1.3;
 const grip=a.name==='Machoke'&&machokeGrip(a,target);if(grip&&m.name==='Submission')damage*=1.4;
 const counter=a.name==='Machamp'&&['Mach Punch','Bullet Punch'].includes(m.name)&&(a.counterOpenings?.get(target.uid)||0)>time;if(counter)damage*=1.25;

 if(m.detonate){const mark=target.marks[m.detonate];if(mark&&mark.expires>=time){damage*=1+mark.stacks*(m.detonate==='static'?.22:.18);delete target.marks[m.detonate];texts.push({x:target.x,y:target.y-64,text:m.detonate==='heat'?'HEAT BURST':'MARK BURST',c:colors[m.type],life:1});}}

 if(!a.raidBoss){if(a.comboUntil<time)a.combo=0;if(m.combo)damage*=1+a.combo*.1;if(m.consumeCombo){damage*=1+a.combo*.15;a.combo=0;}}

 damage=Math.min(target.hp,Math.max(0,damage));target.hp-=damage;if(damage>0)view.battleMoment?.(a.uid,target.uid,!!shot.charged||!!counter);
 if(damage>0&&m.onHitHaste)a.haste=Math.max(a.haste,m.onHitHaste);
 if(damage>0&&m.weaken)target.attackWeakenUntil=Math.max(target.attackWeakenUntil||0,time+m.weaken);
 if(damage>0&&a.name==='Rapidash'&&m.name==='Stomp')a.hoofExitUntil=time+.9;
 if(damage>0&&a.name==='Machoke'){if(m.name==='Brick Break'){a.gripOpenings??=new Map();for(const [uid,expiry]of a.gripOpenings)if(expiry<=time)a.gripOpenings.delete(uid);a.gripOpenings.set(target.uid,time+3);}else if(m.name==='Submission'&&grip){a.gripOpenings.delete(target.uid);if(!multiMatch?.war||texts.length<8)texts.push({x:target.x,y:target.y-62,text:'GRIP FINISH',c:colors.Fighting,life:.8});}}
 if(damage>0&&a.name==='Machop'){if(['Karate Chop','Bullet Punch'].includes(m.name)){a.chopMarks??=new Map();for(const [uid,mark]of a.chopMarks)if(mark.expires<time)a.chopMarks.delete(uid);const last=a.chopMarks.get(target.uid);a.chopMarks.set(target.uid,{stacks:rhythm&&last.last!==m.name?2:1,last:m.name,expires:time+3.2});}else if(m.name==='Cross Chop'&&rhythm===2){a.chopMarks.delete(target.uid);if(!multiMatch?.war||texts.length<8)texts.push({x:target.x,y:target.y-62,text:'RHYTHM BREAK',c:colors.Fighting,life:.8});}}
 if(damage>0&&a.name==='Scyther'){if(m.name==='Fury Cutter'){a.bladeMarks??=new Map();for(const [uid,mark]of a.bladeMarks)if(mark.expires<time)a.bladeMarks.delete(uid);a.bladeMarks.set(target.uid,{stacks:Math.min(3,cuts+1),expires:time+2.4});}else if(m.name==='X-Scissor'&&cuts){a.bladeMarks.delete(target.uid);if(cuts>=2){if(target.ability!=='inner-focus')target.stun=Math.max(target.stun,.3);if(!multiMatch?.war||texts.length<8)texts.push({x:target.x,y:target.y-62,text:'BLADE OPENING',c:colors.Bug,life:.8});}}}
 if(counter&&damage>0){a.counterOpenings.delete(target.uid);if(target.ability!=='inner-focus')target.stun=Math.max(target.stun,.2);if(!multiMatch?.war||texts.length<8)texts.push({x:target.x,y:target.y-64,text:'COUNTER',c:'#ffd8aa',life:1});}
 if(damage>0&&a.name==='Psyduck'&&m.name==='Confusion'){
  target.dazeMarks??=new Map();for(const [uid,mark]of target.dazeMarks)if(mark.expires<time)target.dazeMarks.delete(uid);
  const stacks=Math.min(2,psyduckDaze(a,target)+1);target.dazeMarks.set(a.uid,{stacks,expires:time+3.5});if(!multiMatch?.war||texts.length<8)texts.push({x:target.x,y:target.y-64,text:'DAZE '+stacks+'/2',c:colors.Psychic,life:.7});
 }
 if(damage>0&&a.name==='Eevee'&&m.name==='Quick Attack'){a.quickAttackHits??=new Map();for(const [uid,expiry]of a.quickAttackHits)if(expiry<=time)a.quickAttackHits.delete(uid);a.quickAttackHits.set(target.uid,time+.8);}
 // Crowd impacts share a cadence so overlapping heavy attacks cannot stall every unit.
 if(shot.charged&&damage>0&&(!(multiMatch?.war&&multiMatch.units.length>12)||time>=nextArmyImpact)){impactStop=Math.max(impactStop,.075);nextArmyImpact=time+.75;view.impactKick?.(Math.min(1,damage/40));}

 if(m.mark){const previous=target.marks[m.mark];target.marks[m.mark]={stacks:Math.min(3,(previous&&previous.expires>=time?previous.stacks:0)+1),expires:time+4.5};}

 if(!a.raidBoss&&m.combo){a.combo++;a.comboUntil=time+2;if(a.combo>=3){a.combo=0;target.stun=Math.max(target.stun,.3);texts.push({x:target.x,y:target.y-64,text:'3-HIT COMBO',c:'#ffd49e',life:1});}}

 if(m.interrupt&&target===b&&(b.windup>0||b.dash)&&!(b.interruptCD>0)){zones=zones.filter(z=>z.owner!==b||z.event==='mine');b.dash=null;b.windup=0;b.recovery=1;b.interruptCD=7;bossCD=Math.max(bossCD,1.5);texts.push({x:b.x,y:b.y-64,text:'INTERRUPTED',c:'#ffe9b0',life:1});}



 let dx=shot.dx,dy=shot.dy;if(m.kind==='radial'){const d=Math.hypot(target.x-a.x,target.y-a.y)||1;dx=(target.x-a.x)/d;dy=(target.y-a.y)/d;}

 const impulse=Math.min(420,Math.max(35,(shot.charged?360:100)*Math.sqrt(a.weight/target.weight)*(m.knockback||1)))*(rootedStance?.1:shellPivot?.25:clamTuck?.3:shellGuard?.45:bellyBrace?.25:queenBrace?.35:beltBrace?.5:1);

 target.vx+=dx*impulse;target.vy+=dy*impulse;const contactStun=m.stun??(shot.charged?.22:rootedStance||shellPivot||shellGuard||bellyBrace?0:.045);if(target.ability!=='inner-focus')target.stun=Math.max(target.stun,(queenBrace||clamTuck)&&contactStun<=.12?0:contactStun);


 if(m.slow)target.slow=Math.max(target.slow,m.slow);

 if(m.poison&&target.ability!=='immunity'&&!target.type.includes('Poison')&&!target.type.includes('Steel')){if(target.poison<=0)target.poisonTick=1;target.poison=Math.max(target.poison,m.poison);}

 if(m.burn&&!target.type.includes('Fire')){if(target.burn<=0)target.burnTick=1;target.burn=Math.max(target.burn,m.burn);}

 if(m.root)target.root=Math.max(target.root,m.root);

 if(m.drain){const heal=Math.min(a.max-a.hp,damage*m.drain);a.hp+=heal;}

 if(m.recoil&&a.ability!=='rock-head')a.hp=Math.max(0,a.hp-damage*m.recoil);
 if(a.name==='Fearow'&&m.name==='Drill Peck')a.beakExitUntil=time+1.1;

 burst(target.x,target.y,colors[m.type]||'#fff',16);if(!multiMatch?.war||texts.length<8)texts.push({x:target.x,y:target.y-38,text:`−${Math.round(damage)}${mult>1?' SUPER!':mult<1?' RESIST':''}`,c:mult>1?'#fff2a0':'#ffffff',life:1});

 if(!multiMatch&&(b.hp<=0||p.hp<=0))finish(b.hp<=0);return damage;

}

function finish(){settleMulti();}
// Boss movement and attack scheduling. All decisions use simulation time, so pause

// freezes movement, queued attacks, telegraphs, and recovery together.

function bossPoint(x,y){return{x:Math.max(bounds.x+75,Math.min(bounds.x+bounds.w-75,x)),y:Math.max(bounds.y+75,Math.min(bounds.y+bounds.h-75,y))};}

function bossZone(kind,options={}){

 const z={kind,owner:b,type:b.bossProfile.type||b.type[0],x:b.x,y:b.y,a:Math.atan2(p.y-b.y,p.x-b.x),r:110,t:.8,total:.8,delay:0,...options};

 z.total=z.t;zones.push(z);return z;

}

function bossShot(extra={}){

 const type=b.bossProfile.type||b.type[0];

 return{type,power:phase===3?52:phase===2?48:44,speed:phase>=2?510:430,size:11,life:3,perProjectile:true,...extra};

}

function psyduckBossAttack(){
 b.attackCount++;const psychic=effectiveness('Psychic',p.type)>0,water=effectiveness('Water',p.type)>0&&p.ability!=='water-absorb';let name;
 if(b.psychicFollowup===p.uid&&water){name='Hydro Pump';b.psychicFollowup=null;}
 else if(psychic&&psyduckDaze(b,p)>=2&&p.inv<=0&&(p.disableResistUntil||0)<=time)name='Disable';
 else if(!psychic)name=b.attackCount%2?'Water Gun':'Hydro Pump';
 else if(!water)name='Confusion';
 else{const cycle=['Water Gun','Confusion','Confusion'];b.psychicCycle=(b.psychicCycle||0)+1;name=cycle[(b.psychicCycle-1)%cycle.length];}
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),windup=name==='Hydro Pump'?(phase>=2?.56:.65):.45;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=name==='Hydro Pump';bossCD=name==='Disable'?.9:phase>=2?1.45:1.7;
 bossZone(name==='Disable'?'blast':'volley',{event:'psyduck-kit',r:70,a,t:windup,follow:true,lane:name!=='Disable',width:name==='Hydro Pump'?75:55,length:850,m});
}

function seviperBossAttack(){
 b.attackCount++;const distance=Math.hypot(p.x-b.x,p.y-b.y),poisonable=!p.type.includes('Poison')&&!p.type.includes('Steel')&&p.ability!=='immunity';
 const name=b.attackCount%4===1?'Coil':poisonable&&p.poison<=0&&distance<=moves['Poison Tail'].reach+p.r?'Poison Tail':distance<=moves.Bite.reach+p.r?'Bite':'Venoshock',m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),windup=phase>=2?.56:.65;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=b.serpentWindupTotal=windup;b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=true;bossCD=phase===3?1.9:phase===2?2.1:2.35;
 bossZone(name==='Coil'?'blast':'volley',{event:'serpent-kit',r:80,a,t:windup,follow:true,lane:name!=='Coil',width:name==='Venoshock'?65:95,length:name==='Venoshock'?850:(m.reach||120)+p.r,m});
}

function arcanineBossAttack(){
 b.attackCount++;const distance=Math.hypot(p.x-b.x,p.y-b.y),immune=p.ability==='flash-fire';
 let name;if(immune)name='Crunch';else if(p.burn<=0&&!p.type.includes('Fire')&&time-(b.lastEmberAt??-Infinity)>=6){name='Ember';b.lastEmberAt=time;}else{const cycle=['Crunch','Flamethrower','Fire Blast'];name=cycle[(b.flameCycle||0)%cycle.length];b.flameCycle=(b.flameCycle||0)+1;if(name==='Crunch'&&distance>moves.Crunch.reach+p.r+75)name='Flamethrower';}
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),windup=name==='Ember'?.4:name==='Crunch'?.55:phase>=2?.58:.7;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;b.inv=Math.max(b.inv,name==='Ember'?0:.5);b.attackMove=name;b.attackSerial++;b.attackCharged=!['Ember','Crunch'].includes(name);bossCD=phase>=2?1.55:1.9;
 bossZone('volley',{event:'arcanine-kit',a,t:windup,follow:true,lane:true,width:name==='Crunch'?95:75,length:name==='Crunch'?240:850,m});
}

function ninetalesBossAttack(){
 b.attackCount++;const fire=p.ability!=='flash-fire',ghost=effectiveness('Ghost',p.type)>0;
 let name;if(ghost&&b.foxfireReady>0)name='Hex';else if(fire&&p.burn<=0&&!p.type.includes('Fire')&&time-(b.lastEmberAt??-Infinity)>=6){name='Ember';b.lastEmberAt=time;}else if(!fire)name='Hex';else if(!ghost)name=b.attackCount%2?'Flamethrower':'Fire Blast';else{const cycle=['Hex','Flamethrower','Fire Blast'];name=cycle[(b.foxfireCycle||0)%cycle.length];b.foxfireCycle=(b.foxfireCycle||0)+1;}
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),heavy=['Flamethrower','Fire Blast'].includes(name),windup=heavy?(phase>=2?.58:.7):.42;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=phase>=2?1.65:2;
 bossZone('volley',{event:'ninetales-kit',a,t:windup,follow:true,lane:true,width:70,length:850,m});
}

function laprasBossAttack(){
 b.attackCount++;const water=p.ability==='water-absorb'?0:effectiveness('Water',p.type),ice=effectiveness('Ice',p.type);let name;
 if(water===0)name=b.attackCount%3===0?'Ice Beam':'Ice Shard';
 else if(p.slow<.7&&time-(b.lastPulseAt??-Infinity)>=6){name='Water Pulse';b.lastPulseAt=time;}
 else{const cycle=['Ice Beam','Ice Shard','Hydro Pump'];name=cycle[(b.glacialCycle||0)%cycle.length];b.glacialCycle=(b.glacialCycle||0)+1;if(name==='Ice Beam'&&water>ice*2)name='Hydro Pump';}
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),heavy=['Ice Beam','Hydro Pump'].includes(name),windup=heavy?(phase>=2?.62:.75):.45;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=phase>=2?1.8:2.2;
 bossZone('volley',{event:'lapras-kit',a,t:windup,follow:true,lane:true,width:75,length:850,m});
}

function scytherBossAttack(){
 b.attackCount++;const distance=Math.hypot(p.x-b.x,p.y-b.y),cuts=scytherCuts(b,p),bug=effectiveness('Bug',p.type),flying=effectiveness('Flying',p.type);
 const name=distance>210?'Bug Buzz':cuts>=2?'X-Scissor':b.attackCount%5===0?'Bug Buzz':flying>bug*1.4||b.attackCount%4===0?'Wing Attack':'Fury Cutter';
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),heavy=['X-Scissor','Bug Buzz'].includes(name),windup=heavy?(phase>=2?.56:.65):name==='Wing Attack'?.32:.25;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;if(name==='X-Scissor')b.crossPose=windup;bossCD=heavy?(phase>=2?1.6:1.9):(phase>=2?.85:1.05);
 bossZone('volley',{event:'scyther-kit',a,t:windup,follow:true,lane:true,width:name==='Bug Buzz'?80:100,length:name==='Bug Buzz'?850:(m.reach||110)+p.r+35,m});
}

function dragoniteBossAttack(){
 b.attackCount++;const distance=Math.hypot(p.x-b.x,p.y-b.y),dragon=effectiveness('Dragon',p.type),flying=effectiveness('Flying',p.type);let name;
 if(dragon===0)name='Wing Attack';
 else if(p.slow<.8&&time-(b.lastBreathAt??-Infinity)>=5){name='Dragon Breath';b.lastBreathAt=time;}
 else{const cycle=['Dragon Claw','Wing Attack','Dragon Pulse'];name=cycle[(b.skyCycle||0)%cycle.length];b.skyCycle=(b.skyCycle||0)+1;if(distance>230&&name!=='Dragon Pulse')name='Dragon Pulse';if(name==='Dragon Claw'&&flying>dragon*2)name='Wing Attack';}
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),heavy=['Dragon Claw','Dragon Pulse'].includes(name),windup=heavy?(phase>=2?.58:.7):name==='Wing Attack'?.32:.35;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=name==='Dragon Breath'?1.05:phase>=2?1.45:1.8;
 bossZone('volley',{event:'dragonite-kit',a,t:windup,follow:true,lane:true,width:90,length:['Dragon Claw','Wing Attack'].includes(name)?(m.reach||120)+p.r+35:850,m});
}

function mewtwoBossAttack(){
 b.attackCount++;const psychic=effectiveness('Psychic',p.type),ghost=effectiveness('Ghost',p.type),mark=p.marks.focus,stacks=mark&&mark.expires>=time?mark.stacks:0;
 if(b.attackCount%5===1){
  const a=Math.atan2(p.y-b.y,p.x-b.x),angle=a+(b.attackCount%2?1:-1)*Math.PI*.75,point=bossPoint(p.x+Math.cos(angle)*280,p.y+Math.sin(angle)*280);
  b.pattern='blink';b.patternHistory??=[];b.patternHistory.push('blink');b.windup=.8;b.recovery=0;b.inv=Math.max(b.inv,.5);b.attackMove='Teleport';b.attackSerial++;b.attackCharged=true;bossCD=3;
  bossZone('blast',{event:'blink',x:point.x,y:point.y,r:80,t:.8,m:bossShot({power:35})});return;
 }
 let name;if(psychic===0)name='Shadow Ball';else if(stacks>=2)name='Psychic';else{const cycle=ghost===0?['Confusion','Psybeam']:['Confusion','Psybeam','Shadow Ball'];name=cycle[(b.conductorCycle||0)%cycle.length];b.conductorCycle=(b.conductorCycle||0)+1;}
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),heavy=['Shadow Ball','Psychic'].includes(name),windup=name==='Psychic'?.85:heavy?.6:.35;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=phase>=2?1.25:1.55;
 bossZone('volley',{event:'mewtwo-kit',a,t:windup,follow:true,lane:true,width:name==='Psybeam'?105:65,length:950,m});
}

function articunoBossAttack(){
 b.attackCount++;const ice=effectiveness('Ice',p.type),flying=effectiveness('Flying',p.type);let name;
 if(p.slow<1&&time-(b.lastWindAt??-Infinity)>=6){name='Icy Wind';b.lastWindAt=time;}
 else{const cycle=['Ice Beam','Ice Shard','Hurricane'];name=cycle[(b.frostCycle||0)%cycle.length];b.frostCycle=(b.frostCycle||0)+1;if(name==='Ice Beam'&&flying>ice*2)name='Hurricane';}
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),heavy=['Ice Beam','Hurricane'].includes(name),windup=heavy?(phase>=2?.65:.8):.4;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=phase>=2?1.55:1.85;
 bossZone('volley',{event:'articuno-kit',a,t:windup,follow:true,lane:true,width:name==='Ice Beam'?55:110,length:950,m});
}

function aerodactylBossAttack(){
 b.attackCount++;const distance=Math.hypot(p.x-b.x,p.y-b.y);let name;
 if(p.slow<.6&&time-(b.lastRockAt??-Infinity)>=5){name='Rock Throw';b.lastRockAt=time;}
 else{const cycle=['Rock Slide','Double-Edge','Wing Attack'];name=cycle[(b.ambushCycle||0)%cycle.length];b.ambushCycle=(b.ambushCycle||0)+1;if(name==='Double-Edge'&&effectiveness('Normal',p.type)===0)name='Wing Attack';if(distance>240&&['Double-Edge','Wing Attack'].includes(name))name='Rock Slide';}
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),heavy=['Rock Slide','Double-Edge'].includes(name),windup=heavy?(phase>=2?.56:.65):.3;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=name==='Rock Throw'?1.05:phase>=2?1.4:1.7;
 bossZone('volley',{event:'aerodactyl-kit',a,t:windup,follow:true,lane:true,width:95,length:['Double-Edge','Wing Attack'].includes(name)?(m.reach||130)+p.r+40:950,m});
}

function raichuBossAttack(){
 b.attackCount++;const electric=effectiveness('Electric',p.type),mark=p.marks.static,stacks=mark&&mark.expires>=time?mark.stacks:0;let name;
 if(electric===0)name='Iron Tail';else if(stacks>=2){name=(b.dischargeCycle||0)%2?'Electro Ball':'Thunderbolt';b.dischargeCycle=(b.dischargeCycle||0)+1;}else{name=(b.voltageCycle||0)%2?'Iron Tail':'Thunder Shock';b.voltageCycle=(b.voltageCycle||0)+1;}
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),heavy=['Thunderbolt','Electro Ball'].includes(name),windup=heavy?(phase>=2?.65:.78):.3;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?(phase>=2?1.5:1.8):1.05;
 bossZone('volley',{event:'raichu-kit',a,t:windup,follow:true,lane:true,width:75,length:name==='Iron Tail'?(m.reach||130)+p.r+35:950,m});
}

function ivysaurBossAttack(){
 b.attackCount++;let name;
 if(!b.synthesisUsed&&b.hp/b.max<.35){name='Synthesis';b.synthesisUsed=true;}
 else if(p.poison<=0&&pollenAffects(p)&&time-(b.lastPowderAt??-Infinity)>=5){name='Poison Powder';b.lastPowderAt=time;}
 else{const cycle=['Solar Beam','Razor Leaf','Razor Leaf'];name=cycle[(b.pollenCycle||0)%cycle.length];b.pollenCycle=(b.pollenCycle||0)+1;}
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),heavy=name==='Solar Beam',windup=heavy?.8:name==='Synthesis'?.45:.35;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=name==='Poison Powder'?1.05:phase>=2?1.45:1.75;
 bossZone('volley',{event:'ivysaur-kit',a,t:windup,follow:true,lane:true,width:75,length:name==='Poison Powder'?420+p.r:950,m});
}

function charmeleonBossAttack(){
 b.attackCount++;const mark=p.marks.heat,heat=mark&&mark.expires>=time?mark.stacks:0;let name;
 if(p.ability==='flash-fire')name='Metal Claw';
 else if(heat>=2)name='Flame Burst';
 else if(p.burn<=0&&!p.type.includes('Fire')&&time-(b.lastEmberAt??-Infinity)>=6){name='Ember';b.lastEmberAt=time;}
 else{name=(b.heatCycle||0)%3===2?'Fire Blast':'Metal Claw';b.heatCycle=(b.heatCycle||0)+1;}
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),heavy=['Flame Burst','Fire Blast'].includes(name),windup=heavy?(phase>=2?.6:.72):.28;
 if(name==='Metal Claw'&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||115)+p.r+15){if(p.ability!=='flash-fire')b.heatCycle--;b.attackCount--;bossCD=.12;return;}
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?(phase>=2?1.45:1.8):.95;
 bossZone('volley',{event:'charmeleon-kit',a,t:windup,follow:true,lane:true,width:85,length:name==='Metal Claw'?(m.reach||115)+p.r+35:950,m});
}

function wartortleBossAttack(){
 b.attackCount++;const water=p.ability==='water-absorb'?0:effectiveness('Water',p.type);let name;
 if(water===0)name='Ice Beam';
 else if(p.slow<1&&time-(b.lastWaterPulseAt??-Infinity)>=5.5){name='Water Pulse';b.lastWaterPulseAt=time;}
 else{const cycle=['Aqua Tail','Ice Beam','Water Gun'];name=cycle[(b.tidalCycle||0)%cycle.length];b.tidalCycle=(b.tidalCycle||0)+1;}
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),heavy=name==='Ice Beam',windup=heavy?(phase>=2?.6:.72):.3;
 if(name==='Aqua Tail'&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||130)+p.r+15){b.tidalCycle--;b.attackCount--;bossCD=.12;return;}
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=name==='Water Pulse'?1.05:heavy?(phase>=2?1.5:1.85):1.05;
 bossZone('volley',{event:'wartortle-kit',a,t:windup,follow:true,lane:true,width:80,length:name==='Aqua Tail'?(m.reach||130)+p.r+35:950,m});
}

function jolteonBossAttack(){
 b.attackCount++;const mark=p.marks.static,stacks=mark&&mark.expires>=time?mark.stacks:0,immune=effectiveness('Electric',p.type)===0||['volt-absorb','lightning-rod','motor-drive'].includes(p.ability);let name;
 if(!b.voltRestUsed&&b.hp/b.max<.3){name='Rest';b.voltRestUsed=true;}
 else if(immune||p.slow<.5&&time-(b.lastNeedlesAt??-Infinity)>=4.4){name='Pin Missile';b.lastNeedlesAt=time;}
 else if(stacks<2)name='Thunder Shock';
 else{name=(b.voltCycle||0)%2?'Electro Ball':'Thunderbolt';b.voltCycle=(b.voltCycle||0)+1;}
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),heavy=name==='Thunderbolt',windup=heavy?.68:name==='Rest'?.4:.25;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.8:name==='Pin Missile'?1.1:.8;
 bossZone('volley',{event:'jolteon-kit',a,t:windup,follow:true,lane:true,width:60,length:950,m});
}

function vaporeonBossAttack(){
 b.attackCount++;let name;
 if(!b.rippleRestUsed&&b.hp/b.max<.35){name='Rest';b.rippleRestUsed=true;}
 else if(p.ability==='water-absorb')name='Ice Beam';
 else if(p.slow<1&&time-(b.lastRipplePulseAt??-Infinity)>=5.8){name='Water Pulse';b.lastRipplePulseAt=time;}
 else{const cycle=['Hydro Pump','Ice Beam','Water Gun'];name=cycle[(b.rippleCycle||0)%cycle.length];b.rippleCycle=(b.rippleCycle||0)+1;}
 const m=moveFor(b,name),a=Math.atan2(p.y-b.y,p.x-b.x),heavy=name==='Hydro Pump',windup=heavy?.78:name==='Rest'?.45:.3;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=name==='Water Pulse'?1.1:heavy?2.1:1.2;
 bossZone('volley',{event:'vaporeon-kit',a,t:windup,follow:true,lane:true,width:80,length:950,m});
}

function flareonBossAttack(){
 let name;if(!b.cinderRestUsed&&b.hp/b.max<.3){name='Rest';b.cinderRestUsed=true;}
 else if(p.ability==='flash-fire')name='Bite';
 else if(!p.type.includes('Fire')&&p.burn<=0&&time-(b.lastCinderEmber??-Infinity)>=3){name='Ember';b.lastCinderEmber=time;}
 else{const cycle=['Bite','Flamethrower','Fire Blast'];name=cycle[(b.burnCycle||0)%3];}
 const m=moveFor(b,name);if(name==='Bite'&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||125)+p.r+10){bossCD=.12;return;}
 if(['Bite','Flamethrower','Fire Blast'].includes(name))b.burnCycle=(b.burnCycle||0)+1;
 b.attackCount++;const heavy=name==='Fire Blast',windup=heavy?.72:name==='Rest'?.45:.25,a=Math.atan2(p.y-b.y,p.x-b.x);
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?2.1:name==='Bite'?.95:1.3;
 bossZone('volley',{event:'flareon-kit',a,t:windup,follow:true,lane:true,width:80,length:name==='Bite'?(m.reach||125)+p.r+25:950,m});
}

function butterfreeBossAttack(){
 let name;if(!b.flutterRoostUsed&&b.hp/b.max<.35){name='Roost';b.flutterRoostUsed=true;}
 else if(p.slow<1&&time-(b.lastFlutterWind??-Infinity)>=3.6){name='Air Slash';b.lastFlutterWind=time;}
 else{const cycle=['Bug Buzz','Confusion'];name=cycle[(b.flutterCycle||0)%2];b.flutterCycle=(b.flutterCycle||0)+1;if(name==='Confusion'&&effectiveness('Psychic',p.type)===0)name='Air Slash';}
 const m=moveFor(b,name),heavy=name==='Bug Buzz',windup=heavy?.65:name==='Roost'?.45:.25,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.85:name==='Air Slash'?1:1.25;
 bossZone('volley',{event:'butterfree-kit',a,t:windup,follow:true,lane:true,width:100,length:950,m});
}

function beedrillBossAttack(){
 const poisonable=!p.type.some(t=>['Poison','Steel'].includes(t))&&p.ability!=='immunity';let name;
 if(!b.stingerRoostUsed&&b.hp/b.max<.3){name='Roost';b.stingerRoostUsed=true;}
 else{const cycle=['Pin Missile','Poison Jab','X-Scissor','Bug Buzz'];name=cycle[(b.stingerCycle||0)%4];if(name==='Poison Jab'&&!poisonable)name='Pin Missile';}
 const m=moveFor(b,name),melee=['Poison Jab','X-Scissor'].includes(name);if(melee&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||120)+p.r+10){bossCD=.12;return;}
 if(name!=='Roost')b.stingerCycle=(b.stingerCycle||0)+1;
 const heavy=['X-Scissor','Bug Buzz'].includes(name),windup=heavy?.65:name==='Roost'?.45:.25,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.7:name==='Poison Jab'?.85:1.1;
 bossZone('volley',{event:'beedrill-kit',a,t:windup,follow:true,lane:true,width:85,length:melee?(m.reach||120)+p.r+25:950,m});
}

function pidgeotBossAttack(){
 let name;if(!b.galeRoostUsed&&b.hp/b.max<.3){name='Roost';b.galeRoostUsed=true;}
 else if(p.slow<1&&time-(b.lastGaleGust??-Infinity)>=3.2){name='Gust';b.lastGaleGust=time;}
 else{const cycle=['Wing Attack','Double-Edge','Hurricane'];name=cycle[(b.galeCycle||0)%3];if(name==='Double-Edge'&&effectiveness('Normal',p.type)===0)name='Wing Attack';}
 const m=moveFor(b,name),melee=['Wing Attack','Double-Edge'].includes(name);if(melee&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||145)+p.r+10){bossCD=.12;return;}
 if(['Wing Attack','Double-Edge','Hurricane'].includes(name))b.galeCycle=(b.galeCycle||0)+1;
 const heavy=['Double-Edge','Hurricane'].includes(name),windup=heavy?(name==='Hurricane'?.75:.65):name==='Roost'?.45:.25,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.9:name==='Gust'?.95:1.1;
 bossZone('volley',{event:'pidgeot-kit',a,t:windup,follow:true,lane:true,width:100,length:melee?(m.reach||145)+p.r+25:950,m});
}

function fearowBossAttack(){
 if((b.beakExitUntil||0)>time){bossCD=.15;return;}
 let name;if(!b.beakRoostUsed&&b.hp/b.max<.3){name='Roost';b.beakRoostUsed=true;}
 else{const cycle=['Swift','Aerial Ace','Drill Peck','Hyper Beam'];name=cycle[(b.beakCycle||0)%4];if(effectiveness('Normal',p.type)===0){if(name==='Swift')name='Aerial Ace';if(name==='Hyper Beam')name='Drill Peck';}}
 const m=moveFor(b,name),melee=['Aerial Ace','Drill Peck'].includes(name);if(melee&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||140)+p.r+10){bossCD=.12;return;}
 if(name!=='Roost')b.beakCycle=(b.beakCycle||0)+1;
 const heavy=['Drill Peck','Hyper Beam'].includes(name),windup=name==='Hyper Beam'?.85:name==='Drill Peck'?.65:name==='Roost'?.45:.25,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=name==='Hyper Beam'?2.5:heavy?1.85:1.05;
 bossZone('volley',{event:'fearow-kit',a,t:windup,follow:true,lane:true,width:75,length:melee?(m.reach||140)+p.r+25:1100,m});
}

function nidoqueenBossAttack(){
 let name;if(!b.queenRestUsed&&b.hp/b.max<.3){name='Rest';b.queenRestUsed=true;}
 else{const cycle=['Poison Sting','Poison Jab','Earthquake','Sludge Bomb'];name=cycle[(b.queenCycle||0)%4];if(effectiveness('Poison',p.type)===0&&name!=='Earthquake')name='Earthquake';if(name==='Earthquake'&&(effectiveness('Ground',p.type)===0||Arena3D.dodges.dodgeLift(p.dodgeMotion,p.height)>8))name='Sludge Bomb';}
 const m=moveFor(b,name),close=['Poison Jab','Earthquake'].includes(name);if(close&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||120)+p.r+10){bossCD=.12;return;}
 if(name!=='Rest')b.queenCycle=(b.queenCycle||0)+1;
 const heavy=['Earthquake','Sludge Bomb'].includes(name),windup=name==='Earthquake'?.72:name==='Sludge Bomb'?.6:name==='Rest'?.45:.25,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.85:1.05;
 bossZone(name==='Earthquake'?'blast':'volley',{event:'nidoqueen-kit',type:m.type,a,t:windup,follow:true,lane:name!=='Earthquake',r:m.reach||205,width:85,length:name==='Poison Jab'?(m.reach||120)+p.r+25:950,m});
}

function nidokingBossAttack(){
 let name;if(!b.kingRestUsed&&b.hp/b.max<.3){name='Rest';b.kingRestUsed=true;}
 else{const cycle=['Poison Sting','Horn Attack','Earthquake','Poison Sting','Megahorn'];name=cycle[(b.kingCycle||0)%cycle.length];if(name==='Poison Sting'&&effectiveness('Poison',p.type)===0)name='Horn Attack';if(name==='Horn Attack'&&effectiveness('Normal',p.type)===0)name='Megahorn';if(name==='Earthquake'&&(effectiveness('Ground',p.type)===0||Arena3D.dodges.dodgeLift(p.dodgeMotion,p.height)>8))name='Megahorn';}
 const m=moveFor(b,name),close=['Horn Attack','Earthquake','Megahorn'].includes(name);if(close&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||140)+p.r+10){bossCD=.12;return;}
 if(name!=='Rest')b.kingCycle=(b.kingCycle||0)+1;
 const heavy=['Earthquake','Megahorn'].includes(name),windup=heavy?.7:name==='Rest'?.45:.25,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.9:1;
 bossZone(name==='Earthquake'?'blast':'volley',{event:'nidoking-kit',type:m.type,a,t:windup,follow:true,lane:name!=='Earthquake',r:m.reach||180,width:90,length:close?(m.reach||140)+p.r+25:950,m});
}

function abraBossAttack(){
 const cycle=['Confusion','Confusion','Reflect','Psychic','Shadow Ball'];let name=cycle[(b.flickerCycle||0)%cycle.length];b.flickerCycle=(b.flickerCycle||0)+1;
 if(effectiveness('Psychic',p.type)===0&&['Confusion','Psychic'].includes(name))name='Shadow Ball';if(name==='Shadow Ball'&&effectiveness('Ghost',p.type)===0)name='Confusion';if(name==='Reflect'&&b.guard>0)name='Confusion';
 const m=moveFor(b,name),heavy=name==='Psychic',windup=heavy?.7:name==='Reflect'?.2:.25,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;
 b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.recovery=0;b.windup=windup;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.85:name==='Reflect'?.8:name==='Shadow Ball'?1.25:.85;
 bossZone('volley',{event:'abra-kit',type:m.type,a,t:windup,follow:true,lane:true,width:65,length:1000,m});
}

function pinsirBossAttack(){
 const cycle=['Rock Throw','Fury Cutter','Bug Bite','X-Scissor'];let name=cycle[(b.pincerCycle||0)%cycle.length];if(!b.pincerRestUsed&&b.hp/b.max<.3){name='Rest';b.pincerRestUsed=true;}
 if(['Fury Cutter','Bug Bite','X-Scissor'].includes(name)&&effectiveness('Bug',p.type)===0)name='Rock Throw';
 const m=moveFor(b,name),close=m.kind==='melee';if(close&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||130)+p.r+10){bossCD=.12;return;}
 if(name!=='Rest')b.pincerCycle=(b.pincerCycle||0)+1;const heavy=name==='X-Scissor',windup=heavy?.65:name==='Rest'?.45:.2,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.6:.7;
 bossZone('volley',{event:'pinsir-kit',type:m.type,a,t:windup,follow:true,lane:true,width:75,length:close?(m.reach||130)+p.r+25:1000,m});
}
function electabuzzBossAttack(){
 const cycle=['Thunder Shock','Thunder Shock','Thunderbolt','Brick Break','Electro Ball'];let name=cycle[(b.sparkCycle||0)%cycle.length];if(!b.sparkRestUsed&&b.hp/b.max<.3){name='Rest';b.sparkRestUsed=true;}
 const electricImmune=effectiveness('Electric',p.type)===0||['volt-absorb','lightning-rod','motor-drive'].includes(p.ability);if(electricImmune&&['Thunder Shock','Thunderbolt','Electro Ball'].includes(name))name='Brick Break';if(name==='Brick Break'&&effectiveness('Fighting',p.type)===0)name='Thunder Shock';
 const m=moveFor(b,name),close=name==='Brick Break';if(close&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||135)+p.r+10){bossCD=.12;return;}
 if(name!=='Rest')b.sparkCycle=(b.sparkCycle||0)+1;const heavy=name==='Thunderbolt',windup=heavy?.7:name==='Rest'?.45:.2,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.6:.7;
 bossZone('volley',{event:'electabuzz-kit',type:m.type,a,t:windup,follow:true,lane:true,width:70,length:close?(m.reach||135)+p.r+25:1000,m});
}
function starmieBossAttack(){
 const cycle=['Water Gun','Psychic','Water Gun','Hydro Pump'];let name=cycle[(b.starCycle||0)%cycle.length];if(!b.starHealUsed&&b.hp/b.max<.35){name='Recover';b.starHealUsed=true;}
 if(name!=='Recover'){if(p.ability==='water-absorb'&&['Water Gun','Hydro Pump'].includes(name))name='Psychic';if(effectiveness('Psychic',p.type)===0&&name==='Psychic')name='Water Gun';}
 const m=moveFor(b,name),heavy=name==='Hydro Pump',windup=heavy?.75:name==='Recover'?.4:.22,a=Math.atan2(p.y-b.y,p.x-b.x);if(name!=='Recover')b.starCycle=(b.starCycle||0)+1;b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.8:1;
 bossZone('volley',{event:'starmie-kit',type:m.type,a,t:windup,follow:true,lane:true,width:70,length:1000,m});
}
function chanseyBossAttack(){
 const cycle=['Swift','Shadow Ball','Swift','Body Slam'];let name=cycle[(b.eggCycle||0)%cycle.length];if(!b.eggHealUsed&&b.hp/b.max<.35){name='Soft-Boiled';b.eggHealUsed=true;}
 if(name!=='Soft-Boiled'){if(effectiveness('Normal',p.type)===0&&['Swift','Body Slam'].includes(name))name='Shadow Ball';if(effectiveness('Ghost',p.type)===0&&name==='Shadow Ball')name='Swift';}
 const m=moveFor(b,name),close=name==='Body Slam';if(close&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||170)+p.r+10){bossCD=.12;return;}
 if(name!=='Soft-Boiled')b.eggCycle=(b.eggCycle||0)+1;const heavy=close,windup=heavy?.68:name==='Soft-Boiled'?.4:.22,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.6:1;
 bossZone(close?'blast':'volley',{event:'chansey-kit',type:m.type,a,t:windup,follow:true,lane:!close,r:m.reach||170,width:70,length:1000,m});
}
function rhydonBossAttack(){
 const cycle=['Rock Throw','Horn Attack','Earthquake','Horn Attack','Megahorn'];let name=cycle[(b.drillCycle||0)%cycle.length];if(!b.drillRestUsed&&b.hp/b.max<.3){name='Rest';b.drillRestUsed=true;}
 if(name==='Horn Attack'&&effectiveness('Normal',p.type)===0||name==='Earthquake'&&(effectiveness('Ground',p.type)===0||Arena3D.dodges.dodgeLift(p.dodgeMotion,p.height)>8)||name==='Megahorn'&&effectiveness('Bug',p.type)===0)name='Rock Throw';
 const m=moveFor(b,name),close=['Horn Attack','Earthquake','Megahorn'].includes(name);if(close&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||140)+p.r+10){bossCD=.12;return;}
 if(name!=='Rest')b.drillCycle=(b.drillCycle||0)+1;const heavy=['Earthquake','Megahorn'].includes(name),windup=heavy?m.windup:name==='Rest'?.45:.2,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.6:.7;
 bossZone(name==='Earthquake'?'blast':'volley',{event:'rhydon-kit',type:m.type,a,t:windup,follow:true,lane:name!=='Earthquake',r:m.reach||210,width:85,length:close?(m.reach||140)+p.r+25:1000,m});
}
function rhyhornBossAttack(){
 const cycle=['Mud Shot','Horn Attack','Rock Slide','Earthquake'];let name=cycle[(b.hornCycle||0)%cycle.length];if(!b.hornRestUsed&&b.hp/b.max<.3){name='Rest';b.hornRestUsed=true;}
 if(['Mud Shot','Earthquake'].includes(name)&&effectiveness('Ground',p.type)===0||name==='Horn Attack'&&effectiveness('Normal',p.type)===0)name='Rock Slide';
 const m=moveFor(b,name),close=['Earthquake','Horn Attack'].includes(name);if(close&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||135)+p.r+10){bossCD=.12;return;}
 if(name!=='Rest')b.hornCycle=(b.hornCycle||0)+1;const heavy=name==='Earthquake',windup=heavy?m.windup:name==='Rest'?.45:.22,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.6:.8;
 bossZone(name==='Earthquake'?'blast':'volley',{event:'rhyhorn-kit',type:m.type,a,t:windup,follow:true,lane:name!=='Earthquake',r:m.reach||205,width:85,length:close?(m.reach||135)+p.r+25:1000,m});
}
function onixBossAttack(){
 const cycle=['Rock Throw','Earthquake','Rock Slide','Double-Edge'];let name=cycle[(b.coilCycle||0)%cycle.length];if(!b.coilRestUsed&&b.hp/b.max<.3){name='Rest';b.coilRestUsed=true;}
 if(name==='Earthquake'&&(effectiveness('Ground',p.type)===0||Arena3D.dodges.dodgeLift(p.dodgeMotion,p.height)>8)||name==='Double-Edge'&&effectiveness('Normal',p.type)===0)name='Rock Slide';
 const m=moveFor(b,name),close=['Earthquake','Double-Edge'].includes(name);if(close&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||160)+p.r+10){bossCD=.12;return;}
 if(name!=='Rest')b.coilCycle=(b.coilCycle||0)+1;const heavy=close,windup=name==='Earthquake'?.72:name==='Double-Edge'?.68:name==='Rest'?.45:.22,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.6:.8;
 bossZone(name==='Earthquake'?'blast':'volley',{event:'onix-kit',type:m.type,a,t:windup,follow:true,lane:name!=='Earthquake',r:m.reach||205,width:85,length:close?(m.reach||160)+p.r+25:1000,m});
}
function haunterBossAttack(){
 const cycle=['Night Shade','Shadow Punch','Sludge Bomb','Shadow Ball'];let name=cycle[(b.specterCycle||0)%cycle.length];if(!b.specterRestUsed&&b.hp/b.max<.3){name='Rest';b.specterRestUsed=true;}
 if(name!=='Rest'){if(effectiveness('Ghost',p.type)===0&&name!=='Sludge Bomb')name='Sludge Bomb';if(effectiveness('Poison',p.type)===0&&name==='Sludge Bomb')name='Night Shade';}
 const m=moveFor(b,name),close=name==='Shadow Punch';if(close&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||135)+p.r+10){bossCD=.12;return;}
 if(name!=='Rest')b.specterCycle=(b.specterCycle||0)+1;const heavy=name==='Shadow Ball',windup=heavy?.68:name==='Rest'?.45:.2,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.6:.8;
 bossZone('volley',{event:'haunter-kit',type:m.type,a,t:windup,follow:true,lane:true,width:65,length:close?(m.reach||135)+p.r+25:1000,m});
}
function gastlyBossAttack(){
 const cycle=['Night Shade','Sludge Bomb','Shadow Ball'];let name=cycle[(b.gasCycle||0)%cycle.length];if(!b.gasRestUsed&&b.hp/b.max<.3){name='Rest';b.gasRestUsed=true;}
 if(name!=='Rest'){b.gasCycle=(b.gasCycle||0)+1;if(effectiveness('Ghost',p.type)===0&&name!=='Sludge Bomb')name='Sludge Bomb';if(effectiveness('Poison',p.type)===0&&name==='Sludge Bomb')name='Night Shade';}
 const m=moveFor(b,name),heavy=name==='Shadow Ball',windup=heavy?.7:name==='Rest'?.45:.22,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.8:1;
 bossZone('volley',{event:'gastly-kit',type:m.type,a,t:windup,follow:true,lane:true,width:65,length:1000,m});
}
function cloysterBossAttack(){
 const cycle=['Ice Shard','Icicle Spear','Spike Cannon','Hydro Pump'];let name=cycle[(b.clamCycle||0)%cycle.length];if(!b.clamRestUsed&&b.hp/b.max<.3){name='Rest';b.clamRestUsed=true;}
 if(name==='Spike Cannon'&&effectiveness('Normal',p.type)===0||name==='Hydro Pump'&&p.ability==='water-absorb')name='Icicle Spear';if(name!=='Rest')b.clamCycle=(b.clamCycle||0)+1;
 const m=moveFor(b,name),heavy=['Spike Cannon','Hydro Pump'].includes(name),windup=heavy?.8:name==='Rest'?.45:.25,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.9:1;
 bossZone('volley',{event:'cloyster-kit',type:m.type,a,t:windup,follow:true,lane:true,width:65,length:1100,m});
}
function dewgongBossAttack(){
 const cycle=['Ice Shard','Water Pulse','Aurora Beam','Ice Beam'];let name=cycle[(b.auroraCycle||0)%cycle.length];if(!b.auroraRestUsed&&b.hp/b.max<.3){name='Rest';b.auroraRestUsed=true;}
 if(name==='Water Pulse'&&p.ability==='water-absorb')name='Aurora Beam';if(name!=='Rest')b.auroraCycle=(b.auroraCycle||0)+1;
 const m=moveFor(b,name),heavy=name==='Ice Beam',windup=heavy?.75:name==='Rest'?.45:.25,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.7:1;
 bossZone('volley',{event:'dewgong-kit',type:m.type,a,t:windup,follow:true,lane:true,width:65,length:1100,m});
}
function rapidashBossAttack(){
 const cycle=['Ember','Flame Charge','Stomp','Fire Blast'];let name=cycle[(b.hoofCycle||0)%cycle.length];if(!b.hoofRestUsed&&b.hp/b.max<.3){name='Rest';b.hoofRestUsed=true;}
 if(['Ember','Flame Charge','Fire Blast'].includes(name)&&p.ability==='flash-fire')name='Stomp';if(name==='Stomp'&&effectiveness('Normal',p.type)===0)name='Ember';
 const m=moveFor(b,name),close=m.kind==='melee';if(close&&((b.hoofExitUntil||0)>time||Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||140)+p.r+10)){bossCD=.12;return;}
 if(name!=='Rest')b.hoofCycle=(b.hoofCycle||0)+1;const heavy=name==='Fire Blast',windup=heavy?.75:name==='Rest'?.45:.2,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.5:name==='Stomp'?.5:.65;
 bossZone('volley',{event:'rapidash-kit',type:m.type,a,t:windup,follow:true,lane:true,width:90,length:close?(m.reach||140)+p.r+25:1000,m});
}
function geodudeBossAttack(){
 const cycle=['Rock Throw','Iron Defense','Tackle','Double-Edge'];let name=cycle[(b.pebbleCycle||0)%cycle.length];if(['Tackle','Double-Edge'].includes(name)&&effectiveness('Normal',p.type)===0)name='Rock Throw';
 const m=moveFor(b,name),close=m.kind==='melee';if(close&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||120)+p.r+10){bossCD=.12;return;}b.pebbleCycle=(b.pebbleCycle||0)+1;
 const heavy=name==='Double-Edge',windup=heavy?.7:name==='Iron Defense'?.25:.2,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.5:name==='Iron Defense'?.6:.8;
 bossZone('volley',{event:'geodude-kit',type:m.type,a,t:windup,follow:true,lane:true,width:75,length:close?(m.reach||120)+p.r+25:950,m});
}
function machokeBossAttack(){
 const cycle=['Rock Slide','Karate Chop','Brick Break','Submission'];let name=cycle[(b.gripCycle||0)%cycle.length];if(!b.gripRestUsed&&b.hp/b.max<.3){name='Rest';b.gripRestUsed=true;}
 if(['Karate Chop','Brick Break','Submission'].includes(name)&&effectiveness('Fighting',p.type)===0)name='Rock Slide';
 const m=moveFor(b,name),close=m.kind==='melee';if(close&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||130)+p.r+10){bossCD=.12;return;}
 if(name!=='Rest')b.gripCycle=(b.gripCycle||0)+1;const heavy=['Rock Slide','Submission'].includes(name),windup=name==='Submission'?.75:name==='Rock Slide'?.65:name==='Rest'?.45:.25,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.4:.75;
 bossZone('volley',{event:'machoke-kit',type:m.type,a,t:windup,follow:true,lane:true,width:90,length:close?(m.reach||130)+p.r+25:950,m});
}
function machopBossAttack(){
 const cycle=['Rock Throw','Karate Chop','Bullet Punch','Cross Chop'];let name=cycle[(b.chopCycle||0)%cycle.length];
 if(['Karate Chop','Cross Chop'].includes(name)&&effectiveness('Fighting',p.type)===0)name=name==='Karate Chop'?'Bullet Punch':'Rock Throw';
 const m=moveFor(b,name),close=m.kind==='melee';if(close&&Math.hypot(p.x-b.x,p.y-b.y)>(m.reach||120)+p.r+10){bossCD=.12;return;}
 b.chopCycle=(b.chopCycle||0)+1;const heavy=name==='Cross Chop',windup=heavy?.65:.2,a=Math.atan2(p.y-b.y,p.x-b.x);b.attackCount++;b.pattern=name.toLowerCase().replaceAll(' ','-');b.patternHistory??=[];b.patternHistory.push(b.pattern);b.windup=windup;b.recovery=0;if(heavy)b.inv=Math.max(b.inv,.5);b.attackMove=name;b.attackSerial++;b.attackCharged=heavy;bossCD=heavy?1.4:.65;
 bossZone('volley',{event:'machop-kit',type:m.type,a,t:windup,follow:true,lane:true,width:65,length:close?(m.reach||120)+p.r+25:950,m});
}
function bossAttack(){
 if(b.dodgeMotion)return;
 if(b.name==='Pinsir'){pinsirBossAttack();return;}
 if(b.name==='Electabuzz'){electabuzzBossAttack();return;}
 if(b.name==='Starmie'){starmieBossAttack();return;}
 if(b.name==='Chansey'){chanseyBossAttack();return;}
 if(b.name==='Rhydon'){rhydonBossAttack();return;}
 if(b.name==='Rhyhorn'){rhyhornBossAttack();return;}
 if(b.name==='Onix'){onixBossAttack();return;}
 if(b.name==='Haunter'){haunterBossAttack();return;}
 if(b.name==='Gastly'){gastlyBossAttack();return;}
 if(b.name==='Cloyster'){cloysterBossAttack();return;}
 if(b.name==='Dewgong'){dewgongBossAttack();return;}
 if(b.name==='Rapidash'){rapidashBossAttack();return;}
 if(b.name==='Geodude'){geodudeBossAttack();return;}
 if(b.name==='Machoke'){machokeBossAttack();return;}
 if(b.name==='Machop'){machopBossAttack();return;}
 if(b.name==='Abra'){abraBossAttack();return;}
 if(b.name==='Nidoking'){nidokingBossAttack();return;}
 if(b.name==='Nidoqueen'){nidoqueenBossAttack();return;}
 if(b.name==='Fearow'){fearowBossAttack();return;}
 if(b.name==='Pidgeot'){pidgeotBossAttack();return;}
 if(b.name==='Beedrill'){beedrillBossAttack();return;}
 if(b.name==='Butterfree'){butterfreeBossAttack();return;}
 if(b.name==='Flareon'){flareonBossAttack();return;}
 if(b.name==='Jolteon'){jolteonBossAttack();return;}
 if(b.name==='Vaporeon'){vaporeonBossAttack();return;}
 if(b.name==='Wartortle'){wartortleBossAttack();return;}
 if(b.name==='Charmeleon'){charmeleonBossAttack();return;}
 if(b.name==='Ivysaur'){ivysaurBossAttack();return;}
 if(b.name==='Raichu'){raichuBossAttack();return;}
 if(b.name==='Aerodactyl'){aerodactylBossAttack();return;}
 if(b.name==='Articuno'){articunoBossAttack();return;}
 if(b.name==='Mewtwo'){mewtwoBossAttack();return;}
 if(b.name==='Dragonite'){dragoniteBossAttack();return;}
 if(b.name==='Scyther'){scytherBossAttack();return;}
 if(b.name==='Lapras'){laprasBossAttack();return;}
 if(b.name==='Ninetales'){ninetalesBossAttack();return;}
 if(b.name==='Arcanine'){arcanineBossAttack();return;}
 if(b.name==='Psyduck'){psyduckBossAttack();return;}
 if(b.name==='Seviper'){seviperBossAttack();return;}

 const profile=b.bossProfile;b.attackCount++;

 const pattern=profile.patterns[(b.attackCount-1)%profile.patterns.length];

 b.patternHistory??=[];b.patternHistory.push(pattern);b.pattern=pattern;b.recovery=0;b.inv=Math.max(b.inv,.5);

 b.attackSerial++;b.attackCharged=true;

 const a=Math.atan2(p.y-b.y,p.x-b.x),windup=phase>=2?.64:.85;b.windup=windup;

 bossCD=phase===3?2.65:phase===2?3.05:3.7;

 const color=colors[profile.type]||'#fff';

 if(b.ai==='tank'&&b.hp<b.max*.45&&b.attackCount%5===0&&(b.heals||0)<2&&b.charged.includes('Rest')){

  b.heals=(b.heals||0)+1;emitMove(b,moves.Rest,true);notify(b.name+' is recovering — close in!');return;

 }

 switch(pattern){

 case 'charge':{
  if(b.name==='Gyarados'){const m=moveFor(b,'Waterfall');b.windup=m.windup;bossZone('volley',{event:'waterfall',lane:true,width:b.r*2,length:m.reach,a,t:m.windup,follow:true,m});break;}

  const length=Math.min(680,Math.max(280,Math.hypot(p.x-b.x,p.y-b.y)+70));

  bossZone('volley',{event:'dash',lane:true,width:100,length,a,t:windup,follow:true,duration:.55,dashSpeed:length/.55,m:bossShot({power:75,physical:true})});break;}

 case 'hyper-beam':{const m=moveFor(b,'Hyper Beam');b.windup=m.windup;bossZone('volley',{event:'signature-beam',type:'Normal',lane:true,width:42,length:Math.min(bounds.w,1800),a,t:m.windup,follow:true,m});break;}
 case 'strafe':{

  b.strafeBoost=2;const sides=phase>=2?5:3;

  for(let i=0;i<sides;i++)bossZone('volley',{event:'shot',follow:true,a:a+(i-(sides-1)/2)*.22,t:windup,delay:i*.15,m:bossShot({speed:550})});break;}

 case 'fan':bossZone('volley',{event:'shot',follow:true,a,t:windup,m:bossShot({count:phase>=2?7:5,spread:.19})});break;

 case 'tracking':{

  // Aim at a predicted point once. The warning is locked before the shot fires.

  const lead=.35,aim=Math.atan2(p.y+p.moveY*lead-b.y,p.x+p.moveX*lead-b.x);

  for(let i=0;i<(phase>=2?4:3);i++)bossZone('volley',{event:'shot',follow:true,a:aim+(i%2?.12:-.12),lane:true,width:70,length:1050,t:windup,delay:i*.22,m:bossShot({speed:820,power:60,pierce:true,visual:'beam',life:2})});break;}

 case 'sweep':{

  const count=phase>=2?7:5;

  for(let i=0;i<count;i++)bossZone('volley',{event:'shot',follow:true,a:a-.65+i*1.3/(count-1),t:windup,delay:i*.16,m:bossShot({speed:650,visual:'beam'})});break;}

 case 'crossfire':{

  for(let i=0;i<4;i++){

   const side=i%2?1:-1,point=bossPoint(p.x+side*(260+(i>1?100:0)),p.y+(i>1?200:-200));

   bossZone('volley',{event:'crossfire',x:point.x,y:point.y,a:Math.atan2(p.y-point.y,p.x-point.x),lane:true,width:80,length:850,t:windup+.15,delay:i*.2,m:bossShot({speed:620,power:55})});

  }break;}

 case 'ring':{

  for(let i=0;i<(phase>=2?3:2);i++)bossZone('blast',{event:'ring',r:115,t:windup,delay:i*.38,a:a+i*.22,m:bossShot({count:phase>=2?14:10,radialBurst:true,speed:phase>=2?380:320})});break;}

 case 'spiral':{

  const count=phase>=2?10:7;for(let i=0;i<count;i++)bossZone('volley',{event:'shot',a:a+(i-count/2)*.34,follow:true,t:windup,delay:i*.12,m:bossShot({speed:400,size:13})});break;}

 case 'rain':{

  const count=phase>=2?6:4;for(let i=0;i<count;i++){

   const offset=(i-(count-1)/2)*90,point=bossPoint(p.x+p.moveX*.3+Math.cos(a+Math.PI/2)*offset,p.y+p.moveY*.3+Math.sin(a+Math.PI/2)*offset);

   bossZone('blast',{event:'blast',x:point.x,y:point.y,r:80,t:windup+.2,delay:i*.22,m:bossShot({power:65,slow:b.bossProfile.type==='Ice'?2:0})});

  }break;}

 case 'mines':{

  for(let i=0;i<(phase>=2?5:3);i++){

   const angle=a+i*Math.PI*2/(phase>=2?5:3),point=bossPoint(p.x+Math.cos(angle)*135,p.y+Math.sin(angle)*135);

   bossZone('blast',{event:'mine',x:point.x,y:point.y,r:78,t:1.2,delay:i*.12,m:bossShot({power:45,slow:2})});

  }break;}

 case 'blink':{

  const angle=a+(b.attackCount%2?1:-1)*Math.PI*.75,point=bossPoint(p.x+Math.cos(angle)*280,p.y+Math.sin(angle)*280);

  bossZone('blast',{event:'blink',x:point.x,y:point.y,r:80,t:.8,m:bossShot({power:35})});break;}

 case 'combo':{

  const reach=150;

  for(let i=0;i<3;i++)bossZone('volley',{event:'combo',a,follow:true,lane:true,width:140,length:reach,t:windup,delay:i*.25,m:bossShot({kind:'melee',reach,power:55,physical:true,dash:i===0?400:0})});break;}

 case 'stomp':{

  for(let i=0;i<(phase>=2?3:2);i++)bossZone('blast',{event:'blast',r:130+i*75,t:windup,delay:i*.4,follow:true,m:bossShot({power:60,physical:true,stun:.3})});break;}

 }

 notify(b.name+' · '+pattern.toUpperCase()+' — watch the warning shapes!');

}

function moveBoss(dt){

 const profile=b.bossProfile;
 if(b.dodgeMotion){moveFighter(b,0,0,dt);return;}

 b.evadeCD=Math.max(0,(b.evadeCD||0)-dt);b.windup=Math.max(0,(b.windup||0)-dt);b.recovery=Math.max(0,(b.recovery||0)-dt);b.strafeBoost=Math.max(0,(b.strafeBoost||0)-dt);

 if(b.dash){

  b.dash.t-=dt;

  if(b.stun<=0&&b.root<=0){b.x+=b.dash.dx*b.dash.speed*dt;b.y+=b.dash.dy*b.dash.speed*dt;}

  if(b.dash.t<=0){b.dash=null;b.recovery=.65;}

  return;

 }

 const a=Math.atan2(p.y-b.y,p.x-b.x),distance=Math.hypot(p.x-b.x,p.y-b.y);b.dx=Math.cos(a);b.dy=Math.sin(a);

 if(b.stun>0||b.root>0){b.moveX=b.moveY=0;return;}

 if(b.evadeCD<=0&&b.windup<=0&&b.recovery<=0&&profile.evade>0){

  const incoming=shots.find(s=>s.owner===p&&s.delay<=0&&s.m.kind!=='melee'&&Math.hypot(s.x-b.x,s.y-b.y)<170&&((b.x-s.x)*s.dx+(b.y-s.y)*s.dy)>0);

  if(incoming){

   // Boss evasion uses the same paid, cooldown-limited action as manual and Auto play.
   const facingX=b.dx,facingY=b.dy;
   b.dx=-Math.sin(a);b.dy=Math.cos(a);
   if(dodge(b)){b.evadeCD=3.2;return;}
   b.dx=facingX;b.dy=facingY;b.evadeCD=.25;

  }

 }

 const interval=1.6,mode=Math.floor(time/interval+b.id*.1)%4,dir=(Math.floor(time/5+b.id)%2?1:-1);

 if(['Wartortle','Charmeleon','Ivysaur','Raichu','Aerodactyl','Articuno','Mewtwo','Dragonite','Seviper','Psyduck','Arcanine','Ninetales','Lapras','Scyther'].includes(b.name)&&b.windup>0){b.moveX=b.moveY=0;return;}
 if(['Abra','Nidoking','Nidoqueen','Fearow','Pidgeot','Beedrill','Butterfree','Flareon','Jolteon','Vaporeon'].includes(b.name)&&b.windup>0){b.moveX=b.moveY=0;return;}
 if(b.name==='Machop'&&b.windup>0){b.moveX=b.moveY=0;return;}
 if(b.name==='Machoke'&&b.windup>0){b.moveX=b.moveY=0;return;}
 if(b.name==='Geodude'&&b.windup>0){b.moveX=b.moveY=0;return;}
 if(b.name==='Rapidash'&&b.windup>0){b.moveX=b.moveY=0;return;}
 if(b.name==='Dewgong'&&b.windup>0){b.moveX=b.moveY=0;return;}
 if(['Pinsir','Electabuzz','Starmie','Chansey','Rhydon','Rhyhorn','Onix','Haunter','Gastly','Cloyster'].includes(b.name)&&b.windup>0){b.moveX=b.moveY=0;return;}
 const desiredRange=b.name==='Machop'?110:b.name==='Nidoking'?130:b.name==='Nidoqueen'?120:b.name==='Fearow'?((b.beakExitUntil||0)>time?330:135):b.name==='Pidgeot'?140:b.name==='Beedrill'?120:b.name==='Flareon'?120:b.name==='Wartortle'?135:b.name==='Charmeleon'?130:b.name==='Raichu'?140:b.name==='Aerodactyl'?140:b.name==='Dragonite'?135:b.name==='Arcanine'?(p.ability==='flash-fire'||p.burn>0&&b.attackCount%2===1?120:280):b.name==='Seviper'?(p.poison>0?260:120):profile.range;
 const radial=Math.max(-1,Math.min(1,(distance-(['Pinsir','Electabuzz','Chansey','Onix','Rhyhorn','Rhydon'].includes(b.name)?120:b.name==='Haunter'?120:b.name==='Rapidash'?((b.hoofExitUntil||0)>time?350:115):b.name==='Geodude'?105:b.name==='Machoke'?110:desiredRange))/120));

 const orbit=(['Nidoking','Nidoqueen','Fearow','Pidgeot','Beedrill','Wartortle','Charmeleon','Raichu','Aerodactyl','Dragonite'].includes(b.name)?.2:b.ai==='brawler'?.22:mode===1?1:mode===3?-.8:.58)*dir;

 let mx=Math.cos(a)*radial-Math.sin(a)*orbit,my=Math.sin(a)*radial+Math.cos(a)*orbit;

 // Push off arena edges so circling cannot get stuck against a wall.

 const margin=110;if(b.x<bounds.x+margin)mx+=1.7;if(b.x>bounds.x+bounds.w-margin)mx-=1.7;if(b.y<bounds.y+margin)my+=1.7;if(b.y>bounds.y+bounds.h-margin)my-=1.7;

 const norm=Math.max(1,Math.hypot(mx,my)),speed=b.speed*(b.waterPace||1)*profile.speed*(phase>=2?1.12:1)*(b.slow>0?.58:1)*(b.windup>0?.22:b.recovery>0?.35:b.strafeBoost>0?1.25:1);

 const movingSpeed=profile.recoveryStop&&b.recovery>0?0:speed;b.moveX=mx/norm*movingSpeed;b.moveY=my/norm*movingSpeed;b.x+=b.moveX*dt;b.y+=b.moveY*dt;b.moveState=b.windup>0?'WINDUP':b.recovery>0?'RECOVERING':radial>.7?'PURSUING':radial<-.7?'RETREATING':'CIRCLING';

}

function resolveBossZone(z){
 if(z.warningOnly)return;

 const owner=z.owner||b,m=z.m||bossShot();

 owner.recovery=Math.max(owner.recovery||0,.38);

 switch(z.event){
 case 'rhydon-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,['Earthquake','Megahorn'].includes(m.name)?.65:.1);break;
 case 'pinsir-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='X-Scissor'?.55:.1);break;
 case 'electabuzz-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Thunderbolt'?.55:.1);break;
 case 'starmie-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Hydro Pump'?.6:.1);break;
 case 'chansey-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Body Slam'?.55:.1);break;
 case 'rhyhorn-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Earthquake'?.55:.1);break;
 case 'onix-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,['Earthquake','Double-Edge'].includes(m.name)?.6:.1);break;
 case 'haunter-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Shadow Ball'?.55:.1);break;
 case 'gastly-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Shadow Ball'?.55:.1);break;
 case 'cloyster-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,['Spike Cannon','Hydro Pump'].includes(m.name)?.65:.1);break;
 case 'dewgong-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Ice Beam'?.55:.1);break;
 case 'rapidash-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Fire Blast'?.65:.1);break;
 case 'geodude-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Double-Edge'?.6:.1);break;
 case 'machoke-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Submission'?.7:.1);break;
 case 'machop-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Cross Chop'?.55:.1);break;
 case 'abra-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Psychic'?.65:.12);break;
 case 'nidoking-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,['Earthquake','Megahorn'].includes(m.name)?.7:.15);break;
 case 'nidoqueen-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,['Earthquake','Sludge Bomb'].includes(m.name)?.6:.15);break;
 case 'fearow-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Hyper Beam'?1.15:m.name==='Drill Peck'?.6:.15);break;
 case 'pidgeot-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,['Double-Edge','Hurricane'].includes(m.name)?.6:.15);break;
 case 'beedrill-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,['X-Scissor','Bug Buzz'].includes(m.name)?.55:.15);break;
 case 'butterfree-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Bug Buzz'?.6:.2);break;
 case 'flareon-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Fire Blast'?.65:.15);break;
 case 'jolteon-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Thunderbolt'?.5:.15);break;
 case 'vaporeon-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Hydro Pump'?.65:.2);break;

 case 'wartortle-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Ice Beam'?.55:.15);break;
 case 'charmeleon-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,['Flame Burst','Fire Blast'].includes(m.name)?.55:.12);break;
 case 'ivysaur-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Solar Beam'?.65:.2);break;
 case 'raichu-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,['Thunderbolt','Electro Ball'].includes(m.name)?.45:.15);break;
 case 'aerodactyl-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Double-Edge'?.65:.25);break;
 case 'articuno-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,['Ice Beam','Hurricane'].includes(m.name)?.6:.2);break;
 case 'mewtwo-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Psychic'?.7:.25);break;
 case 'dragonite-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Dragon Pulse'?.65:.3);break;
 case 'scyther-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,m.name==='Fury Cutter'?.15:.35);break;
 case 'lapras-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,.55);break;
 case 'ninetales-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,.4);break;
 case 'arcanine-kit':releaseAbility(m.name,0,m,Math.cos(z.a),Math.sin(z.a),owner);owner.windup=0;owner.recovery=Math.max(owner.recovery,.35);break;
 case 'psyduck-kit':owner.dx=Math.cos(z.a);owner.dy=Math.sin(z.a);emitMove(owner,m,m.name==='Hydro Pump');owner.windup=0;owner.recovery=Math.max(owner.recovery,.35);break;
 case 'serpent-kit':owner.dx=Math.cos(z.a);owner.dy=Math.sin(z.a);emitMove(owner,m,m.name==='Venoshock');owner.windup=0;owner.recovery=Math.max(owner.recovery,.55);break;
 case 'waterfall':beginWaterfall(owner,m,Math.cos(z.a),Math.sin(z.a));break;
 case 'signature-beam':owner.dx=Math.cos(z.a);owner.dy=Math.sin(z.a);emitMove(owner,m,true);owner.recovery=m.recovery;break;
 case 'dash':owner.dash={dx:Math.cos(z.a),dy:Math.sin(z.a),speed:z.dashSpeed,t:z.duration,m,hits:new Set()};owner.dx=owner.dash.dx;owner.dy=owner.dash.dy;break;

 case 'blink':{

  const deltaX=z.x-owner.x,deltaY=z.y-owner.y,range=Math.hypot(deltaX,deltaY),landing=owner.name==='Mewtwo'?shadowLanding(owner,range,range?deltaX/range:0,range?deltaY/range:0):z;
  burst(owner.x,owner.y,colors[z.type]||'#fff',24);owner.x=landing.x;owner.y=landing.y;owner.vx=owner.vy=owner.moveX=owner.moveY=0;owner.recovery=Math.max(owner.recovery,owner.bossProfile.blinkRecovery||.38);if(owner.bossProfile.blinkRecovery)notify(owner.name+' reappeared - recovery opening');burst(owner.x,owner.y,colors[z.type]||'#fff',24);

  const angle=Math.atan2(p.y-owner.y,p.x-owner.x);owner.dx=Math.cos(angle);owner.dy=Math.sin(angle);

  // A fresh telegraph after appearing makes the follow-up dodgeable.

  if(owner.name==='Mewtwo')bossZone('volley',{event:'mewtwo-kit',follow:true,a:angle,t:.55,delay:owner.recovery,lane:true,width:105,length:950,m:moveFor(owner,'Psybeam')});
  else bossZone('volley',{event:'shot',follow:true,a:angle,t:.55,m:bossShot({count:3,spread:.2,homing:.6})});break;}

 case 'crossfire':{

  // Fire from the marked point, but keep the real boss as the damage owner.

  const first=shots.length;const oldX=owner.x,oldY=owner.y,oldDx=owner.dx,oldDy=owner.dy;owner.x=z.x;owner.y=z.y;owner.dx=Math.cos(z.a);owner.dy=Math.sin(z.a);emitMove(owner,m,true);owner.x=oldX;owner.y=oldY;owner.dx=oldDx;owner.dy=oldDy;

  for(let i=first;i<shots.length;i++)shots[i].originEffect=true;break;}

 case 'ring':case 'shot':case 'combo':owner.dx=Math.cos(z.a);owner.dy=Math.sin(z.a);emitMove(owner,m,true);break;

 case 'blast':case 'mine':default:

  burst(z.x,z.y,colors[z.type]||'#fff',42);

  for(const victim of enemiesOf(owner))if(Math.hypot(victim.x-z.x,victim.y-z.y)<=z.r+victim.r){const a=Math.atan2(victim.y-z.y,victim.x-z.x);hit(victim,{owner,m,areaHit:true,dx:Math.cos(a),dy:Math.sin(a),charged:true});}

 }

}



function autoPilot(dt,actor=p,enemy=opponentFor(actor)){
 const plan=multiMatch?.warPlans?.get(actor.uid);

 demoClock+=dt;

 const dx=enemy.x-actor.x,dy=enemy.y-actor.y,d=Math.hypot(dx,dy)||1,ax=dx/d,ay=dy/d;

 actor.dx=ax;actor.dy=ay;

 const viable=(actor===p?equipped:actor.kit).map(n=>moveFor(actor,n)).filter(m=>m.kind!=='heal'&&effectiveness(m.type,enemy.type)>0);const meleeCount=viable.filter(m=>m.kind==='melee'||m.kind==='radial').length;const closeRange=meleeCount>=2||!viable.some(m=>m.kind!=='melee'&&m.kind!=='radial');

 const beamSlot=(actor===p?equipped:actor.kit).indexOf('Hyper Beam'),wantsBeam=actor.name==='Gyarados'&&actor.lastSignature==='waterfall'&&beamSlot>=0&&actor.cooldowns[beamSlot]<=0&&actor.stamina>=24;
 const clawCommit=actor.name==='Charmander'&&(actor.clawCommitUntil||0)>time,scratchSlot=(actor===p?equipped:actor.kit).indexOf('Scratch'),pressBurn=actor.name==='Charmander'&&scratchSlot>=0&&((enemy.burn>0&&actor.cooldowns[scratchSlot]<=0&&actor.stamina>=16)||enemy.ability==='flash-fire'||clawCommit);
 const eeveeCautious=actor.name==='Eevee'&&actor.hp/actor.max<.3&&enemy.hp/enemy.max>.2;
 const suckerSlot=(actor===p?equipped:actor.kit).indexOf('Sucker Punch'),ghostAmbush=actor.name==='Gengar'&&enemy.recovery>.12&&suckerSlot>=0&&actor.cooldowns[suckerSlot]<=0&&actor.stamina>=9;
 const restSlot=(actor===p?equipped:actor.kit).indexOf('Rest'),snorlaxRest=actor.name==='Snorlax'&&actor.hp/actor.max<.55&&restSlot>=0&&actor.cooldowns[restSlot]<=0;
 const vineSlot=(actor===p?equipped:actor.kit).indexOf('Vine Whip'),venusaurSetup=actor.name==='Venusaur'&&actor.hp/actor.max>.25&&vineSlot>=0&&actor.cooldowns[vineSlot]<=0&&enemy.root<=0&&enemy.slow<.8;
 const venomSlot=(actor===p?equipped:actor.kit).indexOf('Venoshock'),seviperVenom=actor.name==='Seviper'&&enemy.poison>0&&venomSlot>=0&&actor.cooldowns[venomSlot]<=0&&actor.stamina>=24;
 const crunchSlot=(actor===p?equipped:actor.kit).indexOf('Crunch'),arcanineRush=actor.name==='Arcanine'&&crunchSlot>=0&&((actor.biteCommitUntil||0)>time||actor.cooldowns[crunchSlot]<=0&&actor.stamina>=16&&(enemy.burn>0||enemy.ability==='flash-fire'));
 const arcanineRest=actor.name==='Arcanine'&&actor.hp/actor.max<.55&&restSlot>=0&&actor.cooldowns[restSlot]<=0;
 const roostSlot=(actor===p?equipped:actor.kit).indexOf('Roost'),scytherRoost=actor.name==='Scyther'&&actor.hp/actor.max<.5&&roostSlot>=0&&actor.cooldowns[roostSlot]<=0;
 const aquaSlot=(actor===p?equipped:actor.kit).indexOf('Aqua Tail'),wartortleClose=actor.name==='Wartortle'&&enemy.ability!=='water-absorb'&&aquaSlot>=0&&((actor.aquaCommitUntil||0)>time||actor.cooldowns[aquaSlot]<=0&&enemy.slow>0),wartortleRest=actor.name==='Wartortle'&&actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0;
 const metalSlot=(actor===p?equipped:actor.kit).indexOf('Metal Claw'),charmeleonClose=actor.name==='Charmeleon'&&metalSlot>=0&&(actor.cooldowns[metalSlot]<=0||(actor.heatClawUntil||0)>time),charmeleonRest=actor.name==='Charmeleon'&&actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0;
 const synthesisSlot=(actor===p?equipped:actor.kit).indexOf('Synthesis'),ivysaurRest=actor.name==='Ivysaur'&&actor.hp/actor.max<.55&&synthesisSlot>=0&&actor.cooldowns[synthesisSlot]<=0;
 const tailSlot=(actor===p?equipped:actor.kit).indexOf('Iron Tail'),raichuClose=actor.name==='Raichu'&&tailSlot>=0&&(actor.cooldowns[tailSlot]<=0||(actor.tailCommitUntil||0)>time),raichuRest=actor.name==='Raichu'&&actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0;
 const aeroKit=actor===p?equipped:actor.kit,edgeSlot=aeroKit.indexOf('Double-Edge'),aeroWingSlot=aeroKit.indexOf('Wing Attack'),aeroRush=actor.name==='Aerodactyl'&&enemy.slow>0&&(edgeSlot>=0&&actor.cooldowns[edgeSlot]<=0&&effectiveness('Normal',enemy.type)>0||aeroWingSlot>=0&&actor.cooldowns[aeroWingSlot]<=0&&effectiveness('Flying',enemy.type)>0);
 const aeroRoost=actor.name==='Aerodactyl'&&actor.hp/actor.max<.5&&roostSlot>=0&&actor.cooldowns[roostSlot]<=0;
 const articunoRoost=actor.name==='Articuno'&&actor.hp/actor.max<.5&&roostSlot>=0&&actor.cooldowns[roostSlot]<=0;
 const recoverSlot=(actor===p?equipped:actor.kit).indexOf('Recover'),mewtwoRecover=actor.name==='Mewtwo'&&actor.hp/actor.max<.5&&recoverSlot>=0&&actor.cooldowns[recoverSlot]<=0;
 const dragoniteRoost=actor.name==='Dragonite'&&actor.hp/actor.max<.5&&roostSlot>=0&&actor.cooldowns[roostSlot]<=0;
 const desired=Math.max(actor.r+enemy.r+12,wartortleRest?enemy.r+350:actor.name==='Wartortle'?(wartortleClose?130:300):charmeleonRest?enemy.r+350:actor.name==='Charmeleon'?(charmeleonClose?130:270):ivysaurRest?enemy.r+360:raichuRest?enemy.r+350:actor.name==='Raichu'?(raichuClose?135:280):aeroRoost?enemy.r+390:actor.name==='Aerodactyl'?(aeroRush||effectiveness('Normal',enemy.type)===0?125:280):articunoRoost?enemy.r+390:mewtwoRecover?enemy.r+390:dragoniteRoost?enemy.r+390:scytherRoost?enemy.r+390:arcanineRest?enemy.r+320:arcanineRush?110:seviperVenom?260:venusaurSetup?145:snorlaxRest?enemy.r+280:wantsBeam?actor.height*1.16+enemy.r+120:eeveeCautious?300:ghostAmbush?210:actor.name==='Blastoise'&&enemy.ability==='water-absorb'&&(actor===p?equipped:actor.kit).includes('Bite')?100:actor.name==='Charizard'&&enemy.ability==='flash-fire'&&(actor===p?equipped:actor.kit).includes('Wing Attack')?130:closeRange?80:actor.name==='Charizard'&&enemy.burn>0?265:actor.name==='Charmander'?clawCommit?80:pressBurn?115:230:310),radial=Math.max(-1,Math.min(1,(d-desired)/100));

 const orbit=(arcanineRush?.12:closeRange?.18:.55)*(Math.floor(time/5)%2?1:-1);

 let mx=ax*radial-ay*orbit,my=ay*radial+ax*orbit;
 if(actor.name==='Pinsir'){const kit=actor===p?equipped:actor.kit,close=(actor.pincerCommitUntil||0)>time||kit.some((name,i)=>['Fury Cutter','Bug Bite','X-Scissor'].includes(name)&&actor.cooldowns[i]<=0&&effectiveness('Bug',enemy.type)>0),range=close?110:280,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.1;my=ay*rad+ax*.1;if(actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Electabuzz'){const kit=actor===p?equipped:actor.kit,brick=kit.indexOf('Brick Break'),close=(actor.sparkCommitUntil||0)>time||brick>=0&&actor.cooldowns[brick]<=0&&effectiveness('Fighting',enemy.type)>0,range=close?120:300,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.1;my=ay*rad+ax*.1;if(actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Starmie'){const kit=actor===p?equipped:actor.kit,heal=kit.indexOf('Recover'),rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,340))/100));mx=ax*rad-ay*.25;my=ay*rad+ax*.25;if(actor.hp/actor.max<.55&&heal>=0&&actor.cooldowns[heal]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Chansey'){const kit=actor===p?equipped:actor.kit,heal=kit.indexOf('Soft-Boiled'),slam=kit.indexOf('Body Slam'),healing=actor.hp/actor.max<.55&&heal>=0&&actor.cooldowns[heal]<=0,close=slam>=0&&actor.cooldowns[slam]<=0&&effectiveness('Normal',enemy.type)>0,range=close?130:300,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.1;my=ay*rad+ax*.1;if(healing){mx=-ax;my=-ay;}}
 if(['Rhyhorn','Rhydon'].includes(actor.name)){const kit=actor===p?equipped:actor.kit,close=(actor.hornCommitUntil||0)>time||kit.some((name,i)=>actor.cooldowns[i]<=0&&(name==='Horn Attack'&&effectiveness('Normal',enemy.type)>0||name==='Earthquake'&&effectiveness('Ground',enemy.type)>0||actor.name==='Rhydon'&&name==='Megahorn'&&effectiveness('Bug',enemy.type)>0)),range=close?120:280,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.1;my=ay*rad+ax*.1;if(actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Onix'){const kit=actor===p?equipped:actor.kit,close=(actor.coilCommitUntil||0)>time||kit.some((name,i)=>actor.cooldowns[i]<=0&&(name==='Double-Edge'&&effectiveness('Normal',enemy.type)>0||name==='Earthquake'&&effectiveness('Ground',enemy.type)>0)),range=close?135:280,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.1;my=ay*rad+ax*.1;if(actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Haunter'){const kit=actor===p?equipped:actor.kit,punch=kit.indexOf('Shadow Punch'),close=(actor.specterCommitUntil||0)>time||punch>=0&&actor.cooldowns[punch]<=0&&effectiveness('Ghost',enemy.type)>0,range=close?120:300,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.12;my=ay*rad+ax*.12;if(actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0){mx=-ax;my=-ay;}}
 if(['Gastly','Cloyster'].includes(actor.name)){const range=340,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.25;my=ay*rad+ax*.25;if(actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Dewgong'){const range=330,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.35;my=ay*rad+ax*.35;if(actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Rapidash'){const kit=actor===p?equipped:actor.kit,close=(actor.hoofCommitUntil||0)>time||kit.some((name,i)=>actor.cooldowns[i]<=0&&(name==='Flame Charge'&&enemy.ability!=='flash-fire'||name==='Stomp'&&effectiveness('Normal',enemy.type)>0)),range=close?115:290,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.15;my=ay*rad+ax*.15;if((actor.hoofExitUntil||0)>time||actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Geodude'){const kit=actor===p?equipped:actor.kit,close=(actor.pebbleCommitUntil||0)>time||effectiveness('Normal',enemy.type)>0&&kit.some((name,i)=>['Tackle','Double-Edge'].includes(name)&&actor.cooldowns[i]<=0),range=close?100:260,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.1;my=ay*rad+ax*.1;}
 if(actor.name==='Machoke'){const kit=actor===p?equipped:actor.kit,close=(actor.gripCommitUntil||0)>time||effectiveness('Fighting',enemy.type)>0&&kit.some((name,i)=>['Karate Chop','Brick Break','Submission','Cross Chop'].includes(name)&&actor.cooldowns[i]<=0),range=close?105:280,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.1;my=ay*rad+ax*.1;if(actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Machop'){const kit=actor===p?equipped:actor.kit,close=(actor.chopCommitUntil||0)>time||kit.some((name,i)=>['Karate Chop','Bullet Punch','Cross Chop'].includes(name)&&actor.cooldowns[i]<=0&&effectiveness(moveFor(actor,name).type,enemy.type)>0),range=close?100:250,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.1;my=ay*rad+ax*.1;if(actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Abra'){const range=360,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.4;my=ay*rad+ax*.4;}
 if(actor.name==='Nidoking'){const kit=actor===p?equipped:actor.kit,horn=kit.indexOf('Horn Attack'),quake=kit.indexOf('Earthquake'),mega=kit.indexOf('Megahorn'),sting=kit.indexOf('Poison Sting'),jab=kit.indexOf('Poison Jab'),poisonable=!enemy.type.some(t=>['Poison','Steel'].includes(t))&&enemy.ability!=='immunity',close=(actor.kingCommitUntil||0)>time||horn>=0&&actor.cooldowns[horn]<=0&&effectiveness('Normal',enemy.type)>0||quake>=0&&actor.cooldowns[quake]<=0&&effectiveness('Ground',enemy.type)>0&&(enemy.slow>0||horn<0)||mega>=0&&actor.cooldowns[mega]<=0&&(enemy.poison>0||!poisonable||sting<0)||jab>=0&&actor.cooldowns[jab]<=0&&poisonable,range=close?130:280,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.1;my=ay*rad+ax*.1;if(actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Nidoqueen'){const kit=actor===p?equipped:actor.kit,jab=kit.indexOf('Poison Jab'),quake=kit.indexOf('Earthquake'),poisonable=!enemy.type.some(t=>['Poison','Steel'].includes(t))&&enemy.ability!=='immunity',close=(actor.queenCommitUntil||0)>time||jab>=0&&actor.cooldowns[jab]<=0&&poisonable||quake>=0&&actor.cooldowns[quake]<=0&&effectiveness('Ground',enemy.type)>0&&(enemy.poison>0||!poisonable||jab<0),range=close?130:300,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.12;my=ay*rad+ax*.12;if(actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Fearow'){const kit=actor===p?equipped:actor.kit,ace=kit.indexOf('Aerial Ace'),peck=kit.indexOf('Drill Peck'),close=(actor.beakCommitUntil||0)>time||ace>=0&&actor.cooldowns[ace]<=0||peck>=0&&actor.cooldowns[peck]<=0&&(enemy.slow>0||ace<0),range=close?125:300,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.12;my=ay*rad+ax*.12;if((actor.beakExitUntil||0)>time||actor.hp/actor.max<.5&&roostSlot>=0&&actor.cooldowns[roostSlot]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Pidgeot'){const kit=actor===p?equipped:actor.kit,wing=kit.indexOf('Wing Attack'),dive=kit.indexOf('Double-Edge'),close=(actor.galeCommitUntil||0)>time||wing>=0&&actor.cooldowns[wing]<=0||dive>=0&&actor.cooldowns[dive]<=0&&enemy.slow>0&&effectiveness('Normal',enemy.type)>0,range=close?130:300,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.15;my=ay*rad+ax*.15;if(actor.hp/actor.max<.5&&roostSlot>=0&&actor.cooldowns[roostSlot]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Beedrill'){const kit=actor===p?equipped:actor.kit,jab=kit.indexOf('Poison Jab'),cross=kit.indexOf('X-Scissor'),immune=enemy.type.some(t=>['Poison','Steel'].includes(t))||enemy.ability==='immunity',close=(actor.stingerCommitUntil||0)>time||jab>=0&&actor.cooldowns[jab]<=0&&!immune||cross>=0&&actor.cooldowns[cross]<=0&&(enemy.poison>0||immune||jab<0),range=close?115:280,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.15;my=ay*rad+ax*.15;if(actor.hp/actor.max<.5&&roostSlot>=0&&actor.cooldowns[roostSlot]<=0){mx=-ax;my=-ay;}}
 if(actor.name==='Butterfree'&&actor.hp/actor.max<.5&&roostSlot>=0&&actor.cooldowns[roostSlot]<=0&&d<enemy.r+390){mx=-ax;my=-ay;}
 if(actor.name==='Flareon'){const close=enemy.ability==='flash-fire'||enemy.type.includes('Fire')||enemy.burn>0,range=close?115:240,rad=Math.max(-1,Math.min(1,(d-Math.max(actor.r+enemy.r+12,range))/100));mx=ax*rad-ay*.15;my=ay*rad+ax*.15;if(actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0){mx=-ax;my=-ay;}}

 if(['Jolteon','Vaporeon'].includes(actor.name)&&actor.hp/actor.max<.5&&restSlot>=0&&actor.cooldowns[restSlot]<=0&&d<enemy.r+390){mx=-ax-ay*orbit;my=-ay+ax*orbit;}
 const threat=zones.find(z=>z.owner.side!==actor.side&&z.delay<=0&&z.t<.5&&(z.kind==='blast'?Math.hypot(z.x-actor.x,z.y-actor.y)<z.r+actor.r+35:z.lane&&((actor.x-z.x)*Math.cos(z.a)+(actor.y-z.y)*Math.sin(z.a))>0&&((actor.x-z.x)*Math.cos(z.a)+(actor.y-z.y)*Math.sin(z.a))<(z.length||600)+actor.r&&Math.abs(-(actor.x-z.x)*Math.sin(z.a)+(actor.y-z.y)*Math.cos(z.a))<(z.width||80)/2+actor.r));

 const incoming=shots.find(s=>s.owner.side!==actor.side&&s.delay<=0&&!['melee','radial'].includes(s.m.kind)&&Math.hypot(s.x-actor.x,s.y-actor.y)<130&&((actor.x-s.x)*s.dx+(actor.y-s.y)*s.dy)>0)||enemiesOf(actor).filter(u=>u.charge&&Math.hypot(u.x-actor.x,u.y-actor.y)<u.r+actor.r+180).map(u=>({dx:u.charge.dx,dy:u.charge.dy}))[0];

 if(threat||incoming){

  if(threat?.kind==='blast'){mx=actor.x-threat.x||1;my=actor.y-threat.y||1;}else{const a=threat?.a??Math.atan2(incoming.dy,incoming.dx);mx=-Math.sin(a);my=Math.cos(a);}

  const n=Math.hypot(mx,my)||1;actor.dx=mx/n;actor.dy=my/n;dodge(actor);actor.dx=ax;actor.dy=ay;

 }

 const margin=90;if(actor.x<bounds.x+margin)mx+=1.5;if(actor.x>bounds.x+bounds.w-margin)mx-=1.5;if(actor.y<bounds.y+margin)my+=1.5;if(actor.y>bounds.y+bounds.h-margin)my-=1.5;

 if(actor.stamina<24)actor.autoResting=true;if(actor.stamina>=60)actor.autoResting=false;
 const choices=(actor===p?equipped:actor.kit).map((name,slot)=>{const m=moveFor(actor,name);let score=0;

  if(actor.cooldowns[slot]>0)return {slot,score:-1};

  if(m.kind==='heal')score=actor.hp/actor.max<.55?100:-1;
  else if(m.kind==='utility')score=m.buff?(actor.attackBuffUntil>time?-1:45):m.disable?((enemy.disableResistUntil||0)<=time&&enemy.cooldowns[enemy.lastMoveSlot??0]<1?35:-1):m.targetPoison?(enemy.poison<=0?35:-1):m.haste?(actor.haste<=0&&d>220?30:-1):actor.guard<=0&&actor.hp/actor.max<.7?35:-1;

  else if(m.kind==='melee'||m.kind==='radial')score=d<=(m.reach||100)+enemy.r+(m.dash?75:0)+(m.blink||0)?40+(m.power||0)*.2:-1;

  else if(m.signature==='hyper-beam'&&d<actor.height*1.16+enemy.r+30)score=-1;
  else if(d<Math.min(850,(m.speed||500)*(m.life||1.25)))score=20+(m.power||0)*.12;

  else score=-1;

  if(!['heal','utility'].includes(m.kind)){const multiplier=effectiveness(m.type,enemy.type);if(multiplier===0)score=-1;else if(score>0)score+=(Math.min(2,multiplier)-1)*15;}
  if(score>0&&m.detonate){const mark=enemy.marks[m.detonate];score+=mark&&mark.expires>=time?mark.stacks*20:-15;}

  if(score>0&&m.mark)score+=15;

  if(score>0&&enemy.recovery>0&&m.windup)score+=15;
  if(actor.name==='Pikachu'&&score>0){
   const kit=actor===p?equipped:actor.kit,mark=enemy.marks.static;
   const builderWait=Math.min(Infinity,...kit.map((name,slot)=>moves[name].mark==='static'&&effectiveness(moves[name].type,enemy.type)>0?actor.cooldowns[slot]:Infinity));
   score=Arena3D.speciesTactics.pikachuMoveScore(score,m,{time,distance:d,builderWait,stacks:mark?.stacks||0,expires:mark?.expires||0,enemyHp:enemy.hp,enemyMax:enemy.max,enemyWindup:enemy.windup||0,enemyInv:enemy.inv,enemyRecovery:enemy.recovery||0});
  }


  if(actor.name==='Squirtle'&&score>0){
   const kit=actor===p?equipped:actor.kit,setupWait=Math.min(Infinity,...kit.map((name,slot)=>moves[name].slow&&effectiveness(moves[name].type,enemy.type)>0?actor.cooldowns[slot]:Infinity));
   score=Arena3D.speciesTactics.squirtleMoveScore(score,m,{distance:d,setupWait,guard:actor.guard,enemySlow:enemy.slow,enemyWindup:enemy.windup||0,enemyInv:enemy.inv,enemyRecovery:enemy.recovery||0,enemyHp:enemy.hp,enemyMax:enemy.max});
  }

  if(actor.name==='Bulbasaur'&&score>0){
   const kit=actor===p?equipped:actor.kit,setupWait=Math.min(Infinity,...kit.map((name,slot)=>moves[name].root&&d<=(moves[name].reach||100)+enemy.r&&effectiveness(moves[name].type,enemy.type)>0?actor.cooldowns[slot]:Infinity));
   score=Arena3D.speciesTactics.bulbasaurMoveScore(score,m,{hp:actor.hp,max:actor.max,controlled:enemy.slow>0||enemy.root>0,setupWait});
  }

  if(actor.name==='Charmander'&&score>0){
   const kit=actor===p?equipped:actor.kit,emberSlot=kit.indexOf('Ember');
   score=Arena3D.speciesTactics.charmanderMoveScore(score,m,{distance:d,radius:enemy.r,burn:enemy.burn,burnable:!enemy.type.includes('Fire')&&enemy.ability!=='flash-fire',fireImmune:enemy.ability==='flash-fire',emberWait:emberSlot<0?Infinity:actor.cooldowns[emberSlot],hp:enemy.hp,max:enemy.max});
  }

  if(actor.name==='Psyduck'&&(score>0||m.dazeDisable)){
   score=Arena3D.speciesTactics.psyduckMoveScore(score,m,{distance:d,radius:enemy.r,stacks:psyduckDaze(actor,enemy),slow:enemy.slow,enemyInv:enemy.inv,enemyRecovery:enemy.recovery||0,enemyWindup:enemy.windup||0,lastMove:enemy.lastMoveSlot!==undefined,pending:!!enemy.cast,disableBlocked:(enemy.disableResistUntil||0)>time||enemy.raidBoss&&(enemy.interruptCD||0)>0,enemyWait:enemy.cooldowns[enemy.cast?.slot??enemy.lastMoveSlot??0],waterMultiplier:enemy.ability==='water-absorb'?0:effectiveness('Water',enemy.type),psychicMultiplier:effectiveness('Psychic',enemy.type)});
   if(m.dazeDisable&&multiMatch?.war&&!Arena3D.theatre.clearPath(actor,enemy,multiMatch.field.covers))score=-1;
  }

  if(actor.name==='Seviper'&&score>0){
   const kit=actor===p?equipped:actor.kit,tailSlot=kit.indexOf('Poison Tail');
   score=Arena3D.speciesTactics.seviperMoveScore(score,m,{distance:d,poison:enemy.poison,poisonable:!enemy.type.includes('Poison')&&!enemy.type.includes('Steel')&&enemy.ability!=='immunity',tailWait:tailSlot<0?Infinity:actor.cooldowns[tailSlot],buff:actor.attackBuffUntil>time,stamina:actor.stamina,enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyHp:enemy.hp,enemyMax:enemy.max});
  }

  if(actor.name==='Venusaur'&&score>0){
   score=Arena3D.speciesTactics.venusaurMoveScore(score,m,{distance:d,control:Math.max(enemy.root,enemy.slow),setupWait:vineSlot<0?Infinity:actor.cooldowns[vineSlot],hp:actor.hp,max:actor.max,enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0});
  }

  if(actor.name==='Blastoise'&&score>0){
   const kit=actor===p?equipped:actor.kit,pulseSlot=kit.indexOf('Water Pulse');
   score=Arena3D.speciesTactics.blastoiseMoveScore(score,m,{distance:d,slow:enemy.slow,setupWait:pulseSlot<0?Infinity:actor.cooldowns[pulseSlot],waterImmune:enemy.ability==='water-absorb',enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyHp:enemy.hp,enemyMax:enemy.max});
  }

  if(actor.name==='Charizard'&&score>0){
   const kit=actor===p?equipped:actor.kit,emberSlot=kit.indexOf('Ember');
   score=Arena3D.speciesTactics.charizardMoveScore(score,m,{distance:d,burn:enemy.burn,burnable:!enemy.type.includes('Fire')&&enemy.ability!=='flash-fire',fireImmune:enemy.ability==='flash-fire',setupWait:emberSlot<0?Infinity:actor.cooldowns[emberSlot],enemyInv:enemy.inv,enemyHp:enemy.hp,enemyMax:enemy.max});
  }

  if(actor.name==='Eevee'&&score>0){
   const kit=actor===p?equipped:actor.kit;
   score=Arena3D.speciesTactics.eeveeMoveScore(score,m,{hp:actor.hp,max:actor.max,enemyHp:enemy.hp,enemyMax:enemy.max,enemyRecovery:enemy.recovery||0,haste:actor.haste,quickEquipped:kit.includes('Quick Attack'),comboReady:(actor.quickAttackHits?.get(enemy.uid)||0)>time});
  }

  if(actor.name==='Alakazam'&&score>0){
   const kit=actor===p?equipped:actor.kit,mark=enemy.marks.focus,builderWait=Math.min(Infinity,...kit.map((name,slot)=>moves[name].mark==='focus'?actor.cooldowns[slot]:Infinity));
   score=Arena3D.speciesTactics.alakazamMoveScore(score,m,{distance:d,time,stacks:mark?.stacks||0,expires:mark?.expires||0,builderWait,enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyHp:enemy.hp,enemyMax:enemy.max});
  }

  if(actor.name==='Gengar'&&score>0)score=Arena3D.speciesTactics.gengarMoveScore(score,m,{debuffed:enemy.poison>0||enemy.burn>0||enemy.slow>0||enemy.root>0,poisonable:!enemy.type.includes('Poison')&&!enemy.type.includes('Steel')&&enemy.ability!=='immunity',recovery:enemy.recovery||0,setupPending:shots.some(s=>s.owner===actor&&s.m.poison)});

  if(actor.name==='Vaporeon'&&score>0){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Water Pulse');score=Arena3D.speciesTactics.vaporeonMoveScore(score,m,{distance:d,radius:enemy.r,slow:enemy.slow,setupWait:slot<0?Infinity:actor.cooldowns[slot],waterMultiplier:enemy.ability==='water-absorb'?0:effectiveness('Water',enemy.type),iceMultiplier:effectiveness('Ice',enemy.type),enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Jolteon'&&score>0){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Thunder Shock'),mark=enemy.marks.static;score=Arena3D.speciesTactics.jolteonMoveScore(score,m,{distance:d,radius:enemy.r,slow:enemy.slow,stacks:mark&&mark.expires>=time?mark.stacks:0,setupWait:slot<0?Infinity:actor.cooldowns[slot],electricImmune:effectiveness('Electric',enemy.type)===0||['volt-absorb','lightning-rod','motor-drive'].includes(enemy.ability),enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Flareon'&&score>0){if(m.kind==='heal')score=enemy.windup<=0&&d>enemy.r+330?score+40:-1;else if(m.type==='Fire'&&enemy.ability==='flash-fire')score=-1;else if(m.name==='Bite')score=d>(m.reach||125)+enemy.r+10?-1:score+(enemy.burn>0||enemy.ability==='flash-fire'||enemy.type.includes('Fire')?110:35);else if(m.name==='Ember')score+=enemy.burn<=0&&!enemy.type.includes('Fire')?70:-20;else if(m.name==='Flamethrower')score=d>360+enemy.r?-1:score+(enemy.slow>0?110:40);else if(m.name==='Fire Blast')score+=enemy.burn>0||enemy.recovery>.8?100:-30;}
  if(actor.name==='Butterfree'&&score>0){const arrival=(m.windup||0)+d/(m.speed||600);if(m.kind==='heal')score=enemy.windup<=0&&(d>enemy.r+330||enemy.recovery>1.7||enemy.stun>1.7)?score+50:-1;else if(effectiveness(m.type,enemy.type)===0||enemy.inv>arrival)score=-1;else if(m.name==='Air Slash')score+=enemy.slow<1.4?90:-15;else if(m.name==='Bug Buzz')score+=enemy.slow>arrival||enemy.recovery>arrival||enemy.windup>arrival?120:20;else if(m.name==='Confusion')score+=effectiveness('Psychic',enemy.type)>effectiveness('Bug',enemy.type)?60:10;}
  if(actor.name==='Beedrill'&&score>0){const slot=(actor===p?equipped:actor.kit).indexOf('Poison Jab');score=Arena3D.speciesTactics.beedrillMoveScore(score,m,{distance:d,radius:enemy.r,poison:enemy.poison,poisonable:!enemy.type.some(t=>['Poison','Steel'].includes(t))&&enemy.ability!=='immunity',poisonMultiplier:effectiveness('Poison',enemy.type),setupWait:slot<0?Infinity:actor.cooldowns[slot],enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Pidgeot'&&score>0)score=Arena3D.speciesTactics.pidgeotMoveScore(score,m,{distance:d,radius:enemy.r,slow:enemy.slow,healthRatio:actor.hp/actor.max,normalMultiplier:effectiveness('Normal',enemy.type),flyingMultiplier:effectiveness('Flying',enemy.type),enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});
  if(actor.name==='Fearow'&&score>0){const slot=(actor===p?equipped:actor.kit).indexOf('Aerial Ace');score=Arena3D.speciesTactics.fearowMoveScore(score,m,{distance:d,radius:enemy.r,slow:enemy.slow,normalMultiplier:effectiveness('Normal',enemy.type),setupWait:slot<0?Infinity:actor.cooldowns[slot],exiting:(actor.beakExitUntil||0)>time,enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Nidoqueen'&&score>0)score=Arena3D.speciesTactics.nidoqueenMoveScore(score,m,{distance:d,radius:enemy.r,poison:enemy.poison,poisonable:!enemy.type.some(t=>['Poison','Steel'].includes(t))&&enemy.ability!=='immunity',poisonMultiplier:effectiveness('Poison',enemy.type),groundMultiplier:effectiveness('Ground',enemy.type),airborne:Arena3D.dodges.dodgeLift(enemy.dodgeMotion,enemy.height)>8,enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});
  if(actor.name==='Nidoking'&&score>0){const slot=(actor===p?equipped:actor.kit).indexOf('Poison Sting');score=Arena3D.speciesTactics.nidokingMoveScore(score,m,{distance:d,radius:enemy.r,poison:enemy.poison,slow:enemy.slow,poisonable:!enemy.type.some(t=>['Poison','Steel'].includes(t))&&enemy.ability!=='immunity',poisonMultiplier:effectiveness('Poison',enemy.type),normalMultiplier:effectiveness('Normal',enemy.type),groundMultiplier:effectiveness('Ground',enemy.type),airborne:Arena3D.dodges.dodgeLift(enemy.dodgeMotion,enemy.height)>8,setupWait:slot<0?Infinity:actor.cooldowns[slot],enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Abra'){const slot=(actor===p?equipped:actor.kit).indexOf('Confusion'),mark=enemy.marks.focus;if(m.name==='Reflect')score=actor.guard>0?-1:actor.hp/actor.max<.7||enemy.windup>0||d<enemy.r+250?75:-1;if(score>0)score=Arena3D.speciesTactics.abraMoveScore(score,m,{distance:d,radius:enemy.r,stacks:mark&&mark.expires>=time?mark.stacks:0,guard:actor.guard,setupWait:slot<0?Infinity:actor.cooldowns[slot],psychicMultiplier:effectiveness('Psychic',enemy.type),ghostMultiplier:effectiveness('Ghost',enemy.type),enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Machamp'&&score>0){
   const kit=actor===p?equipped:actor.kit,builderWait=Math.min(Infinity,...kit.map((name,slot)=>['Mach Punch','Bullet Punch'].includes(name)?actor.cooldowns[slot]:Infinity));
   score=Arena3D.speciesTactics.machampMoveScore(score,m,{distance:d,radius:enemy.r,speed:actor.speed,combo:actor.comboUntil>=time?actor.combo:0,builderWait,counterReady:(actor.counterOpenings?.get(enemy.uid)||0)>time,enemyInv:enemy.inv,enemyStun:enemy.stun,enemyRecovery:enemy.recovery||0,enemyWindup:enemy.windup||0});
  }

  if(actor.name==='Wartortle'&&score>0){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Water Pulse');score=Arena3D.speciesTactics.wartortleMoveScore(score,m,{distance:d,radius:enemy.r,slow:enemy.slow,setupWait:slot<0?Infinity:actor.cooldowns[slot],waterMultiplier:enemy.ability==='water-absorb'?0:effectiveness('Water',enemy.type),iceMultiplier:effectiveness('Ice',enemy.type),enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Charmeleon'&&score>0){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Metal Claw'),mark=enemy.marks.heat;score=Arena3D.speciesTactics.charmeleonMoveScore(score,m,{distance:d,radius:enemy.r,heat:mark&&mark.expires>=time?mark.stacks:0,burn:enemy.burn,burnable:!enemy.type.includes('Fire')&&enemy.ability!=='flash-fire',fireImmune:enemy.ability==='flash-fire',clawWait:slot<0?Infinity:actor.cooldowns[slot],enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Ivysaur'&&score>0){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Poison Powder');score=Arena3D.speciesTactics.ivysaurMoveScore(score,m,{distance:d,radius:enemy.r,poison:enemy.poison,poisonable:pollenAffects(enemy),slow:enemy.slow,root:enemy.root,setupWait:slot<0?Infinity:actor.cooldowns[slot],enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Raichu'&&score>0){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Thunder Shock'),mark=enemy.marks.static;score=Arena3D.speciesTactics.raichuMoveScore(score,m,{distance:d,radius:enemy.r,stacks:mark&&mark.expires>=time?mark.stacks:0,setupWait:slot<0?Infinity:actor.cooldowns[slot],electricMultiplier:effectiveness('Electric',enemy.type),enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Aerodactyl'&&score>0){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Rock Throw');score=Arena3D.speciesTactics.aerodactylMoveScore(score,m,{distance:d,radius:enemy.r,slow:enemy.slow,setupWait:slot<0?Infinity:actor.cooldowns[slot],normalMultiplier:effectiveness('Normal',enemy.type),flyingMultiplier:effectiveness('Flying',enemy.type),enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Articuno'&&score>0){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Icy Wind');score=Arena3D.speciesTactics.articunoMoveScore(score,m,{distance:d,radius:enemy.r,slow:enemy.slow,setupWait:slot<0?Infinity:actor.cooldowns[slot],iceMultiplier:effectiveness('Ice',enemy.type),flyingMultiplier:effectiveness('Flying',enemy.type),enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Mewtwo'&&score>0){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Confusion'),mark=enemy.marks.focus;score=Arena3D.speciesTactics.mewtwoMoveScore(score,m,{distance:d,radius:enemy.r,stacks:mark&&mark.expires>=time?mark.stacks:0,slow:enemy.slow,setupWait:slot<0?Infinity:actor.cooldowns[slot],psychicMultiplier:effectiveness('Psychic',enemy.type),ghostMultiplier:effectiveness('Ghost',enemy.type),enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Dragonite'&&score>0){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Dragon Breath');score=Arena3D.speciesTactics.dragoniteMoveScore(score,m,{distance:d,radius:enemy.r,slow:enemy.slow,setupWait:slot<0?Infinity:actor.cooldowns[slot],dragonMultiplier:effectiveness('Dragon',enemy.type),flyingMultiplier:effectiveness('Flying',enemy.type),enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Scyther'&&score>0){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Fury Cutter'),mark=actor.bladeMarks?.get(enemy.uid);score=Arena3D.speciesTactics.scytherMoveScore(score,m,{distance:d,radius:enemy.r,time,stacks:scytherCuts(actor,enemy),expires:mark?.expires||0,builderWait:slot<0?Infinity:actor.cooldowns[slot],bugMultiplier:effectiveness('Bug',enemy.type),flyingMultiplier:effectiveness('Flying',enemy.type),enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}

  if(actor.name==='Lapras'&&score>0){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Water Pulse');score=Arena3D.speciesTactics.laprasMoveScore(score,m,{distance:d,radius:enemy.r,slow:enemy.slow,setupWait:slot<0?Infinity:actor.cooldowns[slot],waterMultiplier:enemy.ability==='water-absorb'?0:effectiveness('Water',enemy.type),iceMultiplier:effectiveness('Ice',enemy.type),enemyInv:enemy.inv,enemyRecovery:enemy.recovery||0,enemyWindup:enemy.windup||0,enemyStun:enemy.stun});}

  if(actor.name==='Ninetales'&&score>0){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Ember');score=Arena3D.speciesTactics.ninetalesMoveScore(score,m,{distance:d,radius:enemy.r,burn:enemy.burn,burnable:!enemy.type.includes('Fire')&&enemy.ability!=='flash-fire',fireImmune:enemy.ability==='flash-fire',ghostImmune:effectiveness('Ghost',enemy.type)===0,foxfire:actor.foxfireReady||0,status:enemy.burn>0||enemy.poison>0||enemy.slow>0||enemy.root>0,setupWait:slot<0?Infinity:actor.cooldowns[slot],slow:enemy.slow,enemyInv:enemy.inv,enemyRecovery:enemy.recovery||0,enemyWindup:enemy.windup||0,enemyStun:enemy.stun});}

  if(actor.name==='Arcanine'&&score>0){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Ember');score=Arena3D.speciesTactics.arcanineMoveScore(score,m,{distance:d,radius:enemy.r,burn:enemy.burn,burnable:!enemy.type.includes('Fire')&&enemy.ability!=='flash-fire',fireImmune:enemy.ability==='flash-fire',setupWait:slot<0?Infinity:actor.cooldowns[slot],enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}

  if(actor.name==='Snorlax'&&score>0){
   const kit=actor===p?equipped:actor.kit,lickSlot=kit.indexOf('Lick'),setupWait=lickSlot<0||effectiveness('Ghost',enemy.type)===0?Infinity:actor.cooldowns[lickSlot];
   score=Arena3D.speciesTactics.snorlaxMoveScore(score,m,{distance:d,radius:enemy.r,guard:actor.guard,setupWait,slow:enemy.slow,enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});
  }

  if(actor.name==='Machop'&&score>0){const mark=actor.chopMarks?.get(enemy.uid),rhythm=machopRhythm(actor,enemy);if(m.kind==='heal')score=d>enemy.r+330&&enemy.windup<=0?score+50:-1;else if(effectiveness(m.type,enemy.type)===0)score=-1;else if(m.kind==='melee'&&d>(m.reach||120)+enemy.r+10)score=-1;else if(['Karate Chop','Bullet Punch'].includes(m.name))score+=rhythm&&mark.last!==m.name?140:35;else if(m.name==='Cross Chop')score+=rhythm===2?200:-50;}
  if(actor.name==='Machoke'&&score>0){const slot=(actor===p?equipped:actor.kit).indexOf('Brick Break');score=Arena3D.speciesTactics.machokeMoveScore(score,m,{distance:d,radius:enemy.r,grip:machokeGrip(actor,enemy),slow:enemy.slow,setupWait:slot<0?Infinity:actor.cooldowns[slot],healthRatio:actor.hp/actor.max,fightingMultiplier:effectiveness('Fighting',enemy.type),enemyInv:enemy.inv,enemyWindup:enemy.windup||0,enemyRecovery:enemy.recovery||0,enemyStun:enemy.stun});}
  if(actor.name==='Geodude'){const kit=actor===p?equipped:actor.kit,slot=kit.indexOf('Iron Defense'),edge=kit.indexOf('Double-Edge');if(m.name==='Iron Defense')score=actor.guard<=0&&(actor.hp/actor.max<.7||enemy.windup>0||effectiveness('Normal',enemy.type)>0&&edge>=0&&actor.cooldowns[edge]<=.5&&d<enemy.r+220)?70:-1;if(score>0)score=Arena3D.speciesTactics.geodudeMoveScore(score,m,{distance:d,radius:enemy.r,guard:actor.guard,slow:enemy.slow,shieldWait:slot<0?Infinity:actor.cooldowns[slot],normalMultiplier:effectiveness('Normal',enemy.type),enemyInv:enemy.inv});}
  if(actor.name==='Rapidash'&&score>0){const slot=(actor===p?equipped:actor.kit).indexOf('Flame Charge');score=Arena3D.speciesTactics.rapidashMoveScore(score,m,{distance:d,radius:enemy.r,haste:actor.haste,burn:enemy.burn,fireImmune:enemy.ability==='flash-fire',normalMultiplier:effectiveness('Normal',enemy.type),chargeWait:slot<0?Infinity:actor.cooldowns[slot],exiting:(actor.hoofExitUntil||0)>time,enemyInv:enemy.inv,enemyWindup:enemy.windup||0});}
  if(actor.name==='Dewgong'&&score>0){const slot=(actor===p?equipped:actor.kit).indexOf('Aurora Beam');score=Arena3D.speciesTactics.dewgongMoveScore(score,m,{distance:d,radius:enemy.r,weakFor:Math.max(0,(enemy.attackWeakenUntil||0)-time),slow:enemy.slow,auroraWait:slot<0?Infinity:actor.cooldowns[slot],waterImmune:enemy.ability==='water-absorb',enemyInv:enemy.inv,enemyWindup:enemy.windup||0});}
  if(actor.name==='Pinsir'&&score>0){if(m.kind==='heal')score=d>enemy.r+330&&enemy.windup<=0?score+50:-1;else if(effectiveness(m.type,enemy.type)===0)score=-1;else if(m.kind==='melee'&&d>(m.reach||130)+enemy.r+10)score=-1;else if(['Bug Bite','X-Scissor'].includes(m.name))score+=enemy.slow>(m.windup||0)?180:10;else if(['Rock Throw','Fury Cutter'].includes(m.name))score+=enemy.slow<1.5?120:10;}
  if(actor.name==='Electabuzz'&&score>0){const mark=enemy.marks.static,stacks=mark&&mark.expires>=time?mark.stacks:0,immune=effectiveness('Electric',enemy.type)===0||['volt-absorb','lightning-rod','motor-drive'].includes(enemy.ability);if(m.kind==='heal')score=d>enemy.r+330&&enemy.windup<=0?score+50:-1;else if(m.type==='Electric'&&immune||effectiveness(m.type,enemy.type)===0)score=-1;else if(m.name==='Brick Break')score=d>(m.reach||135)+enemy.r+10?-1:score+(immune?180:35);else if(m.name==='Thunder Shock')score+=stacks<2?130:5;else if(['Electro Ball','Thunderbolt'].includes(m.name))score+=stacks>=2?180:10;}
  if(actor.name==='Starmie'&&score>0){if(m.kind==='heal')score=d>enemy.r+330&&enemy.windup<=0?score+100:-1;else if(m.type==='Water'&&enemy.ability==='water-absorb'||effectiveness(m.type,enemy.type)===0)score=-1;else if(m.name==='Water Gun')score+=enemy.slow<1.5?130:10;else if(m.name==='Hydro Pump')score+=enemy.slow>(m.windup||0)+d/(m.speed||600)?180:20;else if(m.name==='Psychic')score+=enemy.ability==='water-absorb'?180:30;}
  if(actor.name==='Chansey'&&score>0){if(m.kind==='heal')score=d>enemy.r+330&&enemy.windup<=0?score+100:-1;else if(effectiveness(m.type,enemy.type)===0)score=-1;else if(m.name==='Body Slam')score=d>(m.reach||170)+enemy.r-15?-1:score+(enemy.slow>m.windup?180:20);else if(m.name==='Swift')score+=enemy.slow<1.5?130:10;else if(m.name==='Shadow Ball')score+=effectiveness('Normal',enemy.type)===0?180:30;}
  if(actor.name==='Rhydon'&&score>0)score=Arena3D.speciesTactics.rhydonMoveScore(score,m,{distance:d,radius:enemy.r,slow:enemy.slow,normalMultiplier:effectiveness('Normal',enemy.type),groundMultiplier:effectiveness('Ground',enemy.type),bugMultiplier:effectiveness('Bug',enemy.type),airborne:Arena3D.dodges.dodgeLift(enemy.dodgeMotion,enemy.height)>8,enemyInv:enemy.inv,enemyWindup:enemy.windup||0});
  if(actor.name==='Rhyhorn'&&score>0)score=Arena3D.speciesTactics.rhyhornMoveScore(score,m,{distance:d,radius:enemy.r,slow:enemy.slow,normalMultiplier:effectiveness('Normal',enemy.type),groundMultiplier:effectiveness('Ground',enemy.type),airborne:Arena3D.dodges.dodgeLift(enemy.dodgeMotion,enemy.height)>8,enemyInv:enemy.inv,enemyWindup:enemy.windup||0});
  if(actor.name==='Onix'&&score>0)score=Arena3D.speciesTactics.onixMoveScore(score,m,{distance:d,radius:enemy.r,slow:enemy.slow,normalMultiplier:effectiveness('Normal',enemy.type),groundMultiplier:effectiveness('Ground',enemy.type),airborne:Arena3D.dodges.dodgeLift(enemy.dodgeMotion,enemy.height)>8,enemyInv:enemy.inv,enemyWindup:enemy.windup||0});
  if(actor.name==='Haunter'&&score>0){const slot=(actor===p?equipped:actor.kit).indexOf('Night Shade');score=Arena3D.speciesTactics.haunterMoveScore(score,m,{distance:d,radius:enemy.r,slow:enemy.slow,ghostMultiplier:effectiveness('Ghost',enemy.type),poisonMultiplier:effectiveness('Poison',enemy.type),setupWait:slot<0?Infinity:actor.cooldowns[slot],enemyInv:enemy.inv,enemyWindup:enemy.windup||0});}
  if(actor.name==='Gastly'&&score>0){const slot=(actor===p?equipped:actor.kit).indexOf('Sludge Bomb');score=Arena3D.speciesTactics.gastlyMoveScore(score,m,{distance:d,radius:enemy.r,poison:enemy.poison,poisonable:!enemy.type.some(t=>['Poison','Steel'].includes(t))&&enemy.ability!=='immunity',ghostMultiplier:effectiveness('Ghost',enemy.type),poisonMultiplier:effectiveness('Poison',enemy.type),setupWait:slot<0?Infinity:actor.cooldowns[slot],enemyInv:enemy.inv,enemyWindup:enemy.windup||0});}
  if(actor.name==='Cloyster'&&score>0){const slot=(actor===p?equipped:actor.kit).indexOf('Icicle Spear');score=Arena3D.speciesTactics.cloysterMoveScore(score,m,{distance:d,radius:enemy.r,slow:enemy.slow,spearWait:slot<0?Infinity:actor.cooldowns[slot],normalMultiplier:effectiveness('Normal',enemy.type),waterImmune:enemy.ability==='water-absorb',enemyInv:enemy.inv,enemyWindup:enemy.windup||0});}
  return {slot,score};

 }).sort((a,b)=>b.score-a.score);

 if((!plan||plan.fire||['heal','utility'].includes(moves[(actor===p?equipped:actor.kit)[choices[0]?.slot]]?.kind))&&choices[0]?.score>0&&(!actor.autoResting||(moves[(actor===p?equipped:actor.kit)[choices[0].slot]].kind==='heal'&&actor.hp/actor.max<.25)))castAbility(choices[0].slot,actor,enemy);

 return plan&&!threat&&!incoming?{mx:plan.dx,my:plan.dy}:{mx,my};

}



function liveFighters(){return multiMatch?multiMatch.units.filter(u=>u.state==='active'&&u.hp>0):[p,b].filter(Boolean);}
function enemiesOf(actor){return multiMatch?liveFighters().filter(u=>u.side!==actor.side):[actor===b?p:b].filter(Boolean);}
function opponentFor(actor){
 if(multiMatch?.warPlans?.has(actor.uid)){const target=multiMatch.units.find(u=>u.uid===multiMatch.warPlans.get(actor.uid).target&&u.hp>0);if(target)return target;}
 if(!multiMatch)return actor===b?p:b;
 const enemies=enemiesOf(actor),current=enemies.find(u=>u.uid===actor.targetId);
 if(current&&actor.targetUntil>time)return current;
 let best,score=Infinity;
 for(const enemy of enemies){const pressure=liveFighters().filter(u=>u!==actor&&u.side===actor.side&&u.targetId===enemy.uid).length;const candidate=Math.hypot(enemy.x-actor.x,enemy.y-actor.y)+pressure*90;if(candidate<score){score=candidate;best=enemy;}}
 actor.targetId=best?.uid;actor.targetUntil=time+1.7;return best;
}
function opponentParty(){return opponentSource==='custom'?[...customOpponents]:[...chosenTrainer().team];}
function syncMultiSetup(){
 for(const id of ['activeSlots','opponentSource','formation'])$(id).disabled=running||teamLoading;
 $('activeSlots').value=String(activeSlots);$('opponentSource').value=opponentSource;
 $('activeSlotsPanel').hidden=arenaMode!=='teams';$('opponentSetup').hidden=arenaMode!=='teams';$('customOpponentPanel').hidden=opponentSource!=='custom'||arenaMode!=='teams';
 for(let i=0;i<6;i++){const field=$('enemySlot'+i);field.innerHTML=(i?'<option value="">Empty slot</option>':'')+Object.keys(species).map(n=>`<option>${n}</option>`).join('');field.value=customOpponents[i]||'';field.disabled=running||teamLoading;}
 $('controlPanel').hidden=!multiMatch;
}
function syncMultiHud(){
 const target=opponentFor(p);if(target)b=multiMatch.raid?multiMatch.units.find(u=>u.raidBoss):target;
 const summary=side=>multiMatch.units.filter(u=>u.side===side).map(u=>u.name+(u.hp<=0?' ✕':u.state==='active'?' '+Math.ceil(u.hp)+'HP'+(u===p?' ★':''):u.state==='entering'?' ↗':' ○')).join(' · ');
 $('teamSummary').textContent=summary(0);$('opponentSummary').textContent=summary(1);$('controlPanel').hidden=false;
 const allies=liveFighters().filter(u=>u.side===0),key=allies.map(u=>u.uid).join(':');
 if($('controlledFighter').membersKey!==key){$('controlledFighter').innerHTML=allies.map(u=>`<option value="${u.uid}">${u.name}</option>`).join('');$('controlledFighter').membersKey=key;}
 $('controlledFighter').value=String(p.uid);$('controlledFighter').disabled=!running||!allies.length;
}
function selectControlled(uid){
 const next=liveFighters().find(u=>u.side===0&&u.uid===Number(uid));if(!next)return false;
 clearCombatInput();p=next;selected=next.name;equipped=[...next.kit];editMember=next.teamIndex;
 const target=opponentFor(next);if(target){b=multiMatch?.raid?multiMatch.units.find(u=>u.raidBoss):target;$('boss').value=b.name;}
 refreshFighter();equipped=[...next.kit];matchup();hud();return true;
}
function enterFighter(unit,slot){
 unit.slot=slot;unit.state='active';const anchor=multiMatch?.spawns?.[unit.side]?.[slot];unit.x=anchor?.x??(unit.side?900:200);unit.y=anchor?.y??(190+slot*75);unit.dx=unit.side?-1:1;unit.dy=0;
 unit.vx=unit.vy=unit.moveX=unit.moveY=0;
}
function planTeamField(){
 const active=liveFighters(),profiles=active.map(unit=>({heightM:Math.max(...multiMatch.units.filter(u=>u.side===unit.side).map(u=>u.heightM)),class:unit.combatRole}));
 const deployed=active.map((u,i)=>({id:u.uid,s:i,t:u.side,x:u.x,y:u.y,role:u.combatRole}));
 const layout=Arena3D.deployment.formDeployment(deployed,profiles,$('formation')?.value||'line');
 bounds.w=Math.max(984*arenaScale,layout.width);bounds.h=Math.max(510*arenaScale,layout.height);bounds.x=550-bounds.w/2;bounds.y=377-bounds.h/2;multiMatch.spawns=[[],[]];
 for(const placement of layout.placements){const unit=active.find(u=>u.uid===placement.id);unit.x=placement.x-layout.width/2+550;unit.y=placement.y-layout.height/2+377;multiMatch.spawns[unit.side][unit.slot]={x:unit.x,y:unit.y};}
 view.setFieldSize?.(bounds.w,bounds.h);
}
function warField(){
 const rules=$('warRules').value||'free',terrain=rules==='theatre'?$('warTerrain').value:'open',field=Arena3D.theatre.createBattlefield(terrain,bounds.w,bounds.h);
 for(const cover of field.covers){cover.x+=bounds.x;cover.y+=bounds.y;}for(const point of field.points){point.x+=bounds.x;point.y+=bounds.y;}
 if(rules!=='theatre')field.points=[];return field;
}
function armyLayout(units){
 const profiles=units.map(u=>({heightM:u.heightM,class:u.role||u.combatRole})),deployed=units.map((u,i)=>({id:u.uid,s:i,t:u.side,x:u.x,y:u.y,role:u.role})),formation=$('warFormation').value;
 const layout=formation==='grid'||!formation?Arena3D.deployment.fitDeployment(deployed,profiles):Arena3D.deployment.formDeployment(deployed,profiles,formation);
 bounds.w=Math.max(984*arenaScale,layout.width);bounds.h=Math.max(510*arenaScale,layout.height);bounds.x=550-bounds.w/2;bounds.y=377-bounds.h/2;
 for(const placement of layout.placements){const unit=units.find(u=>u.uid===placement.id);unit.x=placement.x-layout.width/2+550;unit.y=placement.y-layout.height/2+377;}
 view.setFieldSize?.(bounds.w,bounds.h);
}
function armyInterface(){
 $('warPanel').hidden=arenaMode!=='war';$('fighterSetup').hidden=arenaMode==='war';$('formationPanel').hidden=arenaMode==='war';
 if(arenaMode!=='war')return;
 for(const id of ['scenarioName','exportScenario','importScenario','scenarioFile','warRules','warTerrain','warFormation','armyTeam','armySpecies','armyCount','armyRole','armyStrategy','addArmy','applyArmy','removeArmyUnit','rebuildArmy','clearArmy','warPreset'])$(id).disabled=running||teamLoading;
 const counts=[0,1].map(side=>armyDraft.filter(u=>u.side===side).length);$('armySummary').textContent=`Blue ${counts[0]} · Red ${counts[1]} · ${armyDraft.length} / 160 Pokémon`;
 $('armyGroups').innerHTML=armyGroups.map(g=>{const members=armyDraft.filter(u=>u.cohort===g.id),roles=new Set(members.map(u=>u.role)),strategies=new Set(members.map(u=>u.strategy));return `<div>${g.side?'Red':'Blue'} · ${g.name} × ${g.count} · ${roles.size>1?'Mixed roles':[...roles][0]||g.role||species[g.name].combatRole} · ${strategies.size>1?'Mixed strategies':[...strategies][0]||g.strategy} <button data-army-group="${g.id}" ${running?'disabled':''}>Remove group</button></div>`;}).join('');
 for(const button of $('armyGroups').querySelectorAll('button'))button.onclick=()=>{if(running)return;const id=Number(button.dataset.armyGroup);armyGroups=armyGroups.filter(g=>g.id!==id);prepareArmyPreview(true);};
}
function prepareArmyPreview(rebuild=true){
 if(gameDisposed||running)return;clearCombatInput();waterTrails=[];
 if(rebuild){const previous=new Map(armyGroups.map(group=>[group.id,armyDraft.filter(u=>u.cohort===group.id&&u.name===group.name&&u.side===group.side)]));armyDraft=[];for(const group of armyGroups)for(let index=0;index<group.count;index++){const existing=previous.get(group.id)?.[index],unit=existing||entity(group.name,0,0,false,group.side);Object.assign(unit,{cohort:group.id,teamIndex:armyDraft.filter(u=>u.side===group.side).length,state:'active',role:existing?.role||group.role||species[group.name].combatRole,strategy:existing?.strategy||group.strategy,slot:index});armyDraft.push(unit);}armyLayout(armyDraft);if(!armyDraft.some(u=>u.uid===armyPicked))armyPicked=null;}
 multiMatch={war:true,raid:false,limit:160,units:armyDraft,waiting:[],result:null,rules:$('warRules').value||'free',field:warField(),scores:[0,0],planner:new Arena3D.tactics.Tactics()};
 p=armyDraft.find(u=>u.side===0)||armyDraft[0]||entity('Psyduck',350,377);b=armyDraft.find(u=>u.side===1)||entity('Seviper',750,377,false,1);equipped=[...p.kit];selected=p.name;demo=true;paused=false;syncAutomaticCamera();
 $('overlay').style.display='none';$('state').textContent='DEPLOYMENT · DRAG TO POSITION';teamInterface();hud();matchup();
 const needed=[...new Set(armyDraft.map(u=>u.name))];
 if(view.assets&&needed.some(name=>!view.assets.has(name))){const serial=++matchSerial;teamLoading=true;teamInterface();view.ready=view.prepare(needed).then(()=>{if(gameDisposed||serial!==matchSerial)return;teamLoading=false;teamInterface();hud();}).catch(error=>{if(gameDisposed||serial!==matchSerial)return;teamLoading=false;teamInterface();notify('Model preparation failed: '+error.message);});}
 mobileIntegration?.syncInspection();
}
function scenarioSnapshot(){
 const groups=new Map(),cohorts=[];const units=armyDraft.map(u=>{if(!groups.has(u.cohort)){groups.set(u.cohort,groups.size);const g=armyGroups.find(g=>g.id===u.cohort);cohorts.push({name:u.name,side:u.side,role:g?.role||'',strategy:g?.strategy||'balanced'});}return {name:u.name,side:u.side,x:u.x,y:u.y,role:u.role,strategy:u.strategy,group:groups.get(u.cohort),kit:[...u.kit]};});
 return Arena3D.scenarios.parseWarScenario(JSON.stringify({format:'pokemon-war-setup',version:1,name:$('scenarioName').value,venue:$('venue').value,rules:$('warRules').value,terrain:$('warTerrain').value,formation:$('warFormation').value,width:bounds.w,height:bounds.h,groups:cohorts,units}),species);
}
function importScenarioText(text){
 if(running||teamLoading||arenaMode!=='war')return false;
 let setup;try{setup=Arena3D.scenarios.parseWarScenario(text,species);}catch(error){$('scenarioStatus').textContent=error.message;return false;}
 clearCombatInput();matchSerial++;armyPicked=armyDrag=null;armyGroups=[];const groups=new Map();
 for(const u of setup.units){if(!groups.has(u.group)){const group={id:++armyGroupSerial,name:u.name,side:u.side,count:0,role:setup.groups[u.group].role,strategy:setup.groups[u.group].strategy};groups.set(u.group,group);armyGroups.push(group);}groups.get(u.group).count++;}
 armyDraft=setup.units.map((u,index)=>Object.assign(entity(u.name,u.x,u.y,false,u.side),{cohort:groups.get(u.group).id,state:'active',teamIndex:index,slot:index,role:u.role,strategy:u.strategy,kit:[...u.kit]}));
 bounds.w=setup.width;bounds.h=setup.height;bounds.x=550-setup.width/2;bounds.y=377-setup.height/2;view.setFieldSize?.(bounds.w,bounds.h);
 $('scenarioName').value=setup.name;for(const [id,key]of [['venue','venue'],['warRules','rules'],['warTerrain','terrain'],['warFormation','formation']])$(id).value=setup[key];
 $('venue').onchange();prepareArmyPreview(false);$('scenarioStatus').textContent='Loaded '+setup.name+' · '+setup.units.length+' Pokémon. Ready to edit or battle.';return true;
}
function exportScenario(){
 if(running||teamLoading||arenaMode!=='war')return false;
 try{const setup=scenarioSnapshot(),url=URL.createObjectURL(new Blob([JSON.stringify(setup,null,2)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download=(setup.name.replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,60)||'pokemon-war')+'.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$('scenarioStatus').textContent='Exported '+setup.name+'. Keep the file to reopen this setup.';return true;}catch(error){$('scenarioStatus').textContent='Could not export: '+error.message;return false;}
}

function warPreset(){if(running)return;armyGroups=[{id:++armyGroupSerial,name:'Psyduck',side:0,count:100,role:'',strategy:'balanced'},{id:++armyGroupSerial,name:'Seviper',side:1,count:10,role:'',strategy:'balanced'}];prepareArmyPreview(true);}
function addArmyGroup(){
 if(running||teamLoading)return;const name=$('armySpecies').value,count=Number($('armyCount').value),side=Number($('armyTeam').value);
 if(!species[name]||!Number.isInteger(count)||count<1||![0,1].includes(side)||armyGroups.reduce((sum,g)=>sum+g.count,0)+count>160){notify('Choose a Pokémon and a whole count that keeps both armies within 160 total.');return false;}
 armyGroups.push({id:++armyGroupSerial,name,side,count,role:$('armyRole').value,strategy:$('armyStrategy').value||'balanced'});prepareArmyPreview(true);return true;
}
function deployArmyAt(x,y,count=1){
 if(running||teamLoading||armyDraft.length+count>160)return false;const name=$('armySpecies').value,side=Number($('armyTeam').value);if(!species[name]||![0,1].includes(side))return false;
 const group={id:++armyGroupSerial,name,side,count:0,role:$('armyRole').value,strategy:$('armyStrategy').value||'balanced'};
 for(let i=0;i<count;i++){const unit=Object.assign(entity(name,x,y,false,side),{cohort:group.id,state:'active',teamIndex:armyDraft.filter(u=>u.side===side).length,role:group.role||species[name].combatRole,strategy:group.strategy,slot:0});armyDraft.push(unit);if(!placeArmyUnit(unit.uid,x,y+i*(unit.r*2+12))){armyDraft.pop();continue;}group.count++;}
 if(!group.count)return false;armyGroups.push(group);prepareArmyPreview(false);return true;
}
function placeArmyUnit(uid,x,y){
 if(running||arenaMode!=='war'||!Number.isFinite(x)||!Number.isFinite(y))return false;const unit=armyDraft.find(u=>u.uid===uid);if(!unit)return false;
 if(unit.side===0&&x>550-unit.r-15||unit.side===1&&x<550+unit.r+15)return false;
 unit.x=Math.max(bounds.x+unit.r,Math.min(bounds.x+bounds.w-unit.r,x));unit.y=Math.max(bounds.y+unit.r,Math.min(bounds.y+bounds.h-unit.r,y));armyPicked=uid;return true;
}
function removeArmyUnit(uid){if(running)return;const unit=armyDraft.find(u=>u.uid===uid);if(!unit)return;armyDraft=armyDraft.filter(u=>u!==unit);const group=armyGroups.find(g=>g.id===unit.cohort);if(group)group.count--;armyGroups=armyGroups.filter(g=>g.count>0);armyPicked=null;prepareArmyPreview(false);}
function applyArmyRole(uid){if(running)return;const unit=armyDraft.find(u=>u.uid===uid);if(!unit)return;unit.role=$('armyRole').value||unit.combatRole;unit.strategy=$('armyStrategy').value||'balanced';armyInterface();notify(unit.name+' · '+unit.role+' · '+unit.strategy);}
function startArmy(){
 if(!armyDraft.some(u=>u.side===0)||!armyDraft.some(u=>u.side===1)){notify('Deploy at least one Pokémon on each team.');return;}
 const draft=armyDraft.map(u=>({name:u.name,side:u.side,x:u.x,y:u.y,role:u.role,strategy:u.strategy,kit:[...u.kit]}));
 view.reset?.();shots=[];zones=[];sparks=[];texts=[];playerFields=[];waterTrails=[];time=impactStop=nextArmyImpact=0;phase=1;
 const units=draft.map((entry,index)=>Object.assign(entity(entry.name,entry.x,entry.y,false,entry.side),entry,{state:'active',teamIndex:index}));
 multiMatch={war:true,raid:false,limit:160,units,waiting:[],result:null,rules:$('warRules').value||'free',field:warField(),scores:[0,0],planner:new Arena3D.tactics.Tactics()};
 p=units.find(u=>u.side===0);b=units.find(u=>u.side===1);selected=p.name;equipped=[...p.kit];running=true;paused=renderSuspended;demo=true;syncAutomaticCamera();Arena3D.abilities.openingAbilities(units,0);teamInterface();hud();$('overlay').style.display='none';$('state').textContent=paused?'SIMULATION PAUSED':'WAR SIMULATION IN PROGRESS';
}
function startMulti(auto){
 if(arenaMode==='war'){startArmy();return;}
 const allies=arenaMode==='boss'?[selected]:[...squad],opponents=arenaMode!=='teams'?[$('boss').value]:opponentParty(),needed=[...new Set([...allies,...opponents])];
 if(!allies.length||!opponents.length)return;
 if(view.assets&&needed.some(n=>!view.assets.has(n))){const serial=++matchSerial;teamLoading=true;running=false;teamInterface();view.ready=view.prepare(needed).then(()=>{if(gameDisposed||serial!==matchSerial)return;teamLoading=false;startMulti(auto);}).catch(error=>{if(gameDisposed||serial!==matchSerial)return;teamLoading=false;teamInterface();showOverlay('Could not load this team',error.message);});return;}
 matchSerial++;selected=allies[0];$('boss').value=opponents[0];refreshFighter();setup();
 const raid=arenaMode!=='teams',limit=arenaMode==='boss'?1:raid?6:activeSlots;
 multiMatch={units:[],waiting:[],limit,raid,result:null};
 for(const [side,party] of [[0,allies],[1,opponents]])party.forEach((name,index)=>{const unit=entity(name,0,0,raid&&side===1,side);unit.teamIndex=index;unit.state='reserve';unit.raidBoss=raid&&side===1;
  if(unit.raidBoss){unit.hp=unit.max=(unit.stats[0]+75)*(arenaMode==='boss'?3:10);}
  multiMatch.units.push(unit);if(index<(side===1&&raid?1:limit))enterFighter(unit,index);
 });
 planTeamField();Arena3D.abilities.openingAbilities(liveFighters(),0);p=multiMatch.units.find(u=>u.side===0);b=multiMatch.units.find(u=>u.side===1);equipped=[...p.kit];demo=auto;running=true;paused=renderSuspended;teamLoading=false;syncAutomaticCamera();teamInterface();hud();matchup();$('overlay').style.display='none';$('state').textContent=paused?'SIMULATION PAUSED':raid?'BOSS RAID IN PROGRESS':Math.min(limit,allies.length)+'v'+Math.min(limit,opponents.length)+' TEAM BATTLE';notify(auto?'All teammates are fighting automatically':'You control '+p.name+'. Switch teammates below; allies use AI.');
}
function settleMulti(){
 if(!multiMatch||multiMatch.result)return;
 for(const unit of multiMatch.units){if(unit.state!=='active'||unit.hp>0)continue;unit.state='fainted';unit.cast=null;unit.charge=null;unit.pulses=[];
  const reserve=multiMatch.units.find(u=>u.side===unit.side&&u.state==='reserve'&&u.hp>0);
  if(reserve&&!multiMatch.war){reserve.state='entering';multiMatch.waiting.push({unit:reserve,slot:unit.slot,remaining:1.8});}
 }
 if(p.hp<=0||p.state!=='active'){const next=liveFighters().find(u=>u.side===0);if(next)selectControlled(next.uid);}
 const blue=multiMatch.units.some(u=>u.side===0&&u.hp>0),red=multiMatch.units.some(u=>u.side===1&&u.hp>0);
 const objective=multiMatch.war&&multiMatch.rules==='theatre'&&(multiMatch.scores[0]>=100||multiMatch.scores[1]>=100);if(blue&&red&&!objective)return;
 if(objective){const blueWins=multiMatch.scores[0]>=100;multiMatch.result=blueWins?'win':'loss';running=false;$('state').textContent=blueWins?'BLUE CONTROLS THE FIELD':'RED CONTROLS THE FIELD';showOverlay(blueWins?'Blue wins on control points!':'Red wins on control points!','Theatre of War · '+Math.floor(multiMatch.scores[0])+' — '+Math.floor(multiMatch.scores[1]));teamInterface();hud();return;}
 multiMatch.result=blue?'win':red?'loss':'draw';running=false;multiMatch.waiting=[];
 if(blue&&!multiMatch.war&&opponentSource==='trainer'&&!multiMatch.raid&&chosenTrainer().badge)earnedBadges.add(chosenTrainer().badge);
 $('state').textContent=multiMatch.result==='draw'?'TEAM MATCH DRAW':blue?'TEAM VICTORY':'YOUR TEAM FAINTED';
 showOverlay(multiMatch.result==='draw'?'Both teams are out.':blue?'Your team wins!':'Your team has fallen.',(multiMatch.raid?'Boss raid':'Team battle')+' finished in '+time.toFixed(1)+' seconds.');teamInterface();hud();$('overlayStart').textContent='Rematch';
}
function segmentDistance(x,y,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/length)):0;return Math.hypot(x-ax-dx*t,y-ay-dy*t);}
function beginWaterfall(actor,m,dx,dy){
 actor.lastSignature='waterfall';
 actor.charge={m,dx,dy,remaining:m.chargeTime||.85,hits:new Set(),trailIn:0};actor.attackSerial++;actor.attackCharged=true;actor.moveX=actor.moveY=actor.vx=actor.vy=0;if(actor===p)notify('Waterfall - charging!');
}
function endWaterfall(actor){const recovery=actor.charge?.m.recovery||.8;actor.charge=null;actor.recovery=Math.max(actor.recovery||0,recovery);actor.moveX=actor.moveY=0;}
function stepWaterfall(actor,dt){
 const charge=actor.charge;if(!charge)return;if(actor.stun>.08||actor.root>0){endWaterfall(actor);return;}
 actor.staminaRest=Math.max(actor.staminaRest,.6);actor.dx=charge.dx;actor.dy=charge.dy;const x=actor.x,y=actor.y,speed=charge.m.chargeSpeed*(actor.raidBoss&&phase>=2?1.2:1)*(actor.waterPace||1),to={x:x+charge.dx*speed*dt,y:y+charge.dy*speed*dt};let travel=1;
 if(multiMatch.war)for(const cover of multiMatch.field.covers){const t=Arena3D.theatre.coverIntersection({x,y},to,cover,actor.r+8);if(t!==null)travel=Math.min(travel,Math.max(0,t-.001));}
 actor.x=Math.max(bounds.x+actor.r,Math.min(bounds.x+bounds.w-actor.r,x+(to.x-x)*travel));actor.y=Math.max(bounds.y+actor.r,Math.min(bounds.y+bounds.h-actor.r,y+(to.y-y)*travel));
 for(const victim of enemiesOf(actor))if(!charge.hits.has(victim.uid)&&segmentDistance(victim.x,victim.y,x,y,actor.x,actor.y)<=actor.r+victim.r){hit(victim,{owner:actor,m:charge.m,charged:true,damageScale:1.35,dx:charge.dx,dy:charge.dy});charge.hits.add(victim.uid);}
 charge.trailIn-=dt;if(charge.trailIn<=0){waterTrails.push({x:actor.x,y:actor.y,r:Math.max(22,actor.r*.65),life:5,remaining:5,total:5,m:{type:'Water'},owner:actor});charge.trailIn=.09;if(waterTrails.length>96)waterTrails.shift();}
 charge.remaining-=dt;if(charge.remaining<=0||travel<1||actor.x!==to.x||actor.y!==to.y)endWaterfall(actor);
}
function tickWarSupport(unit,dt){
 if(!multiMatch.war||unit.combatRole!=='Support')return;unit.healCD-=dt;if(unit.healCD>0)return;unit.healCD=3.5;
 const ally=liveFighters().filter(u=>u.side===unit.side&&u.hp<u.max&&Math.hypot(u.x-unit.x,u.y-unit.y)<100).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];
 if(ally){const restored=Math.min(12,ally.max-ally.hp);ally.hp+=restored;if(texts.length<8)texts.push({x:ally.x,y:ally.y-38,text:'+'+Math.round(restored)+' HP',c:'#b9ffb5',life:1});burst(ally.x,ally.y,'#aaf0aa',7);}
}
function tickFighter(unit,dt){
 Arena3D.abilities.tickAbilities(unit,enemiesOf(unit),time);unit.waterPace=Arena3D.signatures.waterSlow(unit,unit.type,waterTrails);if(!unit.raidBoss)unit.recovery=Math.max(0,(unit.recovery||0)-dt);
 unit.dodgeCooldown=Math.max(0,unit.dodgeCooldown-dt);unit.inv=Math.max(0,unit.inv-dt);unit.stun=Math.max(0,unit.stun-dt);
 if(unit.stun>0){unit.tailSwing=unit.coilPose=unit.psychicPose=unit.foxfireReady=unit.spiritPose=unit.cutPose=unit.crossPose=0;}
 for(const key of ['slow','root','guard','haste','interruptCD','rollTime','tailSwing','coilPose','psychicPose','foxfireReady','spiritPose','cutPose','crossPose'])unit[key]=Math.max(0,(unit[key]||0)-dt);
 for(const [status,timer,cap,ratio] of [['burn','burnTick',8,.012],['poison','poisonTick',12,.018]])if(unit[status]>0){unit[timer]-=dt;if(unit[timer]<=0){unit[timer]+=1;unit[status]--;unit.hp=Math.max(0,unit.hp-Math.min(cap,unit.max*ratio));}}
 if(unit.hp<=0){unit.cast=null;unit.charge=null;unit.dodgeMotion=null;unit.pulses=[];return;}
 if(!unit.raidBoss)updatePlayerAbilities(dt,unit);else if(['Jolteon','Vaporeon','Arcanine','Ninetales'].includes(unit.name)&&unit.pulses.length)updatePlayerAbilities(dt,unit);
 unit.staminaRest=Math.max(0,unit.staminaRest-dt);if(!unit.cast&&!unit.charge&&unit.staminaRest===0)unit.stamina=Math.min(100,unit.stamina+55*dt);
}
function updateVineTether(unit){
 const motion=unit.dodgeMotion;if(motion?.kind!=='vine-vault')return;
 motion.tetherClear=!multiMatch.war||Arena3D.theatre.clearPath(unit,motion.anchor,multiMatch.field.covers);
 if(!motion.tetherClear)return;
 for(const target of enemiesOf(unit))if(target.inv<=0&&!motion.catches.has(target.uid)&&segmentDistance(target.x,target.y,unit.x,unit.y,motion.anchor.x,motion.anchor.y)<target.r+5){target.root=Math.max(target.root,.35);target.slow=Math.max(target.slow,1.2);motion.catches.add(target.uid);}
}
function moveFighter(unit,mx,my,dt,manual=false){
 if(unit.dodgeMotion){
  if(unit.stun>0||unit.root>0){unit.dodgeMotion=null;return;}
  // Sweep short path segments so a frame hitch or a zigzag corner cannot skip thin cover.
  for(let remaining=dt;remaining>1e-8&&unit.dodgeMotion;){
   const slice=Math.min(remaining,1/120),motion=unit.dodgeMotion;
   if(Number.isFinite(Arena3D.dodges.dodgeBlinkTime(motion))&&!motion.blinked&&motion.elapsed+slice>=Arena3D.dodges.dodgeBlinkTime(motion)){const dx=motion.anchor.x-unit.x,dy=motion.anchor.y-unit.y,distance=Math.hypot(dx,dy),landing=shadowLanding(unit,distance,distance?dx/distance:0,distance?dy/distance:0);motion.origin={x:unit.x,y:unit.y};motion.anchor=landing;motion.distance=Math.hypot(landing.x-unit.x,landing.y-unit.y);if(motion.distance>0){motion.dx=(landing.x-unit.x)/motion.distance;motion.dy=(landing.y-unit.y)/motion.distance;}motion.blinked=true;burst(landing.x,landing.y,['phase-shift','flicker-step'].includes(motion.kind)?colors.Psychic:colors.Ghost,6);}
   const redirectAt=Arena3D.dodges.dodgeRedirectTime(motion);if(Number.isFinite(redirectAt)&&!motion.secondLocked&&motion.elapsed+slice>=redirectAt){const length=Math.hypot(mx,my);if(manual&&length>.1){motion.secondDx=mx/length;motion.secondDy=my/length;unit.dx=motion.secondDx;unit.dy=motion.secondDy;}else if(motion.kind==='tidal-turn'){unit.dx=motion.secondDx;unit.dy=motion.secondDy;}motion.secondLocked=true;}
   const step=Arena3D.dodges.stepSpeciesDodge(motion,slice),to={x:unit.x+step.x,y:unit.y+step.y};let travel=1;
   if(multiMatch.war&&!Number.isFinite(Arena3D.dodges.dodgeBlinkTime(motion)))for(const cover of multiMatch.field.covers){const t=Arena3D.theatre.coverIntersection(unit,to,cover,unit.r);if(t!==null)travel=Math.min(travel,Math.max(0,t-.001));}
   unit.x+=step.x*travel;unit.y+=step.y*travel;if(motion.kind==='glacial-glide'&&motion.elapsed+1e-8>=motion.trail){leaveFrostWake(unit,motion);motion.trail+=.14;}if(step.done||travel<1)unit.dodgeMotion=null;remaining-=slice;
  }
  if(unit.dodgeMotion)unit.inv=Math.max(unit.inv,Arena3D.dodges.dodgeProtection(unit.dodgeMotion));
  updateVineTether(unit);unit.moveX=unit.moveY=0;unit.staminaRest=Math.max(unit.staminaRest,.6);return;
 }
 if(unit.cast?.move.signature||unit.cast?.move.stationaryWindup){unit.dx=unit.cast.dx;unit.dy=unit.cast.dy;unit.moveX=unit.moveY=0;return;}
 const length=Math.hypot(mx,my);if(length>1){mx/=length;my/=length;}if(manual&&length){const facingLength=Math.hypot(mx,my);unit.dx=mx/facingLength;unit.dy=my/facingLength;}
 const speed=unit.speed*(unit.waterPace||1)*(unit.recovery>0?.35:1)*(unit.ability==='run-away'&&unit.hp/unit.max<.35?1.25:1)*(unit.root>0?0:unit.slow>0?.58:1)*(unit.haste>0?1.25:1)*(unit.cast?.7:1),accel=1-Math.exp(-14*dt);
 unit.moveX+=(mx*speed-unit.moveX)*accel;unit.moveY+=(my*speed-unit.moveY)*accel;
 if(unit.root>0)unit.moveX=unit.moveY=0;if(unit.stun<=0){unit.x+=unit.moveX*dt;unit.y+=unit.moveY*dt;}
}
function planArmyTactics(){
 if(!multiMatch.war||multiMatch.rules==='free'){multiMatch.warPlans=null;return;}
 const units=liveFighters(),roster=units.map(u=>({class:u.role||u.combatRole,hp:u.max,range:Math.max(90,...u.kit.map(n=>{const m=moveFor(u,n);return m.kind==='melee'||m.kind==='radial'?(m.reach||100):['heal','utility'].includes(m.kind)?0:Math.min(650,(m.speed||500)*(m.life||1.25));}))}));
 const bodies=units.map((u,i)=>({id:u.uid,s:i,t:u.side,x:u.x,y:u.y,r:u.r,height:u.height,hp:u.hp,cool:0,role:u.role,strategy:u.strategy,targetId:u.targetId}));
 multiMatch.warPlans=multiMatch.planner.plan(bodies,roster,time,{...multiMatch.field,theatre:multiMatch.rules==='theatre'});
 for(const unit of units){const plan=multiMatch.warPlans.get(unit.uid);if(plan){unit.targetId=plan.target;unit.intent=plan.intent;}}
}
function updateMulti(dt){
 time+=dt;for(const trail of waterTrails){trail.life-=dt;trail.remaining=trail.life;}waterTrails=waterTrails.filter(trail=>trail.life>0);multiMatch.bossCharging=false;toastTime-=dt;if(toastTime<=0)$('toast').textContent='';
 for(const entry of multiMatch.waiting){entry.remaining-=dt;if(entry.remaining<=0){enterFighter(entry.unit,entry.slot);entry.unit.inv=.55;}}
 multiMatch.waiting=multiMatch.waiting.filter(entry=>entry.remaining>0);settleMulti();if(!running)return;
 Arena3D.abilities.openingAbilities(liveFighters(),time);
 // Prime renewed evade windows before any fighter acts, independent of unit processing order.
 for(const unit of liveFighters())if(unit.dodgeMotion&&unit.stun<=0&&unit.root<=0){const protection=Arena3D.dodges.dodgeProtection(unit.dodgeMotion,unit.dodgeMotion.elapsed+dt);if(protection>0)unit.inv=Math.max(unit.inv,protection+dt);}

 if(multiMatch.war){multiMatch.planIn=(multiMatch.planIn||0)-dt;if(multiMatch.planIn<=0){planArmyTactics();multiMatch.planIn=.2;}}
 for(const unit of liveFighters()){
  tickFighter(unit,dt);if(unit.hp<=0)continue;tickWarSupport(unit,dt);
  if(unit.charge){if(unit.raidBoss)multiMatch.bossCharging=true;stepWaterfall(unit,dt);continue;}
  if(unit.raidBoss)continue;
  const target=opponentFor(unit);if(!target)continue;
  if(demo||unit!==p){const direction=autoPilot(dt,unit,target);
   for(const ally of liveFighters()){if(ally===unit||ally.side!==unit.side)continue;const dx=unit.x-ally.x,dy=unit.y-ally.y,d=Math.hypot(dx,dy);if(d>0&&d<85){direction.mx+=dx/d*(85-d)/70;direction.my+=dy/d*(85-d)/70;}}
   moveFighter(unit,direction.mx,direction.my,dt);
  }else moveFighter(unit,Number(combatKeys.has('d')||combatKeys.has('arrowright'))-Number(combatKeys.has('a')||combatKeys.has('arrowleft')),Number(combatKeys.has('s')||combatKeys.has('arrowdown'))-Number(combatKeys.has('w')||combatKeys.has('arrowup')),dt,true);
 }
 if(multiMatch.raid&&b.hp>0&&!multiMatch.bossCharging){
  const controlled=p,raidBoss=multiMatch.units.find(u=>u.raidBoss),target=opponentFor(raidBoss);b=raidBoss;
  // Existing boss pattern choreography has one target context; resolve areas/projectiles against every enemy below.
  if(target){p=target;try{phase=Math.max(phase,b.hp<b.max*.25?3:b.hp<b.max*.5?2:1);bossCD-=dt;const x=b.x,y=b.y;moveBoss(dt);if(bossCD<=0&&b.stun<=0)bossAttack();if(b.dash)for(const victim of enemiesOf(b)){if(!b.dash.hits.has(victim)&&segmentDistance(victim.x,victim.y,x,y,b.x,b.y)<=b.r+victim.r){hit(victim,{owner:b,m:b.dash.m,charged:true,dx:b.dash.dx,dy:b.dash.dy});b.dash.hits.add(victim);}}}finally{p=controlled;}}
 }
 for(const unit of liveFighters()){unit.x+=unit.vx*dt;unit.y+=unit.vy*dt;unit.vx*=Math.exp(-9*dt);unit.vy*=Math.exp(-9*dt);}
 const active=liveFighters();for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){const a=active[i],b=active[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),overlap=a.r+b.r-d;if(overlap>0){const x=d?dx/d:1,y=d?dy/d:0;a.x-=x*overlap*.5;a.y-=y*overlap*.5;b.x+=x*overlap*.5;b.y+=y*overlap*.5;}}
 if(multiMatch.war){for(const unit of active)Arena3D.theatre.resolveCover(unit,multiMatch.field.covers);if(multiMatch.rules==='theatre')Arena3D.theatre.updateControl(multiMatch.field.points,active.map(u=>({...u,t:u.side})),multiMatch.scores,dt);}
 for(const unit of active){unit.x=Math.max(bounds.x+unit.r,Math.min(bounds.x+bounds.w-unit.r,unit.x));unit.y=Math.max(bounds.y+unit.r,Math.min(bounds.y+bounds.h-unit.r,unit.y));}
 for(const zone of [...zones]){if(zone.delay>0){zone.delay-=dt;continue;}if(zone.follow){zone.x=zone.owner.x;zone.y=zone.owner.y;}zone.t-=dt;if(zone.t<=0)resolveBossZone(zone);}zones=zones.filter(z=>z.t>0&&(!z.warningOnly||z.owner.hp>0));
 for(const shot of shots){
  if(shot.delay>0){shot.delay-=dt;continue;}shot.age+=dt;const candidates=enemiesOf(shot.owner),m=shot.m;
  let target=candidates.find(u=>u===shot.target)||opponentFor(shot.owner);
  if(m.homing&&target){const a=Math.atan2(target.y-shot.y,target.x-shot.x),current=Math.atan2(shot.dy,shot.dx),delta=Math.atan2(Math.sin(a-current),Math.cos(a-current)),next=current+Math.max(-m.homing*dt,Math.min(m.homing*dt,delta));shot.dx=Math.cos(next);shot.dy=Math.sin(next);}
  const x=shot.x,y=shot.y,z=shot.z;
  if(Number.isFinite(z)){shot.z=(shot.launchZ??z)+(shot.vz||0)*(shot.launchZ===undefined?dt:shot.age)+(shot.lobHeight||0)*Math.sin(Math.min(1,shot.age/(shot.arcTime||shot.maxLife))*Math.PI);}
  if(m.kind==='melee'||m.kind==='radial'){shot.x=shot.owner.x;shot.y=shot.owner.y;}else{shot.x+=shot.dx*shot.speed*dt;shot.y+=shot.dy*shot.speed*dt;}
  let coverAt=Infinity;if(multiMatch.war&&m.kind!=='melee'&&m.kind!=='radial')for(const cover of multiMatch.field.covers){const t=Arena3D.theatre.coverIntersection({x,y},shot,cover,shot.r);if(t!==null&&(!Number.isFinite(z)||z+(shot.z-z)*t-shot.r<=cover.height))coverAt=Math.min(coverAt,t);}
  const contacts=new Map();for(const victim of candidates){
   const lift=Arena3D.dodges.dodgeLift(victim.dodgeMotion,victim.height);if(!(multiMatch.war&&Number.isFinite(z))&&lift<=0)continue;
   const previousLift=Arena3D.dodges.dodgeLift(victim.dodgeMotion,victim.height,(victim.dodgeMotion?.elapsed||0)-dt),fromZ=Arena3D.sizeCombat.shotElevation({...shot,z,age:Math.max(0,shot.age-dt)}),toZ=Arena3D.sizeCombat.shotElevation(shot);
   contacts.set(victim,Arena3D.sizeCombat.projectileContact({x,y,z:fromZ+lift-previousLift},{...shot,z:toZ},{...victim,z:(victim.z||0)+lift,heading:Math.atan2(victim.dx,victim.dy)},shot.r));
  }
  candidates.sort((a,b)=>multiMatch.war&&contacts.size?((contacts.get(a)?.t??Infinity)-(contacts.get(b)?.t??Infinity)):Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
  for(const victim of candidates){if(shot.hits.has(victim))continue;
   const d=Math.hypot(victim.x-shot.x,victim.y-shot.y),dot=d?((victim.x-shot.x)*shot.dx+(victim.y-shot.y)*shot.dy)/d:1;
   const sizedContact=contacts.get(victim);if(sizedContact&&sizedContact.t>coverAt)continue;
   const contact=m.kind==='melee'||m.kind==='radial'?d<=(m.reach||100)+(multiMatch.war?shot.owner.reach:0)+victim.r&&(m.kind==='radial'||dot>.25):contacts.has(victim)?!!sizedContact:segmentDistance(victim.x,victim.y,x,y,shot.x,shot.y)<shot.r+victim.r;
   shot.critical=!!sizedContact?.critical;
   if(contact){hit(victim,shot);shot.hits.add(victim);if(shot.blocked){shot.life=0;break;}if(!m.pierce&&m.kind!=='melee'&&m.kind!=='radial'){shot.life=0;break;}}
  }
  if(shot.life>0&&coverAt<Infinity){shot.life=0;shot.blocked=true;shot.x=x+(shot.x-x)*coverAt;shot.y=y+(shot.y-y)*coverAt;if(Number.isFinite(z))shot.z=z+(shot.z-z)*coverAt;}
  shot.life-=dt;
 }
 for(const shot of shots)if(shot.life<=0&&shot.delay<=0&&!shot.blocked)addPlayerField(shot);updatePlayerFields(dt);
 shots=shots.filter(s=>s.life>0&&s.x>bounds.x-24&&s.x<bounds.x+bounds.w+24&&s.y>bounds.y-24&&s.y<bounds.y+bounds.h+24);
 settleMulti();hud();
}

function update(dt){
 if(!running||paused||teamLoading)return;
 if(impactStop>0){impactStop=Math.max(0,impactStop-dt);return;}
 if(multiMatch)updateMulti(dt);
}

function draw(dt){if(!paused){for(const s of sparks){s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;}for(const t of texts){t.life-=dt;t.y-=25*dt;}}sparks=sparks.filter(s=>s.life>0);texts=texts.filter(t=>t.life>0);view.render({p,b,battlefield:multiMatch?.war?multiMatch.field:null,largeBattle:!!multiMatch?.war,fighters:multiMatch?liveFighters():undefined,shots,zones,sparks,texts,playerFields:[...playerFields,...waterTrails],playerCast,time,running,paused,impactFrozen:impactStop>0},dt);}

$('armySpecies').innerHTML=Object.keys(species).map(name=>`<option>${name}</option>`).join('');$('armySpecies').value='Psyduck';
$('exportScenario').onclick=exportScenario;$('importScenario').onclick=()=>{if(!running&&!teamLoading)$('scenarioFile').click();};
$('scenarioFile').onchange=async()=>{const field=$('scenarioFile'),file=field.files?.[0];field.value='';if(!file||running||teamLoading||arenaMode!=='war')return;if(file.size>262144){$('scenarioStatus').textContent='Setup file is too large.';return;}try{const text=await file.text();if(!gameDisposed)importScenarioText(text);}catch{$('scenarioStatus').textContent='Could not read this setup file.';}};
$('warPreset').onclick=warPreset;$('addArmy').onclick=addArmyGroup;$('applyArmy').onclick=()=>applyArmyRole(armyPicked);$('removeArmyUnit').onclick=()=>removeArmyUnit(armyPicked);$('rebuildArmy').onclick=()=>prepareArmyPreview(true);$('clearArmy').onclick=()=>{if(running)return;armyGroups=[];prepareArmyPreview(true);};
for(const id of ['warRules','warTerrain'])$(id).onchange=()=>prepareArmyPreview(false);$('warFormation').onchange=()=>prepareArmyPreview(true);
function armyPointer(event){if(event.altKey||view.spectatorMode==='soldier')return null;if(arenaMode!=='war'||running||teamLoading||view.inspection)return null;return view.fieldPoint?.(event.clientX,event.clientY);}
listenCombat(canvas,'pointerdown',event=>{const point=armyPointer(event);if(!point)return;const unit=armyDraft.filter(u=>Math.hypot(u.x-point.x,u.y-point.y)<Math.max(u.r,28)).sort((a,b)=>Math.hypot(a.x-point.x,a.y-point.y)-Math.hypot(b.x-point.x,b.y-point.y))[0];if(!unit){if(event.button===0){event.preventDefault();deployArmyAt(point.x,point.y,event.shiftKey?5:1);}return;}event.preventDefault();armyPicked=unit.uid;if(event.button===2){removeArmyUnit(unit.uid);return;}if(event.ctrlKey){applyArmyRole(unit.uid);return;}armyDrag=unit.uid;canvas.setPointerCapture?.(event.pointerId);notify(unit.name+' selected · drag to reposition');});
listenCombat(canvas,'pointermove',event=>{if(!armyDrag)return;const point=armyPointer(event);if(point){event.preventDefault();placeArmyUnit(armyDrag,point.x,point.y);}});
for(const type of ['pointerup','pointercancel','lostpointercapture'])listenCombat(canvas,type,()=>{armyDrag=null;});
listenCombat(canvas,'contextmenu',event=>{if(arenaMode==='war')event.preventDefault();});
$('formation').onchange=()=>loadout();
$('activeSlots').onchange=()=>{activeSlots=[1,2,3,6].includes(Number($('activeSlots').value))?Number($('activeSlots').value):1;loadout();};
$('opponentSource').onchange=()=>{opponentSource=$('opponentSource').value==='custom'?'custom':'trainer';loadout();};
$('controlledFighter').onchange=()=>{selectControlled($('controlledFighter').value);document.activeElement.blur();};
for(let i=0;i<6;i++)$('enemySlot'+i).onchange=()=>{if(running||teamLoading)return;const name=$('enemySlot'+i).value,other=customOpponents.indexOf(name),previous=customOpponents[i];if(name&&other>=0&&other!==i)customOpponents[other]=previous||'';customOpponents[i]=name;customOpponents=customOpponents.filter(Boolean);loadout();};

let cameraChosen=false;
function chooseSpectatorView(mode,explicit=true){if(explicit)cameraChosen=true;$('spectatorMode').value=mode;$('spectatorZoom').disabled=mode==='duel';view.setSpectatorMode?.(mode);}
function syncAutomaticCamera(){if(!cameraChosen)chooseSpectatorView(demo&&!multiMatch?.war&&liveFighters().length===2?'duel':'battle',false);}
let tacticalCamera=false;$('camera').onclick=()=>{tacticalCamera=!tacticalCamera;chooseSpectatorView(tacticalCamera?'tactical':'battle');view.setCamera(tacticalCamera);document.activeElement.blur();};
$('spectatorMode').onchange=()=>{chooseSpectatorView($('spectatorMode').value);if($('spectatorMode').value==='soldier')notify('Click a Pokémon to follow its point of view.');};
$('spectatorZoom').oninput=()=>{if(view.spectator)view.spectator.zoom=Number($('spectatorZoom').value);};
let cameraPan=null;
listenCombat(canvas,'pointerdown',event=>{if(view.inspection)return;if(view.spectatorMode==='soldier'){const uid=view.pickFighter?.(event.clientX,event.clientY);if(uid!==undefined)view.selectPOV(uid);return;}if(event.altKey&&['tactical','top'].includes(view.spectatorMode)){cameraPan=view.fieldPoint?.(event.clientX,event.clientY);canvas.setPointerCapture?.(event.pointerId);event.preventDefault();}});
listenCombat(canvas,'pointermove',event=>{if(!cameraPan)return;const point=view.fieldPoint?.(event.clientX,event.clientY);if(point){view.spectator.panX+=(cameraPan.x-point.x)/32;view.spectator.panZ+=(cameraPan.y-point.y)/32;view.updateCamera(null,null,0,true);}});
for(const type of ['pointerup','pointercancel','lostpointercapture'])listenCombat(canvas,type,()=>{cameraPan=null;});


function scheduleFrame(){if(!gameDisposed&&!renderSuspended&&frameHandle===null)frameHandle=requestAnimationFrame(frame);}
function frame(t){frameHandle=null;if(gameDisposed||renderSuspended)return;const dt=Math.min((t-last)/1000,.035);last=t;update(dt);draw(dt);scheduleFrame();}
function suspendArena(hidden){if(hidden){clearCombatInput();if(running&&!paused)pause();renderSuspended=true;if(frameHandle!==null)cancelAnimationFrame(frameHandle);frameHandle=null;}else{renderSuspended=false;last=performance.now();scheduleFrame();}}
function disposeArena(){if(gameDisposed)return;gameDisposed=true;clearCombatInput();combatInputCleanup.splice(0).forEach(off=>off());running=false;matchSerial++;modelRequest++;if(frameHandle!==null)cancelAnimationFrame(frameHandle);frameHandle=null;for(const node of document.querySelectorAll('button,select,input')){node.onclick=null;node.onchange=null;node.oninput=null;}view.dispose?.();}


function pause(){if(!running||view.inspection||renderSuspended)return;clearCombatInput();paused=!paused;$('state').textContent=paused?'SIMULATION PAUSED':demo?'AUTO BATTLE IN PROGRESS':'MANUAL BATTLE IN PROGRESS';$('pause').textContent=paused?'▶':'Ⅱ';if(paused)notify('Simulation paused');}

function closeModelView(){view.closeInspection?.();$('modelControls').hidden=true;canvas.parentElement.classList.remove('inspecting');if(inspectResume&&running&&paused)pause();inspectResume=false;}



const combatKeys=new Set();
function clearCombatInput(){combatKeys.clear();armyDrag=null;cameraPan=null;}
function listenCombat(target,event,handler){target.addEventListener(event,handler);combatInputCleanup.push(()=>target.removeEventListener(event,handler));}
function combatEditable(event){return ['INPUT','SELECT','TEXTAREA','BUTTON'].includes(event.target?.tagName)||event.target?.isContentEditable;}
function onCombatKey(event){if(gameDisposed||combatEditable(event))return;const key=event.key.toLowerCase();if(key==='p'||key==='escape'){if(!event.repeat)pause();return;}if(!running||paused||view.inspection||demo)return;
 const slot=['j','k','l',';'].indexOf(key),number=['1','2','3','4'].indexOf(key);if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key)){event.preventDefault();combatKeys.add(key);return;}if(slot>=0||number>=0||key===' '||key==='shift'){event.preventDefault();if(event.repeat)return;if(slot>=0||number>=0)castAbility(slot>=0?slot:number);else dodge();}}
listenCombat(window,'keydown',onCombatKey);listenCombat(window,'keyup',event=>combatKeys.delete(event.key.toLowerCase()));listenCombat(window,'blur',()=>{clearCombatInput();if(running&&!paused)pause();});
$('venue').onchange=()=>{if(running){$('venue').value=view.venue||'woodland';return;}view.setEnvironment?.($('venue').value);$('venueLabel').textContent={woodland:'VERDANT RING',stadium:'INDIGO STADIUM',lava:'BLAINE · LAVA PLATFORM',water:'MISTY · WATER GYM'}[$('venue').value];};
$('autoBattle').onclick=()=>{document.activeElement.blur();if(!running){start(true);return;}if(view.inspection)return;clearCombatInput();demo=!demo;syncAutomaticCamera();$('state').textContent=paused?'SIMULATION PAUSED':demo?'AUTO BATTLE IN PROGRESS':'MANUAL BATTLE IN PROGRESS';hud();notify(demo?'Automatic control enabled':'Manual control: WASD, J K L ;, Space to dodge');};
$('dodgeButton').onclick=()=>{document.activeElement.blur();if(!demo)dodge();};
for(let i=0;i<4;i++){$('ability'+i).onclick=()=>{if(!demo)castAbility(i);};listenCombat($('ability'+i),'keydown',event=>{if(!demo&&(event.key==='Enter'||event.key===' ')){event.preventDefault();event.stopPropagation();if(!event.repeat)castAbility(i);}});}
for(const [id,key] of Object.entries({moveUp:'w',moveLeft:'a',moveDown:'s',moveRight:'d'})){const button=$(id);listenCombat(button,'pointerdown',event=>{if(!running||paused||demo||view.inspection)return;event.preventDefault();button.setPointerCapture?.(event.pointerId);combatKeys.add(key);});for(const type of ['pointerup','pointercancel','lostpointercapture'])listenCombat(button,type,()=>combatKeys.delete(key));}

$('start').onclick=()=>{start(false);document.activeElement.blur();};$('overlayStart').onclick=()=>{start(false);document.activeElement.blur();};$('demo').onclick=()=>{if(arenaMode==='teams'){squad=['Pikachu','Charizard','Blastoise'];editMember=0;}selected='Pikachu';loadout();start(true);document.activeElement.blur();};$('pause').onclick=()=>{pause();document.activeElement.blur();};$('boss').onchange=loadout;for(let i=0;i<4;i++){$('move'+i).onchange=()=>rearrangeMove(i,$('move'+i).value);}

$('inspect').onclick=()=>{if(!view.assets?.size)return;if(view.inspection){closeModelView();return;}inspectResume=running&&!paused;if(inspectResume)pause();$('inspectSpecies').value=selected;view.inspect(selected,$('inspectAnimation').value);$('modelControls').hidden=false;canvas.parentElement.classList.add('inspecting');document.activeElement.blur();};$('closeInspect').onclick=closeModelView;for(const id of ['inspectSpecies','inspectAnimation'])$(id).onchange=()=>{const result=view.inspect($('inspectSpecies').value,$('inspectAnimation').value);if(result?.then){notify('Loading local model…');result.then(()=>notify('Model ready'));}};

$('editPokemon').onchange=()=>{if(running||teamLoading)return;editMember=Number($('editPokemon').value);selected=squad[editMember];loadout();};
$('trainer').innerHTML=trainerCatalog.map(t=>`<option value="${t.id}">${t.name} - ${t.title}</option>`).join('');$('trainer').onchange=()=>{trainerId=$('trainer').value;loadout();};$('battleMode').onchange=()=>{arenaMode=$('battleMode').value;loadout();};for(let i=0;i<6;i++)$('teamSlot'+i).onchange=()=>changeTeamSlot(i,$('teamSlot'+i).value);
$('armySpecies').innerHTML=Object.keys(species).map(name=>`<option>${name}</option>`).join('');$('armySpecies').value='Psyduck';
$('boss').innerHTML=Object.keys(species).map(name=>`<option value="${name}">${name}${species[name].bossOnly?' ★':''} · ${species[name].type.join(' / ')}</option>`).join('');$('boss').value='Blastoise';$('inspectSpecies').innerHTML=Object.keys(species).map(name=>`<option>${name}</option>`).join('');loadout();
if(Arena3D.attachArenaMobile){view.observer?.disconnect();mobileIntegration=Arena3D.attachArenaMobile({canvas,inspection:()=>view.inspection,deployment:()=>arenaMode==='war'&&!running,resize:viewport=>view.resize(viewport),suspend:suspendArena,dispose:disposeArena});}
scheduleFrame();

window.arenaSnapshot=()=>({battle:multiMatch?{limit:multiMatch.limit,raid:multiMatch.raid,result:multiMatch.result,controlled:p.uid,waiting:multiMatch.waiting.map(e=>({uid:e.unit.uid,remaining:e.remaining})),units:multiMatch.units.map(u=>({uid:u.uid,name:u.name,side:u.side,state:u.state,hp:u.hp,stamina:u.stamina,moves:[...u.kit],cooldowns:[...u.cooldowns]}))}:null,running,paused,demo,time,player:{name:p.name,x:p.x,y:p.y,hp:p.hp,stamina:p.stamina,cooldowns:[...p.cooldowns],moves:[...equipped],dx:p.dx,dy:p.dy},boss:{name:b.name,hp:b.hp},projectiles:shots.length,roster:Object.values(species).filter(s=>!s.bossOnly).length,bosses:Object.keys(species).length,pattern:b.pattern||null,mode:arenaMode,team:null});




