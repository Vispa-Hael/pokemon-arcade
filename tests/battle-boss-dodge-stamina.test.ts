import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
it.each(['Wartortle','Charmeleon','Ivysaur','Raichu','Aerodactyl','Articuno','Mewtwo','Dragonite','Gyarados','Ninetales','Lapras','Scyther'])('%s cannot replace an exhausted species dodge with a free evasive impulse',name=>{
 const s=battle();s.run(`$('boss').value='${name}';loadout();start(false);bossCD=999;b.evadeCD=0;b.stamina=0;b.bossProfile.evade=.95;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)`);expect(s.run('b.dodgeMotion')).toBeFalsy();expect(s.run('b.stamina')).toBe(0);expect(s.run('Math.hypot(b.vx,b.vy)')).toBe(0);expect(s.run('b.evadeCD')).toBeCloseTo(.25);
});
it.each(['Wartortle','Charmeleon','Ivysaur','Raichu','Aerodactyl','Articuno','Mewtwo','Dragonite','Gyarados','Ninetales','Lapras','Scyther'])('%s honors its species dodge cooldown instead of taking a free fallback',name=>{
 const s=battle();s.run(`$('boss').value='${name}';loadout();start(false);bossCD=999;b.evadeCD=0;b.dodgeCooldown=1;b.stamina=100;b.bossProfile.evade=.95;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)`);expect(s.run('b.dodgeMotion')).toBeFalsy();expect(s.run('b.stamina')).toBe(100);expect(s.run('Math.hypot(b.vx,b.vy)')).toBe(0);
});
