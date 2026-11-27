import {describe,expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';

describe('Arena manual combat and stamina',()=>{
 it('moves in manual mode, normalizes diagonals and releases input on focus loss',()=>{
  const b=battle();b.key('keydown','w');b.key('keydown','d');b.step(30);
  expect(b.run('p.x')).toBeGreaterThan(400);expect(b.run('p.y')).toBeLessThan(370);
  expect(b.run('Math.hypot(p.moveX,p.moveY)')).toBeLessThanOrEqual(b.run('p.speed'));
  b.key('blur','');expect(b.run('paused')).toBe(true);b.run('pause()');b.step(60);expect(b.run('Math.hypot(p.moveX,p.moveY)')).toBeLessThan(.01);
 });
 it('charges stamina for attacks and dodges and prevents exhausted actions without spending cooldown',()=>{
  const b=battle();expect(b.run('p.stamina')).toBe(100);b.run('castAbility(0)');expect(b.run('p.stamina')).toBeLessThan(100);
  b.run('p.stamina=0;castLock=0');expect(b.run('castAbility(1)')).toBe(false);expect(b.run('p.cooldowns[1]')).toBe(0);
  b.run('dodge()');expect(b.run('dodgeCD')).toBe(0);expect(b.run('p.inv')).toBe(0);
 });
 it('stalls regeneration after actions, recovers rapidly at rest, and freezes while paused',()=>{
  const b=battle();b.run('castAbility(0)');const used=b.run('p.stamina');b.step(12);expect(b.run('p.stamina')).toBe(used);
  b.run('pause()');b.step(120);expect(b.run('p.stamina')).toBe(used);b.run('pause()');b.step(120);expect(b.run('p.stamina')).toBe(100);
 });
 it('grants exactly half a second of protection on a heavy cast and rejects repeat key presses',()=>{
  const b=battle();b.key('keydown',';');expect(b.run('playerCast?.name')).toBe('Thunderbolt');expect(b.run('p.inv')).toBe(.5);
  const stamina=b.run('p.stamina');b.key('keydown',';',{repeat:true});expect(b.run('p.stamina')).toBe(stamina);
  b.step(31);expect(b.run('p.inv')).toBe(0);
 });
 it('grants the same protection to a higher-tier move without a windup',()=>{
  const b=battle();expect(b.run('castAbility(2)')).toBe(true);expect(b.run('p.inv')).toBe(.5);
 });
 it('switches between manual and automatic control without restarting the match',()=>{
  const b=battle();b.step(5);const time=b.run('time'),hp=b.run('b.hp');b.run("$('autoBattle').onclick()");expect(b.run('demo')).toBe(true);expect(b.run('time')).toBe(time);expect(b.run('b.hp')).toBe(hp);
  b.run("$('autoBattle').onclick()");expect(b.run('demo')).toBe(false);
 });
 it('freezes the fight briefly after a landed heavy hit and keeps the freeze paused',()=>{
  const b=battle();b.run("hit(b,{owner:p,m:moves.Thunderbolt,charged:true,dx:1,dy:0})");
  const time=b.run('time'),health=b.run('b.hp');b.step();expect(b.run('time')).toBe(time);expect(b.run('b.hp')).toBe(health);
  b.run('pause()');const frozen=b.run('impactStop');b.step(60);expect(b.run('impactStop')).toBe(frozen);
  b.run('pause()');b.step(20);expect(b.run('time')).toBeGreaterThan(time);
 });
 it('touch movement stops on pointer cancellation and cannot activate while inspecting',()=>{
  const b=battle();b.run("$('moveRight').dispatchEvent(new Event('pointerdown'));update(.03)");expect(b.run('p.x')).toBeGreaterThan(400);
  b.run("$('moveRight').dispatchEvent(new Event('pointercancel'));update(.03)");expect(b.run('combatKeys.size')).toBe(0);
  b.run("view.inspection={};$('moveRight').dispatchEvent(new Event('pointerdown'))");expect(b.run('combatKeys.size')).toBe(0);
 });
 it('returns keyboard control after clicking takeover and uses a focused move without also dodging',()=>{
  const b=battle();b.run("$('autoBattle').click();$('autoBattle').focus();$('autoBattle').click()");b.key('keydown','d');b.step(20);expect(b.run('p.x')).toBeGreaterThan(400);
  b.run("$('ability0').focus()");b.key('keydown',' ');expect(b.run('p.cooldowns[0]')).toBeGreaterThan(0);expect(b.run('dodgeCD')).toBeLessThanOrEqual(0);
 });
});

it('keeps stamina recovery stalled through the last pulse of a multi-wave attack',()=>{
 const s=battle();s.run("selected='Charmander';loadout();start(false);b.stun=999;castAbility(2);const spent=p.stamina;");s.step(60);expect(s.run('p.stamina')).toBe(s.run('spent'));expect(s.run('p.attackSerial')).toBeGreaterThanOrEqual(3);
});

it.each(['Articuno','Mewtwo','Dragonite','Gyarados','Lapras'])('%s cannot regenerate stamina during a long dodge',name=>{
 const s=battle();s.run(`selected='${name}';loadout();start(false);bossCD=999;b.stun=999;dodge();const spent=p.stamina`);
 s.step(38);expect(s.run('p.dodgeMotion')).toBeTruthy();expect(s.run('p.stamina')).toBe(s.run('spent'));
 s.step(90);expect(s.run('p.dodgeMotion')).toBeNull();expect(s.run('p.stamina')).toBe(100);
});
