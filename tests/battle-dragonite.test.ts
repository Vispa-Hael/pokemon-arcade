import {expect,it} from 'vitest';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeLift,dodgeProtection} from '../games/battle-shared/dodges';
import {battle} from './helpers/arena-simulation';
function dragonite(){const s=battle();s.run("selected='Dragonite';loadout();start(false);bossCD=999;b.stun=999;p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=900;b.y=370");return s;}
it('banks through a broad flight arc with identical endpoints at different frame rates',()=>{
 for(const hz of [30,60,144]){const d=beginSpeciesDodge('Dragonite',1,0)!;expect(d?.kind).toBe('sky-bank');let x=0,y=0,side=0;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;side=Math.max(side,y);}expect(x).toBeCloseTo(155,6);expect(y).toBeCloseTo(0,6);expect(side).toBeGreaterThan(61);expect(dodgeLift(d,100,.3)).toBeGreaterThan(60);expect(dodgeLift(d,100,0)).toBe(0);expect(dodgeLift(d,100,d.duration)).toBe(0);expect(dodgeProtection(d,.02)).toBe(0);expect(dodgeProtection(d,.15)).toBeGreaterThan(0);expect(dodgeProtection(d,.4)).toBe(0);}
});
it('spends stamina, locks attacks, freezes flight on pause and rejects exhausted takeoff',()=>{
 const s=dragonite();s.run('p.stamina=35');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;dodge()');expect(s.run('p.stamina')).toBe(64);expect(s.run('castAbility(0)')).toBe(false);s.step(10);s.run('pause();const pose=JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])');s.step(40);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])')).toBe(s.run('pose'));s.run('pause()');s.step(40);expect(s.run('p.dodgeMotion')).toBe(null);
});
it('lets low shots pass under flight while elevated shots can still connect',()=>{
 for(const elevated of [false,true]){const s=dragonite();s.run(`dodge();p.dodgeMotion.elapsed=.35;const hp=p.hp;shots=[{id:999,x:p.x-100,y:p.y,z:${elevated?"Arena3D.dodges.dodgeLift(p.dodgeMotion,p.height)+p.height*.5":"10"},vz:0,dx:1,dy:0,speed:12000,r:2,life:1,maxLife:1,age:0,m:{type:'Normal',power:50},owner:b,hits:new Set()}]`);s.step();if(elevated)expect(s.run('p.hp')).toBeLessThan(s.run('hp'));else expect(s.run('p.hp')).toBe(s.run('hp'));}
});
it('avoids ground ticks aloft without granting protection from aerial melee',()=>{
 const s=dragonite();s.run("dodge();p.dodgeMotion.elapsed=.35;const hp=p.hp;hit(p,{owner:b,m:{type:'Poison',power:20},fieldTick:true,dx:1,dy:0})");expect(s.run('p.hp')).toBe(s.run('hp'));s.run("hit(p,{owner:b,m:moves['Wing Attack'],dx:1,dy:0})");expect(s.run('p.hp')).toBeLessThan(s.run('hp'));
});
it('uses the banking dodge for boss evasion and advances its flight clock',()=>{
 const s=battle();s.run("$('boss').value='Dragonite';loadout();start(false);bossCD=999;b.evadeCD=0;b.bossProfile.evade=.95;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('sky-bank');s.step(10);expect(s.run('Arena3D.dodges.dodgeLift(b.dodgeMotion,b.height)')).toBeGreaterThan(8);
});

it('respects roots and solid War cover while banking',()=>{
 const s=dragonite();s.run('p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;multiMatch.war=true;multiMatch.rules="free";multiMatch.field={covers:[{x:460,y:250,w:20,h:300,height:200}],points:[]};dodge()');s.step(60);expect(s.run('p.x')).toBeLessThanOrEqual(s.run('460-p.r'));
});
