import * as T from 'three';
interface TrailShot {x:number;y:number;z?:number;dx?:number;dy?:number;color:string;kind?:string;age?:number;attacker?:{s:number}}
/** One batched draw call for layered elemental ribbons, rather than one object per segment. */
export class ProjectileTrails {
 readonly root:T.LineSegments;
 private positions=new Float32Array(96*24*6);
 private colors=new Float32Array(this.positions.length);
 private geometry=new T.BufferGeometry();
 constructor(){this.geometry.setAttribute('position',new T.BufferAttribute(this.positions,3).setUsage(T.DynamicDrawUsage));this.geometry.setAttribute('color',new T.BufferAttribute(this.colors,3).setUsage(T.DynamicDrawUsage));this.geometry.setDrawRange(0,0);this.root=new T.LineSegments(this.geometry,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}));this.root.frustumCulled=false;}
 update(shots:TrailShot[],roster:{type?:string}[],time:number,reducedMotion:boolean){
  let cursor=0;
  if(!reducedMotion)for(const shot of shots.slice(0,96)){
   const type=shot.attacker?roster[shot.attacker.s]?.type:'Normal',color=new T.Color(shot.color);
   const length=type==='Dragon'?65:type==='Fire'?48:type==='Electric'?58:36;
   const dx=shot.dx??0,dz=shot.dy??1;
   for(let strand=0;strand<3;strand++)for(let segment=0;segment<8;segment++){
    for(let end=0;end<2;end++){
     const t=(segment+end)/8,phase=t*15+time*14+strand*2.1;
     const spread=type==='Electric'?Math.sin(phase*3)*5:type==='Water'?Math.sin(phase)*4:Math.sin(phase)*t*6;
     const x=shot.x-dx*t*length-dz*spread,y=(shot.z??14)+(type==='Fire'?t*12:Math.cos(phase)*2),z=shot.y-dz*t*length+dx*spread;
     this.positions.set([x,y,z],cursor);const fade=(1-t)*.9+.1;
     this.colors.set([color.r*fade,color.g*fade,color.b*fade],cursor);cursor+=3;
    }
   }
  }
  this.root.visible=cursor>0;this.geometry.setDrawRange(0,cursor/3);this.geometry.attributes.position.needsUpdate=true;this.geometry.attributes.color.needsUpdate=true;
 }
 dispose(){this.geometry.dispose();(this.root.material as T.Material).dispose();this.root.removeFromParent();}
}
