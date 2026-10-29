import * as T from 'three';
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {createModelRig,facePokemon} from './model-rig';
import {createStadium} from './stadium';
import {CameraDirector,type CameraMode} from './camera-director';
import {CombatEffects} from './combat-effects';
import {directAnimation,choreograph,type MotionState} from './animation-director';
import {refineModel} from './model-detail';
import {speciesHeight} from './species-size';
import {SignatureVisuals} from './signature-visuals';
import type {WaterZone,Move} from './signature-moves';
import {TheatreVisuals} from './theatre-visuals';
import type {Cover,ControlPoint} from './theatre';
export * as physics from '../../../src/shared/combat-physics';
export * as layout from './battlefield-layout';
export * as sizeCombat from './size-combat';
export * as moves from './signature-moves';
export * as tactics from './tactics';
export * as theatre from './theatre';
export * as trainer from './trainer';
interface Species {id:number;color:string;class:string;type?:string;heightM?:number}
interface Unit {id:number;s:number;t:number;x:number;y:number;z?:number;hp:number;flash:number;heading?:number;cast?:number;height?:number;r:number;maxHp?:number;move?:Move;beamAim?:{x:number;y:number;z:number}}
interface Shot {x:number;y:number;z?:number;color:string}
interface Pawn extends MotionState {signaturePhase?:string;height:number;weak:T.Mesh;root:T.Group;body:T.Object3D;bar:T.Mesh;model:boolean;mixer?:T.AnimationMixer;actions?:Record<string,T.AnimationAction>;action?:string}
function release(root:T.Object3D){const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();root.traverse(object=>{if(!(object instanceof T.Mesh)&&!(object instanceof T.LineSegments))return;geometries.add(object.geometry);for(const material of Array.isArray(object.material)?object.material:[object.material]){materials.add(material);for(const value of Object.values(material))if(value instanceof T.Texture)textures.add(value);}});for(const value of textures)value.dispose();for(const value of materials)value.dispose();for(const value of geometries)value.dispose();}
/** Presentation-only view; the game retains all AI, collision and damage authority. */
export class View {
 private reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;private effects=new CombatEffects(this.reducedMotion);
 private signatureVisuals=new SignatureVisuals();private theatreVisuals=new TheatreVisuals();
 private renderer:T.WebGLRenderer;private scene=new T.Scene();private director=new CameraDirector();private loader=new GLTFLoader();
 private assets=new Map<number,GLTF>();private loading=new Set<number>();private failed=new Set<number>();private wanted=new Set<number>();private queue:number[]=[];
 private pawns=new Map<number,Pawn>();private shots:T.Mesh[]=[];private disposed=false;private dirty=true;private width=800;private height=480;
 private ray=new T.Raycaster();private ground=new T.Plane(new T.Vector3(0,1,0),0);private stadium=createStadium();
 constructor(private canvas:HTMLCanvasElement,private roster:Species[],private status:(text:string)=>void){
  this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;
  this.scene.background=new T.Color('#0c1728');this.scene.add(new T.HemisphereLight(0xe8f4ff,0x485d32,1.6));const sun=new T.DirectionalLight(0xffe3bd,2.6);sun.position.set(-200,500,300);this.scene.add(sun);const rim=new T.DirectionalLight(0x79bfff,2);rim.position.set(200,180,-300);this.scene.add(rim);const fill=new T.DirectionalLight(0xffc69a,.7);fill.position.set(400,100,400);this.scene.add(fill);
  this.scene.add(this.stadium,this.effects.root,this.signatureVisuals.root,this.theatreVisuals.root);
  canvas.addEventListener('webglcontextlost',this.contextLost);this.resize(800,480);
 }
 private contextLost=(event:Event)=>{event.preventDefault();this.status('3D graphics interrupted. Switch to Classic 2D to continue.');};
 resize(width:number,height:number,worldWidth=width,worldHeight=height){if(this.disposed||width<=0||height<=0)return;this.width=worldWidth;this.height=worldHeight;this.renderer.setSize(width,height,false);this.director.resize(width,height,worldWidth,worldHeight);this.stadium.scale.set(worldWidth,Math.min(worldWidth,worldHeight),worldHeight);this.dirty=true;}
 point(clientX:number,clientY:number){const rect=this.canvas.getBoundingClientRect();if(!rect.width||!rect.height)return null;this.ray.setFromCamera(new T.Vector2((clientX-rect.left)/rect.width*2-1,-(clientY-rect.top)/rect.height*2+1),this.director.camera);const point=this.ray.ray.intersectPlane(this.ground,new T.Vector3());return point&&point.x>=0&&point.x<=this.width&&point.z>=0&&point.z<=this.height?{x:point.x,y:point.z}:null;}
 private pump(){while(!this.disposed&&this.loading.size<2&&this.queue.length){const id=this.queue.shift()!;if(this.assets.has(id)||this.failed.has(id))continue;this.loading.add(id);this.loader.load('assets/models/'+id+'.glb',asset=>{this.loading.delete(id);if(this.disposed){release(asset.scene);return;}refineModel(asset.scene,this.renderer.capabilities.getMaxAnisotropy());this.assets.set(id,asset);this.dirty=true;this.report();this.pump();},undefined,()=>{this.loading.delete(id);if(this.disposed)return;this.failed.add(id);this.report();this.pump();});}}
 private report(){const ready=[...this.wanted].filter(id=>this.assets.has(id)).length;this.status(this.failed.size?'Some models could not load. Retry models or use Classic 2D.':ready===this.wanted.size?'3D models ready · '+ready+' species':'Loading local 3D models · '+ready+'/'+this.wanted.size);}
 retry(){this.failed.clear();for(const id of this.wanted)if(!this.assets.has(id)&&!this.loading.has(id))this.queue.push(id);this.pump();}
 private pawn(unit:Unit){const species=this.roster[unit.s],height=speciesHeight(species.heightM),root=new T.Group();const ring=new T.Mesh(new T.RingGeometry(11,13,24),new T.MeshBasicMaterial({color:unit.t?0xf7a38e:0x8accef,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.3;ring.scale.setScalar(Math.max(8,height*.24)/12);root.add(ring);const bar=new T.Mesh(new T.BoxGeometry(24,2,1),new T.MeshBasicMaterial({color:unit.t?0xf7a38e:0x8accef}));bar.position.set(0,height+8,0);root.add(bar);const asset=this.assets.get(species.id);let body:T.Object3D,mixer:T.AnimationMixer|undefined,actions:Record<string,T.AnimationAction>|undefined;
  if(asset){({body,mixer,actions}=createModelRig(asset.scene,asset.animations,height,'height'));}
  else{body=new T.Mesh(new T.CapsuleGeometry(height*.15,height*.7,3,8),new T.MeshStandardMaterial({color:species.color}));body.position.y=height/2;}
  const weak=new T.Mesh(new T.RingGeometry(Math.max(2,height*.1),Math.max(3,height*.14),24),new T.MeshBasicMaterial({color:0xffca77,transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide}));root.add(weak);root.add(body);this.scene.add(root);return {height,weak,root,body,bar,model:!!asset,mixer,actions,attackLeft:0,lastCast:0,lastX:unit.x,lastY:unit.y};
 }
 draw(units:Unit[],shots:Shot[],speciesHp:number[],dt:number,animate:boolean,waterZones:WaterZone[]=[],battlefield:{covers:Cover[];points:ControlPoint[]}={covers:[],points:[]}){if(this.disposed)return;this.wanted=new Set(units.map(u=>this.roster[u.s].id));for(const id of this.wanted)if(!this.assets.has(id)&&!this.loading.has(id)&&!this.failed.has(id)&&!this.queue.includes(id))this.queue.push(id);this.pump();if(!animate&&!this.dirty)return;this.dirty=false;
  const alive=new Set(units.map(u=>u.id));for(const [id,pawn]of this.pawns)if(!alive.has(id)){pawn.mixer?.stopAllAction();this.scene.remove(pawn.root);this.disposePawn(pawn);this.pawns.delete(id);}
  units.forEach((unit,i)=>{let pawn=this.pawns.get(unit.id);if(pawn&&!pawn.model&&this.assets.has(this.roster[unit.s].id)){this.scene.remove(pawn.root);this.disposePawn(pawn);this.pawns.delete(unit.id);pawn=undefined;}if(!pawn){pawn=this.pawn(unit);this.pawns.set(unit.id,pawn);}pawn.root.position.set(unit.x,unit.z||0,unit.y);facePokemon(pawn.body,unit.heading);pawn.body.position.set(0,pawn.model?0:pawn.height/2,0);pawn.body.scale.setScalar(1);if(unit.move){if(pawn.signaturePhase!==unit.move.phase){pawn.lastCast=0;pawn.signaturePhase=unit.move.phase;}if(unit.move.phase!=="recovery")pawn.attackLeft=Math.max(.1,pawn.attackLeft);}else pawn.signaturePhase=undefined;directAnimation(pawn,unit,this.roster[unit.s].class,i<64?pawn.mixer:undefined,pawn.actions,dt,animate);choreograph(pawn.body,pawn.attackLeft,this.roster[unit.s].class,unit.heading??0,this.reducedMotion);pawn.weak.position.set(Math.sin(unit.heading??0)*unit.r*.55,pawn.height*.78,Math.cos(unit.heading??0)*unit.r*.55);pawn.bar.scale.x=Math.max(.01,Math.min(1,unit.hp/(unit.maxHp??speciesHp[unit.s])));});
  for(let i=0;i<shots.length;i++){if(!this.shots[i]){const mesh=new T.Mesh(new T.SphereGeometry(3,8,6),new T.MeshBasicMaterial());this.shots.push(mesh);this.scene.add(mesh);}const mesh=this.shots[i];mesh.visible=true;mesh.position.set(shots[i].x,shots[i].z||12,shots[i].y);(mesh.material as T.MeshBasicMaterial).color.set(shots[i].color);}for(let i=shots.length;i<this.shots.length;i++)this.shots[i].visible=false;this.effects.update(units,shots,this.roster,dt,animate);this.director.update(units.map(unit=>({...unit,modelHeight:this.pawns.get(unit.id)?.height})),dt,animate,this.reducedMotion);this.signatureVisuals.update(units,waterZones,dt,animate);this.theatreVisuals.update(battlefield.covers,battlefield.points);for(const pawn of this.pawns.values())pawn.weak.quaternion.copy(this.director.camera.quaternion);for(const [id,pawn] of this.pawns)pawn.root.visible=this.director.mode!=="soldier"||id!==this.director.selected;this.renderer.render(this.scene,this.director.camera);
 }
 cameraMode(mode:CameraMode){this.director.setMode(mode);this.dirty=true;}
 pick(clientX:number,clientY:number){const rect=this.canvas.getBoundingClientRect();let best=42,id:number|undefined;for(const [key,pawn] of this.pawns){const screen=pawn.root.position.clone().add(new T.Vector3(0,pawn.height*.55,0)).project(this.director.camera);if(screen.z< -1||screen.z>1)continue;const distance=Math.hypot((screen.x+1)*rect.width/2+rect.left-clientX,(1-screen.y)*rect.height/2+rect.top-clientY);if(distance<best){best=distance;id=key;}}return id;}
 follow(id:number){this.director.select(id);this.dirty=true;}
 invalidate(){this.dirty=true;}
 zoom(value:number){this.director.overview.zoom=Math.max(1,Math.min(3,value));this.director.overview.updateProjectionMatrix();this.dirty=true;}
 pan(dx:number,dy:number){if(this.director.overview.zoom<=1)return;const scale=1/this.director.overview.zoom;this.director.overview.position.x=T.MathUtils.clamp(this.director.overview.position.x-dx*1.24*scale,0,this.width);this.director.overview.position.z=T.MathUtils.clamp(this.director.overview.position.z+dy*1.58*scale, this.height*.8,this.height*2.8);this.director.overview.updateMatrixWorld(true);this.dirty=true;}
 private disposePawn(pawn:Pawn){pawn.mixer?.stopAllAction();for(const object of pawn.root.children)if(object!==pawn.body)release(object);if(!pawn.model)release(pawn.body);}
 dispose(){if(this.disposed)return;this.disposed=true;this.queue=[];this.canvas.removeEventListener('webglcontextlost',this.contextLost);for(const pawn of this.pawns.values()){this.scene.remove(pawn.root);this.disposePawn(pawn);}this.pawns.clear();for(const asset of this.assets.values())release(asset.scene);this.assets.clear();this.effects.dispose();this.signatureVisuals.dispose();this.theatreVisuals.dispose();release(this.scene);this.scene.clear();this.renderer.dispose();}
}

