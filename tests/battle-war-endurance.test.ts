import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';

it('resolves the complete 100 Psyduck versus 10 Seviper battle without invalid state',()=>{
 const s=battle();
 s.run("let seed=3247;Math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};arenaMode='war';loadout();warPreset();start(true);let frames=0,frozenFrames=0;for(;frames<36000&&running;frames++){if(impactStop>0)frozenFrames++;update(1/60);draw(1/60)}");
 expect(s.run('multiMatch.units.length')).toBe(110);
 expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.x)&&Number.isFinite(u.y))')).toBe(true);
 expect(s.run('running')).toBe(false);
 expect(s.run('frozenFrames/frames')).toBeLessThan(.15);
},60000);

it('keeps crowd damage immediate while spacing global impact pauses and resetting them on rematch',()=>{
 const s=battle();
 s.run("arenaMode='war';loadout();warPreset();start(true);const attacker=multiMatch.units[0],target=multiMatch.units[100];target.hp=target.maxHp=10000;target.inv=0;const heavy={owner:attacker,m:moves['Hydro Pump'],charged:true,dx:1,dy:0};hit(target,heavy);const firstHp=target.hp;impactStop=0;time=.1;hit(target,heavy)");
 expect(s.run('target.hp')).toBeLessThan(s.run('firstHp'));
 expect(s.run('impactStop')).toBe(0);
 s.run('time=.76;hit(target,heavy)');expect(s.run('impactStop')).toBe(.075);
 s.run('start(true);const fresh=multiMatch.units[100];fresh.inv=0;hit(fresh,{...heavy,owner:multiMatch.units[0]})');
 expect(s.run('impactStop')).toBe(.075);
});

it('preserves separate heavy-hit pauses in small fights',()=>{
 const s=battle();s.run("hit(b,{owner:p,m:moves.Thunderbolt,charged:true,dx:1,dy:0});impactStop=0;time=.1;b.inv=0;hit(b,{owner:p,m:moves.Thunderbolt,charged:true,dx:1,dy:0})");
 expect(s.run('impactStop')).toBe(.075);
});
