'use strict';
const path=require('node:path'),electron=require('electron');
if(typeof electron==='string'){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const r=require('node:child_process').spawnSync(electron,[__filename],{env,windowsHide:true,encoding:'utf8',timeout:180000});process.stdout.write(r.stdout||'');process.stderr.write(r.stderr||'');process.exit(r.status??1);
}else{
 const {app,BrowserWindow}=electron;app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:1200,height:900,show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,offscreen:true,backgroundThrottling:false}});
  try{
   await win.loadFile(path.join(__dirname,'../index.html'));
   const result=await win.webContents.executeJavaScript(`(async()=>{await view.ready;requestAnimationFrame=()=>0;const reports=[];for(const name of ['Gastly','Haunter','Onix','Rhyhorn','Rhydon','Chansey','Starmie','Electabuzz','Pinsir']){running=false;paused=false;arenaMode='boss';selected=name;loadout();await view.ready;start(false);await view.ready;for(let i=0;(!running||teamLoading)&&i<200;i++)await new Promise(r=>setTimeout(r,25));if(!running||p.name!==name||!multiMatch.units.includes(p))throw Error(name+' startup');bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;if(!dodge())throw Error(name+' dodge');for(let i=0;i<10;i++){update(1/60);draw(1/60)}const rig=view.models.get('fighter:'+p.uid)?.rig;if(!rig||!p.dodgeMotion)throw Error(name+' no rig or dodge');const pose=[rig.pose.rotation.x,rig.pose.rotation.y,rig.pose.rotation.z,rig.pose.position.y];if(!pose.every(Number.isFinite)||!pose.some(v=>Math.abs(v)>.001))throw Error(name+' no visible pose '+pose);pause();const frozen=JSON.stringify([p.x,p.y,p.stamina,p.dodgeMotion,...pose]);for(let i=0;i<10;i++){update(1/60);draw(1/60)}if(frozen!==JSON.stringify([p.x,p.y,p.stamina,p.dodgeMotion,rig.pose.rotation.x,rig.pose.rotation.y,rig.pose.rotation.z,rig.pose.position.y]))throw Error(name+' pause drift');reports.push({name,kind:p.dodgeMotion.kind,stamina:p.stamina,pose,pauseFrozen:true});}return reports;})()`);
   console.log(JSON.stringify(result,null,2));win.destroy();app.quit();
  }catch(e){console.error(e.stack||e);win.destroy();app.exit(1);}
 });
}
