import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';

function encounter(name:string,foe='Seviper'){
 const s=battle();s.run(`arenaMode='boss';selected='${name}';$('boss').value='${foe}';loadout();start(false);bossCD=999;p.x=400;p.y=370;b.x=620;b.y=370;b.hp=b.max=99999;`);return s;
}
it('uses a real utility cast for Disable without a fake damaging projectile',()=>{
 const s=encounter('Psyduck');s.run('b.lastMoveSlot=0;b.cooldowns[0]=0');expect(s.run('castAbility(2)')).toBe(true);expect(s.run('b.cooldowns[0]')).toBeGreaterThanOrEqual(3);expect(s.run('shots.length')).toBe(0);
});
it('makes Seviper poison setup and Coil improve its finishing attack',()=>{
 const s=encounter('Seviper','Psyduck');const clean=s.run("hit(b,{owner:p,m:moves.Venoshock,dx:1,dy:0})");s.run('b.poison=3;b.inv=0');const poisoned=s.run("hit(b,{owner:p,m:moves.Venoshock,dx:1,dy:0})");expect(poisoned).toBeGreaterThan(clean*1.5);expect(s.run('castAbility(2)')).toBe(true);expect(s.run('p.guard')).toBe(0);s.step(20);s.run('b.inv=0');expect(s.run('p.attackBuffUntil')).toBeGreaterThan(s.run('time'));expect(s.run("hit(b,{owner:p,m:moves.Venoshock,dx:1,dy:0})")).toBeGreaterThan(poisoned);
});
it('keeps small-species visual boosts separate from physical hit radius and sizes the field for giant reserves',()=>{
 const s=battle();s.run("arenaMode='teams';activeSlots=3;opponentSource='custom';squad=['Pikachu','Eevee','Bulbasaur','Onix','Gyarados','Snorlax'];loadout();start(false)");expect(s.run('p.height')).toBe(16);expect(s.run('p.visualHeight')).toBeGreaterThan(16);expect(s.run('p.r')).toBe(5);
 expect(s.run('multiMatch.units.filter(u=>u.state===\'active\').every(u=>u.x-u.r>=bounds.x&&u.x+u.r<=bounds.x+bounds.w&&u.y-u.r>=bounds.y&&u.y+u.r<=bounds.y+bounds.h)')).toBe(true);
 // Isolate scale/reserve placement from unrelated AI hits that pause simulation time.
 s.run('for(const u of multiMatch.units)u.stun=99;p.hp=0;finish(false)');s.step(120);expect(s.run("multiMatch.units.find(u=>u.name==='Onix').state")).toBe('active');
});
