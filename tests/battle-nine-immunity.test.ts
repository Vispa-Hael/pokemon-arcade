import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';
const cases=[
 ['Gastly',['Normal'],'','Sludge Bomb',['Night Shade','Shadow Ball']],
 ['Haunter',['Normal'],'','Sludge Bomb',['Night Shade','Shadow Punch','Shadow Ball']],
 ['Onix',['Flying'],'','Rock Throw',['Earthquake']],
 ['Rhyhorn',['Flying'],'','Rock Slide',['Mud Shot','Earthquake']],
 ['Rhydon',['Flying'],'','Rock Throw',['Earthquake']],
 ['Chansey',['Ghost'],'','Shadow Ball',['Swift','Body Slam']],
 ['Starmie',['Normal'],'water-absorb','Psychic',['Water Gun','Hydro Pump']],
 ['Electabuzz',['Ground'],'','Brick Break',['Thunder Shock','Electro Ball','Thunderbolt']]
] as const;
for(const [name,types,ability,coverage,forbidden] of cases){it(`${name} uses real coverage against immunity`,()=>{const s=battle();s.run(`selected=${JSON.stringify(name)};loadout();start(false);bossCD=999;b.stun=999;b.bossProfile={...b.bossProfile,speed:0,evade:0};p.x=400;p.y=370;b.x=700;b.y=370;b.type=${JSON.stringify(types)};b.ability=${JSON.stringify(ability)};b.hp=b.max=99999;demo=true;const hits=[],old=hit;hit=function(target,shot){const n=old(target,shot);if(shot.owner===p&&n>0)hits.push(shot.m.name);return n};for(let i=0;i<1800&&running;i++){update(1/60);draw(1/60)}`);expect(s.run('hits')).toContain(coverage);for(const move of forbidden)expect(s.run('hits')).not.toContain(move);});}
