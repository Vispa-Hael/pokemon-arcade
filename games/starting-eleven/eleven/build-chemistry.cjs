const fs=require('node:fs'),path=require('node:path');
const rows=fs.readFileSync(path.join(__dirname,'species.csv'),'utf8').trim().split(/\r?\n/).map(line=>line.split(',')),header=rows.shift(),species=new Map(rows.map(row=>[Number(row[0]),Object.fromEntries(header.map((key,i)=>[key,row[i]]))]));
const data=JSON.parse(fs.readFileSync(path.join(__dirname,'dist/pokemon.json'),'utf8')),rules=JSON.parse(fs.readFileSync(path.join(__dirname,'chemistry-families.json'),'utf8')),seeds=new Map(),winged=new Set(rules.wingedOverrides);
for(const [group,ids] of Object.entries(rules.groups))for(const id of ids){if(!species.has(id))throw Error('Unknown family species: '+id);if(!seeds.has(id))seeds.set(id,[]);seeds.get(id).push(group);}
const family={};function families(id,visited=new Set()) {if(visited.has(id))throw Error('Evolution cycle');visited.add(id);if(seeds.has(id))return [...new Set(seeds.get(id))].sort();const parent=Number(species.get(id)?.evolves_from_species_id);return parent?families(parent,visited):[];}
const shapeLabels={1:'rounded',2:'serpentine',3:'finned',4:'armed',5:'amorphous',6:'bipedal',7:'legged',8:'quadrupedal',9:'winged',10:'tentacled',11:'multi-bodied',12:'bipedal',13:'winged',14:'insectoid'},body={};
for(const p of data){const row=species.get(p.id);if(!row)throw Error('Missing shape species: '+p.id);body[p.id]=[...new Set([shapeLabels[Number(row.shape_id)],...(winged.has(p.id)?['winged']:[])].filter(Boolean))].sort();const tags=families(p.id);if(tags.length)family[p.id]=tags;}
const result={version:1,provenance:{body:'Local PokéAPI pokemon_species shape_id plus explicit visible-wing overrides',family:'Curated game inspiration groups; evolution inheritance; not official taxonomy'},body,family};
fs.writeFileSync(path.join(__dirname,'dist/chemistry-tags.js'),'const ChemistryTraits='+JSON.stringify(result)+';\n');
console.log(`Chemistry traits generated: ${Object.keys(body).length} body profiles; ${Object.keys(family).length} curated family profiles.`);
