import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';

function teams(slots=3,raid=false){
 const sim=battle();
 sim.run(`arenaMode=${raid?"'raid'":"'teams'"};activeSlots=${slots};opponentSource='custom';squad=['Pikachu','Charizard','Blastoise','Venusaur','Machamp','Gengar'];customOpponents=['Eevee','Squirtle','Bulbasaur','Charmander','Alakazam','Snorlax'];selected=squad[0];$('boss').value='Golem';loadout();start(false);`);
 return sim;
}

it('uses the same per-fighter simulation for default trainer duels and single-boss exhibitions',()=>{
 const s=battle();expect(s.run('multiMatch.units.length')).toBe(2);expect(s.run('b.max')).toBe(462);
 s.run("arenaMode='teams';activeSlots=1;opponentSource='trainer';loadout();start(false)");expect(s.run('multiMatch.limit')).toBe(1);expect(s.run('multiMatch.raid')).toBe(false);
 s.run('b.hp=0;finish(true)');expect(s.run('multiMatch.waiting.length')).toBe(1);
});

it.each([1,2,3,6])('supports six-member squads with %i simultaneous slots on each side',slots=>{
 const s=teams(slots);
 expect(s.run('multiMatch.units.length')).toBe(12);
 expect(s.run("multiMatch.units.filter(u=>u.side===0&&u.state==='active').length")).toBe(slots);
 expect(s.run("multiMatch.units.filter(u=>u.side===1&&u.state==='active').length")).toBe(slots);
 s.run('for(const u of multiMatch.units)u.hp=u.max=99999');s.step(600);expect(s.run("multiMatch.units.filter(u=>u.state==='active'&&u!==p).every(u=>u.attackSerial>0)")).toBe(true);
 expect(s.run('multiMatch.units.every(u=>u.kit.length===4&&u.stamina>=0&&u.stamina<=100)')).toBe(true);
});

it('replaces only the fallen slot while survivors keep fighting and retain their state',()=>{
 const s=teams(2);s.run("for(const u of multiMatch.units)u.max=u.hp=99999;const fallen=multiMatch.units.find(u=>u.side===0&&u!==p&&u.state==='active');fallen.hp=0;p.hp=71;p.inv=999;p.cooldowns[0]=3;");
 s.step();expect(s.run('p.hp')).toBe(71);expect(s.run('multiMatch.waiting.length')).toBe(1);
 const time=s.run('time');s.step(30);expect(s.run('time')).toBeGreaterThan(time);expect(s.run('p.cooldowns[0]')).toBeLessThan(3);
 s.run('pause()');const remaining=s.run('multiMatch.waiting[0].remaining');s.step(120);expect(s.run('multiMatch.waiting[0].remaining')).toBe(remaining);
 s.run('pause()');s.step(100);expect(s.run("multiMatch.units.find(u=>u.side===0&&u.teamIndex===2).state")).toBe('active');
 expect(s.run("multiMatch.units.filter(u=>u.side===0&&u.state==='active').length")).toBe(2);
});

it('switches the controlled teammate without resetting their cooldown, stamina or cast',()=>{
 const s=teams(3);s.run("const next=multiMatch.units.find(u=>u.side===0&&u!==p&&u.state==='active');next.stamina=47;next.cooldowns[2]=4;selectControlled(next.uid);");
 expect(s.run('p.name')).toBe('Charizard');expect(s.run('p.stamina')).toBe(47);expect(s.run('p.cooldowns[2]')).toBe(4);
 const time=s.run('time');s.run("$('autoBattle').onclick()");expect(s.run('demo')).toBe(true);expect(s.run('time')).toBe(time);
 s.run('demo=false;p.castLock=0;p.cooldowns[3]=0;castAbility(3);const casting=p;const oldCast=p.cast;selectControlled(multiMatch.units.find(u=>u.side===0&&u!==p&&u.state===\'active\').uid)');s.step(3);s.run('selectControlled(casting.uid)');expect(s.run('p.cast===oldCast&&p.cast.t<p.cast.total')).toBe(true);
});

it('does not restart a discarded match when asynchronous team models finish loading',async()=>{
 const s=teams(3);s.run("running=false;view.assets=new Map();view.pending=[];view.prepare=()=>new Promise(resolve=>view.pending.push(resolve));start(true);loadout();view.pending[0](new Map())");await s.run('Promise.resolve()');expect(s.run('running')).toBe(false);expect(s.run('multiMatch')).toBeNull();
});

it('keeps a match paused when team models finish loading in the background',async()=>{
 const s=teams(3);s.run("running=false;view.assets=new Map();view.prepare=names=>new Promise(resolve=>{view.finishLoading=()=>{for(const name of names)view.assets.set(name,{});resolve(view.assets);};});start(true);suspendArena(true);view.finishLoading()");await s.run('view.ready');expect(s.run('running&&paused&&renderSuspended')).toBe(true);s.run('suspendArena(false)');expect(s.run('paused')).toBe(true);
});

