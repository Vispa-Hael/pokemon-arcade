import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeProtection} from '../games/battle-shared/dodges';
function raichu(){const s=battle();s.run("selected='Raichu';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=750;b.y=370;b.hp=b.max=99999");return s;}
it('pivots through a broad ground arc with a short protected middle and consistent endpoints',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Raichu',1,0)!;expect(d?.kind).toBe('tail-pivot');let x=0,y=0,side=0;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;side=Math.max(side,y);}expect(x).toBeCloseTo(100,6);expect(y).toBeCloseTo(0,6);expect(side).toBeGreaterThan(47);expect(dodgeProtection(d,.02)).toBe(0);expect(dodgeProtection(d,.12)).toBeGreaterThan(0);expect(dodgeProtection(d,.3)).toBe(0);}
});
it('spends stamina, locks attacks, freezes the pivot and rejects root and exhausted attempts',()=>{
 const s=raichu();s.run('p.stamina=25');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(74);expect(s.run('castAbility(0)')).toBe(false);s.step(10);s.run('pause();const state=JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])');s.step(30);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])')).toBe(s.run('state'));
});
it('equips Steel tail coverage and Static finishers while retaining optional Rest',()=>{
 const s=raichu();expect(s.run('equipped')).toEqual(['Thunder Shock','Iron Tail','Thunderbolt','Electro Ball']);expect(s.run("species.Raichu.movePool.includes('Rest')")).toBe(true);s.run('castAbility(1)');expect(s.run('p.stamina')).toBe(86);expect(s.run('p.inv')).toBe(0);
});
it('builds Static only on landed tail contacts and plants the late-vulnerable lance',()=>{
 const s=raichu();s.run("hit(b,{owner:p,m:moveFor(p,'Iron Tail'),charged:false,dx:1,dy:0})");expect(s.run('b.marks.static.stacks')).toBe(1);const t=raichu();t.run('p.vx=300;castAbility(2)');expect(t.run('p.cast.total')).toBe(.72);expect(t.run('p.vx')).toBe(0);t.step(33);expect(t.run('p.inv')).toBe(0);expect(t.run('p.cast')).toBeTruthy();
});
it('lands all four moves and spends earned Static under Auto',()=>{
 const s=raichu();s.run("demo=true;const hits=[],old=hit;hit=function(target,shot){const marks=target.marks.static?.stacks||0,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,marks});return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Thunder Shock','Iron Tail','Thunderbolt','Electro Ball']));expect(s.run("hits.some(h=>['Thunderbolt','Electro Ball'].includes(h.name)&&h.marks>=2)")).toBe(true);
});
it('closes with Steel when Ground typing blocks Electric attacks',()=>{
 const s=raichu();s.run("b.type=['Ground'];b.x=520;autoPilot(1/60,p,b)");expect(s.run('p.lastMoveSlot')).toBe(1);
});
it('uses the real pivot and a marked Electric/Steel kit as a boss',()=>{
 const s=battle();s.run("selected='Pikachu';$('boss').value='Raichu';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=530;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('tail-pivot');s.step(35);s.run("bossCD=0;b.bossProfile.evade=0;const hits=[],old=hit;hit=function(target,shot){const marks=target.marks.static?.stacks||0,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,marks});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('b.patternHistory')).toEqual(expect.arrayContaining(['thunder-shock','iron-tail','thunderbolt','electro-ball']));expect(s.run("hits.some(h=>['Thunderbolt','Electro Ball'].includes(h.name)&&h.marks>=2)")).toBe(true);
});

it('does not build or spend Static through protection and keeps the tail light on a fourth key',()=>{
 const s=raichu();s.run("b.inv=1;hit(b,{owner:p,m:moveFor(p,'Iron Tail'),charged:false,dx:1,dy:0})");expect(s.run('b.marks.static')).toBeUndefined();s.run("b.marks.static={stacks:2,expires:time+5};hit(b,{owner:p,m:moveFor(p,'Thunderbolt'),charged:true,dx:1,dy:0})");expect(s.run('b.marks.static.stacks')).toBe(2);const t=raichu();t.run("running=false;rearrangeMove(3,'Iron Tail');running=true;castAbility(3)");expect(t.run('p.inv')).toBe(0);expect(t.run('p.stamina')).toBe(86);
});
it('stops the curved pivot at solid War cover',()=>{
 const s=raichu();s.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:460,y:250,w:20,h:300,height:200}],points:[]};dodge()");s.step(50);expect(s.run('p.x')).toBeLessThanOrEqual(s.run('460-p.r'));
});
it('plants a heavy boss discharge and permits late interruption',()=>{
 const s=battle();s.run("$('boss').value='Raichu';loadout();start(false);bossCD=999;p.marks.static={stacks:2,expires:time+5};bossAttack();bossCD=999;p.stun=999;const x=b.x,y=b.y");expect(s.run('b.pattern')).toBe('thunderbolt');s.step(33);expect(s.run('b.x')).toBe(s.run('x'));expect(s.run('b.y')).toBe(s.run('y'));expect(s.run('b.inv')).toBe(0);s.run("hit(b,{owner:p,m:{type:'Normal',power:20,interrupt:true},charged:false,dx:1,dy:0})");expect(s.run('b.windup')).toBe(0);expect(s.run("zones.some(z=>z.event==='raichu-kit')")).toBe(false);
});
