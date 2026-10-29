import {expect,it} from 'vitest';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
import {battle} from './helpers/arena-simulation';

it('sends Gyarados through a broad serpentine turn with a consistent endpoint',()=>{
 for(const hz of [30,60,120]){const motion=beginSpeciesDodge('Gyarados',1,0)!;expect(motion?.kind).toBe('serpent-turn');let x=0,y=0,wide=0;for(let i=0;i<hz;i++){const step=stepSpeciesDodge(motion,1/hz);x+=step.x;y+=step.y;wide=Math.max(wide,Math.abs(y));}expect(x).toBeCloseTo(150,6);expect(y).toBeCloseTo(0,6);expect(wide).toBeGreaterThan(53);expect(dodgeProtection(motion,.02)).toBe(0);expect(dodgeProtection(motion,.15)).toBeGreaterThan(0);expect(dodgeProtection(motion,.4)).toBe(0);}
});
it('pays for its long dodge, freezes on pause and exposes its late recovery',()=>{
 const s=battle();s.run("selected='Gyarados';loadout();start(false);b.stun=999;p.dx=1;p.dy=0;dodge()");expect(s.run('p.dodgeMotion.kind')).toBe('serpent-turn');expect(s.run('p.stamina')).toBe(66);expect(s.run('castAbility(0)')).toBe(false);s.step(10);s.run('pause();const frozen=JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])');s.step(30);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])')).toBe(s.run('frozen'));s.run('pause()');s.step(15);expect(s.run('p.inv')).toBe(0);expect(s.run('p.dodgeMotion')).toBeTruthy();s.step(20);expect(s.run('p.dodgeMotion')).toBe(null);
});
it('lets boss Gyarados use its own turn against an incoming projectile',()=>{
 const s=battle();s.run("$('boss').value='Gyarados';loadout();start(false);bossCD=999;b.evadeCD=0;b.bossProfile.evade=.95;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('serpent-turn');expect(s.run('b.stamina')).toBe(66);s.run('const initial=b.x');s.step(10);expect(s.run('b.dodgeMotion.elapsed')).toBeGreaterThan(.1);expect(s.run('Number.isFinite(b.x)&&Number.isFinite(b.y)')).toBe(true);
});
