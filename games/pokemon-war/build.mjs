import {readFile,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const root=new URL('./',import.meta.url),source=JSON.parse(await readFile(new URL('roster-source.json',root),'utf8'));
const catalog=JSON.parse(await readFile(new URL('../../src/data/catalog.json',root),'utf8'));
const colors={Electric:'#f0d451',Fire:'#ed9953',Water:'#76c6d1',Grass:'#8bc77d',Rock:'#b9b5a2',Psychic:'#c6a0df',Fighting:'#edac88',Ghost:'#ac8ed0',Poison:'#ca89c7',Normal:'#d3c7ad',Ground:'#cbb17e',Bug:'#b8c66d',Flying:'#b5c6df',Ice:'#a1dce0',Dragon:'#a298e0'};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const species=source.ids.map(id=>{
 const p=catalog.forms.find(p=>p.id===id);if(!p)throw Error('Missing species '+id);if(!Number.isFinite(p.heightM)||p.heightM<=0)throw Error('Missing Pokédex height for '+id);
 const group=Object.keys(source.groups).find(g=>source.groups[g].includes(id)),base=source.classes[group],s=p.stats;
 const type=p.types[0][0].toUpperCase()+p.types[0].slice(1),factor=(n,reference)=>clamp(n/reference,.8,1.2);
 const generated={hp:Math.round(base.hp*factor((s.hp+s.defense)/2,75)),damage:Math.round(base.damage*factor(Math.max(s.attack,s.specialAttack),85)),range:base.range,speed:Math.round(base.speed*factor(s.speed,80)),rate:base.rate};
 const original=source.original.find(p=>p.id===id);return {...generated,...original,id,name:p.displayName,type,color:colors[type]||'#d9d9c5',class:group,weight:p.weightKg,heightM:p.heightM,types:p.types.map(type=>type[0].toUpperCase()+type.slice(1)),role:group+' · '+(original?.hp??generated.hp)+' HP'};
});
if(species.length!==50||new Set(species.map(p=>p.id)).size!==50)throw Error('Expected 50 distinct War species');
await writeFile(new URL('roster.js',root),'const WarRoster='+JSON.stringify({version:1,classes:source.classes,species})+';\n');
await build({entryPoints:[fileURLToPath(new URL('src/renderer.ts',root))],bundle:true,format:'iife',globalName:'War3D',minify:true,outfile:fileURLToPath(new URL('assets/war3d.bundle.js',root)),legalComments:'eof'});
console.log('War: 50-Pokémon roster and independent 3D renderer built.');
