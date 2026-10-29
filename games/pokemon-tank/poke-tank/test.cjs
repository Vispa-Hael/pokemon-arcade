const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements=new Map(),listeners={};const noop=()=>{};const context2d=new Proxy({},{get:()=>noop,set:()=>true});
function element(id){if(!elements.has(id))elements.set(id,{style:{},textContent:'',innerHTML:'',hidden:false,querySelector:sel=>element(id+sel),addEventListener:(key,fn)=>listeners[id+':'+key]=fn,getContext:()=>context2d});return elements.get(id)}
const sandbox={console,Math,localStorage:{getItem:()=>null,setItem:noop},document:{getElementById:element,querySelectorAll:()=>[],addEventListener:noop},window:{addEventListener:(key,fn)=>listeners[key]=fn},requestAnimationFrame:noop};vm.createContext(sandbox);for(const file of ['roster.js','game.js'])vm.runInContext(fs.readFileSync(__dirname+'/dist/'+file,'utf8'),sandbox);
const run=code=>vm.runInContext(code,sandbox);let checks=0;function check(code){assert.equal(run(code),true,code);checks++}
check('stats().hp>300 && stats().damage>30');
check('(()=>{const fast=stats().speed;team[0]=95;return stats().speed<fast})()');
run('start()');check('mode==="playing" && wave===1 && player.hp===player.max');
check('(()=>{const x=player.x;keys.add("d");update(.1);keys.clear();return player.x>x})()');
check('(()=>{const x=player.x;player.x=210;player.y=170;move(player,40,0);const safe=player.x===210;player.x=x;player.y=560;return safe})()');
run('ability()');check('player.shield===5 && abilityCool===10');run('ability()');check('abilityCool===10');
run('pause()');check('mode==="paused"');run('pause()');check('mode==="playing"');
run('enemies=[{x:700,y:560,hp:10,max:10,fire:99,speed:0,angle:0,body:0}];remaining=1;bullets=[{x:700,y:560,vx:0,vy:0,life:1,enemy:false,damage:50,color:"white"}];update(.01)');check('kills===1 && score>0 && enemies.length===0');
run('player.shield=0;player.hp=100;bullets=[{x:player.x,y:player.y,vx:0,vy:0,life:1,enemy:true,damage:20,color:"red"}];update(.01)');check('player.hp<100 && player.hp>80');
run('pickups=[{x:player.x,y:player.y,life:10}];bullets=[];update(.01)');check('player.hp>100 && pickups.length===0');
run('enemies=[];remaining=0;update(.01)');check('wave===2 && remaining===7');
run('for(let i=0;i<4;i++){enemies=[];remaining=0;update(.01)}');check('wave===5 && mode==="over" && best===score');
run('start();player.hp=0;update(.01)');check('mode==="over"');
run('start()');check('wave===1 && score===0 && kills===0 && bullets.length===0 && mode==="playing"');
run('start();mouse.down=true');listeners['game:pointercancel']?.({});check('mouse.down===false');
run('mouse.down=true');listeners['game:lostpointercapture']?.({});check('mouse.down===false');
console.log(`${checks} combat and crew checks passed`);

