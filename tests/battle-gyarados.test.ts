import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
function gyarados(){const s=battle();s.run("selected='Gyarados';$('boss').value='Golem';loadout();start(false);p.x=350;p.y=377;p.dx=1;p.dy=0;b.x=650;b.y=377;b.stun=999;b.hp=b.max=99999;bossCD=999;");return s;}
it('winds up Waterfall before a locked-direction charge, spending stamina and its own cooldown',()=>{
 const s=gyarados();s.run('castAbility(0)');expect(s.run('p.cast.total')).toBe(.55);expect(s.run('shots.length')).toBe(0);expect(s.run('p.stamina')).toBe(76);s.step(30);expect(s.run('p.x')).toBe(350);s.step(5);expect(s.run('p.charge')).toBeTruthy();expect(s.run('p.x')).toBeGreaterThan(350);expect(s.run('p.cooldowns[0]')).toBeGreaterThan(7);
});
it('sweeps Waterfall through multiple enemies once without friendly fire and deposits bounded temporary water',()=>{
 const s=gyarados();s.run("const extra=entity('Golem',650,400,false,1),ally=entity('Pikachu',650,355,false,0);extra.state=ally.state='active';extra.hp=extra.max=99999;extra.stun=ally.stun=999;multiMatch.units.push(extra,ally);const allyHP=ally.hp;castAbility(0)");s.step(35);s.run('const charge=p.charge');s.step(200);expect(s.run('charge.hits.size')).toBe(2);expect(s.run('ally.hp')).toBe(s.run('allyHP'));expect(s.run('waterTrails.length')).toBeGreaterThan(0);expect(s.run('waterTrails.length')).toBeLessThanOrEqual(96);
 s.run('pause();const life=waterTrails[0].life');s.step(90);expect(s.run('waterTrails[0].life')).toBe(s.run('life'));s.run('pause();p.stun=999');s.step(400);expect(s.run('waterTrails.length')).toBe(0);
});
it('uses real Water weakness for trail slowing, including resistance cancellation',()=>{
 const s=gyarados();s.run("waterTrails=[{x:p.x,y:p.y,r:2000,life:5,remaining:5,total:5,m:{type:'Water'}}];p.type=['Fire'];tickFighter(p,1/60)");expect(s.run('p.waterPace')).toBe(.45);s.run("p.type=['Fire','Dragon'];tickFighter(p,1/60)");expect(s.run('p.waterPace')).toBe(1);s.run("p.type=['Electric'];tickFighter(p,1/60)");expect(s.run('p.waterPace')).toBe(1);
});
it('gives Hyper Beam a long windup, high-speed swept shot and a vulnerable recovery',()=>{
 const s=gyarados();s.run('b.x=1350;castAbility(1)');expect(s.run('p.cast.total')).toBe(1.2);expect(s.run('p.inv')).toBe(.5);s.step(40);expect(s.run('p.cast')).toBeTruthy();expect(s.run('p.inv')).toBe(0);expect(s.run('shots.length')).toBe(0);s.step(40);expect(s.run("shots.some(s=>s.m.name==='Hyper Beam'&&s.speed===1800)")).toBe(true);expect(s.run('p.recovery')).toBeGreaterThan(1);expect(s.run('p.stamina')).toBe(76);expect(s.run('dodge()')).toBe(false);expect(s.run('castAbility(2)')).toBe(false);
});
it('stops Waterfall at physical cover and cancels an interrupted windup',()=>{
 const s=gyarados();s.run("multiMatch.war=true;multiMatch.rules='free';multiMatch.field={covers:[{x:480,y:250,w:30,h:250,height:65}],points:[]};b.x=900;const hp=b.hp;castAbility(0)");s.step(120);expect(s.run('p.x')).toBeLessThanOrEqual(s.run('480-p.r-8+.1'));expect(s.run('b.hp')).toBe(s.run('hp'));expect(s.run('p.charge')).toBeNull();
 const t=gyarados();t.run('castAbility(0);p.stun=.3');t.step();expect(t.run('p.cast')).toBeNull();expect(t.run('p.charge')).toBeFalsy();expect(t.run('p.cooldowns[0]')).toBeLessThan(3.1);
});

it('preserves existing Gyarados boss patterns and adds a warned Hyper Beam with recovery',()=>{
 const s=battle();s.run("$('boss').value='Gyarados';loadout();start(false);p.inv=999;p.stun=999;b.attackCount=b.bossProfile.patterns.indexOf('hyper-beam');bossAttack();");expect(s.run('b.pattern')).toBe('hyper-beam');expect(s.run("b.bossProfile.patterns.includes('sweep')&&b.bossProfile.patterns.includes('ring')")).toBe(true);expect(s.run("zones.some(z=>z.event==='signature-beam'&&z.t===1.2)")).toBe(true);s.step(80);expect(s.run("shots.some(s=>s.owner===b&&s.m.name==='Hyper Beam')||b.recovery>0")).toBe(true);
});
it('uses the boss Waterfall as a swept charge with temporary water instead of replacing the other patterns',()=>{
 const s=battle();s.run("$('boss').value='Gyarados';loadout();start(false);p.inv=999;p.stun=999;b.attackCount=b.bossProfile.patterns.indexOf('charge');bossAttack();");expect(s.run("zones.some(z=>z.event==='waterfall')")).toBe(true);s.step(40);expect(s.run('b.charge')).toBeTruthy();s.step(100);expect(s.run('waterTrails.length')).toBeGreaterThan(0);
});

it('launches Hyper Beam from Gyarados mouth height instead of beneath the body',()=>{
 const s=gyarados();s.run("b.x=1350;emitMove(p,moveFor(p,'Hyper Beam'),true);const beam=shots[0];");expect(s.run('beam.x-p.x')).toBeGreaterThan(s.run('p.height'));expect(s.run('beam.z')).toBeGreaterThan(s.run('p.height*.5'));expect(s.run('beam.vz')).toBeLessThan(0);
});

it('strategically creates room for Hyper Beam after Waterfall instead of permanently buying only close moves',()=>{
 const s=gyarados();s.run("demo=true;b.x=600;const history=[];for(let i=0;i<1600&&running;i++){update(1/60);if(p.lastSignature&&history.at(-1)!==p.lastSignature)history.push(p.lastSignature);}");expect(s.run('history')).toContain('waterfall');expect(s.run('history')).toContain('hyper-beam');
},10000);
