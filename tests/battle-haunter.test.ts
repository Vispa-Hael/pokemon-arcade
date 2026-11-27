import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
import {applySpeciesDodgePose} from '../games/battle-shared/species-motion';
it('cuts sideways then forward with brief protection and exposed recovery',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Haunter',1,0);if(!d)throw Error('missing cut');let x=0,y=0,peak=0;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;peak=Math.max(peak,y);}expect(x).toBeCloseTo(140);expect(y).toBeCloseTo(25);expect(peak).toBeGreaterThan(55);expect(dodgeProtection(d,.04)).toBe(0);expect(dodgeProtection(d,.1)).toBeGreaterThan(0);expect(dodgeProtection(d,.25)).toBe(0);}
});
it('pays stamina, respects locks, root and pause',()=>{const s=battle();s.run("selected='Haunter';loadout();start(false);bossCD=999;b.stun=999;p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;p.stamina=29");expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(70);expect(s.run('castAbility(0)')).toBe(false);s.step(8);s.run('pause();const frozen=JSON.stringify([p.x,p.y,p.stamina,p.dodgeMotion])');s.step(20);expect(s.run('JSON.stringify([p.x,p.y,p.stamina,p.dodgeMotion])')).toBe(s.run('frozen'));});
it('banks the model and restores its pose after a frozen pause',()=>{const rig={name:'Haunter',height:1,root:new T.Group(),pose:new T.Group()};applySpeciesDodgePose(rig,{dodgeMotion:{elapsed:.12,duration:.48}});expect(rig.pose.rotation.z).toBeGreaterThan(.3);const z=rig.pose.rotation.z;applySpeciesDodgePose(rig,{dodgeMotion:null},true);expect(rig.pose.rotation.z).toBe(z);applySpeciesDodgePose(rig,{dodgeMotion:null});expect(rig.pose.rotation.z).toBe(0);expect(rig.pose.position.y).toBe(0);});
