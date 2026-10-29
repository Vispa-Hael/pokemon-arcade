// League progression, visual teams, coaching, saves, replay and synthesized audio.
const baseSpecies=Object.fromEntries(Object.entries(pokemon).map(([p,data])=>[p,[...data]]));
let leagueBadges=new Set(),leagueBattle=null,replaying=false,replayBackup=null,reviewJob=null,reviewToken=0;
let savedSession=null;
try{leagueBadges=new Set(JSON.parse(localStorage.getItem('pokemon-chess-badges')||'[]'));savedSession=JSON.parse(localStorage.getItem('pokemon-chess-session')||'null')}catch{}
const $app=id=>document.getElementById(id);
function gymById(id){return leagueGyms.find(g=>g.id===id)}
function rebuildRoster(){
 $('roster').replaceChildren();for(const role of ['k','q','r','b','n','p']){const row=document.createElement('div');row.className='roster-row';for(const piece of [role.toUpperCase(),role]){const img=document.createElement('img');img.src='assets/3d/'+pokemon[piece][0]+'.png';img.alt=pokemon[piece][1];img.title=roles[role]+' · '+pokemon[piece][1];if(piece===role){const label=document.createElement('span');label.textContent=roles[role];row.append(label)}row.append(img)}$('roster').append(row)}
}
function applyArena(){
 const id=$app('arena-select').value,gym=gymById(id);window.activeGym=id;window.badgeFinish=leagueBadges.size>0&&$app('badge-finish').checked;
 for(const [p,data] of Object.entries(baseSpecies))pokemon[p]=[...data];
 if(gym)for(const [role,id] of Object.entries(gym.team))pokemon[role]=[id,speciesNames[id]];
 const playerGym=gymById($app('player-team').value);
 const both=mode==='puzzles'&&$app('theme-puzzles').checked;
 if(playerGym||both&&gym)for(const [role,id] of Object.entries((playerGym||gym).team))pokemon[role.toUpperCase()]=[id,speciesNames[id]];
 window.chessSpecies=Object.fromEntries(Object.entries(pokemon).map(([p,data])=>[p,data[0]]));
 document.documentElement.dataset.arena=id;
 $app('black-name').textContent=gym?gym.leader+'’s '+id+' team':'Team Eevee';
 $app('black-description').textContent=gym?'Themed chess pieces · Black':'Black pieces · The challenger';
 $app('white-name').textContent=playerGym?playerGym.name.split(' • ')[1]+' team':both&&gym?gym.name.split(' • ')[1]+' team':'Team Pikachu';
 rebuildRoster();window.dispatchEvent(new Event('gym-theme'));render();
}
function updateLeague(){
 const gym=gymById($app('league-gym').value),earned=leagueBadges.has(gym.id);$app('badge-finish').disabled=leagueBadges.size===0;
 $app('league-description').textContent=gym.leader+' · '+(earned?'Badge earned':'Win a game as White to earn the '+gym.badge+' Badge')+'.';
 $app('league-progress').textContent=leagueGyms.filter(g=>leagueBadges.has(g.id)&&g.id!=='champion').length+' / 8 badges'+(leagueBadges.has('champion')?' · League Champion!':'');
 $app('challenge-gym').disabled=gym.id==='champion'&&leagueGyms.slice(0,8).some(g=>!leagueBadges.has(g.id));
 $app('badge-display').replaceChildren();for(const g of leagueGyms){const badge=document.createElement('span');badge.className='league-badge'+(leagueBadges.has(g.id)?' earned':'');badge.textContent=leagueBadges.has(g.id)?'◆':'◇';badge.title=g.badge+' · '+(leagueBadges.has(g.id)?'earned':'not yet earned');badge.style.color=g.color;$app('badge-display').append(badge)}
}
function startGym(challenge){
 const gym=gymById($app('league-gym').value);if(challenge&&gym.id==='champion'&&leagueGyms.slice(0,8).some(g=>!leagueBadges.has(g.id)))return;
 mode='computer';human='w';difficulty=gym.level;$('game-mode').value=mode;$('human-side').value='w';$('computer-level').value=difficulty;
 $app('arena-select').value=gym.id;leagueBattle=challenge?{id:gym.id,awarded:false}:null;
 startMode();applyArena();updateLeague();$app('coach-output').textContent=challenge?'Badge challenge against '+gym.leader+'. Good luck, Trainer!':'Practice against '+gym.leader+'. Practice games do not award badges.';
}
function finishLeague(){
 if(!leagueBattle||leagueBattle.awarded||mode!=='computer'||human!=='w')return;
 if(state.turn==='b'&&checked(state,'b')&&!all(state).length){leagueBattle.awarded=true;leagueBadges.add(leagueBattle.id);try{localStorage.setItem('pokemon-chess-badges',JSON.stringify([...leagueBadges]))}catch{}const gym=gymById(leagueBattle.id);$app('coach-output').textContent='Victory! You earned the '+gym.badge+' Badge from '+gym.leader+'.';updateLeague();soundEffect('badge',25)}
}
function validSession(data){return !!(data&&data.state&&Array.isArray(data.state.b)&&data.state.b.length===64&&data.state.b.every(p=>p==='.'||/^[prnbqkPRNBQK]$/.test(p))&&data.state.b.filter(p=>p==='K').length===1&&data.state.b.filter(p=>p==='k').length===1&&['w','b'].includes(data.state.turn)&&Array.isArray(data.snapshots)&&Array.isArray(data.notation)&&['computer','local','puzzles'].includes(data.mode))}
function persistSession(){
 if(replaying)return;
 const session={version:2,state,snapshots,notation,mode,human,difficulty,puzzleIndex,puzzleSolved,arena:$app('arena-select').value,team:$app('player-team').value,leagueBattle};
 try{localStorage.setItem('pokemon-chess-session',JSON.stringify(session))}catch{}
}
function resumeSession(){
 if(!validSession(savedSession))return;cancelComputer();exitReplay(false);const s=structuredClone(savedSession);
 state=s.state;snapshots=s.snapshots;notation=s.notation;mode=s.mode;human=s.human;difficulty=s.difficulty;puzzleIndex=Math.min(puzzles.length-1,s.puzzleIndex||0);puzzleSolved=!!s.puzzleSolved;leagueBattle=s.leagueBattle||null;
 $('game-mode').value=mode;$('human-side').value=human;$('computer-level').value=difficulty;$app('arena-select').value=gymById(s.arena)?s.arena:'classic';$app('player-team').value=gymById(s.team)?s.team:'classic';flipped=mode==='computer'?human==='b':state.turn==='b';selected=null;choices=[];feedback='Saved game resumed.';if(gymById(s.arena))$app('league-gym').value=s.arena;updateLeague();applyArena();render();
}
function enterReplay(){
 if(thinking||ratedBusy||!snapshots.length)return;
 if(!replaying){replayBackup={state:structuredClone(state),selected,choices,feedback};replaying=true;cancelComputer()}
 $app('replay-position').max=snapshots.length;$app('replay-position').value=snapshots.length;$app('replay-controls').hidden=false;showReplay(Number($app('replay-position').value));
}
function showReplay(index){if(!replaying)return;const i=Math.max(0,Math.min(snapshots.length,index));state=structuredClone(i===snapshots.length?replayBackup.state:snapshots[i]);selected=null;choices=[];render();$('hint').textContent='Replay · position '+i+' / '+snapshots.length+'. Return to game to continue.';$app('replay-position').value=i}
function exitReplay(redraw=true){if(!replaying)return;state=replayBackup.state;selected=null;choices=[];feedback=replayBackup.feedback;replaying=false;replayBackup=null;$app('replay-controls').hidden=true;if(redraw)render()}
function stopReview(){reviewToken++;reviewJob?.terminate();reviewJob=null;$app('review-game').disabled=false}
function explainMove(s,m){
 const piece=roles[s.b[m.from].toLowerCase()],target=s.b[m.to],next=apply(s,m);
 let text=piece+' '+name(m.from)+' → '+name(m.to)+'. ';
 if(target!=='.')text+='It captures the '+roles[target.toLowerCase()].toLowerCase()+'. ';
 if(checked(next,next.turn))text+='It gives check. ';
 if(!target||target==='.')if(['n','b'].includes(s.b[m.from].toLowerCase()))text+='This develops or repositions a minor piece. ';
 const threatened=[];for(let i=0;i<64;i++)if(color(next.b[i])===next.turn&&['q','r'].includes(next.b[i].toLowerCase())&&attacked(next,i,other(next.turn)))threatened.push(name(i));
 if(threatened.length)text+='The resulting position attacks major pieces on '+threatened.join(', ')+'.';
 return text;
}
async function coachHint(){
 if(thinking||ratedBusy||replaying)return;
 if(mode==='puzzles'){const p=puzzles[puzzleIndex];feedback=p.hint;updateModePanel();$app('coach-output').textContent=p.hint;return}
 stopReview();const token=reviewToken,original=position(state);$app('coach-output').textContent='Analysing the position…';
 try{reviewJob=stockfishSearch(state,{level:'hard',time:700});const r=await reviewJob.promise;if(token!==reviewToken||position(state)!==original)return;if(r.move){$app('coach-output').textContent=explainMove(state,r.move);selected=r.move.from;choices=legal(state,selected);window.coachMove=r.move;render()}else $app('coach-output').textContent='The game has ended.'}catch(e){if(token===reviewToken)$app('coach-output').textContent='Reopen the local app to use the Stockfish coach.'}finally{if(token===reviewToken)reviewJob=null}
}
async function reviewGame(){
 if(thinking||ratedBusy||replaying||!snapshots.length)return;stopReview();const token=reviewToken,timeline=[...snapshots,structuredClone(state)],records=[...notation],start=Math.max(0,snapshots.length-80),scores=[];
 $app('review-game').disabled=true;$app('review-results').replaceChildren();
 try{
  for(let i=start;i<timeline.length;i++){if(token!==reviewToken)return;$app('coach-output').textContent='Reviewing position '+(i-start+1)+' / '+(timeline.length-start)+'…';reviewJob=stockfishSearch(timeline[i],{time:180,level:'hard'});const r=await reviewJob.promise;let score=r.scoreType==='mate'?Math.sign(r.score)*(10000-Math.abs(r.score)*10):r.score||0;if(!all(timeline[i]).length)score=checked(timeline[i],timeline[i].turn)?-10000:0;scores.push(score*(timeline[i].turn==='w'?1:-1));}
  const mistakes=[];for(let i=start;i<timeline.length-1;i++){const actor=timeline[i].turn;if(mode==='computer'&&actor!==human)continue;const loss=(scores[i-start]-scores[i-start+1])*(actor==='w'?1:-1);if(loss>70)mistakes.push({index:i,loss})}
  mistakes.sort((a,b)=>b.loss-a.loss);for(const item of mistakes.slice(0,5)){const b=document.createElement('button');b.className='review-item';b.textContent='Retry move '+(item.index+1)+' · '+records[item.index]+' · estimate lost '+(item.loss/100).toFixed(1)+' pawns';b.onclick=()=>{stopReview();cancelComputer();state=structuredClone(timeline[item.index]);snapshots=timeline.slice(0,item.index).map(s=>structuredClone(s));notation=records.slice(0,item.index);puzzleSolved=false;feedback='Try a better move from this position.';selected=null;choices=[];render()};$app('review-results').append(b)}
  $app('coach-output').textContent=mistakes.length?'Review ready. Retry a key moment below. Scores are short-search estimates.':'No large evaluation drops found in this short-search review.';
 }catch(e){if(token===reviewToken)$app('coach-output').textContent='Game review needs the local app and Stockfish.'}finally{if(token===reviewToken){reviewJob=null;$app('review-game').disabled=false}}
}
function exportPGN(){const initial=snapshots[0]||state;const ending=!all(state).length?(checked(state,state.turn)?state.turn==='w'?'0-1':'1-0':'1/2-1/2'):'*';const headers=['[Event "Pokemon Chess"]','[Site "Local app"]','[Result "'+ending+'"]','[SetUp "1"]','[FEN "'+positionFEN(initial)+'"]',''];const moves=[];for(let i=0;i<notation.length;i++){const offset=i+(initial.turn==='b'?1:0),white=offset%2===0,num=Math.floor(offset/2)+1;moves.push((white?num+'. ':i===0?num+'... ':'')+notation[i].replaceAll('×','x'))}const url=URL.createObjectURL(new Blob([headers.join('\n')+'\n'+moves.join(' ')+' '+ending],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='pokemon-chess.pgn';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}

let audioContext=null,musicTimer=null;
function unlockAudio(){if(!$app('battle-audio').checked&&!$app('battle-music').checked)return;try{audioContext??=new AudioContext();audioContext.resume()}catch{}}
function tone(frequency,start,duration,volume=.06,type='sine'){if(!audioContext)return;const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();volume*=Number($app('audio-volume').value||35)/100;oscillator.type=type;oscillator.frequency.setValueAtTime(frequency,start);gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(volume,start+.015);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);oscillator.connect(gain).connect(audioContext.destination);oscillator.start(start);oscillator.stop(start+duration+.02)}
function soundEffect(kind,id){if(!$app('battle-audio').checked||!audioContext||audioContext.state!=='running')return;const t=audioContext.currentTime;
 if(kind==='impact'){tone(65,t,.3,.12,'triangle');tone(id===25?880:220,t,.18,.045,'sawtooth');tone(110,t+.035,.2,.08,'triangle')}
 else if(kind==='charge'){for(let i=0;i<5;i++)tone(180+i*70,t+i*.09,.22,.025)}
 else if(kind==='badge'){for(let i=0;i<4;i++)tone([392,494,587,784][i],t+i*.16,.45,.045)}
 else {tone(100,t,.07,.035,'triangle');tone(140,t+.06,.07,.02,'triangle')}
}
function updateMusic(){unlockAudio();clearInterval(musicTimer);if(!$app('battle-music').checked)return;function chord(){if(!audioContext||audioContext.state!=='running')return;const t=audioContext.currentTime;for(const f of [130.81,164.81,196])tone(f,t,5,.008)}chord();musicTimer=setInterval(chord,6500)}
window.addEventListener('pointerdown',()=>{unlockAudio();if($app('battle-music').checked&&!musicTimer)updateMusic()});window.addEventListener('chess-sound',e=>soundEffect(e.detail.kind,e.detail.id));
const modeRender=render,modePlay=play,modeStart=startMode,modeCanMove=window.canHumanMove;
window.canHumanMove=()=>!replaying&&modeCanMove();
render=function(){modeRender();if(replaying){cancelComputer();$('hint').textContent='Replay mode · Return to game to continue.'}finishLeague();persistSession();$app('replay-game').disabled=thinking||ratedBusy||!snapshots.length;$app('coach-hint').disabled=replaying||thinking||ratedBusy;$app('save-game').disabled=replaying;$app('review-game').disabled=replaying||thinking||ratedBusy||!!reviewJob||!snapshots.length};
play=async function(m,options={}){if(replaying)return;stopReview();window.coachMove=null;const before=position(state);await modePlay(m,options);persistSession();if(position(state)!==before)soundEffect('move',window.chessSpecies?.[state.b[m.to]])};
startMode=function(){exitReplay(false);stopReview();window.coachMove=null;modeStart();applyArena()};
$('restart').onclick=()=>{leagueBattle=null;startMode()};const regularUndo=$('undo').onclick;$('undo').onclick=()=>{exitReplay(false);stopReview();window.coachMove=null;regularUndo()};
$app('practice-gym').onclick=()=>startGym(false);$app('challenge-gym').onclick=()=>startGym(true);$app('league-gym').onchange=updateLeague;
$app('preview-gym').onclick=()=>{$app('arena-select').value=$app('league-gym').value;applyArena()};
$app('arena-select').onchange=applyArena;$app('player-team').onchange=applyArena;$app('theme-puzzles').onchange=applyArena;$app('badge-finish').onchange=applyArena;
$app('resume-game').disabled=!validSession(savedSession);$app('resume-game').onclick=resumeSession;$app('save-game').onclick=()=>{persistSession();savedSession=JSON.parse(localStorage.getItem('pokemon-chess-session'));$app('resume-game').disabled=false;$app('coach-output').textContent='Game saved on this computer.'};
$app('coach-hint').onclick=coachHint;$app('review-game').onclick=reviewGame;$app('export-pgn').onclick=exportPGN;
$app('replay-game').onclick=enterReplay;$app('replay-position').oninput=e=>showReplay(Number(e.target.value));$app('return-game').onclick=()=>exitReplay();
function saveSoundPreferences(){try{localStorage.setItem('pokemon-chess-audio',JSON.stringify({effects:$app('battle-audio').checked,music:$app('battle-music').checked,volume:$app('audio-volume').value}))}catch{}}
try{const saved=JSON.parse(localStorage.getItem('pokemon-chess-audio')||'{}');$app('battle-audio').checked=!!saved.effects;$app('battle-music').checked=!!saved.music;$app('audio-volume').value=saved.volume||35}catch{}
$app('battle-audio').onchange=()=>{unlockAudio();saveSoundPreferences()};$app('battle-music').onchange=()=>{updateMusic();saveSoundPreferences()};$app('audio-volume').oninput=saveSoundPreferences;
for(const gym of leagueGyms){for(const id of ['league-gym','arena-select','player-team']){const option=document.createElement('option');option.value=gym.id;option.textContent=gym.name;$app(id).append(option)}}
$app('league-gym').value='water';$app('arena-select').value='water';
$app('local-app-notice').hidden=location.protocol!=='file:';
const oldModeChange=$('game-mode').onchange;$('game-mode').onchange=e=>{leagueBattle=null;oldModeChange(e)};
updateLeague();applyArena();
if(location.protocol!=='file:')setInterval(()=>fetch('/health').catch(()=>{}),60000);
