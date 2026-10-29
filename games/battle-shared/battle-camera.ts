import * as T from 'three';

/** A lower spectator angle exposes faces and attacks while retaining the full field. */
export function frameBattleCamera(camera:T.OrthographicCamera,width:number,height:number){
 const elevation=T.MathUtils.degToRad(50),distance=height*2;
 camera.left=-width*.62;camera.right=width*.62;
 camera.top=height*.79;camera.bottom=-height*.79;
 camera.near=1;camera.far=4000;
 camera.position.set(width/2,Math.sin(elevation)*distance,height/2+Math.cos(elevation)*distance);
 camera.lookAt(width/2,0,height/2);
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
