import * as T from 'three';
import {expect,it} from 'vitest';
import {CombatEffects,attackPose} from '../src/combat-effects';
const roster=[{color:'#ffaa44',type:'Fire',class:'Vanguard'}];
it('creates attack and impact effects without changing fighters, and freezes on pause',()=>{
 const effects=new CombatEffects(),unit={id:1,s:0,x:100,y:100,hp:100,cast:0};
 effects.update([unit],[],roster,.02,true);
 unit.cast=.18;const before=JSON.stringify(unit);effects.update([unit],[],roster,.02,true);
 expect(JSON.stringify(unit)).toBe(before);expect(effects.root.children.length).toBeGreaterThan(0);
 const frozen=effects.root.children.map(p=>p.toJSON());
 effects.update([unit],[],roster,1,false);expect(effects.root.children.map(p=>p.toJSON())).toEqual(frozen);
 unit.hp=80;effects.update([unit],[],roster,.02,true);expect(effects.root.children.length).toBeGreaterThan(2);
 effects.dispose();expect(effects.root.children).toHaveLength(0);
});
it('caps effects, recycles them, clears deployment, and respects reduced motion',()=>{
 const effects=new CombatEffects(),unit={id:1,s:0,x:100,y:100,hp:100,cast:0};
 const shots=Array.from({length:160},()=>({x:100,y:100,color:'#ffaa44',attacker:{s:0}}));
 for(let i=0;i<100;i++){unit.cast=i%2?.18:0;effects.update([unit],shots,roster,.04,true);}
 expect(effects.root.children.length).toBeLessThanOrEqual(129);
 effects.update([],[],roster,.04,true);expect(effects.root.children.some(p=>p.visible)).toBe(false);
 effects.dispose();
 const quiet=new CombatEffects(true);unit.cast=.18;quiet.update([unit],shots,roster,.04,true);
 expect(quiet.root.children).toHaveLength(2);quiet.dispose();
});
it('adds a temporary attack lunge without altering height or heading',()=>{
 const body=new T.Group();body.position.y=12;body.rotation.y=1;
 attackPose(body,.09,Math.PI/2);
 expect(body.position.x).toBeCloseTo(3);expect(body.position.y).toBe(12);expect(body.rotation.y).toBe(1);
 const quiet=new T.Group();attackPose(quiet,.09,1,true);expect(quiet.position.length()).toBe(0);
});
