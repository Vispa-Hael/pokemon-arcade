const fs=require('fs');
const game=fs.readFileSync('game.js','utf8');
const core=game.slice(game.indexOf('const color='),game.indexOf('function result('));
const {all,apply,checked}=new Function(core+';return {all,apply,checked}')();
let seed=472091;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const pick=a=>a[Math.floor(random()*a.length)];
const distance=(a,b)=>Math.max(Math.abs((a>>3)-(b>>3)),Math.abs(a%8-b%8));
const mirror=b=>Array.from({length:64},(_,i)=>b[(i>>3)*8+7-i%8]);
function fen(b,turn){const rows=[];for(let r=0;r<8;r++){let row='',empty=0;for(let c=0;c<8;c++){const p=b[r*8+c];if(p==='.')empty++;else{if(empty)row+=empty;empty=0;row+=p}}if(empty)row+=empty;rows.push(row)}return rows.join('/')+' '+turn+' - - 0 1'}
function parse(f){const [placement,turn]=f.split(' '),b=[];for(const c of placement)if(/[1-8]/.test(c))b.push(...Array(Number(c)).fill('.'));else if(c!=='/')b.push(c);return {b,turn,rights:'',ep:-1,half:0}}
const output=fs.existsSync('puzzle-bank.js')?new Function(fs.readFileSync('puzzle-bank.js','utf8')+';return puzzleBank')():[];
const seen=new Set(),counts={Q:0,R:0,B:0,N:0,P:0};
for(const p of output){const s=parse(p.fen);let b=s.b;if(s.turn==='b')b=b.map((_,i)=>{const c=s.b[63-i];return c==='.'?c:c===c.toUpperCase()?c.toLowerCase():c.toUpperCase()});seen.add([b.join(''),mirror(b).join('')].sort()[0]);counts[s.b[p.solution[0]].toUpperCase()]++}
const target=5500;
for(let attempt=0;output.length<target&&attempt<5000000;attempt++){
 const b=Array(64).fill('.');
 const king=pick(Array.from({length:64},(_,i)=>i).filter(i=>random()<.18||(i>>3)===0||(i>>3)===7||i%8===0||i%8===7));b[king]='k';
 const own=pick(Array.from({length:64},(_,i)=>i).filter(i=>distance(i,king)>1&&distance(i,king)<(random()<.7?5:8)));b[own]='K';
 const put=(piece,near=false)=>{const squares=Array.from({length:64},(_,i)=>i).filter(i=>b[i]==='.'&&(!near||distance(i,king)<=2)&&(piece.toLowerCase()!=='p'||(i>>3)>0&&(i>>3)<7));if(squares.length)b[pick(squares)]=piece};
 const attackers=pick([['Q'],['R','R'],['Q','B'],['Q','N'],['R','B'],['R','N'],['B','N','N'],['R','P','P'],['Q','P']]);
 for(const p of attackers)put(p);
 for(let n=0,count=Math.floor(random()*4);n<count;n++)put(pick(['p','p','p','r','n','b']),true);
 const s={b,turn:'w',rights:'',ep:-1,half:0};
 if(checked(s,'w')||checked(s,'b'))continue;
 const moves=all(s);if(moves.length<3)continue;
 let solution=null,multiple=false;
 for(const m of moves){const n=apply(s,m);if(!checked(n,'b'))continue;if(!all(n).length){if(solution){multiple=true;break}solution=m}}
 if(!solution||multiple)continue;
 const role=b[solution.from];if(role==='K'||role==='P'&&(solution.to<8||solution.to>=56))continue;
 // Avoid making the entire library queen finishes.
 if((role==='Q'&&counts.Q>=2530)||(role==='R'&&counts.R>=1980))continue;
 const key=[b.join(''),mirror(b).join('')].sort()[0];if(seen.has(key))continue;seen.add(key);
 const black=output.length%2===1;
 const finalBoard=black?b.map((_,i)=>{const p=b[63-i];return p==='.'?p:p===p.toUpperCase()?p.toLowerCase():p.toUpperCase()}):b;
 const from=black?63-solution.from:solution.from,to=black?63-solution.to:solution.to;
 const square=i=>'abcdefgh'[i%8]+(8-(i>>3));
 const names={Q:'Queen finish',R:'Rook finish',B:'Bishop finish',N:'Knight finish',P:'Pawn finish'};
 counts[role]++;
 output.push({id:'league-'+String(output.length+1).padStart(3,'0'),title:names[role]+' '+counts[role],theme:names[role],fen:fen(finalBoard,black?'b':'w'),hint:`Look for a mating move with the ${names[role].split(' ')[0].toLowerCase()} on ${square(from)}.`,solution:[from,to]});
 if(output.length%500===0)console.log(output.length,'unique puzzles generated');
}
if(output.length!==target)throw Error('Only generated '+output.length);
for(const p of output){const s=parse(p.fen),moves=all(s),checks=moves.filter(m=>{const n=apply(s,m);return checked(n,n.turn)}).length;const count=s.b.filter(c=>c!=='.').length,role=s.b[p.solution[0]].toUpperCase();p.complexity=Math.floor(moves.length/10)+Math.floor(checks/2)+(count>=7?2:0)+('BN'.includes(role)?2:0)+(s.b[p.solution[1]]==='.'?1:0);p.difficulty=p.complexity<=5?'easy':p.complexity<=8?'medium':'hard';}
fs.writeFileSync('puzzle-bank.js','// Locally composed and exhaustively verified mate-in-one positions.\nconst puzzleBank='+JSON.stringify(output)+';\n');
console.log('Generated',output.length,'puzzles:',counts);console.log('Difficulty estimates:',output.reduce((a,p)=>(a[p.difficulty]=(a[p.difficulty]||0)+1,a),{}));

