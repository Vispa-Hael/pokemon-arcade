const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
let source = fs.readFileSync('game.js', 'utf8');
source = source.slice(0, source.indexOf("$('restart').onclick"));
source += `
state={b:'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'.split(''),turn:'w',rights:'KQkq',ep:-1,half:0};
function perft(s,d){if(!d)return 1;return all(s).reduce((n,m)=>n+perft(apply(s,m),d-1),0)}
assert.equal(all(state).length,20);
assert.equal(perft(state,2),400);
assert.equal(perft(state,3),8902);
for(const [from,to] of [[53,45],[12,28],[54,38],[3,39]]){const m=legal(state,from).find(m=>m.to===to);assert.ok(m);state=apply(state,m)}
assert.ok(checked(state,'w'));assert.equal(all(state).length,0);
state={b:Array(64).fill('.'),turn:'w',rights:'KQ',ep:-1,half:0};
state.b[60]='K';state.b[4]='k';state.b[56]='R';state.b[63]='R';
assert.equal(legal(state,60).filter(m=>m.castle!==undefined).length,2);
const castle=apply(state,legal(state,60).find(m=>m.to===62));assert.equal(castle.b[61],'R');assert.equal(castle.b[63],'.');
state={b:Array(64).fill('.'),turn:'w',rights:'',ep:19,half:0};
state.b[60]='K';state.b[4]='k';state.b[28]='P';state.b[27]='p';
const ep=legal(state,28).find(m=>m.to===19);assert.ok(ep.ep);assert.equal(apply(state,ep).b[27],'.');
state.b[8]='P';assert.equal(apply(state,{from:8,to:0},'n').b[0],'N');
console.log('Passed: initial move counts through depth 3, checkmate, castling, en passant, promotion.');`;
vm.runInNewContext(source, {assert,console,document:{getElementById:()=>null}});

