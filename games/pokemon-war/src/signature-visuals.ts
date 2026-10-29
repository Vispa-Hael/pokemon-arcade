import * as T from 'three';
import type {WaterZone,Move} from './signature-moves';
interface Actor {id:number;x:number;y:number;z?:number;height?:number;r:number;move?:Move;beamAim?:{x:number;y:number;z:number}}
/** Reusable world-space water patches and move telegraphs, separate from hit authority. */
export class SignatureVisuals {
 readonly root=new T.Group();private time=0;
 private floor=new T.CircleGeometry(1,32);private sphere=new T.SphereGeometry(1,12,8);private cylinder=new T.CylinderGeometry(1,1,1,16);
 private water=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0}},vertexShader:'varying vec2 uvP;void main(){uvP=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 uvP;uniform float time;void main(){float r=length(uvP-.5)*2.;float ripple=sin(r*32.-time*5.)*.5+.5;float edge=1.-smoothstep(.75,1.,r);gl_FragColor=vec4(mix(vec3(.02,.25,.47),vec3(.25,.85,1.),ripple*.6),edge*.55);}' });
 private patches:T.Mesh[]=[];private actors=new Map<number,{group:T.Group;charge:T.Mesh;beam:T.Mesh}>();
 update(units:Actor[],zones:WaterZone[],dt:number,animate:boolean){
  if(animate)this.time+=Math.min(.05,Math.max(0,dt));this.water.uniforms.time.value=this.time;
  for(let i=0;i<zones.length;i++){let p=this.patches[i];if(!p){p=new T.Mesh(this.floor,this.water);p.rotation.x=-Math.PI/2;this.patches.push(p);this.root.add(p);}p.visible=true;p.position.set(zones[i].x,.8,zones[i].y);p.scale.setScalar(zones[i].r*Math.min(1,zones[i].life));}
  for(let i=zones.length;i<this.patches.length;i++)this.patches[i].visible=false;
  const alive=new Set(units.map(u=>u.id));for(const [id,a] of this.actors)if(!alive.has(id)){a.group.removeFromParent();(a.charge.material as T.Material).dispose();(a.beam.material as T.Material).dispose();this.actors.delete(id);}
  for(const u of units){if(!u.move&&!this.actors.has(u.id))continue;let a=this.actors.get(u.id);if(!a){const group=new T.Group(),charge=new T.Mesh(this.sphere,new T.MeshBasicMaterial({color:0x73dfff,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false})),beam=new T.Mesh(this.cylinder,new T.MeshBasicMaterial({color:0xffefbc,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false}));group.add(charge,beam);a={group,charge,beam};this.actors.set(u.id,a);this.root.add(group);}
   a.group.visible=!!u.move;if(!u.move)continue;
   const h=u.height??38,hyper=u.move.name==='Hyper Beam';a.charge.visible=u.move.phase!=='recovery';
   a.charge.position.set(u.x,(u.z??0)+h*.65,u.y);const pulse=1+Math.sin(this.time*18)*.08;
   a.charge.scale.set(hyper?u.r*.32*pulse:u.r*1.15,h*(!hyper?.5:.1)*pulse,hyper?u.r*.32*pulse:u.r*1.15);
   (a.charge.material as T.MeshBasicMaterial).color.set(hyper?0xffeab0:0x62ddff);
   a.beam.visible=hyper&&u.move.phase==='active'&&!!u.beamAim;
   if(a.beam.visible&&u.beamAim){const from=new T.Vector3(u.x,(u.z??0)+h*.65,u.y),to=new T.Vector3(u.beamAim.x,u.beamAim.z,u.beamAim.y),direction=to.clone().sub(from);a.beam.position.copy(from).addScaledVector(direction,.5);a.beam.scale.set(9,direction.length(),9);a.beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());}
  }
 }
 dispose(){for(const a of this.actors.values()){(a.charge.material as T.Material).dispose();(a.beam.material as T.Material).dispose();}this.actors.clear();this.floor.dispose();this.sphere.dispose();this.cylinder.dispose();this.water.dispose();this.root.clear();this.root.removeFromParent();}
}
