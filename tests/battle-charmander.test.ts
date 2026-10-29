import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge} from '../games/battle-shared/dodges';
function charmander(){const s=battle();s.run("selected='Charmander';loadout();start(false);bossCD=999;b.stun=999;p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=700;b.y=370;b.hp=b.max=99999");return s;}
it('spends stamina on an ember step and leaves one short-lived patch at its launch point',()=>{
 const s=charmander();s.run('dodge()');expect(s.run('p.dodgeMotion?.kind')).toBe('ember-step');expect(s.run('p.stamina')).toBe(68);expect(s.run('playerFields[0].source')).toBe('ember-step');expect(s.run('playerFields[0].x')).toBe(400);s.step(12);expect(s.run('p.inv')).toBe(0);expect(s.run('p.dodgeMotion')).toBeTruthy();s.step(8);expect(s.run('p.dodgeMotion')).toBe(null);expect(s.run('p.x')).toBeCloseTo(510);
});
it('burns an enemy following into the patch without damaging allies or the owner',()=>{
 const s=charmander();s.run("b.x=400;b.y=370;const hp=b.hp,ally=entity('Eevee',400,370,false,0);ally.state='active';ally.stun=999;multiMatch.units.push(ally);const allyHp=ally.hp;dodge();updatePlayerFields(.4)");expect(s.run('b.hp')).toBeLessThan(s.run('hp'));expect(s.run('b.burn')).toBe(1);expect(s.run('ally.hp')).toBe(s.run('allyHp'));expect(s.run('p.hp')).toBe(s.run('p.max'));
});
it('does not create free fire on an exhausted attempt and clears the patch on expiry or reset',()=>{
 const s=charmander();s.run('p.stamina=31');expect(s.run('dodge()')).toBe(false);expect(s.run('playerFields.length')).toBe(0);s.run('p.stamina=100;dodge();pause()');s.step(90);expect(s.run('playerFields[0].remaining')).toBe(1.25);s.run('pause()');s.step(90);expect(s.run('playerFields.length')).toBe(0);
});
it('sets up burns before heavy fire and closes for Scratch when a burn lands',()=>{
 const s=charmander();s.run('autoPilot(1/60,p,b)');expect(s.run('p.lastMoveSlot')).toBe(0);s.run('p.castLock=0;autoPilot(1/60,p,b)');expect(s.run('p.cooldowns[2]')).toBe(0);expect(s.run('p.cooldowns[3]')).toBe(0);
 s.run('b.burn=3;p.castLock=0;const direction=autoPilot(1/60,p,b)');expect(s.run('direction.mx')).toBeGreaterThan(.5);
 const t=charmander();t.run('b.x=500;b.burn=3;autoPilot(1/60,p,b)');expect(t.run('p.lastMoveSlot')).toBe(1);
});
it('does not wait for an impossible burn against a Fire target',()=>{
 const s=charmander();s.run("b.type=['Fire'];autoPilot(1/60,p,b)");expect(s.run('p.lastMoveSlot')).toBe(2);
});
it('keeps the fire patch behind cover and respects Flash Fire immunity',()=>{
 const s=charmander();s.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:415,y:350,w:5,h:50,height:65}],points:[]};b.x=436;const hp=b.hp;dodge();updatePlayerFields(.4)");expect(s.run('b.hp')).toBe(s.run('hp'));s.run('b.x=405;updatePlayerFields(.65)');expect(s.run('b.hp')).toBeLessThan(s.run('hp'));
 const t=charmander();t.run("b.x=400;b.ability='flash-fire';const hp=b.hp;dodge();updatePlayerFields(.4)");expect(t.run('b.hp')).toBe(t.run('hp'));expect(t.run('b.burn')).toBe(0);
});
it('lands a burn-and-claw sequence through real automatic movement and hit detection',()=>{
 const s=charmander();s.run("demo=true;const hits=[],oldHit=hit;hit=function(target,shot){const burning=target.burn>0,damage=oldHit(target,shot);if(shot.owner===p&&damage>0)hits.push({name:shot.m.name,burning});return damage};for(let i=0;i<1200&&running;i++){update(1/60);draw(1/60)}");expect(s.run("hits.some(h=>h.name==='Ember')")).toBe(true);expect(s.run("hits.some(h=>h.name==='Scratch'&&h.burning)")).toBe(true);
});
it('closes for claws instead of firing into Flash Fire',()=>{
 const s=charmander();s.run("b.ability='flash-fire';const direction=autoPilot(1/60,p,b)");expect(s.run('p.cooldowns.every(c=>c===0)')).toBe(true);expect(s.run('direction.mx')).toBeGreaterThan(.5);s.run('b.x=500;autoPilot(1/60,p,b)');expect(s.run('p.lastMoveSlot')).toBe(1);
});
it('bounds simultaneous ember patches and replaces its own patch without removing spell fields',()=>{
 const s=charmander();s.run("const spell={source:'spell',owner:p};playerFields.push(spell);for(let i=0;i<70;i++)leaveEmberPatch(entity('Charmander',400,370,false,0));leaveEmberPatch(p);leaveEmberPatch(p)");expect(s.run("playerFields.filter(f=>f.source==='ember-step').length")).toBe(64);expect(s.run("playerFields.filter(f=>f.source==='ember-step'&&f.owner===p).length")).toBe(1);expect(s.run('playerFields.includes(spell)')).toBe(true);
});
it('keeps the chosen directional endpoint consistent across step rates',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Charmander',0,1)!;let x=0,y=0;for(let i=0;i<hz;i++){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;}expect(x).toBeCloseTo(0,6);expect(y).toBeCloseTo(110,6);}
});
