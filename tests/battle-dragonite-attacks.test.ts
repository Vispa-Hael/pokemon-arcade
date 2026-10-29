import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
function dragonite(){const s=battle();s.run("selected='Dragonite';loadout();start(false);bossCD=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};b.stun=999;p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=750;b.y=370;b.hp=b.max=99999");return s;}
it('equips breath, wing coverage, a claw finisher and a ranged pulse while retaining optional Roost',()=>{
 const s=dragonite();expect(s.run('equipped')).toEqual(['Dragon Breath','Wing Attack','Dragon Claw','Dragon Pulse']);expect(s.run("species.Dragonite.movePool.includes('Roost')")).toBe(true);
});
it('keeps the breath and wing strike light even on a rearranged fourth key',()=>{
 const s=dragonite();s.run("running=false;rearrangeMove(3,'Dragon Breath');running=true;castAbility(3)");expect(s.run('p.inv')).toBe(0);expect(s.run('p.stamina')).toBe(91);expect(s.run('shots[0].charged')).toBe(false);expect(s.run('shots[0].m.slow')).toBe(2.4);
});
it('plants the pulse volley, exposes the late cast and releases two separated orbs',()=>{
 const s=dragonite();s.run('p.vx=300;castAbility(3)');expect(s.run('p.cast.total')).toBe(.65);expect(s.run('p.vx')).toBe(0);expect(s.run('p.inv')).toBe(.5);s.step(34);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();s.step(7);expect(s.run('shots.length')).toBe(1);expect(s.run('p.pulses.length')).toBe(1);s.step(13);expect(s.run('shots.length')).toBe(2);
});
it('deals extra claw damage only to an actually controlled target',()=>{
 const normal=dragonite(),slow=dragonite();for(const s of [normal,slow])s.run("b.stun=0;b.ability='none';b.inv=0");slow.run('b.slow=2');for(const s of [normal,slow])s.run("const before=b.hp;hit(b,{owner:p,m:moveFor(p,'Dragon Claw'),charged:true,dx:1,dy:0});const damage=before-b.hp");expect(slow.run('damage')).toBeCloseTo(normal.run('damage')*1.25,6);expect(slow.run('b.stun')).toBe(.22);
});
it('actually lands breath setup, a slowed claw lunge, Flying coverage and pulse volleys under Auto',()=>{
 const s=dragonite();s.run("demo=true;const hits=[],oldHit=hit;hit=function(target,shot){const slow=target.slow,n=oldHit(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run("[...new Set(hits.map(h=>h.name))]")).toEqual(expect.arrayContaining(['Dragon Breath','Wing Attack','Dragon Claw','Dragon Pulse']));expect(s.run("hits.some(h=>h.name==='Dragon Claw'&&h.slow>0)")).toBe(true);
});
it('uses Flying pressure against Dragon immunity and creates room before optional Roost',()=>{
 const s=dragonite();s.run("b.type=['Fairy'];b.x=520;autoPilot(1/60,p,b)");expect(s.run('p.lastMoveSlot')).toBe(1);const t=dragonite();t.run("running=false;rearrangeMove(3,'Roost');running=true;p.hp=p.max*.3;b.x=p.x+150;const retreat=autoPilot(1/60,p,b)");expect(t.run("p.cast?.name==='Roost'")).toBe(false);expect(t.run('retreat.mx')).toBeLessThan(0);t.run('p.cooldowns=[9,9,9,0];p.castLock=0;p.cast=null;p.recovery=0;b.x=p.x+600;autoPilot(1/60,p,b)');expect(t.run('p.cast?.name')).toBe('Roost');
});
it('gives boss Dragonite its real kit with slow setup and close claw pressure',()=>{
 const s=battle();s.run("selected='Eevee';$('boss').value='Dragonite';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=530;b.y=370;b.bossProfile.evade=0;const hits=[],oldHit=hit;hit=function(target,shot){const slow=target.slow,n=oldHit(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('b.patternHistory')).toEqual(expect.arrayContaining(['dragon-breath','wing-attack','dragon-claw','dragon-pulse']));expect(s.run("hits.some(h=>h.name==='Dragon Claw'&&h.slow>0)")).toBe(true);expect(s.run('Number.isFinite(p.hp)&&Number.isFinite(b.x)')).toBe(true);
});

it('preserves light wing protection on a fourth key and cancels interrupted pulse followups',()=>{
 const s=dragonite();s.run("running=false;rearrangeMove(3,'Wing Attack');running=true;castAbility(3)");expect(s.run('p.inv')).toBe(0);expect(s.run('p.stamina')).toBe(88);expect(s.run('p.cast.name')).toBe('Wing Attack');const t=dragonite();t.run("let releases=0;const originalEmit=emitMove;emitMove=function(owner,m,charged){if(owner===p&&m.name==='Dragon Pulse')releases++;return originalEmit(owner,m,charged)};castAbility(3)");t.step(40);expect(t.run('p.pulses.length')).toBe(1);t.run('p.stun=1');t.step(20);expect(t.run('p.pulses.length')).toBe(0);expect(t.run('releases')).toBe(1);
});
it('plants boss heavy warnings and allows interruption after their protection expires',()=>{
 const s=battle();s.run("$('boss').value='Dragonite';loadout();start(false);bossCD=999;b.skyCycle=2;b.lastBreathAt=time;b.x=p.x+180;bossAttack();const x=b.x,y=b.y");expect(s.run('b.pattern')).toBe('dragon-pulse');s.step(32);expect(s.run('b.x')).toBe(s.run('x'));expect(s.run('b.y')).toBe(s.run('y'));expect(s.run('b.inv')).toBe(0);s.run("hit(b,{owner:p,m:{type:'Normal',power:20,interrupt:true},charged:false,dx:1,dy:0})");expect(s.run('b.windup')).toBe(0);expect(s.run("zones.some(z=>z.event==='dragonite-kit')")).toBe(false);
});
