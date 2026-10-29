const fs=require('fs'),vm=require('vm'),assert=require('assert');
let scheduledFrames=0,cancelledFrames=0;
const elements={},listeners={};
function el(id){return elements[id]??=({style:{setProperty(){}},value:id==='boss'?'Blastoise':'',textContent:'',tagName:'DIV',append(){},addEventListener(){},removeEventListener(){},setAttribute(){},blur(){},querySelector(s){return el(id+s)},set innerHTML(v){this.html=v;const m=v.match(/<option>(.*?)<\/option>/);if(m)this.value=m[1]},get innerHTML(){return this.html||''}})}
const sandbox={Arena3D:{shadows:require('../battle-shared/shadow-step.ts'),speciesTactics:require('../battle-shared/species-tactics.ts'),dodges:require('../battle-shared/dodges.ts'),signatures:require('../battle-shared/signature-moves.ts'),theatre:require('../battle-shared/theatre.ts'),tactics:require('../battle-shared/tactics.ts'),sizeCombat:require('../battle-shared/size-combat.ts'),abilities:require('../battle-shared/abilities.ts'),battleScale:require('../battle-shared/scale.ts').battleScale,deployment:require('../battle-shared/deployment.ts'),battleCatalog:JSON.parse(fs.readFileSync('../battle-shared/catalog.json','utf8')),View:class{render(){}setCamera(){}dispose(){this.disposed=true;}}},console,Math,document:{getElementById:el,createElement:()=>el(Math.random()),querySelector:el,querySelectorAll:()=>[],activeElement:{tagName:'BODY'}},window:{addEventListener:(n,cb)=>listeners[n]=cb,removeEventListener(){}},performance:{now:()=>1234},requestAnimationFrame(){return ++scheduledFrames;},cancelAnimationFrame(){cancelledFrames++;}};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync('game.js','utf8'),sandbox);
const run=code=>vm.runInContext(code,sandbox);
function begin(name='Pikachu',boss='Blastoise'){run(`arenaMode='boss';selected=${JSON.stringify(name)};$('boss').value=${JSON.stringify(boss)};loadout();start(false);bossCD=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=620;b.y=370;`)}
const step=(n=1)=>run(`for(let i=0;i<${n}&&running;i++)update(1/60)`);
begin();assert(run('castAbility(0)'),'Cast quick move');assert.strictEqual(run('shots[0].dx'),1,'Directional projectile');assert(!run('castAbility(0)'),'Cooldown prevents repeat');assert(run('p.cooldowns[0]>0&&p.cooldowns.slice(1).every(c=>c===0)'),'Cooldowns are independent');step(8);assert(run('castAbility(1)'),'Different slot works while first cools down');
begin();run('castAbility(2)');assert(run('shots.length>0'),'Heavy move works immediately with no energy requirement');assert(!run("'energy' in p"),'Energy gate removed');
begin();run('castAbility(3)');assert(run('shots.length===0&&playerCast'),'Windup delays the shot');run('p.dx=0;p.dy=1');step(25);assert(run('shots.length>0&&shots[0].dx===1&&shots[0].dy===0'),'Heavy shot locks aim at key press');
begin();run('castAbility(3);p.stun=.3');step();assert(run('!playerCast&&p.cooldowns[3]<=3'),'Stagger interrupts windup with partial cooldown refund');
begin();run('castAbility(0);pause()');const frozen=run('[time,p.cooldowns[0]]');step(60);assert.deepStrictEqual(run('[time,p.cooldowns[0]]'),frozen,'Pause freezes cooldowns');run('pause()');step(50);assert(run('p.cooldowns[0]===0'),'Cooldown becomes ready');
begin();run('castAbility(1)');assert(run('p.inv>0&&p.haste>0&&p.vx>0'),'Quick Attack gives movement, evade and haste');
begin('Squirtle');run('castAbility(1)');const guardHp=run('p.hp');run("hit(p,{owner:b,m:{type:'Normal',power:60},dx:1,dy:0})");const guarded=guardHp-run('p.hp');run('p.guard=0;p.inv=0;p.hp=p.max');const rawHp=run('p.hp');run("hit(p,{owner:b,m:{type:'Normal',power:60},dx:1,dy:0})");assert(Math.abs(guarded/(rawHp-run('p.hp'))-.55)<1e-9,'Guard reduces actual incoming damage by 45%');
begin();const base=run("hit(b,{owner:p,m:moves['Electro Ball'],charged:true,dx:1,dy:0})");begin();run("for(let i=0;i<3;i++)hit(b,{owner:p,m:moves['Thunder Shock'],dx:1,dy:0})");const burst=run("hit(b,{owner:p,m:moves['Electro Ball'],charged:true,dx:1,dy:0})");assert(burst>base*1.5,'Static builds and boosts detonation');assert(run('!b.marks.static'),'Detonation consumes marks');
begin('Gengar');const hex=run("hit(b,{owner:p,m:moves.Hex,dx:1,dy:0})");begin('Gengar');run('b.poison=3');assert(run("hit(b,{owner:p,m:moves.Hex,dx:1,dy:0})")>hex*1.25,'Hex rewards status setup');
begin('Alakazam');run("p.hp=30;p.poison=3;p.burn=3;p.slow=2;p.root=1;castAbility(3)");assert(run('p.hp>30&&p.poison===0&&p.burn===0&&p.slow===0&&p.root===0&&p.guard>0'),'Recover heals, cleanses and guards');
begin('Machamp');run("for(let i=0;i<3;i++)hit(b,{owner:p,m:moves['Bullet Punch'],dx:1,dy:0})");assert(run('p.combo===0&&b.stun>=.3'),'Third combo hit staggers');
begin();run('bossCD=0;bossAttack()');assert(run('zones.length>0'),'Boss attack telegraphs');assert(run('b.inv===.5'),'Heavy boss opening is protected');step(31);run("hit(b,{owner:p,m:moves.Thunderbolt,charged:true,dx:1,dy:0})");assert(run('b.windup===0&&b.recovery>0&&b.interruptCD>0'),'Timed attack interrupts a boss windup');
begin('Bulbasaur');run('castAbility(1);b.x=500');step();assert(run('b.root>0'),'Vines root targets');
begin('Gengar');run('b.x=510;castAbility(2)');step(45);assert(run('playerFields.length>0&&b.poison>0'),'Sludge leaves a damaging poison field');
begin('Charmander');run('castAbility(2)');step(35);assert(run('p.attackSerial')===3,'Flamethrower emits three timed waves');
begin('Eevee');run('castAbility(0)');assert(run('shots.length===3&&shots[2].delay>0'),'Swift is a staggered burst');
begin('Snorlax');run('p.hp=50;castAbility(3)');assert(run('p.hp>50&&p.stun>.8&&p.cooldowns[3]===20'),'Rest trades recovery time for a heal');
begin();run('running=false;rearrangeMove(0,equipped[1])');assert(run('new Set(equipped).size')===4,'Reassigning swaps slots instead of duplicating moves');assert(run('equipped[0]')==='Quick Attack','Slot layout can be changed');run('start()');assert(run('p.cooldowns.every(c=>c===0)'),'New battle resets all cooldowns');
for(const name of run('Object.keys(species).filter(n=>!species[n].bossOnly)')){
 for(let slot=0;slot<4;slot++){
  begin(name);run('b.x=490;p.hp=p.max*.5;castAbility('+slot+')');step(90);run('draw(1/60)');
  assert(run('Number.isFinite(p.hp)&&Number.isFinite(b.hp)'),`${name} slot ${slot}: valid combat math`);
  assert(run('equipped.length===4&&new Set(equipped).size===4'),`${name}: four unique moves`);
 }
}
assert(run("effectiveness('Normal',['Ghost'])")===0,'Ghost immunity');assert(run("effectiveness('Electric',['Ground'])")===0,'Ground immunity');
for(const name of run('Object.keys(species)')){
 begin('Pikachu',name);run('p.hp=p.max=999999;bossCD=0;b.bossProfile=species[b.name].bossProfile;');
 for(const health of [1,.4,.2]){run(`b.hp=b.max*${health};`);step(1200);}
 assert(run('phase===3&&b.patternHistory.length>=10'),name+': all boss phases still work');
 assert(run('new Set(b.patternHistory).size>=3'),name+': varied attacks');
 assert(run('b.x>=bounds.x+b.r&&b.x<=bounds.x+bounds.w-b.r'),name+': movement stays inside arena');
}
assert(run('bounds.w*bounds.h')>=984*510*3,'Deployment preserves at least the original triple-area field');
console.log('PASS: autonomous battles, independent cooldowns, windups, locked aim, interruptions, guard, cleanse, marks, combos, zones, all 48 equipped moves, and all 32 three-phase bosses');

