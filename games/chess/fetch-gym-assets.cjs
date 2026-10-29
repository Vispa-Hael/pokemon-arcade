const fs=require('fs');const {NodeIO}=require('@gltf-transform/core');const {ALL_EXTENSIONS}=require('@gltf-transform/extensions');const draco=require('draco3dgltf');
const gyms=new Function(fs.readFileSync('gym-data.js','utf8').replace('window.leagueGyms=leagueGyms;window.speciesNames=speciesNames;window.activeGym=\'classic\';','')+';return leagueGyms')();
const ids=[...new Set(gyms.flatMap(g=>Object.values(g.team)))];
async function fetchFile(urls,path){if(fs.existsSync(path))return;for(const url of urls){try{const r=await fetch(url,{signal:AbortSignal.timeout(18000)});if(!r.ok)continue;const b=Buffer.from(await r.arrayBuffer());fs.writeFileSync(path,b);return}catch{}}throw Error('Asset unavailable: '+path)}
(async()=>{
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco.createDecoderModule()});
 let at=0;
 await Promise.all(Array.from({length:5},async()=>{while(at<ids.length){const id=ids[at++],path=`assets/models/${id}.glb`,fresh=!fs.existsSync(path);
 await fetchFile([`https://raw.githubusercontent.com/pokemon-party/3d-pokemon/main/models/opt/regular/${id}.glb`,`https://cdn.jsdelivr.net/gh/pokemon-party/3d-pokemon@main/models/opt/regular/${id}.glb`],path);
 if(fresh){const doc=await io.read(path);for(const e of doc.getRoot().listExtensionsUsed())if(e.extensionName==='KHR_draco_mesh_compression')e.dispose();await io.write(path,doc)}
 await fetchFile([`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${id}.png`],`assets/3d/${id}.png`);console.log('Gym assets ready:',id);
 }}));
})().catch(e=>{console.error(e);process.exit(1)});
