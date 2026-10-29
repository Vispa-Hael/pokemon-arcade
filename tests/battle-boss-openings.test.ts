import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';

it.each(['boss','raid'])('protects the opening half-second of a heavy boss attack in %s mode, then permits an interrupt',mode=>{
 const s=battle();s.run(`arenaMode='${mode}';$('boss').value='Golem';loadout();start(false);for(const u of multiMatch.units)if(!u.raidBoss)u.stun=999;b.attackCount=0;bossAttack();bossCD=999;const hp=b.hp;const strike={owner:p,m:moves['Hydro Pump'],charged:true,dx:1,dy:0};hit(b,strike)`);
 s.run('hud()');expect(s.run("$('phase').textContent")).toContain('PROTECTED');expect(s.run('b.inv')).toBe(.5);expect(s.run('b.hp')).toBe(s.run('hp'));expect(s.run('b.windup')).toBeGreaterThan(0);
 s.run('pause()');s.step(60);expect(s.run('b.inv')).toBe(.5);s.run('pause()');s.step(31);
 expect(s.run('b.inv')).toBe(0);expect(s.run('b.windup')).toBeGreaterThan(0);s.run('hit(b,strike)');
 expect(s.run('b.hp')).toBeLessThan(s.run('hp'));expect(s.run('b.windup')).toBe(0);expect(s.run('b.recovery')).toBeGreaterThan(0);expect(s.run('zones.some(z=>z.owner===b)')).toBe(false);
});

it.each([['charge',.55],['hyper-beam',1.2]])('matches the Gyarados %s windup to its real telegraph', (pattern,duration)=>{
 const s=battle();s.run(`$('boss').value='Gyarados';loadout();start(false);b.attackCount=b.bossProfile.patterns.indexOf('${pattern}');bossAttack()`);
 expect(s.run('b.windup')).toBe(duration);expect(s.run('zones[0].t')).toBe(duration);
});
