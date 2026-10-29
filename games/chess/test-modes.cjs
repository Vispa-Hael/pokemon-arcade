const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const game=fs.readFileSync('game.js','utf8');
const core=game.slice(game.indexOf('const color='),game.indexOf('function result('));
const modes=fs.readFileSync('play-modes.js','utf8');
const bank=fs.readFileSync('puzzle-bank.js','utf8')+'\n'+fs.readFileSync('rated-puzzles.js','utf8');
const search=fs.readFileSync('ai-search.js','utf8');
vm.runInNewContext(core+'\n'+search+'\n'+bank+'\n'+modes.slice(0,modes.indexOf("let mode="))+`
assert.equal(puzzles.length,6506);assert.equal(new Set(puzzles.map(p=>p.fen)).size,6506);
for(const puzzle of puzzles){
 const s=parsePosition(puzzle.fen);
 assert.equal(s.b.length,64);
 assert.equal(s.b.filter(p=>p==='K').length,1);
 assert.equal(s.b.filter(p=>p==='k').length,1);
 assert.ok(!checked(s,other(s.turn)),puzzle.title+' begins with the opposing king in check');
 if(puzzle.kind==='rated'){let current=s;for(const uci of puzzle.line){const m=all(current).find(m=>name(m.from)+name(m.to)===uci.slice(0,4));assert.ok(m,puzzle.id+' illegal continuation');current=apply(current,m,uci[4]||'q')}assert.ok(puzzle.rating>=650);continue}
 const mates=all(s).filter(m=>{const n=apply(s,m);return checked(n,n.turn)&&all(n).length===0});
 assert.ok(mates.length>0,puzzle.title+' has no mate');assert.ok(['easy','medium','hard'].includes(puzzle.difficulty));
 if(puzzles.indexOf(puzzle)>=6){assert.equal(mates.length,1,puzzle.title+' should have one solution');assert.ok(mates.some(m=>m.from===puzzle.solution[0]&&m.to===puzzle.solution[1]));continue}
 const move=chooseComputerMove(s,'easy');
 assert.ok(mates.some(m=>m.from===move.from&&m.to===move.to),'Computer missed mate: '+puzzle.title);
}
let initial={b:'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'.split(''),turn:'w',rights:'KQkq',ep:-1,half:0};
for(const level of ['easy','medium','hard']){const move=chooseComputerMove(initial,level);assert.ok(all(initial).some(m=>m.from===move.from&&m.to===move.to));}
console.log('Passed: all 6506 puzzle positions and mating solutions, computer mate detection, and legal moves at all strengths.');
`,{assert,console,performance,self:{}});

