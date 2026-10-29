import {expect,it} from 'vitest';
import * as T from 'three';
import {applyMachampMotion,restoreMachampBones,resetMachampMotion} from '../games/battle-shared/machamp-motion';
function rig(){const root=new T.Group(),pose=new T.Group(),head=new T.Bone();head.name='Head';head.position.set(0,1.5,0);pose.add(head);for(const side of ['L','R'])for(const suffix of ['','2']){const sign=side==='L'?1:-1,arm=new T.Bone(),fore=new T.Bone(),hand=new T.Bone();arm.name=side+'Arm'+suffix;fore.name=side+'ForeArm'+suffix;hand.name=side+'Hand'+suffix;arm.position.set(sign*.3,suffix?.9:1.2,0);fore.position.x=sign*.35;hand.position.x=sign*.35;arm.add(fore);fore.add(hand);pose.add(arm);}root.add(pose);return {name:'Machamp',root,pose,height:1.6};}
it('raises four hands into a finite guard using the actual arm lengths',()=>{
 const r=rig();restoreMachampBones(r);applyMachampMotion(r,{dodgeMotion:{kind:'weave',elapsed:.16,duration:.34}},.16);r.root.updateMatrixWorld(true);for(const name of ['LHand','RHand','LHand2','RHand2']){const position=r.pose.getObjectByName(name)!.getWorldPosition(new T.Vector3());expect(position.toArray().every(Number.isFinite)).toBe(true);expect(position.z).toBeGreaterThan(.2);}
});
it('keeps cloned guards independent, freezes on pause and restores source rotations',()=>{
 const a=rig(),b=rig();restoreMachampBones(a);applyMachampMotion(a,{dodgeMotion:{kind:'weave',elapsed:.16,duration:.34}},.16);const q=a.pose.getObjectByName('LArm')!.quaternion.clone();applyMachampMotion(a,{},1,true);expect(a.pose.getObjectByName('LArm')!.quaternion.equals(q)).toBe(true);expect(b.pose.getObjectByName('LArm')!.quaternion.equals(new T.Quaternion())).toBe(true);resetMachampMotion(a);expect(a.pose.getObjectByName('LArm')!.quaternion.equals(new T.Quaternion())).toBe(true);
});
