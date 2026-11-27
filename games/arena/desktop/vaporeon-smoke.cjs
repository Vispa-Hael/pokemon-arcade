'use strict';
const path=require('node:path');
const fs=require('node:fs');
const electron=require('electron');
// Optional Jolteon argument reuses the same sandboxed movement/cleanup check.
const smokeSpecies=process.argv.includes('Jolteon')?'Jolteon':'Vaporeon';
if(typeof electron==='string'){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const result=require('node:child_process').spawnSync(electron,[__filename,smokeSpecies],{env,windowsHide:true,encoding:'utf8',timeout:90000});
 process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');if(result.error)console.error(result.error.message);process.exit(result.status??1);
}else{
 const {app,BrowserWindow}=electron;
 app.whenReady().then(async()=>{
  const window=new BrowserWindow({width:1440,height:1060,show:false,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,backgroundThrottling:false,offscreen:true}});
  try{
   await window.loadFile(path.join(__dirname,'..','index.html'));
   const report=await window.webContents.executeJavaScript(`(async()=>{
    const check=(v,m)=>{if(!v)throw Error(m)};await view.ready;requestAnimationFrame=()=>0;running=false;arenaMode='boss';selected=${JSON.stringify(smokeSpecies)};loadout();await view.ready;start(false);await view.ready;
    bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=750;b.y=370;b.hp=b.max=99999;
    check(typeof require==='undefined','renderer sandbox');check(dodge(),'dive rejected');for(let i=0;i<9;i++){update(1/60);draw(1/60)}
    const rig=view.models.get('fighter:'+p.uid)?.rig,pool=waterTrails[0];check(rig,'rendered species rig missing');check(p.stamina===100-Arena3D.dodges.dodgeProfile(p.name).cost,'dodge cost');if(p.name==='Vaporeon')check(pool&&view.playerFieldViews.size===1,'rendered ripple pool missing');
    const position=JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed,pool?.life]);pause();for(let i=0;i<20;i++){update(1/60);draw(1/60)}check(position===JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed,pool?.life]),'pause drift');
    const report={species:p.name,sandboxed:typeof require==='undefined',stamina:p.stamina,poolRadius:pool?.r||0,renderedPools:view.playerFieldViews.size,pauseFrozen:true,rigFound:!!rig};
    if(rig){report.pose=rig.pose.position.toArray();check(report.pose.every(Number.isFinite),'nonfinite pose');}
    canvas.scrollIntoView({block:'center'});return report;
   })()`);
   const root=path.resolve(__dirname,'../../..','docs/battle-merge-assets');
   await new Promise(resolve=>setTimeout(resolve,200));const shot=await window.webContents.capturePage();fs.writeFileSync(path.join(root,smokeSpecies==='Jolteon'?'jolteon-volt-cut.png':'vaporeon-ripple-dive.png'),shot.toPNG());
   Object.assign(report,await window.webContents.executeJavaScript(`(()=>{paused=false;for(let i=0;i<250;i++){update(1/60);draw(1/60)};const rig=view.models.get('fighter:'+p.uid)?.rig,cleanup={remainingPools:waterTrails.length,remainingPoolViews:view.playerFieldViews.size,recoveredPose:rig.pose.position.toArray()};if(cleanup.remainingPools||cleanup.remainingPoolViews||cleanup.recoveredPose.some(n=>Math.abs(n)>1e-8))throw Error('ripple cleanup failed');view.renderer.getContext().finish();view.dispose();return cleanup;})()`));
   fs.writeFileSync(path.join(root,smokeSpecies.toLowerCase()+'-native-report.json'),JSON.stringify(report,null,2)+'\n');console.log('SPECIES_NATIVE '+JSON.stringify(report));window.destroy();app.quit();
  }catch(error){console.error(error.stack||error);window.destroy();app.exit(1);}
 });
}
