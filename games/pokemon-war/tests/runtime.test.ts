import {expect,it} from 'vitest';
import {game} from './game-fixture';
it('runs the size showdown with both signature moves and real critical hits to completion',()=>{
 const {dom,evaluate}=game();evaluate('sizeShowcase()');
 expect(evaluate('mode')).toBe('running');expect(evaluate('units[1].height/units[0].height')).toBe(16.25);
 const outcome=evaluate(`(()=>{let critical=false,waterfall=false,beam=false,trail=false;for(let i=0;i<5000&&mode==='running';i++){step(.02);critical||=particles.some(p=>String(p.text).includes('CRITICAL'));trail||=waterZones.length>0;const g=units.find(u=>species[u.s].id===130);waterfall||=g?.move?.name==='Waterfall';beam||=g?.move?.name==='Hyper Beam';}return {critical,waterfall,beam,trail,done:mode==='done'}})()`);
 expect(JSON.stringify(outcome)).toBe(JSON.stringify({critical:true,waterfall:true,beam:true,trail:true,done:true}));dom.window.close();
});
it('keeps physical dimensions and positions stable across viewports and locks spacing in battle',()=>{
 const {dom,evaluate,resize}=game();evaluate('sizeShowcase();pauseBattle()');
 const before=evaluate('JSON.stringify({W,H,units})');resize(390,660);expect(evaluate('JSON.stringify({W,H,units})')).toBe(before);
 evaluate('deploymentDirty=true;updateStats()');expect(evaluate('JSON.stringify({W,H,units})')).toBe(before);dom.window.close();
});