// Exercise the actual page scripts with lightweight controls and cancellable timers.
const controls=new Map(),timers=new Map(),storage=new Map();let serial=0;
function element(){return {children:[],classList:{toggle(){}},append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items},setAttribute(){},scrollTop:0,scrollHeight:0,close(){},showModal(){}}}
const document={getElementById(id){if(!controls.has(id))controls.set(id,element());return controls.get(id)},createElement:element,querySelector:()=>element()};
const context={localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},assert,console,document,window:{dispatchEvent(){}},Event:class{},structuredClone,performance,clearTimeout:id=>timers.delete(id),setTimeout:fn=>{timers.set(++serial,fn);return serial}};
vm.runInNewContext(game+'\n'+bank+'\n'+modes+`
(async()=>{
 assert.equal(mode,'computer');assert.equal(state.turn,'w');assert.ok(window.canHumanMove());
 $('human-side').onchange({target:{value:'b'}});assert.ok(thinking);assert.equal(timersCount(),1);
 $('game-mode').onchange({target:{value:'local'}});assert.ok(!thinking);assert.equal(timersCount(),0);
 $('game-mode').onchange({target:{value:'puzzles'}});
 const before=state.b.join('');const wrong=all(state).find(m=>{const n=apply(state,m);return !checked(n,n.turn)||all(n).length>0});
 await play(wrong);assert.equal(state.b.join(''),before);assert.ok(feedback.includes('not checkmate'));
 const mate=all(state).find(m=>{const n=apply(state,m);return checked(n,n.turn)&&all(n).length===0});
 await play(mate);assert.ok(puzzleSolved);assert.ok(!window.canHumanMove());assert.equal(JSON.parse(localStorage.getItem('pokemon-chess-puzzles')).solved.length,1);
 $('undo').onclick();assert.ok(!puzzleSolved);assert.equal(state.b.join(''),before);
 $('next-puzzle').onclick();assert.equal(puzzleIndex,1);assert.equal(notation.length,0);
 $('previous-puzzle').onclick();assert.equal(puzzleIndex,0);
 $('puzzle-filter').onchange({target:{value:'Knight finish'}});assert.ok(visiblePuzzles().length>10);assert.equal(puzzles[puzzleIndex].theme,'Knight finish');
 const previous=puzzleIndex;$('shuffle-puzzle').onclick();assert.notEqual(puzzleIndex,previous);assert.equal(puzzles[puzzleIndex].theme,'Knight finish');
 const chosen=visiblePuzzles()[3];$('puzzle-picker').onchange({target:{value:String(chosen)}});assert.equal(puzzleIndex,chosen);assert.equal(JSON.parse(localStorage.getItem('pokemon-chess-puzzles')).current,chosen);
 $('puzzle-filter').onchange({target:{value:'all'}});assert.equal(visiblePuzzles().length,6506);
 assert.ok($('puzzle-picker').children.length<=101);$('puzzle-page-next').onclick();assert.ok(pickerPage>=1);assert.ok($('puzzle-picker').children.length<=101);
 $('puzzle-clear-filters').onclick();
 $('puzzle-difficulty').onchange({target:{value:'hard'}});assert.ok(visiblePuzzles().length>0);assert.ok(visiblePuzzles().every(i=>puzzles[i].difficulty==='hard'));
 $('puzzle-side').onchange({target:{value:'b'}});assert.ok(visiblePuzzles().every(i=>puzzles[i].fen.split(' ')[1]==='b'));
 $('puzzle-clear-filters').onclick();$('puzzle-completion').onchange({target:{value:'solved'}});assert.equal(visiblePuzzles().length,1);assert.equal(visiblePuzzles()[0],0);
 $('puzzle-completion').onchange({target:{value:'unsolved'}});assert.equal(visiblePuzzles().length,6505);assert.ok(!visiblePuzzles().includes(0));
 $('puzzle-clear-filters').onclick();$('puzzle-sort').onchange({target:{value:'easy-first'}});const sorted=visiblePuzzles();assert.equal(puzzles[sorted[0]].difficulty,'easy');assert.equal(puzzles[sorted.at(-1)].difficulty,'hard');
 $('puzzle-sort').onchange({target:{value:'hard-first'}});assert.equal(puzzles[visiblePuzzles()[0]].difficulty,'hard');
 $('puzzle-sort').onchange({target:{value:'unsolved-first'}});assert.equal(visiblePuzzles().at(-1),0);
 $('puzzle-search').oninput({target:{value:'no puzzle should match this'}});assert.equal(visiblePuzzles().length,0);const unchanged=puzzleIndex;$('next-puzzle').onclick();assert.equal(puzzleIndex,unchanged);assert.equal($('puzzle-picker').disabled,true);
 $('puzzle-clear-filters').onclick();assert.equal(visiblePuzzles().length,6506);
 puzzleIndex=puzzles.findIndex(p=>p.kind==='rated');mode='puzzles';startMode();const rated=puzzles[puzzleIndex];let steps=0;while(!puzzleSolved){const u=rated.line[notation.length],m=all(state).find(m=>name(m.from)+name(m.to)===u.slice(0,4));await play(m,{promotion:u[4]});assert.ok(++steps<6)}assert.equal(notation.length,rated.line.length);assert.ok(!ratedBusy);$('undo').onclick();assert.ok(!puzzleSolved);assert.equal(notation.length%2,0);
 $('game-mode').onchange({target:{value:'computer'}});human='w';startMode();
 await play(legal(state,52).find(m=>m.to===36));assert.ok(thinking);assert.equal(timersCount(),1);window.chessSceneBusyUntil=performance.now()+5000;runNextTimer();assert.ok(thinking);assert.equal(timersCount(),1);assert.ok(!feedback.includes('could not start'));window.chessSceneBusyUntil=0;
 $('undo').onclick();assert.equal(state.turn,'w');assert.equal(notation.length,0);assert.equal(timersCount(),0);
 console.log('Passed: side selection, thinking cancellation, mode switching, wrong puzzle retries, puzzle completion/undo/next, computer-mode undo, theme filters, shuffle, direct selection, saved progress, difficulty/status/side filters, sorting, pagination, and empty results.');
})().catch(e=>{console.error(e);process.exitCode=1});
`,{...context,timersCount:()=>timers.size,runNextTimer:()=>{const [id,fn]=timers.entries().next().value;timers.delete(id);fn()},process});
