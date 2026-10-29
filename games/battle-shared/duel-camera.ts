import * as T from 'three';
import {dodgeLift,type SpeciesDodge} from './dodges';
export interface DuelFighter {uid:number;side:number;x:number;y:number;hp:number;visualHeight?:number;height?:number;visualWidth?:number;visualDepth?:number;z?:number;dodgeMotion?:SpeciesDodge|null;cast?:unknown;windup?:number;dash?:unknown;charge?:unknown}
/** Event-led pair framing. Camera state never writes to a fighter or advances combat time. */
export class DuelCamera {
 readonly camera=new T.PerspectiveCamera(42,1,.03,1000);
 phase:'establish'|'exchange'|'windup'|'impact'|'overview'='establish';
 private overviewHeight=0;private overviewPad=0;private clock=0;private hold=0;private impactUntil=0;private focus:number[]=[];private cut=true;private axis=.6;
 private center=new T.Vector3();private width=1700;private height=900;
 private pending:{a:number;b:number;heavy:boolean}|undefined;
 get pair(){return [...this.focus];}
 reset(){this.clock=this.hold=this.impactUntil=0;this.overviewHeight=this.overviewPad=0;this.focus=[];this.pending=undefined;this.cut=true;this.phase='establish';}
 resize(width:number,height:number,worldWidth:number,worldHeight:number){this.camera.aspect=width/Math.max(1,height);this.width=worldWidth;this.height=worldHeight;this.camera.far=Math.max(1000,Math.hypot(worldWidth,worldHeight)/4);this.camera.updateProjectionMatrix();this.cut=true;}
 noteHit(a:number,b:number,heavy=false){if(a===b)return;const focused=this.focus.includes(a)&&this.focus.includes(b);if(!focused&&this.focus.length&&this.clock<this.hold)return;if(this.pending?.heavy&&!heavy)return;this.pending={a,b,heavy};}
 private fit(corners:T.Vector3[],center:T.Vector3,direction:T.Vector3){
  const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),direction).normalize(),up=new T.Vector3().crossVectors(direction,right).normalize(),tan=Math.tan(T.MathUtils.degToRad(this.camera.fov/2));
  let distance=4;for(const point of corners){const d=point.clone().sub(center),depth=d.dot(direction);distance=Math.max(distance,depth+Math.abs(d.dot(right))/(tan*this.camera.aspect*.78),depth+Math.abs(d.dot(up))/(tan*.68));}return distance;
 }
 update(units:DuelFighter[],dt:number,animate:boolean,reducedMotion=false){
  if(!animate&&!this.cut)return this.camera;const delta=animate?Math.max(0,Math.min(.05,dt)):0;this.clock+=delta;
  const alive=units.filter(u=>u.hp>0);if(!alive.length)return this.camera;
  let focused=this.focus.map(id=>alive.find(u=>u.uid===id)).filter((u):u is DuelFighter=>!!u);
  const event=this.pending;this.pending=undefined;
  if(focused.length!==this.focus.length||!focused.length){focused=[];this.cut=true;}
  if(event&&(!focused.length||this.clock>=this.hold||this.focus.includes(event.a)&&this.focus.includes(event.b))){
   const pair=[alive.find(u=>u.uid===event.a),alive.find(u=>u.uid===event.b)].filter((u):u is DuelFighter=>!!u);
   if(pair.length===2&&pair[0].side!==pair[1].side){if(focused.length!==2||!focused.every(u=>pair.some(v=>v.uid===u.uid)))focused=pair;this.impactUntil=this.clock+(event.heavy?1:.65);this.hold=this.clock+2;}
  }
  if(!focused.length||focused.length===1&&alive.some(u=>u.side!==focused[0].side)){
   const a=focused[0]||alive.find(u=>u.side===0)||alive[0],b=alive.filter(u=>u.side!==a.side).sort((u,v)=>Math.hypot(u.x-a.x,u.y-a.y)-Math.hypot(v.x-a.x,v.y-a.y))[0];focused=b?[a,b]:[a];this.hold=this.clock+2;
  }
  const changed=focused.map(u=>u.uid).join(':')!==this.focus.join(':');if(changed&&focused.length>1)this.axis=Math.atan2(focused[1].y-focused[0].y,focused[1].x-focused[0].x)+Math.PI/2;
  this.focus=focused.map(u=>u.uid);
  this.phase=reducedMotion?'overview':this.clock<this.impactUntil?'impact':focused.some(u=>u.cast||u.windup||u.charge||u.dash)?'windup':this.clock<1?'establish':'exchange';
  const corners:T.Vector3[]=[];
  if(reducedMotion){const stature=this.overviewHeight=Math.max(this.overviewHeight,...alive.map(u=>(u.visualHeight||u.height||40)/32)),pad=this.overviewPad=Math.max(this.overviewPad,1,...alive.map(u=>Math.max(u.visualWidth||0,u.visualDepth||0)/64));for(const x of [-this.width/64-pad,this.width/64+pad])for(const z of [-this.height/64-pad,this.height/64+pad])for(const y of [0,stature*1.9])corners.push(new T.Vector3(x,y,z));}
  else for(const u of focused){const h=(u.visualHeight||u.height||40)/32,w=Math.max(u.visualWidth||h*32,u.height||24)/64*1.18,d=Math.max(u.visualDepth||h*32,u.height||24)/64*1.18,lift=((u.z||0)+dodgeLift(u.dodgeMotion,u.height))/32;for(const x of [(u.x-550)/32-w,(u.x-550)/32+w])for(const z of [(u.y-377)/32-d,(u.y-377)/32+d])for(const y of [Math.min(0,lift),lift+h*1.18])corners.push(new T.Vector3(x,y,z));}
  const box=new T.Box3().setFromPoints(corners),target=box.getCenter(new T.Vector3());
  if(!reducedMotion&&event&&this.phase==='impact'){const victim=focused.find(u=>u.uid===event.b);if(victim){target.x=T.MathUtils.lerp(target.x,(victim.x-550)/32,.12);target.z=T.MathUtils.lerp(target.z,(victim.y-377)/32,.12);}}
  const alpha=this.cut||reducedMotion?1:1-Math.exp(-delta*3.5);this.center.lerp(target,alpha);
  const angle=reducedMotion?.9:this.axis+Math.sin(this.clock*.28)*.08,direction=new T.Vector3(Math.cos(angle)*.83,.56,Math.sin(angle)*.83).normalize(),margin=this.phase==='windup'?1.18:this.phase==='establish'?1.25:1.07;
  const desired=this.center.clone().addScaledVector(direction,this.fit(corners,this.center,direction)*margin);
  this.camera.position.lerp(desired,alpha);
  // Ease inward, but widen immediately if fast movement or a giant would leave the safe frame.
  const current=this.camera.position.clone().sub(this.center),length=current.length();if(length<.001)current.copy(direction);else current.divideScalar(length);
  this.camera.position.copy(this.center).addScaledVector(current,Math.max(length,this.fit(corners,this.center,current)*1.02));
  this.camera.lookAt(this.center);this.camera.updateMatrixWorld(true);this.cut=false;return this.camera;
 }
}
