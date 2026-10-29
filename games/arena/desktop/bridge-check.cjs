'use strict';
// Real HTTP parent + sandboxed iframe verification against the current Vite adapter.
const {app,BrowserWindow}=require('electron');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../../..'),out=path.join(root,'.cache/arena-mobile');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',path.join(require('node:os').tmpdir(),'pokemon-arena-bridge-qa'));
const check=(v,m)=>{if(!v)throw Error(m);};let server;
app.whenReady().then(async()=>{
 try{
  console.log('HTTP QA: starting Vite');process.chdir(root);const {createServer}=await import(pathToFileURL(path.join(root,'node_modules/vite/dist/node/index.js')).href);
  server=await createServer({configFile:path.join(root,'vite.config.ts'),server:{host:'127.0.0.1',port:0,strictPort:false},logLevel:'error'});await server.listen();console.log('HTTP QA: Vite ready');
  const address=server.httpServer.address(),url=`http://127.0.0.1:${address.port}/#/games/arena`;
  const win=new BrowserWindow({width:390,height:844,show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
  console.log('HTTP QA: loading hub '+url);await win.loadURL(url);console.log('HTTP QA: hub loaded');
  for(let i=0;i<100;i++){if(await win.webContents.executeJavaScript('!!document.getElementById("launch-legacy")'))break;await new Promise(r=>setTimeout(r,50));}
  await win.webContents.executeJavaScript(`localStorage.setItem('pokemon-arcade:v1:save:arena','preserve arena bytes');localStorage.setItem('pokemon-chess-session','preserve chess bytes');document.getElementById('launch-legacy').click();`);
  console.log('HTTP QA: game launched');let child;for(let i=0;i<200;i++){child=win.webContents.mainFrame.frames.find(frame=>frame.url.includes('/legacy/arena/index.html'));if(child&&await child.executeJavaScript('typeof mobileIntegration!=="undefined"&&!!mobileIntegration').catch(()=>false))break;await new Promise(r=>setTimeout(r,50));}
  check(child,'Child iframe missing');console.log('HTTP QA: child found');await child.executeJavaScript('view.ready.then(()=>true)');console.log('HTTP QA: models ready');
  for(let i=0;i<100;i++){if(await child.executeJavaScript('mobileIntegration.bridge?.status().state==="ready"'))break;await new Promise(r=>setTimeout(r,50));}
  const state=await child.executeJavaScript('({status:mobileIntegration.bridge.status(),profile:document.getElementById("trainerIdentity").textContent,library:!document.getElementById("backToArcade").hidden,version:typeof require})');
  check(state.status.state==='ready','Real bridge not ready');check(state.status.capabilities.length===5&&!state.status.capabilities.some(c=>c.startsWith('save.')),'Bad service grants');check(state.library&&state.version==='undefined','Sandbox or navigation unavailable');
  for(let i=0;i<50&&!state.profile;i++){state.profile=await child.executeJavaScript('document.getElementById("trainerIdentity").textContent');await new Promise(r=>setTimeout(r,20));}check(!!state.profile,'Read-only profile RPC missing');
  console.log('HTTP QA: negotiated');await child.executeJavaScript('document.getElementById("backToArcade").click()');
  for(let i=0;i<100;i++){if(await win.webContents.executeJavaScript('location.hash==="#/"&&!document.querySelector("iframe")'))break;await new Promise(r=>setTimeout(r,30));}
  const exit=await win.webContents.executeJavaScript('({hash:location.hash,removed:!document.querySelector("iframe"),arena:localStorage.getItem("pokemon-arcade:v1:save:arena"),chess:localStorage.getItem("pokemon-chess-session")})');
  check(exit.hash==='#/'&&exit.removed,'Library exit failed');check(exit.arena==='preserve arena bytes'&&exit.chess==='preserve chess bytes','Save preservation failed');
  const report={ok:true,state,exit};fs.writeFileSync(path.join(out,'bridge-report.json'),JSON.stringify(report,null,2));console.log('ARENA_BRIDGE '+JSON.stringify(report));await server.close();app.exit(0);
 }catch(error){console.error('ARENA_BRIDGE_FAILED',error);await server?.close();app.exit(1);}
});
setTimeout(()=>app.exit(1),150000).unref();
