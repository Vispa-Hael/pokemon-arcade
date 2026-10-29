// Explicit asset import. Ordinary builds use the local admitted manifest and never fetch.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import draco from 'draco3dgltf';
import {Quaternion,Vector3} from 'three';

const root=new URL('../',import.meta.url),assets=new URL('games/battle-shared/assets/',root);
const war=JSON.parse(await readFile(new URL('games/pokemon-war/assets/model-manifest.json',root),'utf8'));
const catalog=JSON.parse(await readFile(new URL('src/data/catalog.json',root),'utf8'));
const pins={kanto:'00d96f7f18894055e7f1db44fa0df6462e5e4c8a',seviper:'429de1288cea0d43f5b4f56305d2276e94239d65'};
await mkdir(new URL('models/',assets),{recursive:true});
async function download(id,url){
 const cache=new URL(`.cache/merge-assets/${id}.glb`,root);let bytes;
 try{bytes=await readFile(cache);}catch{const response=await fetch(url);if(!response.ok)throw Error(`Asset ${id}: HTTP ${response.status}`);bytes=Buffer.from(await response.arrayBuffer());await mkdir(new URL('.cache/merge-assets/',root),{recursive:true});await writeFile(cache,bytes);}
 return bytes;
}
async function animateSeviper(bytes){
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco.createDecoderModule()});
 const doc=await io.readBinary(bytes),buffer=doc.getRoot().listBuffers()[0];
 for(const extension of doc.getRoot().listExtensionsUsed())if(extension.extensionName==='KHR_draco_mesh_compression')extension.dispose();
 const nodes=doc.getRoot().listNodes().filter(n=>/^(Tail\d+_|Spine[1-8]_|Neck_|Head_|Jaw_)/.test(n.getName()));
 for(const [name,duration,amplitude] of [['idle',2.4,.025],['walk',1.4,.07],['run',.85,.105],['attack',.7,.04],['happy',1.6,.06],['sleep',3,.012]]){
  const frames=25,times=new Float32Array(frames);for(let i=0;i<frames;i++)times[i]=duration*i/(frames-1);
  const input=doc.createAccessor(name+'_time').setType('SCALAR').setArray(times).setBuffer(buffer),animation=doc.createAnimation(name);
  for(const node of nodes){
   const base=new Quaternion(...node.getRotation()),values=new Float32Array(frames*4),index=Number(node.getName().match(/\d+/)?.[0]||0),tail=/^Tail/.test(node.getName()),jaw=/^Jaw/.test(node.getName());
   for(let i=0;i<frames;i++){
    const phase=i/(frames-1),wave=Math.sin(phase*Math.PI*2-index*.45),strike=name==='attack'?Math.sin(phase*Math.PI)**2:0;
    const angle=jaw?strike*.32:wave*amplitude*(tail?1:.55)+strike*(/^Head|^Neck/.test(node.getName())?-.2:0);
    const q=base.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0,jaw?0:1,jaw?1:0),angle));q.toArray(values,i*4);
   }
   const output=doc.createAccessor(name+'_'+node.getName()).setType('VEC4').setArray(values).setBuffer(buffer);
   const sampler=doc.createAnimationSampler().setInput(input).setOutput(output).setInterpolation('LINEAR');
   animation.addSampler(sampler).addChannel(doc.createAnimationChannel().setSampler(sampler).setTargetNode(node).setTargetPath('rotation'));
  }
 }
 return Buffer.from(await io.writeBinary(doc));
}
const models=[];
for(const entry of war.models){
 const bytes=await readFile(new URL('games/pokemon-war/'+entry.file,root));const file=`models/${entry.id}.glb`;await writeFile(new URL(file,assets),bytes);
 models.push({...entry,file,animationSource:'authored clips retained from original asset'});
}
for(const id of [144,54,336]){
 const species=catalog.forms.find(f=>f.id===id),url=id===336?`https://raw.githubusercontent.com/Pokemon-3D-api/assets/${pins.seviper}/models/opt/regular/336.glb`:`https://raw.githubusercontent.com/06wj/pokemon/${pins.kanto}/public/models/${String(id).padStart(3,'0')}/model.glb`;
 const original=id===144?await readFile(new URL('games/arena/assets/models/Articuno.glb',root)):await download(id,url),bytes=id===336?await animateSeviper(original):original;
 const file=`models/${id}.glb`;await writeFile(new URL(file,assets),bytes);
 models.push({id,name:species.displayName,file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),source:url,originalSha256:createHash('sha256').update(original).digest('hex'),animationSource:id===336?'locally authored skeletal clips; source model had no animations':'authored clips retained from original asset',...(id===336?{author:'nguyenlouis32',license:'CC-BY-4.0',sourcePage:'https://sketchfab.com/3d-models/seviper-802b0d18ce4247ab92ae8254cb2d0539',modifications:'Draco decoded at import; idle, walk, run, attack, happy and sleep skeletal clips added locally; original textures and rig retained'}:{})});
}
for(const model of models){const bytes=await readFile(new URL(model.file,assets));model.sha256=createHash('sha256').update(bytes).digest('hex');const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));model.animations=(json.animations||[]).map(a=>a.name);if(!json.skins?.length||!['idle','walk','run','attack'].every(n=>model.animations.includes(n)))throw Error('Missing rig/animation: '+model.name);}
models.sort((a,b)=>a.id-b.id);await writeFile(new URL('model-manifest.json',assets),JSON.stringify({version:1,pins,models},null,2)+'\n');
console.log(`Admitted ${models.length} local rigged models with source hashes and animation provenance.`);
