import {expect,it} from 'vitest';
import {game} from './game-fixture';
it('retains Freeform War and its full 160-unit capacity',()=>{
 const {dom,evaluate}=game();expect(evaluate('battleKind')).toBe('free');evaluate('reset();for(let i=0;i<180;i++)add(0,i%2,0,0)');expect(evaluate('units.length')).toBe(160);dom.window.close();
});
it.each(['skirmish','theatre','trainer','boss'])('runs the %s demo autonomously without invalid state',(kind)=>{
 const {dom,evaluate}=game();evaluate(`document.getElementById('warMode').value='${kind}';document.getElementById('fieldPreset').value='choke';modeShowcase()`);
 expect(evaluate('mode')).toBe('running');expect(dom.window.document.querySelector<HTMLSelectElement>('#warMode')!.disabled).toBe(true);
 const result=evaluate(`(()=>{for(let i=0;i<12000&&mode==='running';i++)step(.02);return {done:mode==='done',finite:units.every(u=>Number.isFinite(u.x+u.y+u.hp)),targets:units.some(u=>u.targetId!==undefined)}})()`);
 expect(result.finite).toBe(true);expect(result.done).toBe(true);expect(result.targets).toBe(true);dom.window.close();
});
it('lets theatre end through positional control, and prevents changing setup mid-battle',()=>{
 const {dom,evaluate}=game();evaluate(`document.getElementById('warMode').value='theatre';applyBattleSettings();reset();add(0,0,0,0);add(1,1,0,0);updateStats();toggleBattle();controlScores[0]=99.99;battlefield.points[0].progress=-1;units[0].x=battlefield.points[0].x;units[0].y=battlefield.points[0].y;units[0].flash=999;units[1].x=W-200;units[1].y=H-200;units[1].flash=999;step(.02)`);
 expect(evaluate('mode')).toBe('done');expect(dom.window.document.querySelector('#result')!.textContent).toContain('Control point victory');dom.window.close();
});
it('keeps bosses natural-sized while giving them endurance and a second phase',()=>{
 const {dom,evaluate}=game();evaluate(`document.getElementById('warMode').value='boss';modeShowcase();const boss=units.find(u=>u.boss);boss.hp=boss.maxHp*.49;step(.02)`);
 expect(evaluate('units.filter(u=>u.boss).length')).toBe(1);expect(evaluate('boss.enraged')).toBe(true);expect(evaluate('boss.height')).toBe(260);expect(dom.window.document.querySelector('#log')!.textContent).toContain('phase two');dom.window.close();
});
it('removes trainer loadout restrictions when returning to the freeform sandbox',()=>{
 const {dom,evaluate}=game();evaluate(`document.getElementById('warMode').value='trainer';applyBattleSettings();reset();add(0,0,100,100);document.getElementById('warMode').value='free';applyBattleSettings()`);
 expect(evaluate('units[0].enabledMoves')).toBeUndefined();expect(evaluate('units[0].ability')).toBeUndefined();dom.window.close();
});
