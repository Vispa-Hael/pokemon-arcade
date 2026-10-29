import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {applyGolemMotion,restoreGolemBones,resetGolemMotion} from '../games/battle-shared/species-motion';
function rig(name='Golem'){const root=new T.Group(),pose=new T.Group(),limb=new T.Bone();limb.name='left_arm_01';pose.add(limb);root.add(pose);return {name,root,pose,height:2,limb};}
it('rolls Golem around its shell center in proportion to travelled distance and tucks its limbs',()=>{const r=rig();restoreGolemBones(r);applyGolemMotion(r,{dash:{},stun:0},.36,.1);expect(r.pose.rotation.x).toBeCloseTo(.5);const center=new T.Vector3(0,1,0).applyEuler(r.pose.rotation).add(r.pose.position);expect(center.x).toBeCloseTo(0);expect(center.y).toBeCloseTo(1);expect(center.z).toBeCloseTo(0);expect(r.limb.scale.x).toBeLessThan(.3);});
it('does not advance the roll when paused or when movement is blocked',()=>{const r=rig();restoreGolemBones(r);applyGolemMotion(r,{dash:{},stun:0},.36,.1);const angle=r.pose.rotation.x;restoreGolemBones(r);applyGolemMotion(r,{dash:{},stun:0},0,.1);expect(r.pose.rotation.x).toBe(angle);const position=r.pose.position.clone();applyGolemMotion(r,{dash:{},stun:0},10,1,true);expect(r.pose.rotation.x).toBe(angle);expect(r.pose.position.equals(position)).toBe(true);});
it('unfolds smoothly after the roll and resets without leaving bone scale or position changes',()=>{const r=rig();restoreGolemBones(r);applyGolemMotion(r,{dash:{},stun:0},1,.1);for(let i=0;i<90;i++){restoreGolemBones(r);applyGolemMotion(r,{stun:0},0,1/60);}expect(r.pose.rotation.x).toBeCloseTo(0,3);expect(r.pose.position.length()).toBeLessThan(.001);expect(r.limb.scale.x).toBeCloseTo(1,3);resetGolemMotion(r);expect(r.limb.scale.x).toBe(1);expect(r.pose.position.length()).toBe(0);});
it('keeps motion independent between clones and leaves Pikachu locomotion untouched',()=>{const a=rig(),b=rig(),pikachu=rig('Pikachu');restoreGolemBones(a);restoreGolemBones(b);applyGolemMotion(a,{dash:{},stun:0},1,.1);applyGolemMotion(b,{stun:0},0,.1);applyGolemMotion(pikachu,{dash:{},stun:0},1,.1);expect(b.pose.rotation.x).toBe(0);expect(pikachu.pose.rotation.x).toBe(0);expect(pikachu.limb.scale.x).toBe(1);});

it('drives the playable Golem roll from its real dodge and dash attack without changing stamina rules',()=>{
 const s=battle();s.run("selected='Golem';loadout();start(false);b.stun=999;dodge();");expect(s.run('p.rollTime')).toBeCloseTo(.3);expect(s.run('p.stamina')).toBe(72);s.step(20);expect(s.run('p.rollTime')).toBe(0);
 s.run("p.stamina=100;p.stun=0;p.cooldowns=[0,0,0,0];p.castLock=0;emitMove(p,moves['Double-Edge'],true)");expect(s.run('p.rollTime')).toBeGreaterThan(0);expect(s.run('Math.hypot(p.vx,p.vy)')).toBeGreaterThan(0);
});
