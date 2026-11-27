import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
it('uses poison against Normal and shadow against Steel',()=>{
 for(const [types,allowed,forbidden] of [[['Normal'],'Sludge Bomb','Shadow Ball'],[['Steel'],'Night Shade','Sludge Bomb']] as const){const s=battle();s.run(`selected='Gastly';loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;b.x=800;b.y=370;b.type=${JSON.stringify(types)};b.ability='';b.hp=b.max=99999;demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1500&&running;i++){update(1/60);draw(1/60)}`);expect(s.run('hits')).toContain(allowed);expect(s.run('hits')).not.toContain(forbidden);}
});
it('finishes a finite six-on-Gastly raid',()=>{const s=battle();s.run("arenaMode='raid';$('boss').value='Gastly';loadout();start(true)");s.step(30000);expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).not.toBeNull();expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.stamina))')).toBe(true);});
