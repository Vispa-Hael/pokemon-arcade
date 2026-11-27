'use strict';
const path=require('node:path'),fs=require('node:fs'),electron=require('electron');
if(typeof electron==='string'){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(electron,[__filename],{env,windowsHide:true,encoding:'utf8',timeout:90000});
 process.stdout.write(r.stdout||'');process.stderr.write(r.stderr||'');if(r.error)console.error(r.error.message);process.exit(r.status??1);
}else{
 const {app,BrowserWindow}=electron;app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:1440,height:1060,show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,offscreen:true,backgroundThrottling:false}});
  try{
   await win.loadFile(path.join(__dirname,'../index.html'));
   const dodge=await win.webContents.executeJavaScript(`(async()=>{
    const check=(v,m)=>{if(!v)throw Error(m)};await view.ready;requestAnimationFrame=()=>0;running=false;arenaMode='boss';selected='Flareon';loadout();await view.ready;start(false);await view.ready;bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=500;p.y=370;p.dx=1;p.dy=0;b.x=1000;b.y=600;
    check(typeof require==='undefined','sandbox');check(dodge(),'rebound rejected');for(let i=0;i<6;i++){update(1/60);draw(1/60)}const rig=view.models.get('fighter:'+p.uid)?.rig;check(rig,'rig missing');check(p.x<500&&p.stamina===74,'check/cost');const state=JSON.stringify([p.x,p.y,p.dodgeMotion,rig.pose.position.toArray()]);pause();for(let i=0;i<20;i++){update(1/60);draw(1/60)}check(state===JSON.stringify([p.x,p.y,p.dodgeMotion,rig.pose.position.toArray()]),'pause drift');canvas.scrollIntoView({block:'center'});return {stamina:p.stamina,x:p.x,y:p.y,pose:rig.pose.position.toArray(),rotation:rig.pose.rotation.toArray(),pauseFrozen:true,sandboxed:true};
   })()`);
   const root=path.resolve(__dirname,'../../../docs/battle-merge-assets');await new Promise(r=>setTimeout(r,200));fs.writeFileSync(path.join(root,'flareon-cinder-rebound.png'),(await win.webContents.capturePage()).toPNG());
   const combat=await win.webContents.executeJavaScript(`(()=>{
    const check=(v,m)=>{if(!v)throw Error(m)};paused=false;for(let i=0;i<60;i++){update(1/60);draw(1/60)}const rig=view.models.get('fighter:'+p.uid)?.rig;check(!p.dodgeMotion&&rig.pose.position.length()<1e-8,'pose recovery');p.x=400;p.y=370;b.x=750;b.y=370;b.hp=b.max=99999;b.stun=0;demo=true;const hits=[],old=hit;hit=function(target,shot){const burn=target.burn,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,burn});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}const names=[...new Set(hits.map(h=>h.name))];check(['Ember','Bite','Flamethrower','Fire Blast'].every(n=>names.includes(n)),'full kit contact');check(hits.some(h=>h.name==='Bite'&&h.burn>0),'burning bite missing');check(multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina)),'nonfinite');const result={hits:hits.length,names,burningBites:hits.filter(h=>h.name==='Bite'&&h.burn>0).length,recoveredPose:[0,0,0],finite:true};view.dispose();return result;
   })()`);
   const report={dodge,combat};fs.writeFileSync(path.join(root,'flareon-native-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));win.destroy();app.quit();
  }catch(e){console.error(e.stack||e);win.destroy();app.exit(1);}
 });
}
