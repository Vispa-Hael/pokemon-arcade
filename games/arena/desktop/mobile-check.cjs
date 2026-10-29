'use strict';
const {app,BrowserWindow}=require('electron');
const path=require('node:path'),fs=require('node:fs');
const out=path.resolve(__dirname,'../../../.cache/arena-mobile');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',path.join(out,'electron'));
const check=(value,message)=>{if(!value)throw Error(message);};
app.whenReady().then(async()=>{
 const win=new BrowserWindow({width:390,height:844,show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
 try{
  await win.loadFile(path.resolve(__dirname,'../index.html'));
  await win.webContents.executeJavaScript('view.ready');
  const results=[];
  for(const [width,height] of [[320,740],[390,844],[820,1180],[1280,900],[740,320]]){
   win.setContentSize(width,height);
   const result=await win.webContents.executeJavaScript(`(async()=>{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    $('setupPanel').open=true;mobileIntegration.viewport.refresh();
    const targets=[...document.querySelectorAll('button,select,summary')].filter(e=>e.getClientRects().length&&getComputedStyle(e).display!=='none').map(e=>({id:e.id||e.textContent.slice(0,20),height:e.getBoundingClientRect().height}));
    const width=innerWidth,available=document.documentElement.clientWidth;
    return {width,available,height:innerHeight,scroll:document.documentElement.scrollWidth,targets:targets.filter(t=>t.height<43),canvas:{width:canvas.clientWidth,height:canvas.clientHeight},ratio:view.renderer.getPixelRatio(),cameraAspect:view.camera.aspect,buffer:{width:canvas.width,height:canvas.height},bridge:mobileIntegration.bridge?.status().state||'file-standalone'};
   })()`);
   check(result.width===width,'Viewport width mismatch '+width);check(result.scroll<=result.available,'Horizontal overflow '+JSON.stringify(result));check(!result.targets.length,'Small touch targets '+JSON.stringify(result));check(result.canvas.width>0&&result.canvas.height>0,'Canvas collapsed');check(result.ratio<=1.6,'DPR cap changed');check(Math.abs(result.cameraAspect-result.canvas.width/result.canvas.height)<.02,'HUD distorted canvas aspect');check(Math.abs(result.buffer.height-result.canvas.height*result.ratio)<2,'Canvas backing dimensions include HUD');
   results.push(result);await win.webContents.executeJavaScript("$('setupPanel').open=false;mobileIntegration.viewport.refresh();");
   await win.webContents.executeJavaScript('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
   fs.writeFileSync(path.join(out,`viewport-${width}.png`),(await win.webContents.capturePage()).toPNG());
  }
  const gameplay=await win.webContents.executeJavaScript(`(async()=>{
   const check=(v,m)=>{if(!v)throw Error(m);};
   start();for(let i=0;i<60;i++)update(1/60);pause();const frozen=JSON.stringify(arenaSnapshot());
   $('inspect').onclick();await view.inspect(selected,'idle');mobileIntegration.syncInspection();
   const model=view.inspection,angle=model.angle;
   const pointer=(target,type,id,x)=>target.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',clientX:x,clientY:100,button:0,buttons:1,bubbles:true,cancelable:true}));
   pointer(canvas,'pointerdown',1,20);pointer(window,'pointermove',1,60);check(model.angle>angle,'One-finger rotation');
   pointer(canvas,'pointerdown',2,140);pointer(window,'pointermove',2,220);check(model.zoom<1,'Two-finger zoom');
   pointer(canvas,'lostpointercapture',1,60);pointer(window,'pointercancel',2,220);check(!mobileIntegration.surface.snapshot().length,'Gesture cancellation');
   const zoom=model.zoom;$('zoomOut').click();check(model.zoom>zoom,'Zoom button');
   canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:-50,cancelable:true}));check(model.zoom<zoom+.12,'Mouse wheel zoom');
   $('closeInspect').click();check(paused,'Inspector preserved manually paused match');
   window.dispatchEvent(new Event('blur'));check(renderSuspended&&frameHandle===null&&paused,'Background stop');
   window.dispatchEvent(new Event('focus'));check(!renderSuspended&&paused,'Explicit resume required');
   check(JSON.stringify(arenaSnapshot())===frozen,'Gestures and lifecycle changed match state');
   check($('backToArcade').hidden&&!mobileIntegration.bridge,'Standalone must not require hub');
   return {paused,gestures:true,mouse:true,standalone:true,team:arenaSnapshot().team};
  })()`);
  // Resize a live, paused match without resetting its simulation or team state.
  for(const [width,height] of [[390,844],[844,390],[820,1180]]){
   win.setContentSize(width,height);await win.webContents.executeJavaScript('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
   const state=await win.webContents.executeJavaScript('({paused,time,team:arenaSnapshot().team,setupReachable:getComputedStyle(document.querySelector("summary")).display!=="none"})');check(state.setupReachable,'Setup cannot be reopened after rotation');check(state.paused&&JSON.stringify(state.team)===JSON.stringify(gameplay.team),'Rotation corrupted team');await win.webContents.executeJavaScript("document.querySelector('.play').scrollIntoView({block:'start'});");await win.webContents.executeJavaScript('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');fs.writeFileSync(path.join(out,`battle-${width}.png`),(await win.webContents.capturePage()).toPNG());
  }
  const disposed=await win.webContents.executeJavaScript(`(async()=>{const pending=view.inspect('Articuno','idle');mobileIntegration.dispose();mobileIntegration.dispose();await pending;return {disposed:gameDisposed,frames:frameHandle,assets:view.assets.size,pointers:mobileIntegration.surface.snapshot().length};})()`);
  check(disposed.disposed&&disposed.frames===null&&disposed.assets===0&&disposed.pointers===0,'Late-load/renderer cleanup failed');
  const report={ok:true,viewports:results,gameplay,disposed,limitations:['Synthetic touch in desktop Chromium; no physical mobile GPU or safe-area hardware certification.']};
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('ARENA_MOBILE '+JSON.stringify(report));app.exit(0);
 }catch(error){console.error('ARENA_MOBILE_FAILED',error);app.exit(1);}
});
setTimeout(()=>app.exit(1),150000).unref();
