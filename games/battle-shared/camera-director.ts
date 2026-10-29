import * as T from 'three';
import {frameBattleCamera} from './battle-camera';
export type CameraMode='tactical'|'top'|'drone'|'soldier';
interface Subject {id:number;t:number;x:number;y:number;z?:number;heading?:number;hp:number;cast?:number;flash:number;modelHeight?:number;modelWidth?:number;modelDepth?:number}
export class CameraDirector {
 readonly overview=new T.OrthographicCamera();
 readonly immersive=new T.PerspectiveCamera(62,1,1,8000);
 mode:CameraMode='tactical';selected:number|undefined;
 private width=800;private height=480;private clock=0;private hold=0;private focus:number|undefined;private cut=true;
 get camera():T.Camera{return this.mode==='drone'||(this.mode==='soldier'&&this.selected!==undefined)?this.immersive:this.overview;}
 private viewportWidth=800;private viewportHeight=480;
 resize(width:number,height:number,worldWidth=width,worldHeight=height){this.width=worldWidth;this.height=worldHeight;this.viewportWidth=width;this.viewportHeight=height;frameBattleCamera(this.overview,worldWidth,worldHeight);const halfHeight=Math.max(worldHeight*.79,worldWidth*.62/(width/height));this.overview.top=halfHeight;this.overview.bottom=-halfHeight;this.overview.left=-halfHeight*width/height;this.overview.right=halfHeight*width/height;this.overview.far=Math.max(4000,worldHeight*5);this.overview.updateProjectionMatrix();if(this.mode==='top'){this.overview.position.set(worldWidth/2,worldHeight*2,worldHeight/2+.01);this.overview.lookAt(worldWidth/2,0,worldHeight/2);this.overview.updateMatrixWorld(true);}this.immersive.aspect=width/height;this.immersive.updateProjectionMatrix();this.cut=true;}
 setMode(mode:CameraMode){if(mode==='soldier'&&this.mode!=='soldier')this.selected=undefined;this.mode=mode;this.resize(this.viewportWidth,this.viewportHeight,this.width,this.height);this.hold=0;}
 select(id:number){this.selected=id;this.cut=true;}
 update(units:Subject[],dt:number,animate:boolean,reducedMotion=false){
  if(this.mode==='tactical'||this.mode==='top')return;
  if(this.mode==='soldier'&&this.selected===undefined)return;
  if(!animate&&!this.cut)return;
  const delta=animate?Math.min(.05,Math.max(0,dt)):0;this.clock+=delta;this.hold-=delta;
  let subject:Subject|undefined;
  if(this.mode==='soldier'){
   subject=units.find(u=>u.id===this.selected&&u.hp>0);
   if(!subject){subject=units.find(u=>u.hp>0);this.selected=subject?.id;this.cut=true;}
  }else{
   subject=units.find(u=>u.id===this.focus&&u.hp>0);
   if(!subject||this.hold<=0){
    let best=-Infinity;
    for(const u of units){if(u.hp<=0)continue;let score=(u.cast??0)*8+u.flash*15;for(const v of units)if(v.t!==u.t&&v.hp>0)score+=Math.max(0,1-Math.hypot(u.x-v.x,u.y-v.y)/160);if(score>best){best=score;subject=u;}}
    this.focus=subject?.id;this.hold=5;
   }
  }
  const center=new T.Vector3(subject?.x??this.width/2,subject?.z??0,subject?.y??this.height/2);
  let position:T.Vector3,target:T.Vector3;
  if(this.mode==='soldier'&&subject){
   const heading=subject.heading??0;position=center.clone().add(new T.Vector3(0,subject.modelHeight===undefined?29:subject.modelHeight*.8,0));
   target=position.clone().add(new T.Vector3(Math.sin(heading)*100,-5,Math.cos(heading)*100));
  }else{
   const footprint=(u:Subject)=>Math.max(u.modelWidth??38,u.modelDepth??38);
   const awareness=Math.max(300,(subject?.modelHeight??38)*2,subject?footprint(subject)*2:0);
   const nearby=units.filter(u=>Math.hypot(u.x-center.x,u.y-center.z)<Math.max(awareness,(u.modelHeight??38)*2,footprint(u)*2));
   const opponent=subject?units.filter(u=>u.hp>0&&u.t!==subject!.t).sort((a,b)=>Math.hypot(a.x-subject!.x,a.y-subject!.y)-Math.hypot(b.x-subject!.x,b.y-subject!.y))[0]:undefined;if(opponent&&!nearby.includes(opponent))nearby.push(opponent);
   const stature=Math.max(38,...nearby.map(u=>u.modelHeight??38));
   let spanX=0,spanZ=0;
   if(nearby.length){const minX=Math.min(...nearby.map(u=>u.x-footprint(u)/2)),maxX=Math.max(...nearby.map(u=>u.x+footprint(u)/2)),minZ=Math.min(...nearby.map(u=>u.y-footprint(u)/2)),maxZ=Math.max(...nearby.map(u=>u.y+footprint(u)/2));center.x=(minX+maxX)/2;center.z=(minZ+maxZ)/2;spanX=maxX-minX;spanZ=maxZ-minZ;}
   const axis=nearby.length>1?Math.atan2(nearby[1].y-nearby[0].y,nearby[1].x-nearby[0].x)+Math.PI/2:.6;
   const angle=axis+(reducedMotion?0:Math.sin(this.clock*.16)*.6);
   const halfAngle=Math.min(T.MathUtils.degToRad(31),Math.atan(Math.tan(T.MathUtils.degToRad(31))*this.immersive.aspect));
   const distance=Math.max(210,Math.hypot(spanX,spanZ,stature)*.5/Math.sin(halfAngle)*1.12);
   target=center.clone().add(new T.Vector3(0,stature*.45,0));
   position=target.clone().add(new T.Vector3(Math.cos(angle)*distance*.83,distance*.56,Math.sin(angle)*distance*.83));
  }
  const alpha=this.cut||reducedMotion?1:1-Math.exp(-delta*(this.mode==='soldier'?12:2));
  this.immersive.position.lerp(position,alpha);
  const desired=new T.Matrix4().lookAt(this.immersive.position,target,new T.Vector3(0,1,0));
  this.immersive.quaternion.slerp(new T.Quaternion().setFromRotationMatrix(desired),alpha);
  this.immersive.updateMatrixWorld(true);this.cut=false;
 }
}
