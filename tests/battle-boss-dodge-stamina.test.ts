import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
const bosses=['Wartortle','Charmeleon','Ivysaur','Raichu','Aerodactyl','Articuno','Mewtwo','Dragonite','Gyarados','Ninetales','Lapras','Scyther','Pikachu','Psyduck','Seviper','Squirtle','Bulbasaur','Charmander','Eevee','Gengar','Machamp','Snorlax','Alakazam','Charizard','Blastoise','Venusaur','Arcanine','Golem'];
it.each(bosses)('%s cannot replace an exhausted dodge with a free evasive impulse',name=>{
 const s=battle();s.run(`$('boss').value='${name}';loadout();start(false);bossCD=999;b.evadeCD=0;b.stamina=0;b.bossProfile.evade=.95;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)`);expect(s.run('b.dodgeMotion')).toBeFalsy();expect(s.run('b.stamina')).toBe(0);expect(s.run('Math.hypot(b.vx,b.vy)')).toBe(0);expect(s.run('b.evadeCD')).toBeCloseTo(.25);
});
it.each(bosses)('%s honors its dodge cooldown instead of taking a free fallback',name=>{
 const s=battle();s.run(`$('boss').value='${name}';loadout();start(false);bossCD=999;b.evadeCD=0;b.dodgeCooldown=1;b.stamina=100;b.bossProfile.evade=.95;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)`);expect(s.run('b.dodgeMotion')).toBeFalsy();expect(s.run('b.stamina')).toBe(100);expect(s.run('Math.hypot(b.vx,b.vy)')).toBe(0);
});

it.each(['Pikachu','Psyduck','Seviper','Golem'])('%s pays for a successful boss evasion using its actual dodge',name=>{
 const s=battle();s.run(`$('boss').value='${name}';loadout();start(false);bossCD=999;b.evadeCD=0;b.stamina=100;b.bossProfile.evade=.95;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)`);
 expect(s.run('b.stamina')).toBe(s.run('100-(Arena3D.dodges.dodgeProfile(b.name)?.cost??28)'));
 expect(s.run('b.dodgeCooldown')).toBeGreaterThan(0);
 expect(s.run('b.evadeCD')).toBeCloseTo(3.2);
 if(name==='Golem')expect(s.run('b.rollTime')).toBe(.3);
 else expect(s.run('b.dodgeMotion.kind')).toBe(s.run('Arena3D.dodges.dodgeProfile(b.name).kind'));
});
