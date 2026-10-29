const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
async function run(){
 const port=41883,server=spawn(process.execPath,['server.cjs'],{cwd:__dirname,env:{...process.env,POKEMON_CHESS_PORT:String(port)},windowsHide:true,stdio:'pipe'}),base='http://127.0.0.1:'+port;
 try{
  let ready=false;for(let i=0;i<50;i++){try{ready=(await fetch(base+'/health')).ok}catch{}if(ready)break;await new Promise(r=>setTimeout(r,50))}assert.ok(ready);
  const html=await(await fetch(base+'/')).text();const paths=[...html.matchAll(/(?:src|href)="([^"#]+\.(?:js|css))"/g)].map(m=>m[1]);
  for(const p of paths)assert.equal((await fetch(base+'/'+p,{method:'HEAD'})).status,200,'Missing '+p);
  const wasm=await fetch(base+'/vendor/stockfish-19-lite-single.wasm',{method:'HEAD'});assert.equal(wasm.headers.get('content-type'),'application/wasm');assert.equal((await fetch(base+'/package.json')).status,404);assert.equal((await fetch(base+'/vendor/../../package.json')).status,404);
  assert.equal((await fetch(base+'/migrate',{method:'POST',body:'{}'})).status,403);
  const health=await(await fetch(base+'/health',{headers:{Origin:'null'}})).json();assert.ok(health.migrationToken);
  const progress={'pokemon-chess-puzzles':JSON.stringify({solved:['starter-0'],current:2})};assert.equal((await fetch(base+'/migrate',{method:'POST',headers:{Origin:'null','X-Migration-Token':health.migrationToken,'Content-Type':'application/json'},body:JSON.stringify(progress)})).status,200);
  const migrated=await(await fetch(base+'/')).text();assert.ok(migrated.includes('starter-0'));assert.ok(migrated.includes('localStorage'));
  console.log('Passed: local server, all page assets, Stockfish WASM delivery, migration authorization, and legacy progress injection.');
 }finally{server.kill()}
 await new Promise((resolve,reject)=>{
  const engine=spawn(process.execPath,['node_modules/stockfish/bin/stockfish-19-lite-single.js'],{cwd:__dirname,windowsHide:true,stdio:'pipe'});let output='';const timer=setTimeout(()=>{engine.kill();reject(Error('Stockfish timed out'))},12000);
  engine.stdout.on('data',data=>{output+=data;const lines=output.split('\n');output=lines.pop();for(const line of lines){if(line.trim()==='uciok')engine.stdin.write('setoption name Skill Level value 2\nisready\n');if(line.trim()==='readyok')engine.stdin.write('position startpos\ngo movetime 100\n');if(line.startsWith('bestmove ')){assert.match(line,/bestmove [a-h][1-8][a-h][1-8]/);clearTimeout(timer);engine.kill();resolve()}}});engine.on('error',reject);engine.stdin.write('uci\n');
 });console.log('Passed: real Stockfish startup, UCI configuration, readiness, and legal opening-move output.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
