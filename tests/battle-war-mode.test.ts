import {expect,it} from 'vitest';
import {battle} from './helpers/arena-simulation';

it('builds and runs 100 Psyduck against 10 Seviper in the same battle engine',()=>{
 const s=battle();s.run("arenaMode='war';loadout();warPreset();start(true)");expect(s.run('multiMatch.war')).toBe(true);expect(s.run("multiMatch.units.filter(u=>u.side===0&&u.name==='Psyduck').length")).toBe(100);expect(s.run("multiMatch.units.filter(u=>u.side===1&&u.name==='Seviper').length")).toBe(10);
 s.step(30);expect(s.run('multiMatch.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.x)&&Number.isFinite(u.y))')).toBe(true);expect(s.run('multiMatch.units.some(u=>u.attackSerial>0)')).toBe(true);
});
it('applies deployment roles/strategies and enforces the total army capacity before changing the scenario',()=>{
 const s=battle();s.run("arenaMode='war';loadout();armyGroups=[];$('armySpecies').value='Psyduck';$('armyTeam').value='0';$('armyCount').value='100';$('armyRole').value='Support';$('armyStrategy').value='protect';addArmyGroup();");expect(s.run('armyDraft.length')).toBe(100);expect(s.run("armyDraft.every(u=>u.role==='Support'&&u.strategy==='protect')")).toBe(true);
 s.run("$('armyCount').value='100';addArmyGroup()");expect(s.run('armyDraft.length')).toBe(100);
});
it('lets placement be edited before combat and locks deployment during combat',()=>{
 const s=battle();s.run("arenaMode='war';loadout();warPreset();const edited=armyDraft[0];placeArmyUnit(edited.uid,bounds.x+200,377)");const x=s.run('edited.x');expect(s.run('placeArmyUnit(edited.uid,900,377)')).toBe(false);expect(s.run('edited.x')).toBe(x);
 s.run('start(true)');expect(s.run('placeArmyUnit(multiMatch.units[0].uid,bounds.x+300,377)')).toBe(false);
});
it('uses real cover collision and control-zone victory in Theatre mode',()=>{
 const s=battle();s.run("arenaMode='war';loadout();warPreset();$('warRules').value='theatre';$('warTerrain').value='choke';start(true)");expect(s.run('multiMatch.field.covers.length')).toBeGreaterThan(0);expect(s.run('multiMatch.field.points.length')).toBe(3);
 s.run('multiMatch.scores[0]=100');s.step();expect(s.run('running')).toBe(false);expect(s.run('multiMatch.result')).toBe('win');
});

it('scores occupied objectives through simulation and prevents bodies crossing cover',()=>{
 const s=battle();s.run("arenaMode='war';loadout();armyGroups=[{id:1,name:'Pikachu',side:0,count:1,role:'',strategy:'defensive'},{id:2,name:'Seviper',side:1,count:1,role:'',strategy:'defensive'}];prepareArmyPreview();$('warRules').value='theatre';$('warTerrain').value='choke';start(true);const blue=multiMatch.units[0],red=multiMatch.units[1],point=multiMatch.field.points[0];blue.x=point.x;blue.y=point.y;blue.stun=99;red.x=bounds.x+bounds.w-100;red.y=bounds.y+100;red.stun=99;");
 s.step(250);expect(s.run('multiMatch.scores[0]')).toBeGreaterThan(0);expect(s.run('multiMatch.warPlans.size')).toBe(2);
 s.run('const cover=multiMatch.field.covers[0];blue.x=cover.x+cover.w/2;blue.y=cover.y+cover.h/2;');s.step();expect(s.run('blue.x<cover.x||blue.x>cover.x+cover.w||blue.y<cover.y||blue.y>cover.y+cover.h')).toBe(true);
});
it('wires scenario buttons and drag events to the real deployment state',()=>{
 const s=battle();s.run("arenaMode='war';loadout();$('clearArmy').click();$('armySpecies').value='Psyduck';$('armyCount').value='3';$('armyTeam').value='0';$('addArmy').click();view.fieldPoint=()=>({x:armyDraft[0].x,y:armyDraft[0].y});canvas.dispatchEvent(new MouseEvent('pointerdown',{bubbles:true,button:0}));view.fieldPoint=()=>({x:bounds.x+180,y:377});canvas.dispatchEvent(new MouseEvent('pointermove',{bubbles:true}));canvas.dispatchEvent(new MouseEvent('pointerup',{bubbles:true}));");expect(s.run('armyDraft.length')).toBe(3);expect(s.run('armyDraft[0].x')).toBe(s.run('bounds.x+180'));expect(s.run('armyDrag')).toBe(null);
 s.run("$('warPreset').click()");expect(s.run('armyDraft.length')).toBe(110);
});

it('deploys one or five at a chosen location without moving previously placed units',()=>{
 const s=battle();s.run("arenaMode='war';loadout();$('clearArmy').click();$('armySpecies').value='Psyduck';$('armyTeam').value='0';deployArmyAt(bounds.x+160,377,1);const first=armyDraft[0].x;deployArmyAt(bounds.x+240,377,5);");expect(s.run('armyDraft.length')).toBe(6);expect(s.run('armyDraft[0].x')).toBe(s.run('first'));expect(s.run('deployArmyAt(bounds.x+bounds.w-160,377,1)')).toBe(false);expect(s.run('armyDraft.length')).toBe(6);
});

it('preserves individually assigned roles and strategies while rebuilding a formation or adding a group',()=>{
 const s=battle();s.run("arenaMode='war';loadout();warPreset();const uid=armyDraft[0].uid;$('armyRole').value='Support';$('armyStrategy').value='protect';applyArmyRole(uid);$('warFormation').value='wedge';$('warFormation').dispatchEvent(new Event('change'));");expect(s.run("armyDraft[0].role")).toBe('Support');expect(s.run('armyDraft[0].strategy')).toBe('protect');
 s.run("$('armySpecies').value='Pikachu';$('armyTeam').value='0';$('armyCount').value='1';$('addArmy').click()");expect(s.run('armyDraft[0].role')).toBe('Support');expect(s.run('armyDraft[0].strategy')).toBe('protect');expect(s.run('armyDraft.length')).toBe(111);
});
