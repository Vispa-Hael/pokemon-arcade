import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';

function pikachu(){const s=battle();s.run("b.stun=999;b.hp=b.max=99999;p.x=400;p.y=377;b.x=700;b.y=377;bossCD=999");return s;}
it.each(['stun','root'])('aims at the actual position of a target held by %s',status=>{
 const s=pikachu();s.run(`b.stun=b.root=0;b.${status}=1;b.moveY=250;p.dx=1;p.dy=0;const aimed=playerAim(moves['Thunder Shock'],p,b)`);expect(s.run('aimed.dx')).toBeCloseTo(1);expect(s.run('aimed.dy')).toBeCloseTo(0);
});
it('waits for landed Static setup instead of immediately spending both heavy cooldowns between quick shots',()=>{
 const s=pikachu();s.run('autoPilot(1/60,p,b);p.castLock=0;autoPilot(1/60,p,b)');expect(s.run('p.lastMoveSlot')).toBe(0);expect(s.run('p.cooldowns[2]')).toBe(0);expect(s.run('p.cooldowns[3]')).toBe(0);expect(s.run('p.stamina')).toBe(91);
});
it('prefers a full-stack Electro Ball burst in a normal opening',()=>{
 const s=pikachu();s.run("b.marks.static={stacks:3,expires:time+4};p.cooldowns[0]=.5;autoPilot(1/60,p,b)");expect(s.run('p.lastMoveSlot')).toBe(2);expect(s.run('p.cooldowns[3]')).toBe(0);
});
it('uses Thunderbolt to intercept a windup when it can land after protection and before release',()=>{
 const s=pikachu();s.run('b.stun=0;b.windup=.85;b.inv=.5;p.cooldowns[0]=.5;autoPilot(1/60,p,b)');expect(s.run('p.lastMoveSlot')).toBe(3);
});
it('does not waste the reserved counter when it would arrive after the boss fires',()=>{
 const s=pikachu();s.run('b.windup=.2;b.inv=.1;p.cooldowns[0]=.5;autoPilot(1/60,p,b)');expect(s.run('p.cooldowns[2]')).toBe(0);expect(s.run('p.cooldowns[3]')).toBe(0);
});
it('holds a full-stack burst when the target would still be immune at contact',()=>{
 const s=pikachu();s.run("b.inv=2;b.marks.static={stacks:3,expires:time+4};p.cooldowns[0]=.5;autoPilot(1/60,p,b)");expect(s.run('p.cooldowns[2]')).toBe(0);expect(s.run('p.cooldowns[3]')).toBe(0);
});
it('can spend partial marks before expiry and does not require a builder in a custom kit',()=>{
 const s=pikachu();s.run("b.marks.static={stacks:1,expires:time+.2};p.cooldowns[0]=.5;autoPilot(1/60,p,b)");expect(s.run('p.lastMoveSlot')).toBeGreaterThanOrEqual(2);
 const t=pikachu();t.run("equipped=['Quick Attack','Electro Ball','Thunderbolt','Agility'];p.kit=[...equipped];autoPilot(1/60,p,b);p.castLock=0;autoPilot(1/60,p,b)");expect(t.run('p.cooldowns[1]>0||p.cooldowns[2]>0')).toBe(true);
});

it('lands a complete setup-and-detonate chain through real projectiles without scripted cooldown resets',()=>{
 const s=pikachu();s.run("demo=true;const landed=[];const originalHit=hit;hit=function(target,shot){const stacks=target.marks.static?.stacks||0,damage=originalHit(target,shot);if(shot.owner===p&&damage>0)landed.push({name:shot.m.name,stacks,damage,remaining:target.marks.static?.stacks||0});return damage};for(let i=0;i<900&&running;i++){update(1/60);draw(1/60)}");
 expect(s.run("landed.filter(h=>h.name==='Thunder Shock').length")).toBeGreaterThanOrEqual(3);
 expect(s.run("landed.some(h=>h.name==='Electro Ball'&&h.stacks===3&&h.remaining===0)")).toBe(true);
 expect(s.run('p.stamina>=0&&p.stamina<=100')).toBe(true);
});