run('delete savedKits.Pikachu');
// Keyboard-only players must be able to punish Mewtwo without exact-angle aiming.
begin('Pikachu','Mewtwo');run('b.x=700;b.y=470;p.dx=1;p.dy=0;');
assert(run("playerAim(moves['Thunder Shock']).dy>0"),'Assist corrects a nearby forward angle');
run('p.dx=-1;p.dy=0');assert.strictEqual(run("playerAim(moves['Thunder Shock']).dx"),-1,'Assist never turns shots toward a boss behind the player');
run('p.dx=1');assert.strictEqual(run("playerAim(moves['Quick Attack']).dy"),0,'Melee keeps movement direction');
begin('Pikachu','Mewtwo');run('b.bossProfile=species.Mewtwo.bossProfile;p.hp=p.max=999999;bossCD=0;');
for(let i=0;i<1200&&run('running');i++){
 run('{const aim=Math.round(Math.atan2(b.y-p.y,b.x-p.x)/(Math.PI/4))*Math.PI/4;p.dx=Math.cos(aim);p.dy=Math.sin(aim);castAbility(0);}');step();
}
assert(run('b.hp<b.max-40'),'Eight-direction rapid attacks land repeatedly against active Mewtwo');
console.log('PASS: directional aiming test hit Mewtwo for '+Math.round(run('b.max-b.hp'))+' damage');
begin('Pikachu','Mewtwo');run('b.bossProfile=species.Mewtwo.bossProfile;resolveBossZone({owner:b,event:"blink",x:650,y:430,type:"Psychic"});');
const landing=run('[b.x,b.y]');step(45);assert(run('b.x')===landing[0]&&run('b.y')===landing[1],'Mewtwo holds still during its post-teleport opening');
assert(run('b.inv===0'),'Teleport recovery never makes Mewtwo invulnerable');

