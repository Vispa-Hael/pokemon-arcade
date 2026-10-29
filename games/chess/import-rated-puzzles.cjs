const fs=require('fs');const {Decompress}=require('fzstd');
const game=fs.readFileSync('game.js','utf8');const core=game.slice(game.indexOf('const color='),game.indexOf('function result('));
const {all,apply,checked}=new Function(core+';return {all,apply,checked}')();
function parse(fen){const [row,turn,rights,ep,half]=fen.split(' '),b=[];for(const c of row)if(/[1-8]/.test(c))b.push(...Array(+c).fill('.'));else if(c!=='/')b.push(c);return {b,turn,rights:rights==='-'?'':rights,ep:ep==='-'?-1:(8-ep[1])*8+'abcdefgh'.indexOf(ep[0]),half:+half||0}}
function fen(s){const rows=[];for(let r=0;r<8;r++){let row='',n=0;for(let c=0;c<8;c++){const p=s.b[r*8+c];if(p==='.')n++;else{if(n)row+=n;n=0;row+=p}}if(n)row+=n;rows.push(row)}return rows.join('/')+' '+s.turn+' '+(s.rights||'-')+' '+(s.ep<0?'-':'abcdefgh'[s.ep%8]+(8-(s.ep>>3)))+' '+s.half+' 1'}
const index=s=>(8-Number(s[1]))*8+'abcdefgh'.indexOf(s[0]);
const themes=['fork','pin','skewer','sacrifice','defensiveMove','mateIn2','mateIn3','endgame','discoveredAttack'];
const output=[];let text='',scanned=0;
const decoder=new TextDecoder();
const decompress=new Decompress(chunk=>{
 text+=decoder.decode(chunk,{stream:true});let at;
 while((at=text.indexOf('\n'))>=0){const row=text.slice(0,at).trim();text=text.slice(at+1);if(output.length>=1000)continue;const parts=row.split(',');if(parts.length<9||parts[0]==='PuzzleId')continue;scanned++;
 const [id,position,moves,rating,,popularity,,tags,url]=parts,line=moves.split(' ');if(+rating<650||+rating>2400||+popularity<60||line.length<4||line.length>8)continue;
 const theme=themes.find(t=>tags.split(' ').includes(t));if(!theme)continue;
 let s=parse(position),valid=true,setup;
 for(let i=0;i<line.length;i++){const u=line[i],m=all(s).find(m=>m.from===index(u.slice(0,2))&&m.to===index(u.slice(2,4)));if(!m){valid=false;break}s=apply(s,m,u[4]||'q');if(i===0)setup=fen(s)}
 if(!valid)continue;
 const labels={fork:'Fork',pin:'Pin',skewer:'Skewer',sacrifice:'Sacrifice',defensiveMove:'Defense',mateIn2:'Mate in two',mateIn3:'Mate in three',endgame:'Endgame',discoveredAttack:'Discovered attack'};
 output.push({id:'lichess-'+id,kind:'rated',title:labels[theme]+' · '+rating,theme:labels[theme],rating:+rating,difficulty:+rating<1100?'easy':+rating<1750?'medium':'hard',complexity:+rating/160,fen:setup,line:line.slice(1),hint:'Look for a '+labels[theme].toLowerCase()+'. Follow the strongest continuation.',source:url});
 }
});
(async()=>{const response=await fetch('https://database.lichess.org/lichess_db_puzzle.csv.zst');if(!response.ok)throw Error('Puzzle download failed');const reader=response.body.getReader();while(output.length<1000){const {value,done}=await reader.read();if(done)break;decompress.push(value,false)}await reader.cancel();if(output.length<1000)throw Error('Insufficient puzzles');fs.writeFileSync('rated-puzzles.js','// Lichess open puzzle database, CC0. Imported and legally replay-validated.\nconst ratedPuzzles='+JSON.stringify(output)+';\n');console.log('Imported',output.length,'rated multi-move puzzles from',scanned,'rows');})().catch(e=>{console.error(e);process.exit(1)});
