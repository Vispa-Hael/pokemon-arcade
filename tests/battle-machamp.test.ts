import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
function machamp(){const s=battle();s.run("selected='Machamp';loadout();start(false);bossCD=999;b.stun=0;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=500;b.y=370;b.hp=b.max=99999");return s;}
it('earns a single counter from an attack caught by the weave, not merely from pressing dodge',()=>{
 const s=machamp();s.run('dodge()');expect(s.run('p.dodgeMotion?.kind')).toBe('weave');expect(s.run('p.stamina')).toBe(76);expect(s.run('p.counterOpenings?.size||0')).toBe(0);s.step(6);s.run("const hp=p.hp;hit(p,{owner:b,m:moves['Water Gun'],charged:false,dx:1,dy:0})");expect(s.run('p.hp')).toBe(s.run('hp'));expect(s.run('p.counterOpenings.get(b.uid)')).toBeGreaterThan(s.run('time'));
 s.step(16);s.run("b.stun=0;const counter=hit(b,{owner:p,m:moves['Mach Punch'],charged:false,dx:1,dy:0})");expect(s.run('p.counterOpenings.has(b.uid)')).toBe(false);expect(s.run('b.stun')).toBeGreaterThanOrEqual(.2);
 const raw=machamp();raw.run("const damage=hit(b,{owner:p,m:moves['Mach Punch'],charged:false,dx:1,dy:0})");expect(s.run('counter')/raw.run('damage')).toBeCloseTo(1.25);
});
it('does not create counter openings from unrelated immunity or ground fields',()=>{
 const s=machamp();s.run("p.inv=.5;hit(p,{owner:b,m:moves['Water Gun'],charged:false,dx:1,dy:0})");expect(s.run('p.counterOpenings?.size||0')).toBe(0);s.run('p.inv=0;dodge()');s.step(6);s.run("hit(p,{owner:b,m:moves['Water Gun'],fieldTick:true,charged:false,dx:1,dy:0})");expect(s.run('p.counterOpenings?.size||0')).toBe(0);
});
it('builds rapid-punch stacks before choosing its consuming finisher',()=>{
 const s=machamp();s.run('autoPilot(1/60,p,b)');expect(s.run('p.lastMoveSlot')).toBe(0);
 const t=machamp();t.run("hit(b,{owner:p,m:moves['Mach Punch'],charged:false,dx:1,dy:0});hit(b,{owner:p,m:moves['Bullet Punch'],charged:false,dx:1,dy:0});autoPilot(1/60,p,b)");expect(t.run('p.lastMoveSlot')).toBe(2);
});
it('waits out protection rather than throwing its finisher into an immune boss',()=>{
 const s=machamp();s.run('p.combo=2;p.comboUntil=time+2;b.inv=.5;b.windup=.85;autoPilot(1/60,p,b)');expect(s.run('p.cooldowns[2]')).toBe(0);s.run('b.inv=.2;b.windup=.6;autoPilot(1/60,p,b)');expect(s.run('p.lastMoveSlot')).toBe(2);
});
it('builds and consumes a landed combo in the actual auto simulation',()=>{
 const s=machamp();s.run("demo=true;const hits=[],oldHit=hit;hit=function(target,shot){const stacks=shot.owner.combo,damage=oldHit(target,shot);if(shot.owner===p&&damage>0)hits.push({name:shot.m.name,stacks});return damage};for(let i=0;i<1200&&running;i++){update(1/60);draw(1/60)}");expect(s.run("hits.some(h=>h.name==='Mach Punch')")).toBe(true);expect(s.run("hits.some(h=>h.name==='Bullet Punch')")).toBe(true);expect(s.run("hits.some(h=>h.name==='Dynamic Punch'&&h.stacks>=2)")).toBe(true);
});
it('earns a counter through real projectile contact while weaving',()=>{
 const s=machamp();s.run("b.dx=-1;b.dy=0;emitMove(b,moves['Water Gun'],false);dodge();const hp=p.hp");s.step(8);expect(s.run('p.hp')).toBe(s.run('hp'));expect(s.run('p.counterOpenings.get(b.uid)')).toBeGreaterThan(s.run('time'));
});
it('preserves openings against multiple attackers, consumes them separately and respects type immunity',()=>{
 const s=machamp();s.run('dodge()');s.step(6);s.run("const other=entity('Gengar',500,400,false,1);other.state='active';multiMatch.units.push(other);hit(p,{owner:b,m:moves['Water Gun'],charged:false,dx:1,dy:0});hit(p,{owner:other,m:moves.Hex,charged:false,dx:1,dy:0});const expiry=p.counterOpenings.get(other.uid);hit(other,{owner:p,m:moves['Mach Punch'],charged:false,dx:1,dy:0})");expect(s.run('p.counterOpenings.size')).toBe(2);expect(s.run('p.counterOpenings.get(other.uid)')).toBe(s.run('expiry'));s.run("hit(other,{owner:p,m:moves['Bullet Punch'],charged:false,dx:1,dy:0})");expect(s.run('p.counterOpenings.has(other.uid)')).toBe(false);expect(s.run('p.counterOpenings.has(b.uid)')).toBe(true);
});
it('cannot earn an opening outside the weave window and expires an unused opening',()=>{
 const s=machamp();s.run("dodge();hit(p,{owner:b,m:moves['Water Gun'],charged:false,dx:1,dy:0})");expect(s.run('p.counterOpenings?.size||0')).toBe(0);
 const t=machamp();t.run('dodge()');t.step(6);t.run("hit(p,{owner:b,m:moves['Water Gun'],charged:false,dx:1,dy:0});const expires=p.counterOpenings.get(b.uid)");t.step(60);expect(t.run('time')).toBeGreaterThan(t.run('expires'));t.run("b.stun=0;hit(b,{owner:p,m:moves['Bullet Punch'],charged:false,dx:1,dy:0})");expect(t.run('b.stun')).toBeLessThan(.2);
});
