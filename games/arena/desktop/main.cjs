'use strict';
const {app, BrowserWindow, Menu, shell} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const smoke = process.argv.includes('--arena-smoke-test');
const localPage = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const reference = 'https://pokemondb.net/pokedex/pikachu';
let mainWindow;

function openReference(url) {
  if (url === reference) shell.openExternal(url);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440, height: 1060, minWidth: 1000, minHeight: 760,
    title: 'Pokémon Arena', backgroundColor: '#0e1615', show: false,
    autoHideMenuBar: true,
    webPreferences: {nodeIntegration: false, contextIsolation: true, sandbox: true}
  });
  const window = mainWindow;
  window.webContents.setWindowOpenHandler(({url}) => {
    openReference(url);
    return {action: 'deny'};
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (url !== localPage) { event.preventDefault(); openReference(url); }
  });
  window.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  window.webContents.on('page-title-updated', event => event.preventDefault());
  window.once('ready-to-show', () => { if (!smoke) window.show(); });
  window.on('closed', () => { if (mainWindow === window) mainWindow = null; });
  window.loadFile(path.join(__dirname, '..', 'index.html'));
  if (smoke) window.webContents.once('did-finish-load', () => runSmoke(window));
}

async function runSmoke(window) {
  try {
    const report = await window.webContents.executeJavaScript(`(async () => {
      const check=(value,message)=>{if(!value)throw new Error(message)};
      await view.ready;arenaMode='boss';loadout();await view.ready;
      check(typeof require==='undefined','Renderer must be sandboxed');
      check(Object.keys(species).length===53,'Merged roster must include all 53 species');
      check(Object.values(species).filter(s=>!s.bossOnly).length===53,'All merged species must be selectable');
      check(view.assets.size<=3,'Startup must load only initial matchup models');
      start();const openingX=p.x;for(let i=0;i<90;i++)update(1/60);check(p.x!==openingX&&p.attackSerial>0,'Autonomous movement and attacks failed');
      pause();const frozen=time;update(.1);check(time===frozen,'Pause failed');pause();
      start();for(let i=0;i<3600&&running;i++){update(1/60);if(i%60===0)draw(1);}check(b.hp<b.max,'Auto battle failed to deal damage');
      const sample=arenaSnapshot(),validated=[];
      for(const name of Object.keys(species)){
        await view.prepare(['Pikachu',name]);const rig=view.assets.get(name);
        check(rig.bones>0&&rig.skinCount>0&&rig.textureCount>0,name+' missing textured skeleton');
        check(Number.isFinite(rig.scale)&&rig.scale>0,name+' invalid scale');
        for(const clip of ['idle','walk','run','attack'])check(rig.actions[clip],name+' missing '+clip);
        rig.mixer.stopAllAction();const action=rig.actions.run.reset().play(),duration=action.getClip().duration;
        rig.mixer.update(duration*.13);const bones=[];rig.root.traverse(o=>{if(o.isBone)bones.push({bone:o,q:o.quaternion.clone(),p:o.position.clone()})});
        rig.mixer.update(duration*.31);check(bones.some(o=>o.q.angleTo(o.bone.quaternion)>.0001||o.p.distanceTo(o.bone.position)>.0001),name+' skeletal run animation is static');rig.entity=null;
        selected='Pikachu';$('boss').value=name;loadout();start();bossAttack();update(1/60);draw(1/60);
        check(view.models.get('fighter:'+b.uid).name===name,name+' did not render');check(view.diagnostics().triangles>1000,'No geometry');
        validated.push(name);
      }
      check(view.assets.size<=8,'Model cache must stay bounded');
      for(const name of Object.keys(species).filter(n=>!species[n].bossOnly)){
        await view.prepare([name,'Blastoise']);selected=name;$('boss').value='Blastoise';loadout();start();bossCD=100;
        for(let slot=0;slot<4;slot++){
          start(false);await view.ready;bossCD=100;p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=505;b.y=370;
          check(castAbility(slot),name+' slot '+slot+' must be castable');
          for(let i=0;i<60;i++){update(1/60);if(i%10===0)draw(1/60);}
          check(Number.isFinite(p.hp)&&Number.isFinite(b.hp),name+' invalid combat values');
          check(p.cooldowns.length===4,name+' must have four cooldowns');
        }
      }
      await view.prepare(['Pikachu','Blastoise']);selected='Pikachu';$('boss').value='Blastoise';loadout();start();bossCD=100;
      check(document.getElementById('autoBattle')&&document.getElementById('dodgeButton'),'Manual and automatic controls must coexist');
      await view.prepare(['Gengar']);selected='Gengar';$('boss').value='Gengar';loadout();start();draw(1/60);
      check(view.models.get('fighter:'+p.uid).mesh!==view.models.get('fighter:'+b.uid).mesh,'Mirror models must be independent');
      await view.prepare(['Pikachu','Blastoise']);selected='Pikachu';$('boss').value='Blastoise';loadout();start();bossCD=100;
      for(let i=0;i<24;i++){update(1/60);draw(1/60);}check(view.models.get('fighter:'+p.uid).rig.current==='run','Run transition failed');
      p.cooldowns[0]=0;castLock=0;castAbility(0);update(1/60);draw(1/60);check(view.models.get('fighter:'+p.uid).rig.actions.strike.getEffectiveWeight()>0,'Attack animation failed');
      demo=false;p.moveX=p.moveY=0;for(let i=0;i<90;i++){update(1/60);draw(1/60);}check(view.models.get('fighter:'+p.uid).rig.current==='idle','Idle transition failed');
      pause();const mixerTime=view.models.get('fighter:'+p.uid).rig.mixer.time;draw(.1);check(view.models.get('fighter:'+p.uid).rig.mixer.time===mixerTime,'Animation pause failed');pause();
      $('inspect').onclick();check(paused&&view.inspection,'Studio must pause');await view.inspect('Mewtwo','idle');view.renderInspection(.04);$('closeInspect').onclick();check(!paused&&!view.inspection,'Studio exit failed');
      arenaMode='teams';trainerId='brock';squad=['Pikachu','Charizard','Blastoise'];selected=squad[0];loadout();await view.ready;start(false);await view.ready;
      check(b.max===b.stats[0]+75,'Trainer HP multiplier failed');const survivorHealth=71;p.hp=survivorHealth;p.inv=999;b.hp=0;finish(true);update(2);await view.ready;
      // Model preparation is asynchronous; wait on its actual render assets.
      for(let wait=0;wait<100&&teamLoading;wait++)await new Promise(r=>setTimeout(r,25));
      check(!teamLoading&&b.teamIndex===1&&b.name==='Rhydon'&&p.hp===survivorHealth,'Trainer substitution failed');draw(1/60);
      p.hp=0;finish(false);update(2);for(let wait=0;wait<100&&teamLoading;wait++)await new Promise(r=>setTimeout(r,25));
      check(p.name==='Charizard'&&p.teamIndex===1,'Player team substitution failed');draw(1/60);
      check(view.models.get('fighter:'+p.uid).name==='Charizard'&&view.models.get('fighter:'+b.uid).name==='Rhydon','Substituted models did not render');
      arenaMode='boss';
      await view.prepare(['Pikachu','Mewtwo']);$('boss').value='Mewtwo';loadout();start();p.x=350;p.y=430;b.x=780;b.y=350;bossAttack();draw(1/60);
      arenaMode='teams';trainerId='brock';squad=['Pikachu','Charizard','Blastoise'];selected='Pikachu';loadout();await view.ready;start();await view.ready;for(let i=0;i<90&&running;i++)update(1/60);draw(1/60);
      start(false);await view.ready;p.inv=999;for(const enemy of enemiesOf(p))enemy.stun=99;const manualX=p.x;window.dispatchEvent(new KeyboardEvent('keydown',{key:'d'}));for(let i=0;i<20;i++){update(1/60);draw(1/60);}window.dispatchEvent(new KeyboardEvent('keyup',{key:'d'}));check(p.x>manualX,'Manual movement failed');check(view.models.get('fighter:'+p.uid).rig.current==='run','Manual movement must animate running');check(castAbility(0)&&p.stamina<100,'Manual attack must spend stamina');const manualTime=time;$('autoBattle').onclick();check(demo&&time===manualTime,'Auto takeover must preserve battle state');$('autoBattle').onclick();check(!demo,'Take control failed');
      const venues=[];for(const venue of ['woodland','stadium','lava','water']){view.setEnvironment(venue);draw(1/60);check(view.venue===venue,'Venue did not switch: '+venue);check(view.renderer.getContext().getError()===0,'WebGL error in '+venue);venues.push(venue);}view.setEnvironment('woodland');
      arenaMode='boss';selected='Pikachu';$('boss').value='Golem';loadout();await view.ready;start(false);await view.ready;p.x=350;p.y=377;b.x=700;b.y=377;p.stun=999;p.inv=b.inv=999;b.attackCount=0;bossAttack();
      for(let i=0;i<90&&!b.dash;i++){update(1/60);draw(1/60);}check(b.dash,'Golem must enter its real boss charge');for(let i=0;i<6;i++){update(1/60);draw(1/60);}
      const rolling=view.models.get('fighter:'+b.uid).rig;check(Math.abs(rolling.motion.angle)>.3&&rolling.motion.fold>.8,'Golem boss must roll and tuck limbs');
      const golemMotion={angle:rolling.motion.angle,fold:rolling.motion.fold};paused=true;const heldAngle=rolling.pose.rotation.x,heldMixer=rolling.mixer.time;draw(.2);check(rolling.pose.rotation.x===heldAngle&&rolling.mixer.time===heldMixer,'Golem roll must freeze on pause');paused=false;
      b.dash=null;b.windup=0;b.stun=0;b.recovery=99;bossCD=999;for(let i=0;i<90;i++){update(1/60);draw(1/60);}check(Math.abs(rolling.pose.rotation.x)<.001&&rolling.pose.position.length()<.001,'Golem must recover upright');check(rolling.motion.bones.every(o=>o.bone.scale.distanceTo(o.scale)<.001),'Golem must restore authored limb scales');
      selected='Golem';$('boss').value='Golem';loadout();await view.ready;start(false);await view.ready;b.stun=99;draw(1/60);dodge();for(let i=0;i<6;i++){update(1/60);draw(1/60);}check(view.models.get('fighter:'+p.uid).rig.motion.fold>.8,'Playable Golem must curl during a dodge');check((view.models.get('fighter:'+b.uid).rig.motion?.fold||0)===0,'Mirror Golem animation state must be independent');
      const cameraModes=[];for(const mode of ['tactical','top','drone','soldier']){
        view.setSpectatorMode(mode);if(mode==='soldier')view.selectPOV(p.uid);draw(1/60);
        check(view.renderer.getContext().getError()===0,'Camera WebGL error: '+mode);
        if(mode==='top')check(view.camera.getWorldDirection(view.temp).y<-.99,'Top camera must look straight down');
        if(mode==='soldier')check(!view.models.get('fighter:'+p.uid).mesh.visible,'POV must hide the followed model');
        if(mode==='drone'){paused=true;const held=view.camera.position.clone();draw(.1);check(view.camera.position.equals(held),'Drone must freeze on pause');paused=false;}
        cameraModes.push(mode);
      }view.setSpectatorMode('battle');
      const simultaneous=[];
      for(const slots of [1,2,3,6]){
        arenaMode='teams';activeSlots=slots;opponentSource='custom';squad=['Pikachu','Charizard','Blastoise','Venusaur','Machamp','Gengar'];customOpponents=['Eevee','Squirtle','Bulbasaur','Charmander','Alakazam','Snorlax'];selected=squad[0];loadout();await view.ready;start(true);await view.ready;
        draw(1/60);check(multiMatch&&liveFighters().length===slots*2,'Active slot count failed: '+slots);check(view.models.size===slots*2,'Missing simultaneous models: '+slots);for(let i=0;i<120;i++){update(1/60);draw(1/60);}
        check(view.models.size===liveFighters().length,'Live fighter models out of sync: '+slots);check([...view.models.values()].every(m=>m.rig.bones>0),'Missing simultaneous animation rig');check(view.renderer.getContext().getError()===0,'Multi-fighter WebGL error');
        simultaneous.push({slots,models:view.models.size,rendering:view.diagnostics()});
      }
      const instancesBefore=view.instances.size;start(true);await view.ready;draw(1/60);check(view.instances.size<=instancesBefore,'Rematch leaked cloned skeletons');
      arenaMode='raid';$('boss').value='Golem';loadout();await view.ready;start(true);await view.ready;draw(1/60);check(liveFighters().length===7&&view.models.size===7,'Six-on-boss raid must render seven fighters');for(let i=0;i<180;i++){update(1/60);draw(1/60);}check(view.models.size===liveFighters().length,'Raid models must track knockouts');
      arenaMode='teams';activeSlots=6;loadout();await view.ready;start(false);await view.ready;draw(1/60);
      return {ok:true,sample,validatedBosses:validated,venues,golemMotion,cameraModes,simultaneous,rendering:view.diagnostics(),finalState:arenaSnapshot()};
    })()`);
    if (process.env.ARENA_CAPTURE) {
      window.showInactive();
      await window.webContents.executeJavaScript('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
      await new Promise(resolve => setTimeout(resolve, 1200));
      const rect = await window.webContents.executeJavaScript("(() => { const r=document.querySelector('.field').getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)}; })()");
      const image = await window.webContents.capturePage(rect);
      fs.writeFileSync(process.env.ARENA_CAPTURE, image.toPNG());
      if(process.env.ARENA_VENUE_GALLERY){
        fs.mkdirSync(process.env.ARENA_VENUE_GALLERY,{recursive:true});
        await window.webContents.executeJavaScript("if(running&&!paused)pause();p.x=430;p.y=390;b.x=710;b.y=370;view.setCamera(true);view.updateCamera(p,b,0,true);draw(0)");
        for(const venue of ['woodland','stadium','lava','water']){
          await window.webContents.executeJavaScript('view.setEnvironment('+JSON.stringify(venue)+');draw(0)');
          await window.webContents.executeJavaScript('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
          const scene=await window.webContents.capturePage(rect);
          fs.writeFileSync(path.join(process.env.ARENA_VENUE_GALLERY,venue+'.png'),scene.toPNG());
        }
      }
      if(process.env.ARENA_GALLERY){
        fs.mkdirSync(process.env.ARENA_GALLERY,{recursive:true});
        await window.webContents.executeJavaScript("$('inspect').onclick()");
        for(const name of ['Arcanine','Gyarados','Scyther','Mewtwo','Articuno','Dragonite']){
          await window.webContents.executeJavaScript('(async()=>{await view.inspect('+JSON.stringify(name)+',"idle");$("inspectSpecies").value='+JSON.stringify(name)+';view.renderInspection(.04)})()');
          await new Promise(resolve=>setTimeout(resolve,400));
          const closeup=await window.webContents.capturePage(rect);
          fs.writeFileSync(path.join(process.env.ARENA_GALLERY,name+'.png'),closeup.toPNG());
        }
      }
    }
    if(process.env.ARENA_CAMERA_GALLERY){
      fs.mkdirSync(process.env.ARENA_CAMERA_GALLERY,{recursive:true});
      for(const mode of ['tactical','top','drone','soldier']){
        await window.webContents.executeJavaScript("if(running&&!paused)pause();view.setSpectatorMode('"+mode+"');if('"+mode+"'==='soldier')view.selectPOV(p.uid);draw(0)");
        await window.webContents.executeJavaScript('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
        const rect=await window.webContents.executeJavaScript("(()=>{const r=document.querySelector('.field').getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)};})()");
        fs.writeFileSync(path.join(process.env.ARENA_CAMERA_GALLERY,mode+'.png'),(await window.webContents.capturePage(rect)).toPNG());
      }
      await window.webContents.executeJavaScript("view.setSpectatorMode('battle');draw(0)");
    }
    if(process.env.ARENA_WAR_CAPTURE){
      report.war=await window.webContents.executeJavaScript(`(async()=>{
        arenaMode='war';loadout();warPreset();await view.ready;view.setEnvironment('stadium');start(true);draw(1/60);
        if(liveFighters().length!==110||view.models.size!==110)throw new Error('Army must render all 110 independent fighters');
        const mirror=[...view.models.values()].filter(m=>m.name==='Psyduck');if(new Set(mirror.map(m=>m.mesh)).size!==100)throw new Error('Psyduck army clone mismatch');
        for(let i=0;i<60;i++){update(1/60);if(i%10===0)draw(1/60);}
        if(!multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.x)&&Number.isFinite(u.y)))throw new Error('Nonfinite army simulation');
        if(view.renderer.getContext().getError()!==0)throw new Error('Army WebGL error');
        if(running&&!paused)pause();draw(0);return {count:multiMatch.units.length,rendering:view.diagnostics(),state:arenaSnapshot()};
      })()`);
      await window.webContents.executeJavaScript('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
      const rect=await window.webContents.executeJavaScript("(()=>{const r=document.querySelector('.field').getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)};})()");
      fs.writeFileSync(process.env.ARENA_WAR_CAPTURE,(await window.webContents.capturePage(rect)).toPNG());
      report.warSize=await window.webContents.executeJavaScript(`(async()=>{
        running=false;armyGroups=[{id:901,name:'Pikachu',side:0,count:1,role:'',strategy:'balanced'},{id:902,name:'Gyarados',side:1,count:1,role:'',strategy:'balanced'}];prepareArmyPreview();await view.ready;start(true);p.x=350;p.y=377;b.x=750;b.y=377;p.dx=1;p.dy=0;b.dx=-1;b.dy=0;p.stun=b.stun=999;p.inv=b.inv=999;p.hp=p.max=b.hp=b.max=999999;
        view.setSpectatorMode('drone');emitMove(p,moves['Thunder Shock'],false);draw(1/60);
        if(!shots.some(s=>s.z>0&&s.vz>0))throw new Error('Giant targeting must produce elevated shots');
        const small=view.models.get('fighter:'+p.uid),giant=view.models.get('fighter:'+b.uid);if(Math.abs(giant.rig.height*giant.mesh.scale.x-b.visualHeight/32)>.001)throw new Error('Giant model height must remain uncapped');
        if(!giant.weak.visible)throw new Error('Giant weak-point marker missing');
        for(const model of [small,giant])for(const x of [-model.rig.width/2,model.rig.width/2])for(const y of [0,model.rig.height])for(const z of [-model.rig.depth/2,model.rig.depth/2]){const point=view.temp.set(x,y,z).applyMatrix4(model.mesh.matrixWorld).project(view.camera);if(Math.abs(point.x)>1.05||Math.abs(point.y)>1.05)throw new Error('Drone cropped species bounds: '+model.name);}

        if(running&&!paused)pause();draw(0);return {smallHeight:p.height,smallVisual:p.visualHeight,giantHeight:b.height,giantVisual:b.visualHeight,weakMarker:giant.weak.visible,rendering:view.diagnostics()};
      })()`);
      await window.webContents.executeJavaScript('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
      fs.writeFileSync(process.env.ARENA_WAR_CAPTURE.replace(/\.png$/, '-size.png'),(await window.webContents.capturePage(rect)).toPNG());

    }
    if (process.env.ARENA_SMOKE_REPORT) fs.writeFileSync(process.env.ARENA_SMOKE_REPORT, JSON.stringify(report,null,2));
    console.log('ARENA_DESKTOP_SMOKE ' + JSON.stringify(report));
    await window.webContents.executeJavaScript('if(!gameDisposed){view.renderer.getContext().finish();disposeArena();}');
    app.exit(0);
  } catch (error) {
    console.error('ARENA_DESKTOP_SMOKE_FAILED', error);
    app.exit(1);
  }
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {label: 'Game', submenu: [
      {label: 'Restart arena', accelerator: 'CmdOrCtrl+R', click: () => mainWindow?.reload()},
      {type: 'separator'}, {role: 'quit'}
    ]},
    {label: 'View', submenu: [{role: 'togglefullscreen', accelerator: 'F11'}, {role: 'resetZoom'}, {role: 'zoomIn'}, {role: 'zoomOut'}]},
    {label: 'Help', submenu: [{label: 'Base stat reference', click: () => openReference(reference)}]}
  ]));
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
if (smoke) setTimeout(() => { console.error('Desktop smoke test timed out'); app.exit(1); }, 150000).unref();
