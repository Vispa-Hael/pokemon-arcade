import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
function charmeleon(){const s=battle();s.run("selected='Charmeleon';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=750;b.y=370;b.hp=b.max=99999");return s;}
it('uses a quick curved claw feint with consistent endpoints and exposed recovery',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Charmeleon',1,0)!;expect(d?.kind).toBe('claw-feint');let x=0,y=0,side=0;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;side=Math.max(side,y);}expect(x).toBeCloseTo(70,6);expect(y).toBeCloseTo(0,6);expect(side).toBeGreaterThan(41);expect(dodgeProtection(d,.02)).toBe(0);expect(dodgeProtection(d,.1)).toBeGreaterThan(0);expect(dodgeProtection(d,.25)).toBe(0);}
});
it('pays for the feint and honors pause, action lock, root, exhaustion and cover',()=>{
 const s=charmeleon();s.run('p.stamina=25');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(74);expect(s.run('castAbility(0)')).toBe(false);s.step(6);s.run('pause();const state=JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])');s.step(30);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])')).toBe(s.run('state'));const t=charmeleon();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:450,y:250,w:20,h:300,height:100}],points:[]};dodge()");t.step(40);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('450-p.r'));
});
it('offers a claw/heat kit while retaining optional Rest and Flamethrower',()=>{
 const s=charmeleon();expect(s.run('equipped')).toEqual(['Ember','Metal Claw','Flame Burst','Fire Blast']);expect(s.run("['Rest','Flamethrower'].every(n=>species.Charmeleon.movePool.includes(n))")).toBe(true);s.run('castAbility(1)');expect(s.run('p.inv')).toBe(0);expect(s.run('p.stamina')).toBe(88);
});
it('builds Heat on actual claw hits and spends two marks for 36 percent extra burst damage',()=>{
 const s=charmeleon();s.run("hit(b,{owner:p,m:moveFor(p,'Metal Claw'),charged:false,dx:1,dy:0});hit(b,{owner:p,m:moveFor(p,'Metal Claw'),charged:false,dx:1,dy:0})");expect(s.run('b.marks.heat.stacks')).toBe(2);const t=charmeleon();for(const sim of [s,t])sim.run("const hp=b.hp;hit(b,{owner:p,m:moveFor(p,'Flame Burst'),charged:true,dx:1,dy:0});const damage=hp-b.hp");expect(s.run('damage')).toBeCloseTo(t.run('damage')*1.36,6);expect(s.run('b.marks.heat')).toBeUndefined();
});
it('does not build or spend Heat through protection or Fire absorption',()=>{
 const s=charmeleon();s.run("b.inv=1;hit(b,{owner:p,m:moveFor(p,'Metal Claw'),charged:false,dx:1,dy:0})");expect(s.run('b.marks.heat')).toBeUndefined();s.run("b.inv=0;b.ability='flash-fire';b.marks.heat={stacks:2,expires:time+5};hit(b,{owner:p,m:moveFor(p,'Flame Burst'),charged:true,dx:1,dy:0})");expect(s.run('b.marks.heat.stacks')).toBe(2);
});
it('plants both heavy casts and leaves their late preparations vulnerable',()=>{
 for(const slot of [2,3]){const s=charmeleon();s.run(`p.vx=300;castAbility(${slot})`);expect(s.run('p.vx')).toBe(0);s.step(33);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();}
});
it('lands all four moves and an earned Heat burst through real Auto movement',()=>{
 const s=charmeleon();s.run("demo=true;const hits=[],old=hit;hit=function(target,shot){const heat=target.marks.heat?.stacks||0,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,heat});return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Ember','Metal Claw','Flame Burst','Fire Blast']));expect(s.run("hits.some(h=>h.name==='Flame Burst'&&h.heat>=2)")).toBe(true);
});
it('closes and actually lands Steel against Fire absorption',()=>{
 const s=charmeleon();s.run("b.ability='flash-fire';demo=true;let claws=0;const old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&shot.m.name==='Metal Claw'&&n>0)claws++;return n};for(let i=0;i<900&&running;i++){update(1/60);draw(1/60)}");expect(s.run('claws')).toBeGreaterThan(0);
});
it('uses the real feint and a Heat-building kit as a boss',()=>{
 const s=battle();s.run("selected='Pikachu';$('boss').value='Charmeleon';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=530;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('claw-feint');s.step(30);s.run("bossCD=0;b.bossProfile.evade=0;const hits=[],old=hit;hit=function(target,shot){const heat=target.marks.heat?.stacks||0,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,heat});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('b.patternHistory')).toEqual(expect.arrayContaining(['ember','metal-claw','flame-burst','fire-blast']));expect(s.run("hits.some(h=>h.name==='Flame Burst'&&h.heat>=2)")).toBe(true);
});

it('shows earned Heat, freezes its expiry in pause and cannot earn it from a missed claw',()=>{
 const s=charmeleon();s.run("hit(b,{owner:p,m:moveFor(p,'Metal Claw'),charged:false,dx:1,dy:0});hit(b,{owner:p,m:moveFor(p,'Metal Claw'),charged:false,dx:1,dy:0});hud();pause();const expires=b.marks.heat.expires");expect(s.run("$('statusText').textContent")).toContain('HEAT 2/3');s.step(60);expect(s.run('b.marks.heat.expires')).toBe(s.run('expires'));s.run('pause();time+=5;hud()');expect(s.run("$('statusText').textContent")).not.toContain('HEAT 2/3');const t=charmeleon();t.run('b.x=1100;castAbility(1)');t.step(20);expect(t.run('b.marks.heat')).toBeUndefined();
});
it('keeps a rearranged claw light and exposes late heavy boss preparations',()=>{
 const s=charmeleon();s.run("running=false;rearrangeMove(3,'Metal Claw');running=true;castAbility(3)");expect(s.run('p.inv')).toBe(0);expect(s.run('p.stamina')).toBe(88);const t=battle();t.run("$('boss').value='Charmeleon';loadout();start(false);bossCD=999;p.marks.heat={stacks:2,expires:time+5};bossAttack();bossCD=999;p.stun=999;const x=b.x,y=b.y");t.step(33);expect(t.run('b.x')).toBe(t.run('x'));expect(t.run('b.y')).toBe(t.run('y'));expect(t.run('b.inv')).toBe(0);t.run("hit(b,{owner:p,m:{type:'Normal',power:20,interrupt:true},charged:false,dx:1,dy:0})");expect(t.run('b.windup')).toBe(0);expect(t.run("zones.some(z=>z.event==='charmeleon-kit')")).toBe(false);
});
it('finishes a complete six-on-Charmeleon raid with finite state',()=>{
 const s=battle();s.run("arenaMode='raid';$('boss').value='Charmeleon';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);
});
