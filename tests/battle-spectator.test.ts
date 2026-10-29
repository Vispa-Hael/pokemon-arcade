import {expect,it} from 'vitest';
import * as T from 'three';
import {battle} from './helpers/arena-simulation';
import {BattleSpectator,applyImpactShake} from '../games/battle-shared/spectator';
const units=[{uid:1,side:0,x:450,y:377,dx:1,dy:0,hp:100,height:16,visualHeight:24},{uid:2,side:1,x:650,y:377,dx:-1,dy:0,hp:100,height:260,visualHeight:260}];
it('preserves War overhead framing at Arena scene scale and supports zoom/pan',()=>{const s=new BattleSpectator();s.resize(1100,690,1700,900);s.setMode('top');let c=s.update(units,0,false,1700,900);expect(c.getWorldDirection(new T.Vector3()).y).toBeCloseTo(-1);expect(c.position.x).toBeCloseTo(0);s.zoom=2;s.panX=3;c=s.update(units,0,false,1700,900);expect(c.zoom).toBe(2);expect(c.position.x).toBeCloseTo(3);});
it('retains a cinematic subject, freezes on pause and respects reduced motion',()=>{const s=new BattleSpectator();s.resize(1100,690,1700,900);s.setMode('drone');const c=s.update(units,.04,true,1700,900);const initial=c.position.clone();s.update(units,.04,true,1700,900);expect(c.position.equals(initial)).toBe(false);const paused=c.position.clone();s.update(units,1,false,1700,900);expect(c.position.equals(paused)).toBe(true);s.update(units,.04,true,1700,900,true);const still=c.position.clone();s.update(units,.04,true,1700,900,true);expect(c.position.equals(still)).toBe(true);});
it('uses actual species eye height for POV, follows heading and transfers after knockout',()=>{const s=new BattleSpectator();s.resize(1100,690,1700,900);s.setMode('soldier');expect(s.selected).toBeUndefined();s.select(2);const c=s.update(units,0,true,1700,900);expect(c.position.y).toBeCloseTo(260*.8/32);expect(c.getWorldDirection(new T.Vector3()).x).toBeLessThan(-.9);s.update([units[0]],.04,true,1700,900);expect(s.selected).toBe(1);s.update([],.04,true,1700,900);expect(c.position.toArray().every(Number.isFinite)).toBe(true);});

it('connects view selection, zoom and POV picking to the real browser handlers',()=>{
 const s=battle();s.run("view.spectator={zoom:1};view.setSpectatorMode=mode=>view.spectatorMode=mode;view.pickFighter=()=>b.uid;view.selectPOV=uid=>view.follow=uid;$('spectatorMode').value='top';$('spectatorMode').dispatchEvent(new Event('change'));$('spectatorZoom').value='2';$('spectatorZoom').dispatchEvent(new Event('input'));");expect(s.run('view.spectatorMode')).toBe('top');expect(s.run('view.spectator.zoom')).toBe(2);
 s.run("$('spectatorMode').value='soldier';$('spectatorMode').dispatchEvent(new Event('change'));canvas.dispatchEvent(new MouseEvent('pointerdown',{bubbles:true}));");expect(s.run('view.follow')).toBe(s.run('b.uid'));
 s.run('disposeArena()');expect(s.run("$('spectatorZoom').oninput")).toBeNull();
});

it('backs the drone away for a broad model without reducing its actual height',()=>{
 const s=new BattleSpectator();s.resize(1100,690,1700,900);s.setMode('drone');const a=s.update(units,0,true,1700,900).position.clone();s.setMode('drone');const broad=s.update(units.map(u=>({...u,visualWidth:900,visualDepth:500})),0,true,1700,900).position.clone();expect(broad.length()).toBeGreaterThan(a.length()*1.5);
});

it('applies a bounded impact shudder to a cinematic camera and suppresses it for reduced motion',()=>{
 const s=new BattleSpectator();s.resize(1100,690,1700,900);s.setMode('drone');const c=s.update(units,0,true,1700,900),initial=c.position.clone();applyImpactShake(c,.2,1);expect(c.position.distanceTo(initial)).toBeGreaterThan(.01);expect(c.position.distanceTo(initial)).toBeLessThan(.2);s.update(units,0,false,1700,900);applyImpactShake(c,.2,1,true);expect(c.position.equals(initial)).toBe(true);
});

it('cuts to a new encounter after reset instead of flying from an obsolete battlefield',()=>{
 const s=new BattleSpectator();s.resize(1100,690,1700,900);s.setMode('drone');s.update(units.map(u=>({...u,x:u.x+5000})),.04,true,1700,900);s.resetFocus();const actual=s.update(units,.04,true,1700,900).position.clone();const fresh=new BattleSpectator();fresh.resize(1100,690,1700,900);fresh.setMode('drone');const expected=fresh.update(units,.04,true,1700,900).position;expect(actual.distanceTo(expected)).toBeLessThan(.1);
});

it('keeps the nearest opponent in a duel shot even when the charge begins outside local awareness',()=>{
 const s=new BattleSpectator();s.resize(1100,690,1700,900);s.setMode('drone');const c=s.update([{...units[0],x:350},{...units[1],x:1000,height:56,visualHeight:56,windup:1}],0,true,1700,900);for(const x of [350,1000]){const point=new T.Vector3((x-550)/32,0,0).project(c);expect(Math.abs(point.x)).toBeLessThan(1);expect(Math.abs(point.y)).toBeLessThan(1);}
});