for(const name of run('Object.keys(species).filter(n=>!species[n].bossOnly)')){
 begin(name);run('start();p.hp=p.max=999999;b.hp=b.max=999999;b.stun=99;');const x=run('p.x');step(1800);
 assert(run('demo&&p.attackSerial>=5'),name+': AI must choose attacks automatically');
 assert(run('b.hp<b.max'),name+': AI must land damage');assert(run('p.x!=='+x),name+': AI must move');
 assert(run('p.cooldowns.some(c=>c>0)'),name+': autonomous moves respect cooldowns');
}
begin();run('start();');assert(run('demo'),'Start defaults to automatic');run('pause()');const t=run('time');step(30);assert.strictEqual(run('time'),t,'Spectator pause freezes AI');
assert(listeners.keydown&&listeners.keyup,'Manual keyboard handlers registered alongside auto battle');
assert(!fs.readFileSync('index.html','utf8').includes('<kbd>'),'No keyboard controls in the UI');
console.log('PASS: all 12 fighters move, attack and deal damage automatically; manual control available');

// Manual controls now coexist with auto battle; covered by arena-combat-controls.test.ts.

function teamBegin(id='brock',party=['Pikachu','Charizard','Blastoise']){run(`arenaMode='teams';activeSlots=1;opponentSource='trainer';trainerId=${JSON.stringify(id)};squad=${JSON.stringify(party)};selected=squad[0];editMember=0;loadout();start(false);p.inv=999;`)}
assert.strictEqual(run('trainerCatalog.filter(t=>t.badge).length'),8,'Eight gym leaders');
assert.strictEqual(run('trainerCatalog.length'),15,'Seven trainer challenges');
for(const trainer of run('trainerCatalog.map(t=>({id:t.id,team:t.team}))')){
 for(const name of trainer.team)assert(run('!!species['+JSON.stringify(name)+']'),trainer.id+': all models exist');
 teamBegin(trainer.id);assert(run('b.max===b.stats[0]+75'),'Trainer Pokémon use normal HP');
 let replacements=0;while(run('running')&&replacements<7){run('b.hp=0;finish(true);');step(120);replacements++;}
 assert(!run('running'),'Match ends only when trainer team is exhausted');
 assert(run("multiMatch.units.filter(u=>u.side===1).every(u=>u.state==='fainted')"),'All trainer teammates entered and fainted');
 assert.strictEqual(run('multiMatch.result'),'win','All trainer challenges can award victory');
}
teamBegin();run('p.hp=71;p.cooldowns[0]=3;b.hp=0;finish(true);');const old=run('b.name');step(30);assert(run('b.name')===old,'KO has a visible intermission');
run('pause()');const transitionTime=run('multiMatch.waiting[0].remaining');step(60);assert.strictEqual(run('multiMatch.waiting[0].remaining'),transitionTime,'Pause freezes team substitution');run('pause()');step(90);
assert.strictEqual(run('p.hp'),71,'Survivor health carries across rounds');assert(run('p.cooldowns[0]>0'),'Survivor cooldown advances without resetting during substitution');assert(run('b.teamIndex===1&&b.hp===b.max'),'New opponent starts healthy');
teamBegin();run('b.hp=55;b.stun=99;p.hp=0;finish(false);');step(120);assert(run("p.name==='Charizard'&&p.hp===p.max&&b.hp===55"),'Next player member enters while opponent keeps health');
teamBegin('erika',['Pikachu']);run('p.hp=0;finish(false)');assert(!run('running')&&run("$('state').textContent==='YOUR TEAM FAINTED'"),'Final player knockout ends the match');
teamBegin('erika',['Pikachu']);run('p.hp=0;for(const u of multiMatch.units.filter(u=>u.side===1))u.hp=0;finish(true)');assert(run("multiMatch.result==='draw'"),'Simultaneous final knockout is a draw');
teamBegin();run('p.hp=0;b.hp=0;finish(true)');step(120);assert(run("p.teamIndex===1&&b.teamIndex===1&&p.name==='Charizard'&&b.name==='Rhydon'"),'Both sides switch after a double knockout');
teamBegin();run('start();');step(7200);assert(!run('running'),'Unassisted full team battle reaches a result');
console.log('PASS: 15 trainer teams, eight badge challenges, consecutive knockouts, survivor HP, pause, double knockout, and automatic full match');

