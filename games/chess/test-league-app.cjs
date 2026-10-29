const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes=new Map(),storage=new Map(),timers=new Map();let id=0;
function element(){return {children:[],style:{},value:'',checked:false,hidden:false,disabled:false,classList:{toggle(){},add(){},remove(){}},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},setAttribute(){},click(){this.onclick?.()},close(){},showModal(){},addEventListener(){}}}
const document={getElementById(k){if(!nodes.has(k))nodes.set(k,element());return nodes.get(k)},createElement:element,querySelector:()=>element(),documentElement:{dataset:{}}};
const context={assert,console,document,window:{dispatchEvent(){},addEventListener(){}},Event:class{},structuredClone,performance,location:{protocol:'file:'},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},setTimeout:fn=>{timers.set(++id,fn);return id},clearTimeout:i=>timers.delete(i),setInterval:()=>0,clearInterval(){},process};
const scripts=['gym-data.js','game.js','engine-client.js','puzzle-bank.js','rated-puzzles.js','play-modes.js','league-app.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n');
vm.runInNewContext(scripts+`
(async()=>{
 assert.equal(window.activeGym,'water');assert.deepEqual(Object.values(window.chessSpecies).slice(6),[149,38,143,65,94,133].map((_,i)=>[121,131,9,55,117,7][i]));
 assert.equal(pokemon.k[1],'Starmie');assert.equal(pokemon.p[1],'Squirtle');
 $('league-gym').value='water';startGym(true);assert.equal(leagueBattle.id,'water');assert.equal(mode,'computer');assert.equal(human,'w');
 state=parsePosition('7k/8/5KQ1/8/8/8/8/8 w - - 0 1');const mate=all(state).find(m=>{const n=apply(state,m);return checked(n,n.turn)&&!all(n).length});await play(mate);assert.ok(leagueBadges.has('water'));assert.ok(JSON.parse(localStorage.getItem('pokemon-chess-badges')).includes('water'));
 $('league-gym').value='champion';updateLeague();assert.equal($('challenge-gym').disabled,true);for(const g of leagueGyms.slice(0,8))leagueBadges.add(g.id);updateLeague();assert.equal($('challenge-gym').disabled,false);
 $('game-mode').onchange({target:{value:'local'}});assert.equal(leagueBattle,null);await play(legal(state,52).find(m=>m.to===36));const live=state.b.join('');enterReplay();assert.ok(replaying);showReplay(0);assert.notEqual(state.b.join(''),live);assert.ok(!window.canHumanMove());exitReplay();assert.equal(state.b.join(''),live);
 $('save-game').onclick();assert.ok(validSession(savedSession));startMode();assert.notEqual(state.b.join(''),live);resumeSession();assert.equal(state.b.join(''),live);
 $('game-mode').onchange({target:{value:'puzzles'}});$('theme-puzzles').checked=true;applyArena();assert.equal(pokemon.P[0],7);assert.equal(pokemon.p[0],7);
 console.log('Passed: complete Water team, gym challenge and badge award, Champion gating, replay isolation, save/resume, and themed puzzle teams.');
})().catch(e=>{console.error(e);process.exitCode=1});
`,context);
