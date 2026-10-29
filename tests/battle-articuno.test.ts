import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeLift,dodgeProtection} from '../games/battle-shared/dodges';
function articuno(){const s=battle();s.run("selected='Articuno';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=800;b.y=370;b.hp=b.max=99999");return s;}
it('glides through a rising crescent with consistent endpoints and no blanket immunity',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Articuno',1,0)!;expect(d?.kind).toBe('frost-swoop');let x=0,y=0,side=0;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;side=Math.max(side,y);expect(dodgeProtection(d)).toBe(0);}expect(x).toBeCloseTo(140,6);expect(y).toBeCloseTo(0,6);expect(side).toBeGreaterThan(69);expect(dodgeLift(d,100,.41)).toBeCloseTo(95);expect(dodgeLift(d,100,d.duration)).toBe(0);}
});
it('spends 38 stamina, locks attacks, freezes on pause and honors exhaustion, root and cover',()=>{
 const s=articuno();s.run('p.stamina=37');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(62);expect(s.run('castAbility(0)')).toBe(false);s.step(10);s.run('pause();const position=JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])');s.step(60);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])')).toBe(s.run('position'));const t=articuno();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:460,y:250,w:20,h:300,height:200}],points:[]};dodge()");t.step(60);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('460-p.r'));
});
it('avoids low shots by height while elevated projectiles remain dangerous',()=>{
 for(const high of [false,true]){const s=articuno();s.run(`dodge();p.dodgeMotion.elapsed=.41;const hp=p.hp;shots=[{id:999,x:p.x-100,y:p.y,z:${high?"Arena3D.dodges.dodgeLift(p.dodgeMotion,p.height)+p.height*.5":"10"},vz:0,dx:1,dy:0,speed:12000,r:2,life:1,maxLife:1,age:0,m:{type:'Normal',power:50},owner:b,hits:new Set()}]`);s.step();if(high)expect(s.run('p.hp')).toBeLessThan(s.run('hp'));else expect(s.run('p.hp')).toBe(s.run('hp'));expect(s.run('p.inv')).toBe(0);}
});
it('equips frost setup and two distinct finishers with optional Roost',()=>{
 const s=articuno();expect(s.run('equipped')).toEqual(['Ice Shard','Icy Wind','Ice Beam','Hurricane']);expect(s.run("species.Articuno.movePool.includes('Roost')")).toBe(true);s.run('p.vx=300;castAbility(2)');expect(s.run('p.cast.total')).toBe(.65);expect(s.run('p.vx')).toBe(0);s.step(33);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();
});
it('lands slowing wind and a controlled ice lance while using all four moves under Auto',()=>{
 const s=articuno();s.run("demo=true;const hits=[],old=hit;hit=function(target,shot){const slow=target.slow,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Ice Shard','Icy Wind','Ice Beam','Hurricane']));expect(s.run("hits.some(h=>h.name==='Ice Beam'&&h.slow>0)")).toBe(true);
});
it('keeps the wind light on a fourth key and creates space for optional Roost',()=>{
 const s=articuno();s.run("running=false;rearrangeMove(3,'Icy Wind');running=true;castAbility(3)");expect(s.run('p.inv')).toBe(0);expect(s.run('shots.length')).toBe(3);const t=articuno();t.run("running=false;rearrangeMove(3,'Roost');running=true;p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(t.run('intent.mx')).toBeLessThan(0);expect(t.run("p.cast?.name==='Roost'")).toBe(false);
});
it('uses the same swoop for boss evasion and a real ice/wind kit with control followups',()=>{
 const s=battle();s.run("selected='Pikachu';$('boss').value='Articuno';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=700;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('frost-swoop');s.step(60);s.run("bossCD=0;b.bossProfile.evade=0;const hits=[],old=hit;hit=function(target,shot){const slow=target.slow,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('b.patternHistory')).toEqual(expect.arrayContaining(['ice-shard','icy-wind','ice-beam','hurricane']));expect(s.run("hits.some(h=>h.name==='Ice Beam'&&h.slow>0)")).toBe(true);
});

it('chooses Hurricane over resisted ice against a controlled Fire target',()=>{
 const s=articuno();s.run("b.type=['Fire'];b.slow=3;p.cooldowns=[9,9,0,0];autoPilot(1/60,p,b)");expect(s.run('p.lastMoveSlot')).toBe(3);
});
it('avoids grounded ticks at altitude but remains vulnerable to aerial contact',()=>{
 const s=articuno();s.run("dodge();p.dodgeMotion.elapsed=.41;const hp=p.hp;hit(p,{owner:b,m:{type:'Poison',power:20},fieldTick:true,dx:1,dy:0})");expect(s.run('p.hp')).toBe(s.run('hp'));s.run("hit(p,{owner:b,m:moves['Wing Attack'],dx:1,dy:0})");expect(s.run('p.hp')).toBeLessThan(s.run('hp'));
});
