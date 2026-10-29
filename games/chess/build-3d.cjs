const fs=require('node:fs');
const ids=[3,6,9,25,38,65,94,133,143,149,150,151];
const models={};
for(const id of ids){
  const b=fs.readFileSync(`assets/models/${id}.glb`);
  if(b.toString('ascii',0,4)!=='glTF'||b.readUInt32LE(8)!==b.length)throw Error(`Incomplete model: ${id}`);
  const gltf=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
  if(gltf.extensionsRequired?.some(e=>e!=='EXT_texture_webp'))throw Error(`Unsupported extensions: ${id}`);
  if(gltf.images?.some(i=>i.uri&&!i.uri.startsWith('data:')))throw Error(`External textures: ${id}`);
  models[id]=b.toString('base64');
}
fs.writeFileSync('models-data.json',JSON.stringify(models));
require('esbuild').buildSync({entryPoints:['tabletop3d.js'],bundle:true,minify:true,format:'iife',outfile:'tabletop3d.bundle.js',target:'es2020',logLevel:'info'});
fs.unlinkSync('models-data.json');
console.log('All 12 models validated and embedded for offline use.');