it('resolves projectiles against enemies on either side without damaging allies or hitting twice',()=>{
 const s=teams(3);s.run("for(const u of multiMatch.units){u.x=-200;u.y=-20;u.hp=u.max=99999;u.stun=99;}p.x=400;p.y=370;p.dx=1;p.dy=0;const victim=multiMatch.units.find(u=>u.side===1&&u.state==='active');victim.x=470;victim.y=370;const ally=multiMatch.units.find(u=>u.side===0&&u!==p&&u.state==='active');ally.x=440;ally.y=370;emitMove(p,moves['Thunder Shock'],false);");
 s.step(4);expect(s.run('ally.hp')).toBe(99999);expect(s.run('victim.hp')).toBeLessThan(99999);
});

it('runs six raiders against one patterned boss and lets a boss area attack hit multiple raiders',()=>{
 const s=teams(6,true);expect(s.run("multiMatch.units.filter(u=>u.side===0&&u.state==='active').length")).toBe(6);
 expect(s.run("multiMatch.units.filter(u=>u.side===1).length")).toBe(1);
 s.run("for(const u of multiMatch.units){u.x=500;u.y=370;u.hp=u.max=99999;u.inv=0;}resolveBossZone({owner:b,event:'blast',x:500,y:370,r:130,type:'Rock',m:{type:'Rock',power:60}})");
 expect(s.run('multiMatch.units.filter(u=>u.side===0&&u.hp<99999).length')).toBe(6);
 s.step(300);expect(s.run('b.patternHistory.length')).toBeGreaterThan(0);
});

it('ends only after a whole side is exhausted, including simultaneous final knockouts',()=>{
 const s=teams(6);s.run('for(const u of multiMatch.units.filter(u=>u.side===1))u.hp=0');s.step();expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).toBe('win');
 const draw=teams(6);draw.run('for(const u of multiMatch.units)u.hp=0');draw.step();expect(draw.run('running')).toBe(false);expect(draw.run('multiMatch.result')).toBe('draw');
});

it('gives former boss-only trainer moves finite independent cooldowns and reaches an automatic result',()=>{
 const s=teams(2);s.run("customOpponents=['Golem','Rhydon','Aerodactyl','Gyarados','Mewtwo','Articuno'];loadout();start(true)");s.step(600);
 expect(s.run('multiMatch.units.every(u=>u.cooldowns.every(Number.isFinite))')).toBe(true);
 expect(s.run("multiMatch.units.filter(u=>u.side===1).some(u=>u.attackSerial>0)")).toBe(true);
 s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();
},15000);

it('keeps diagonal manual aim normalized in simultaneous battles',()=>{
 const s=teams(3);s.key('keydown','w');s.key('keydown','d');s.step();expect(s.run('Math.hypot(p.dx,p.dy)')).toBeCloseTo(1);
});

it('sweeps a boss charge across every contacted raider once',()=>{
 const s=teams(6,true);s.run("for(const u of multiMatch.units){u.hp=u.max=99999;u.inv=0;u.stun=99;if(u.side===0){u.x=400;u.y=370+u.teamIndex*5;}}b.x=300;b.y=370;b.stun=0;bossCD=999;b.dash={dx:1,dy:0,speed:1000,t:1,m:{type:'Rock',power:75,physical:true},hits:new Set()};update(.2)");
 expect(s.run('multiMatch.units.filter(u=>u.side===0&&u.hp<99999).length')).toBe(6);expect(s.run('b.dash.hits.size')).toBe(6);
 const health=s.run('multiMatch.units.filter(u=>u.side===0).map(u=>u.hp)');s.run('impactStop=0;b.dash.dx=-1;update(.2)');expect(s.run('multiMatch.units.filter(u=>u.side===0).map(u=>u.hp)')).toEqual(health);
});

it.each(['Golem','Mewtwo'])('finishes an unassisted six-on-%s raid with finite state',boss=>{
 const s=teams(6,true);s.run(`$('boss').value='${boss}';loadout();start(true)`);s.step(30000);
 expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});

it('lets exhausted AI recover enough stamina to cycle heavy moves instead of endlessly buying the cheapest attack',()=>{
 const s=teams(3);s.run("for(const u of multiMatch.units){u.stun=99;u.hp=u.max=99999;u.x=-200;u.y=-20;}p.stun=0;p.stamina=0;p.x=400;p.y=370;const foe=multiMatch.units.find(u=>u.side===1&&u.state==='active');foe.x=650;foe.y=370;p.targetId=foe.uid;p.targetUntil=99;demo=true;");
 s.step(180);expect(s.run('p.cooldowns[2]>0||p.cooldowns[3]>0')).toBe(true);
});

it('cancels pending heals when status damage knocks a fighter out',()=>{
 const s=teams(6);s.run("for(const u of multiMatch.units)u.stun=99;const dying=multiMatch.units.find(u=>u.name==='Alakazam');dying.stun=0;dying.hp=1;dying.poison=1;dying.poisonTick=0;dying.cast={name:'Recover',slot:3,move:moves.Recover,t:.001,total:.1,dx:1,dy:0}");s.step();expect(s.run('dying.hp')).toBe(0);expect(s.run('dying.state')).toBe('fainted');
});
