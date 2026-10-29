// Runs inside a worker, keeping the 3D scene responsive while searching.
const values={p:100,n:320,b:335,r:500,q:900,k:0};
function evaluate(s){
 let score=0;
 for(let i=0;i<64;i++){const p=s.b[i];if(p==='.')continue;const white=color(p)==='w',t=p.toLowerCase(),r=i>>3,f=i%8;
 const central=7-(Math.abs(f-3.5)+Math.abs(r-3.5));
 let bonus=t==='p'?(white?6-r:r-1)*9:0;
 if(t==='n'||t==='b')bonus+=central*9;
 if(t==='q')bonus+=central*2;
 if(t==='k')bonus+=(f===6||f===2?25:0);
 score+=(white?1:-1)*(values[t]+bonus);
 }return s.turn==='w'?score:-score;
}
function ordered(s,moves){return moves.sort((a,b)=>priority(b)-priority(a));function priority(m){return (m.ep?100:values[s.b[m.to]?.toLowerCase()]||0)*10-(values[s.b[m.from].toLowerCase()]||0)+(m.castle!==undefined?60:0)}}
function chooseComputerMove(s,level='medium'){
 const settings={easy:[1,250],medium:[3,900],hard:[4,1800]}[level]||[3,900];
 const deadline=performance.now()+settings[1];let nodes=0;
 const root=ordered(s,all(s));if(!root.length)return null;let best=root[0];
 function search(p,depth,alpha,beta,ply){
  if(++nodes%64===0&&performance.now()>deadline)throw new Error('deadline');
  const moves=ordered(p,all(p));
  if(!moves.length)return checked(p,p.turn)?-100000+ply:0;
  if(p.half>=100)return 0;
  if(depth===0)return evaluate(p);
  let value=-Infinity;
  for(const m of moves){value=Math.max(value,-search(apply(p,m),depth-1,-beta,-alpha,ply+1));alpha=Math.max(alpha,value);if(alpha>=beta)break}return value;
 }
 for(let depth=1;depth<=settings[0];depth++){
  let candidate=best,score=-Infinity;
  try{for(const m of root){const v=-search(apply(s,m),depth-1,-Infinity,-score,1);if(v>score){score=v;candidate=m}}best=candidate;root.sort((a,b)=>a===best?-1:b===best?1:0);}catch(e){if(e.message!=='deadline')throw e;break}
 }return best;
}
self.onmessage=e=>{try{self.postMessage({id:e.data.id,move:chooseComputerMove(e.data.state,e.data.level)})}catch(error){self.postMessage({id:e.data.id,error:error.message})}};