teamBegin('brock',['Pikachu']);run('start();p.hp=p.max=999999;b.hp=b.max=999999;b.stun=99;');step(360);
assert(run('p.cooldowns[0]===0&&p.cooldowns[2]===0&&p.cooldowns[3]===0'),'AI avoids Electric moves against Ground immunity');
assert(run('b.hp<b.max'),'AI closes in to use a viable physical move against immune targets '+JSON.stringify(run('({x:p.x,y:p.y,bx:b.x,by:b.y,hp:b.hp,max:b.max,attacks:p.attackSerial,kit:p.kit})')));
run("running=false;changeTeamSlot(0,'Charizard');");assert(run("squad[0]==='Charizard'"),'Team builder can replace a member');
console.log('PASS: team AI chooses viable attacks instead of firing into type immunity');

begin();run('start();');const beforeSuspend=run('time');run('suspendArena(true)');assert(run('paused&&renderSuspended&&frameHandle===null'),'Background suspension cancels rendering and pauses the battle');step(60);assert.strictEqual(run('time'),beforeSuspend,'Background time does not advance');assert(cancelledFrames>0,'Animation frame was cancelled');
run('suspendArena(false)');assert(run('paused&&!renderSuspended&&frameHandle!==null'),'Returning renders a paused match without silently resuming');run('pause()');step(1);assert(run('time')>beforeSuspend,'Explicit resume restarts simulation');
run('earnedBadges.add("Boulder");suspendArena(true);suspendArena(false)');assert(run('earnedBadges.has("Boulder")'),'Session state survives lifecycle interruption');
run('disposeArena();disposeArena()');assert(run('gameDisposed&&!running&&view.disposed&&frameHandle===null'),'Exit disposes the renderer and render loop');const beforeRestart=run('time');run('start()');assert.strictEqual(run('time'),beforeRestart,'Disposed game cannot restart from late callbacks');
console.log('PASS: background render cancellation, explicit resume, session state and idempotent teardown');
