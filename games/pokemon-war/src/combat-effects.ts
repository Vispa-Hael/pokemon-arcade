import * as T from 'three';
import {ProjectileTrails} from './projectile-trails';

interface Fighter {id:number;s:number;x:number;y:number;z?:number;hp:number;cast?:number;heading?:number}
interface Projectile {x:number;y:number;z?:number;color:string;kind?:string;dx?:number;dy?:number;attacker?:{s:number}}
interface Palette {type?:string;color:string;class:string}
interface Spark {mesh:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;age:number;life:number;size:number;vx:number;vy:number;vz:number;ring:boolean}

/** Bounded presentation effects; never writes to simulation objects or changes combat timing. */
export class CombatEffects {
 readonly root=new T.Group();
 private orb=new T.SphereGeometry(1,6,4);
 private ring=new T.RingGeometry(.75,1,24);
 private slash=new T.RingGeometry(.8,1,16,1,0,Math.PI*1.4);
 private sparks:Spark[]=[];
 private previous=new Map<number,{hp:number;cast:number;x:number;y:number;color:string}>();
 private ribbons=new ProjectileTrails();private time=0;
 private trailTime=0;
 constructor(private reducedMotion=false){this.root.add(this.ribbons.root);}
 private emit(x:number,y:number,z:number,color:string,size:number,life:number,kind:'orb'|'ring'|'slash'='orb',vx=0,vy=0,vz=0){
  let spark=this.sparks.find(p=>!p.mesh.visible);
  if(!spark){if(this.sparks.length>=128)return;
   const mesh=new T.Mesh(this.orb,new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));
   spark={mesh,age:0,life:0,size:0,vx:0,vy:0,vz:0,ring:false};this.sparks.push(spark);this.root.add(mesh);
  }
  Object.assign(spark,{age:0,life,size,vx,vy,vz,ring:kind!=='orb'});
  spark.mesh.geometry=kind==='ring'?this.ring:kind==='slash'?this.slash:this.orb;
  spark.mesh.position.set(x,y,z);spark.mesh.rotation.set(kind==='ring'?-Math.PI/2:0,0,kind==='slash'?Math.PI/4:0);
  spark.mesh.scale.setScalar(size);spark.mesh.material.color.set(color);spark.mesh.material.opacity=.8;spark.mesh.visible=true;
 }
 update(units:Fighter[],shots:Projectile[],roster:Palette[],dt:number,animate:boolean){
  if(!animate)return;
  const delta=Math.min(.05,Math.max(0,dt));
  this.time+=delta;this.ribbons.update(shots,roster,this.time,this.reducedMotion);
  // A new deployment replaces all prior fighters; do not carry effects into the next battle.
  if(!units.some(u=>this.previous.has(u.id))){for(const p of this.sparks)p.mesh.visible=false;this.previous.clear();}
  for(const p of this.sparks){if(!p.mesh.visible)continue;p.age+=delta;if(p.age>=p.life){p.mesh.visible=false;continue;}
   const t=p.age/p.life;p.mesh.material.opacity=(1-t)*.8;
   p.mesh.scale.setScalar(p.size*(p.ring?1+t*2:1-t*.7));
   p.mesh.position.x+=p.vx*delta;p.mesh.position.y+=p.vy*delta;p.mesh.position.z+=p.vz*delta;
  }
  const alive=new Set<number>();
  for(const u of units){alive.add(u.id);const last=this.previous.get(u.id),s=roster[u.s],cast=u.cast??0,y=(u.z??0)+14;
   if(cast>(last?.cast??0)){
    this.emit(u.x,1,u.y,s.color,10,.32,'ring');
    if(!this.reducedMotion){this.emit(u.x,1,u.y,s.color,17,.5,'ring');this.emit(u.x,y,u.y,'#fff3c6',4,.16);}
    if(!this.reducedMotion){
     const melee=s.class==='Vanguard'||s.class==='Defender'||s.class==='Skirmisher';
     this.emit(u.x+Math.sin(u.heading??0)*14,y,u.y+Math.cos(u.heading??0)*14,s.color,melee?18:7,.24,melee?'slash':'orb');
    }
   }
   if(last&&u.hp<last.hp){
    this.emit(u.x,2,u.y,s.color,12,.4,'ring');
    if(!this.reducedMotion)for(let i=0;i<7;i++){const angle=i*Math.PI*2/7;this.emit(u.x,y,u.y,i%2?'#fff4d2':s.color,3,.26+i*.025,'orb',Math.cos(angle)*55,25+i*5,Math.sin(angle)*55);}
   }
   this.previous.set(u.id,{hp:u.hp,cast,x:u.x,y:u.y,color:s.color});
  }
  for(const [id,last] of this.previous)if(!alive.has(id)){this.emit(last.x,2,last.y,last.color,22,.65,'ring');if(!this.reducedMotion)for(let i=0;i<10;i++){const angle=i*Math.PI/5;this.emit(last.x,15,last.y,last.color,4,.55,'orb',Math.cos(angle)*80,40,Math.sin(angle)*80);}this.previous.delete(id);}
  this.trailTime+=delta;
  if(!this.reducedMotion&&this.trailTime>=.035){this.trailTime=0;for(const shot of shots.slice(0,32)){
   const type=shot.attacker?roster[shot.attacker.s]?.type:undefined;
   const jitter=type==='Electric'?(Math.random()-.5)*14:0;
   this.emit(shot.x+jitter,shot.z??14,shot.y-jitter,shot.color,shot.kind==='lob'?5:2.6,.18,type==='Grass'?'slash':'orb',-(shot.dx??0)*25,type==='Fire'?35:shot.kind==='lob'?10:0,-(shot.dy??0)*25);
   if(type==='Psychic'||type==='Ghost')this.emit(shot.x,shot.z??14,shot.y,shot.color,5,.2,'ring');
   if(type==='Water'||type==='Ice')this.emit(shot.x,shot.z??14,shot.y,'#d6f5ff',1.5,.22,'orb',0,-35,0);
  }}
 }
 dispose(){for(const p of this.sparks)p.mesh.material.dispose();this.orb.dispose();this.ring.dispose();this.slash.dispose();this.ribbons.dispose();this.sparks=[];this.previous.clear();this.root.clear();this.root.removeFromParent();}
}

/** A short anticipation, lunge and recovery layered outside the authored animation. */
export function attackPose(body:T.Object3D,cast:number,heading:number,reducedMotion=false){
 if(reducedMotion||cast<=0)return;
 const progress=1-Math.min(1,cast/.18),pulse=Math.sin(progress*Math.PI);
 body.rotation.x+=(progress<.25?-.12:.22)*pulse;
 body.position.x=Math.sin(heading)*pulse*3;
 body.position.z=Math.cos(heading)*pulse*3;
}
