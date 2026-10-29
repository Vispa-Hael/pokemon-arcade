import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
import {beginSpeciesDodge,stepSpeciesDodge,dodgeLift,dodgeProtection} from '../games/battle-shared/dodges';
function aero(){const s=battle();s.run("selected='Aerodactyl';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;p.dx=1;p.dy=0;b.x=750;b.y=370;b.hp=b.max=99999");return s;}
it('climbs and cuts into a fast dive with consistent endpoints and an exposed finish',()=>{
 for(const hz of [30,60,120]){const d=beginSpeciesDodge('Aerodactyl',1,0)!;expect(d?.kind).toBe('cliff-cut');let x=0,y=0,side=0;while(d.elapsed<d.duration){const step=stepSpeciesDodge(d,1/hz);x+=step.x;y+=step.y;side=Math.max(side,Math.abs(y));}expect(x).toBeCloseTo(160,6);expect(y).toBeCloseTo(0,6);expect(side).toBeGreaterThan(37);expect(dodgeLift(d,100,.17)).toBeGreaterThan(50);expect(dodgeLift(d,100,.4)).toBe(0);expect(dodgeProtection(d,.2)).toBe(0);}
});
it('pays for the dodge, locks attacks, freezes in pause and honors exhaustion/root/cover',()=>{
 const s=aero();s.run('p.stamina=31');expect(s.run('dodge()')).toBe(false);s.run('p.stamina=100;p.root=1');expect(s.run('dodge()')).toBe(false);s.run('p.root=0;dodge()');expect(s.run('p.stamina')).toBe(68);expect(s.run('castAbility(0)')).toBe(false);s.step(10);s.run('pause();const frozen=JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])');s.step(30);expect(s.run('JSON.stringify([p.x,p.y,p.dodgeMotion.elapsed])')).toBe(s.run('frozen'));const t=aero();t.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:460,y:250,w:20,h:300,height:200}],points:[]};dodge()");t.step(60);expect(t.run('p.x')).toBeLessThanOrEqual(t.run('460-p.r'));
});
it('equips rocks, wing coverage and a committed rush while retaining optional Roost',()=>{
 const s=aero();expect(s.run('equipped')).toEqual(['Rock Throw','Wing Attack','Rock Slide','Double-Edge']);expect(s.run("species.Aerodactyl.movePool.includes('Roost')")).toBe(true);s.run('castAbility(3)');expect(s.run('p.cast.total')).toBe(.25);s.step(17);expect(s.run('p.recovery')).toBeGreaterThan(.5);
});
it('launches three real arcing rocks after a planted vulnerable windup',()=>{
 const s=aero();s.run('p.vx=300;castAbility(2)');expect(s.run('p.vx')).toBe(0);s.step(33);expect(s.run('p.inv')).toBe(0);expect(s.run('p.cast')).toBeTruthy();s.step(6);expect(s.run('shots.length')).toBe(3);expect(s.run('shots.every(s=>s.lobHeight===100&&Number.isFinite(s.z)&&s.arcTime>0)')).toBe(true);
});
it('honors Rock Head on a damaging rush while retaining recoil when that ability is absent',()=>{
 for(const ability of ['rock-head','none']){const s=aero();s.run(`p.ability='${ability}';const hp=p.hp;hit(b,{owner:p,m:moveFor(p,'Double-Edge'),charged:true,dx:1,dy:0})`);if(ability==='rock-head')expect(s.run('p.hp')).toBe(s.run('hp'));else expect(s.run('p.hp')).toBeLessThan(s.run('hp'));}
});
it('lands the full kit and a slowed-target rush through real Auto movement',()=>{
 const s=aero();s.run("demo=true;const hits=[],old=hit;hit=function(target,shot){const slow=target.slow,n=old(target,shot);if(shot.owner===p&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}");expect(s.run('[...new Set(hits.map(h=>h.name))]')).toEqual(expect.arrayContaining(['Rock Throw','Wing Attack','Rock Slide','Double-Edge']));expect(s.run("hits.some(h=>h.name==='Double-Edge'&&h.slow>0)")).toBe(true);
});
it('uses Wing coverage against Ghost targets and backs away before optional Roost',()=>{
 const s=aero();s.run("b.type=['Ghost'];b.x=520;p.cooldowns=[9,0,9,0];autoPilot(1/60,p,b)");expect(s.run('p.lastMoveSlot')).toBe(1);const t=aero();t.run("running=false;rearrangeMove(3,'Roost');running=true;p.hp=p.max*.3;b.stun=0;b.x=p.x+150;const intent=autoPilot(1/60,p,b)");expect(t.run('intent.mx')).toBeLessThan(0);expect(t.run("p.cast?.name==='Roost'")).toBe(false);
});
it('gives the boss a real cliff cut and a rock/wing/rush cycle',()=>{
 const s=battle();s.run("selected='Pikachu';$('boss').value='Aerodactyl';loadout();start(false);p.x=400;p.y=370;p.hp=p.max=99999;b.x=530;b.y=370;bossCD=999;b.evadeCD=0;emitMove(p,moves['Water Gun'],false);shots.at(-1).x=b.x-80;shots.at(-1).y=b.y;shots.at(-1).dx=1;shots.at(-1).dy=0;moveBoss(1/60)");expect(s.run('b.dodgeMotion?.kind')).toBe('cliff-cut');s.step(40);s.run("bossCD=0;b.bossProfile.evade=0;const hits=[],old=hit;hit=function(target,shot){const slow=target.slow,n=old(target,shot);if(shot.owner===b&&n>0)hits.push({name:shot.m.name,slow});return n};for(let i=0;i<2400&&running;i++){update(1/60);draw(1/60)}");expect(s.run('b.patternHistory')).toEqual(expect.arrayContaining(['rock-throw','wing-attack','rock-slide','double-edge']));expect(s.run("hits.some(h=>h.name==='Double-Edge'&&h.slow>0)")).toBe(true);
});

it('raises real rock height during the lob rather than only drawing an arc',()=>{
 const s=aero();s.run("castAbility(2)");s.step(38);s.run("const rock=shots[1],launch=rock.launchZ");s.step(12);expect(s.run('rock.z')).toBeGreaterThan(s.run('launch')+60);
});
it('evades low shots during the climb but accepts elevated hits after protection ends',()=>{
 for(const high of [false,true]){const s=aero();s.run(`dodge();p.dodgeMotion.elapsed=.18;const hp=p.hp;shots=[{id:999,x:p.x-100,y:p.y,z:${high?"Arena3D.dodges.dodgeLift(p.dodgeMotion,p.height)+p.height*.5":"5"},vz:0,dx:1,dy:0,speed:12000,r:2,life:1,maxLife:1,age:0,m:{type:'Normal',power:50},owner:b,hits:new Set()}]`);s.step();if(high)expect(s.run('p.hp')).toBeLessThan(s.run('hp'));else expect(s.run('p.hp')).toBe(s.run('hp'));}
});
