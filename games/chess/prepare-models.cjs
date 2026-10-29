const {NodeIO}=require('@gltf-transform/core');
const {ALL_EXTENSIONS}=require('@gltf-transform/extensions');
const draco=require('draco3dgltf');
(async()=>{
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco.createDecoderModule()});
 for(const id of [3,6,9,25,38,65,94,133,143,149,150,151]){
 const path='assets/models/'+id+'.glb'; const doc=await io.read(path);
 for(const a of doc.getRoot().listAnimations())a.dispose();
 for(const ext of doc.getRoot().listExtensionsUsed())if(ext.extensionName==='KHR_draco_mesh_compression')ext.dispose();
 await io.write(path,doc);console.log('Prepared model',id);
 }
})().catch(e=>{console.error(e);process.exit(1)});
