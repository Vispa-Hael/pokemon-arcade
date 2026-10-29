function positionFEN(s){const rows=[];for(let r=0;r<8;r++){let out='',empty=0;for(let c=0;c<8;c++){const p=s.b[r*8+c];if(p==='.')empty++;else{if(empty)out+=empty;empty=0;out+=p}}if(empty)out+=empty;rows.push(out)}return rows.join('/')+' '+s.turn+' '+(s.rights||'-')+' '+(s.ep<0?'-':name(s.ep))+' '+s.half+' 1'}
function uciMove(s,uci){const from=(8-Number(uci[1]))*8+'abcdefgh'.indexOf(uci[0]),to=(8-Number(uci[3]))*8+'abcdefgh'.indexOf(uci[2]);return all(s).find(m=>m.from===from&&m.to===to)}
function stockfishSearch(s,{level='hard',time=650}={}){
 let worker,timeout,rejectSearch;
 const promise=new Promise((resolve,reject)=>{
  rejectSearch=reject;
  if(location.protocol==='file:'){reject(Error('Launch the local app to use Stockfish.'));return}
  worker=new Worker(new URL('vendor/stockfish-19-lite-single.js', document.baseURI));let info={};
  timeout=setTimeout(()=>{worker.terminate();reject(Error('Engine timed out'))},12000);
  worker.onerror=()=>{clearTimeout(timeout);worker.terminate();reject(Error('Stockfish unavailable'))};
  worker.onmessage=event=>{const line=String(event.data);
   if(line==='uciok'){worker.postMessage('setoption name Hash value 16');worker.postMessage('setoption name Skill Level value '+({easy:0,medium:6,hard:15}[level]??15));worker.postMessage('isready')}
   else if(line==='readyok'){worker.postMessage('position fen '+positionFEN(s));worker.postMessage('go movetime '+time)}
   else if(line.startsWith('info ')&&line.includes(' pv ')){const score=line.match(/score (cp|mate) (-?\d+)/);info={pv:line.split(' pv ')[1].split(' '),score:score?Number(score[2]):null,scoreType:score?.[1]}}
   else if(line.startsWith('bestmove ')){clearTimeout(timeout);const uci=line.split(' ')[1];worker.terminate();resolve({...info,uci,move:uciMove(s,uci),promotion:uci[4]||'q'})}
  };worker.postMessage('uci');
 });
 return {promise,terminate(){clearTimeout(timeout);worker?.terminate();rejectSearch?.(Error('cancelled'))}};
}
window.stockfishSearch=stockfishSearch;

