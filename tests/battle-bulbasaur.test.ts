import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge} from '../games/battle-shared/dodges';
function bulbasaur(){const s=battle();s.run("selected='Bulbasaur';loadout();start(false);bossCD=999;b.stun=999;p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=700;b.y=370;b.hp=b.max=99999");return s;}
it('vaults along a vine toward a fixed anchor with stamina and a vulnerable late movement window',()=>{
 const s=bulbasaur();s.run('dodge()');expect(s.run('p.dodgeMotion?.kind')).toBe('vine-vault');expect(s.run('p.dodgeMotion.anchor.x')).toBe(490);expect(s.run('p.stamina')).toBe(70);s.step(14);expect(s.run('p.inv')).toBe(0);expect(s.run('p.y')).toBeGreaterThan(380);expect(s.run('castAbility(0)')).toBe(false);s.step(14);expect(s.run('p.dodgeMotion')).toBe(null);expect(s.run('p.x')).toBeCloseTo(490);expect(s.run('p.y')).toBeCloseTo(370);
});
it('briefly catches an enemy crossing the tether once, without rooting allies or doing damage',()=>{
 const s=bulbasaur();s.run("b.x=445;const hp=b.hp,ally=entity('Eevee',450,370,false,0);ally.state='active';ally.stun=999;multiMatch.units.push(ally);dodge()");s.step();expect(s.run('b.root')).toBeGreaterThan(0);expect(s.run('b.slow')).toBeGreaterThan(0);expect(s.run('b.hp')).toBe(s.run('hp'));expect(s.run('ally.root')).toBe(0);s.step(25);expect(s.run('p.dodgeMotion.catches.size')).toBe(1);expect(s.run('b.root')).toBe(0);
});
it('respects target immunity and clips its anchor before physical cover',()=>{
 const s=bulbasaur();s.run('b.x=445;b.inv=99;dodge()');s.step();expect(s.run('b.root')).toBe(0);
 const t=bulbasaur();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:415,y:250,w:10,h:250,height:65}],points:[]};b.x=445;dodge()");expect(t.run('p.dodgeMotion.anchor.x')).toBeLessThan(415);t.step(4);expect(t.run('b.root')).toBe(0);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('415-p.r'));
});
it('uses a close vine setup before Seed Bomb and prioritizes a controlled-target drain when wounded',()=>{
 const s=bulbasaur();s.run('b.x=530;autoPilot(1/60,p,b)');expect(s.run('p.lastMoveSlot')).toBe(1);s.run('p.castLock=0;b.root=.5;b.slow=1.6;autoPilot(1/60,p,b)');expect(s.run('p.lastMoveSlot')).toBe(2);
 const t=bulbasaur();t.run('p.hp=p.max*.4;b.slow=1.6;autoPilot(1/60,p,b)');expect(t.run('p.lastMoveSlot')).toBe(3);
});
it('lands control and draining attacks in the actual auto simulation and restores health',()=>{
 const s=bulbasaur();s.run("b.x=530;p.hp=p.max*.4;const hp=p.hp,hits=[],oldHit=hit;hit=function(target,shot){const controlled=target.root>0||target.slow>0,damage=oldHit(target,shot);if(shot.owner===p&&damage>0)hits.push({name:shot.m.name,controlled});return damage};demo=true;for(let i=0;i<900&&running;i++){update(1/60);draw(1/60)}");expect(s.run("hits.some(h=>h.name==='Vine Whip')")).toBe(true);expect(s.run("hits.some(h=>h.name==='Giga Drain'&&h.controlled)")).toBe(true);expect(s.run('p.hp')).toBeGreaterThan(s.run('hp'));
});
it('preserves the arc endpoint at different step rates and freezes the tether while paused',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Bulbasaur',1,0)!;let x=0,y=0,peak=0;for(let i=0;i<hz;i++){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;peak=Math.max(peak,y);}expect(x).toBeCloseTo(90,6);expect(y).toBeCloseTo(0,6);expect(peak).toBeGreaterThan(35);}
 const s=bulbasaur();s.run('b.x=445;dodge();pause()');s.step(60);expect(s.run('p.dodgeMotion.elapsed')).toBe(0);expect(s.run('p.dodgeMotion.catches.size')).toBe(0);expect(s.run('b.root')).toBe(0);
});
