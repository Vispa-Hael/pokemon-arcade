import * as T from 'three';
import type {Cover,ControlPoint} from './theatre';
export class TheatreVisuals {
 readonly root=new T.Group();private walls:T.Mesh[]=[];private zones:T.Mesh[]=[];
 update(covers:Cover[],points:ControlPoint[]){
  for(let i=0;i<covers.length;i++){const c=covers[i];let wall=this.walls[i];if(!wall){wall=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0x566b7c,roughness:.75}));this.walls.push(wall);this.root.add(wall);}wall.visible=true;wall.position.set(c.x+c.w/2,c.height/2,c.y+c.h/2);wall.scale.set(c.w,c.height,c.h);}
  for(let i=covers.length;i<this.walls.length;i++)this.walls[i].visible=false;
  for(let i=0;i<points.length;i++){const p=points[i];let zone=this.zones[i];if(!zone){zone=new T.Mesh(new T.RingGeometry(.84,1,48),new T.MeshBasicMaterial({transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide}));zone.rotation.x=-Math.PI/2;this.zones.push(zone);this.root.add(zone);}zone.visible=true;zone.position.set(p.x,1.5,p.y);zone.scale.setScalar(p.r);(zone.material as T.MeshBasicMaterial).color.set(p.contested?0xffd36c:p.owner===0?0x78cfff:p.owner===1?0xff8d7e:0xa4afa9);}
  for(let i=points.length;i<this.zones.length;i++)this.zones[i].visible=false;
 }
 dispose(){for(const mesh of [...this.walls,...this.zones]){mesh.geometry.dispose();(mesh.material as T.Material).dispose();}this.root.clear();this.root.removeFromParent();}
}
