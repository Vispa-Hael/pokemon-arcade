import {readFile,writeFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url),read=async file=>JSON.parse(await readFile(new URL(file,root),'utf8'));
const [arena,war,roles,dex,metadata,extras,manifest]=await Promise.all(['games/arena/src/roster.json','games/pokemon-war/trainer-data.json','games/pokemon-war/roster-source.json','src/data/catalog.json','games/battle-shared/move-source.json','games/battle-shared/extra-kits.json','games/battle-shared/assets/model-manifest.json'].map(read));
const moves=structuredClone(arena.moves),species={};
for(const move of Object.values(moves))if(!Number.isFinite(move.cooldown))move.cooldown=move.kind==='heal'?18:move.cost?6.5:move.kind==='melee'?1.8:1.1;
function adapt(id,definition={}){
 const ref=metadata[id];if(!ref)throw Error('Missing local move reference: '+id);const name=ref.displayName;
 if(moves[name])return name;
 const type=ref.type[0].toUpperCase()+ref.type.slice(1),power=ref.power??(definition.kind==='drain'?35:0),kind=definition.kind;
 const move={type,power,physical:ref.damageClass==='physical',cooldown:power<=50?.85:power<80?4.5:8,speed:580,size:9,life:1.5,description:name+' · adapted real-time battle move.',sourceMoveId:ref.id,sourcePower:ref.power};
 if(kind==='heal'){Object.assign(move,{kind:'heal',power:0,heal:.25,cooldown:18,cleanse:id==='rest'});}
 else if(['guard','speed'].includes(kind)||ref.damageClass==='status'&&kind!=='drain'){
  Object.assign(move,{kind:'utility',power:0,cooldown:kind==='speed'?7:10});
  if(kind==='speed'||id==='agility')move.haste=3;
  else if(id==='disable')Object.assign(move,{disable:3,reach:500});
  else if(id==='coil')Object.assign(move,{buff:4,guard:2,cooldown:9});
  else if(['toxic','poison-powder'].includes(id))Object.assign(move,{targetPoison:3,reach:500});
  else move.guard=2;
 }else if(kind==='area')Object.assign(move,{kind:'radial',reach:190,windup:.5,cooldown:8,stun:.3});
 else if(kind==='dash'||ref.damageClass==='physical'&&kind!=='projectile')Object.assign(move,{kind:'melee',reach:90,dash:kind==='dash'?460:0,cooldown:power<70?2:5,stun:power>=90?.25:.07});
 if(kind==='drain')Object.assign(move,{drain:.45,cooldown:8});
 if(kind==='slow')move.slow=2.5;
 if(kind==='poison'||['poison-tail','poison-jab','poison-sting'].includes(id))move.poison=3;
 if(power>=90&&move.kind!=='melee'){move.windup??=.45;move.interrupt=true;move.cooldown=Math.max(7,move.cooldown);}
 if(id==='venoshock')Object.assign(move,{exploit:'poison',cooldown:6,power:65});
 if(id==='poison-tail')Object.assign(move,{kind:'melee',reach:120,poison:3,cooldown:1.9,physical:true});
 if(id==='ice-shard')Object.assign(move,{cooldown:.8,speed:700});
 moves[name]=move;return name;
}
for(const [id,definition] of Object.entries(war.definitions))adapt(id,definition);
for(const kit of Object.values(extras.kits))for(const id of kit.moves)adapt(id,war.definitions[id]);
const oldById=new Map(Object.entries(arena.species).map(([name,s])=>[s.id,{name,...s}]));
for(const model of manifest.models){
 const form=dex.forms.find(f=>f.id===model.id),old=oldById.get(model.id),profile=war.kits.find(k=>k.id===model.id)||extras.kits[model.id];
 if(!form||!profile)throw Error('Missing canonical form/kit '+model.id);
 const combatRole=Object.keys(roles.groups).find(role=>roles.groups[role].includes(model.id))||(model.id===336?'Skirmisher':'Artillery');
 const adaptedKit=profile.moves.map(id=>adapt(id,war.definitions[id])),kit=old?.kit||adaptedKit;
 if(new Set(kit).size!==4)throw Error('Four distinct moves required: '+model.name);
 const type=form.types.map(t=>t[0].toUpperCase()+t.slice(1)),stats=['hp','attack','defense','specialAttack','specialDefense','speed'].map(key=>form.stats[key]);
 const patterns=combatRole==='Vanguard'?['charge','combo','stomp','fan']:combatRole==='Defender'?['charge','stomp','rain','ring']:combatRole==='Skirmisher'?['strafe','charge','combo','crossfire']:combatRole==='Support'?['mines','tracking','ring','blink']:['fan','tracking','rain','sweep'];
 species[form.displayName]={...old,id:form.id,bossOnly:false,type,stats,weight:form.weightKg,heightM:form.heightM,color:old?.color||({Fire:'#ed9953',Water:'#76c6d1',Grass:'#8bc77d',Poison:'#ca89c7',Psychic:'#c6a0df',Rock:'#b9b5a2',Electric:'#f0d451'}[type[0]]||'#b6c6aa'),role:old?.role||combatRole,combatRole,description:old?.description||form.displayName+' · '+combatRole+' with its own curated move pool.',ai:old?.ai||(combatRole==='Vanguard'?'brawler':combatRole==='Defender'?'tank':'ranged'),ability:profile.ability,kit:[...kit],movePool:[...new Set([...kit,...adaptedKit])],rapid:kit.slice(0,2),charged:kit.slice(2),bossProfile:old?.bossProfile||{patterns,range:combatRole==='Vanguard'?130:280,speed:combatRole==='Defender'?.45:.7,evade:combatRole==='Skirmisher'?.7:.35,type:type[0]},modelFile:`assets/models/${model.id}.js`,animationSource:model.animationSource};
}
if(species.Wartortle){const s=species.Wartortle;s.kit=['Water Gun','Aqua Tail','Water Pulse','Ice Beam'];s.movePool=[...new Set([...s.kit,...s.movePool])];s.rapid=s.kit.slice(0,2);s.charged=s.kit.slice(2);s.description='A mobile water duelist: hook through a steerable Tidal Turn, slow with water, then sweep the tail or plant an ice lance.';}
if(species.Charmeleon){const s=species.Charmeleon;s.kit=['Ember','Metal Claw','Flame Burst','Fire Blast'];s.movePool=[...new Set([...s.kit,...s.movePool])];s.rapid=s.kit.slice(0,2);s.charged=s.kit.slice(2);s.description='A grounded claw fighter: feint into pressure, build landed Heat with Steel claws, then spend it on an arcing fire burst.';}
if(species.Ivysaur){const s=species.Ivysaur;s.kit=['Razor Leaf','Poison Powder','Synthesis','Solar Beam'];s.movePool=[...new Set([...s.kit,...s.movePool])];s.rapid=s.kit.slice(0,2);s.charged=s.kit.slice(2);s.description='A pollen support fighter: hop away through a brief poison cloud, recover safely, then commit a solar lance against controlled targets.';}
if(species.Raichu){const s=species.Raichu;s.kit=['Thunder Shock','Iron Tail','Thunderbolt','Electro Ball'];s.movePool=[...new Set([...s.kit,...s.movePool])];s.rapid=s.kit.slice(0,2);s.charged=s.kit.slice(2);s.description='A close voltage fighter: pivot through pressure, build Static with shocks and Steel tail sweeps, then commit a discharge.';}
if(species.Aerodactyl){const s=species.Aerodactyl;s.kit=['Rock Throw','Wing Attack','Rock Slide','Double-Edge'];s.movePool=[...new Set([...s.kit,...s.movePool])];s.rapid=s.kit.slice(0,2);s.charged=s.kit.slice(2);s.description='An aerial ambusher: cut into a fast dive, control with arcing rocks, then commit a Rock Head rush.';}
if(species.Articuno){const s=species.Articuno;s.kit=['Ice Shard','Icy Wind','Ice Beam','Hurricane'];s.movePool=[...new Set([...s.kit,...s.movePool])];s.rapid=s.kit.slice(0,2);s.charged=s.kit.slice(2);s.description='A frost sovereign: rise through a crescent glide, slow pursuit with icy wind, then plant for ice and flying finishers.';}
if(species.Mewtwo){const s=species.Mewtwo;s.kit=['Confusion','Psybeam','Shadow Ball','Psychic'];s.movePool=[...new Set([...s.kit,...s.movePool])];s.rapid=s.kit.slice(0,2);s.charged=s.kit.slice(2);s.description='A psychic conductor: phase to new angles, fan slowing Focus, cover with shadow orbs, then plant for a marked lance.';}
if(species.Dragonite){const s=species.Dragonite;s.kit=['Dragon Breath','Wing Attack','Dragon Claw','Dragon Pulse'];s.movePool=[...new Set([...s.kit,...s.movePool])];s.rapid=s.kit.slice(0,2);s.charged=s.kit.slice(2);s.description='A banking sky brawler: slow pursuit with breath, close for claws or wing coverage, then commit a tracking pulse volley.';}
if(species.Scyther){const s=species.Scyther;s.kit=['Fury Cutter','Wing Attack','X-Scissor','Bug Buzz'];s.movePool=[...new Set([...s.kit,...s.movePool])];s.rapid=s.kit.slice(0,2);s.charged=s.kit.slice(2);s.description='A blade hunter: build short landed cuts against one target, then spend them on a crossing scissor opening.';}
if(species.Lapras){const s=species.Lapras;s.kit=['Ice Shard','Water Pulse','Ice Beam','Hydro Pump'];s.movePool=[...new Set([...s.kit,...s.movePool])];s.rapid=s.kit.slice(0,2);s.charged=s.kit.slice(2);s.description='A glacial siege fighter: paddle through a slowing frost wake, then plant for ice and water cannons.';}
if(species.Ninetales){const s=species.Ninetales;s.kit=['Ember','Hex','Flamethrower','Fire Blast'];s.movePool=[...new Set([...s.kit,...s.movePool])];s.rapid=s.kit.slice(0,2);s.charged=s.kit.slice(2);s.description='A ranged foxfire dancer: evade a real projectile to empower a homing Hex, then fan burning openings.';}
if(species.Arcanine){const s=species.Arcanine;s.kit=['Ember','Crunch','Flamethrower','Fire Blast'];s.movePool=[...new Set([...s.kit,...s.movePool])];s.rapid=s.kit.slice(0,2);s.charged=s.kit.slice(2);s.description='A circling flame hunter: burn at range, rush with Crunch, then fan an opening.';}
if(species.Gyarados)species.Gyarados.description='Waterfall charges leave water trails; Hyper Beam commits to a long windup and recovery.';
if(species.Gyarados&&!species.Gyarados.bossProfile.patterns.includes('hyper-beam'))species.Gyarados.bossProfile={...species.Gyarados.bossProfile,patterns:[...species.Gyarados.bossProfile.patterns,'hyper-beam']};
await writeFile(new URL('games/battle-shared/catalog.json',root),JSON.stringify({version:1,species,moves,typeChart:arena.typeChart,sources:{stats:'Arcade canonical catalog',moves:'Local PokéAPI move metadata and War curated learnsets',extras:extras.retrieved}},null,2)+'\n');
console.log(`Built shared battle catalog: ${Object.keys(species).length} selectable species, ${Object.keys(moves).length} move definitions.`);
