'use strict';
const path=require('node:path'),fs=require('node:fs'),electron=require('electron');
if(typeof electron==='string'){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const r=require('node:child_process').spawnSync(electron,[__filename],{env,windowsHide:true,encoding:'utf8',timeout:120000});process.stdout.write(r.stdout||'');process.stderr.write(r.stderr||'');if(r.error)console.error(r.error.message);process.exit(r.status??1);
}else{
 const {app,BrowserWindow}=electron;app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:1440,height:1060,show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,offscreen:true,backgroundThrottling:false}});
  try{
   await win.loadFile(path.join(__dirname,'../index.html'));
   const dodge=await win.webContents.executeJavaScript(`(async()=>{
    const check=(v,m)=>{if(!v)throw Error(m)};await view.ready;requestAnimationFrame=()=>0;running=false;arenaMode='boss';selected='Beedrill';loadout();await view.ready;start(false);await view.ready;bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;b.hp=b.max=99999;check(typeof require==='undefined','sandbox');check(dodge(),'cut rejected');for(let i=0;i<6;i++){update(1/60);draw(1/60)}const rig=view.models.get('fighter:'+p.uid)?.rig;check(rig&&p.stamina===72&&p.y>410,'cut/cost');check(Math.abs(rig.pose.rotation.z)>.2,'visible bank');const frozen=JSON.stringify([p.x,p.y,p.dodgeMotion,rig.pose.rotation.toArray()]);pause();for(let i=0;i<20;i++){update(1/60);draw(1/60)}check(frozen===JSON.stringify([p.x,p.y,p.dodgeMotion,rig.pose.rotation.toArray()]),'pause drift');canvas.scrollIntoView({block:'center'});return {stamina:p.stamina,x:p.x,y:p.y,rotation:rig.pose.rotation.toArray(),pauseFrozen:true,sandboxed:true};
   })()`);
   const root=path.resolve(__dirname,'../../../docs/battle-merge-assets');await new Promise(r=>setTimeout(r,200));fs.writeFileSync(path.join(root,'beedrill-stinger-cut.png'),(await win.webContents.capturePage()).toPNG());
   const auto=await win.webContents.executeJavaScript(`(()=>{
    const check=(v,m)=>{if(!v)throw Error(m)};paused=false;for(let i=0;i<70;i++){update(1/60);draw(1/60)}const rig=view.models.get('fighter:'+p.uid)?.rig;check(!p.dodgeMotion&&rig.pose.position.length()<1e-8,'cut recovery');p.x=400;p.y=370;b.x=800;b.y=370;b.stun=0;demo=true;const hits=[],old=hit;hit=function(target,shot){const poison=target.poison,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,poison});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}const names=[...new Set(hits.map(h=>h.name))];check(['Pin Missile','Poison Jab','X-Scissor','Bug Buzz'].every(n=>names.includes(n)),'full Auto kit');check(hits.some(h=>h.name==='X-Scissor'&&h.poison>0),'prepared cross-cut');return {hits:hits.length,names,preparedCrosses:hits.filter(h=>h.name==='X-Scissor'&&h.poison>0).length,finite:multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))};
   })()`);
   const boss=await win.webContents.executeJavaScript(`(async()=>{
    running=false;selected='Eevee';$('boss').value='Beedrill';loadout();await view.ready;start(false);await view.ready;p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;b.bossProfile.evade=0;bossCD=0;const contacts=[],previous=hit;hit=function(target,shot){const poison=target.poison,n=previous(target,shot);if(shot.owner===b&&n>0)contacts.push({name:shot.m.name,poison});return n};for(let i=0;i<3000&&running;i++){update(1/60);draw(1/60)}const names=[...new Set(contacts.map(h=>h.name))];if(!['Pin Missile','Poison Jab','X-Scissor','Bug Buzz'].every(n=>names.includes(n))||!contacts.some(h=>h.name==='X-Scissor'&&h.poison>0))throw Error('boss kit/combo');const result={hits:contacts.length,names,preparedCrosses:contacts.filter(h=>h.name==='X-Scissor'&&h.poison>0).length,finite:multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))};view.dispose();return result;
   })()`);
   const report={dodge,auto,boss};fs.writeFileSync(path.join(root,'beedrill-native-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));win.destroy();app.quit();
  }catch(e){console.error(e.stack||e);win.destroy();app.exit(1);}
 });
}
