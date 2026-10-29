import {Quaternion,Vector3} from 'three';
const axes={x:new Vector3(1,0,0),y:new Vector3(0,1,0),z:new Vector3(0,0,1)};
export function createRig(body,id){
 const joints=[];
 body.traverse(bone=>{
  if(!bone.isBone)return;
  const n=bone.name;let kind,side=/^(right|R[A-Z])/.test(n)?-1:1;
  if(id===6&&/^[LR]Feeler1_\d+$/.test(n)||/^(left|right)_wing_(?:a_)?01$/.test(n))kind='wing';
  else if(/^(left|right)_arm_01$/.test(n)||/^[LR]Arm(?:_\d+)?$/.test(n))kind='arm';
  else if(/^(left|right)_leg_01$/.test(n)||/^[LR]Thigh(?:_\d+)?$/.test(n))kind='leg';
  else if(/^(left|right)_leg_02$/.test(n)||/^[LR]Leg(?:_\d+)?$/.test(n))kind='knee';
  else if(/^(left|right)_arm_02$/.test(n)||/^[LR]ForeArm(?:_\d+)?$/.test(n))kind='elbow';
  else if(/^(left|right)_ear(?:_01)?$/.test(n)||/^[LR]Ear1?(?:_\d+)?$/.test(n))kind='ear';
  else if(/^(?:center_)?tail_01$/.test(n)||/^Tail1(?:_\d+)?$/.test(n))kind='tail';
  else if(/^head(?:_\d+)?$/i.test(n))kind='head';
  else if(/^spine(?:_0?1|1_\d+)?$/i.test(n))kind='spine';
  if(kind)joints.push({bone,rest:bone.quaternion.clone().normalize(),restScale:bone.scale.clone(),kind,side});
 });
 return joints;
}
const offset=new Quaternion();
export function animateRig(rig,time,{moving=false,attack=0,reduced=false,locomotion=moving?1:0,gaitPhase=time*8,profile='walk'}={}){
 for(const j of rig){
  j.bone.quaternion.copy(j.rest);j.bone.scale.copy(j.restScale);if(reduced)continue;
  const wave=Math.sin(gaitPhase+(j.side<0?Math.PI:0));
  const effort=locomotion*(profile==='heavy'?.65:1);let angle=0,axis='z';
  switch(j.kind){
   case 'wing':angle=j.side*(Math.sin(time*1.4)*.035+Math.sin(gaitPhase)*effort*.32+attack*.18);axis='y';break;
   case 'arm':angle=-wave*effort*(profile==='quadruped'?.19:.14)+j.side*attack*.36;axis='x';break;
   case 'leg':angle=wave*effort*(profile==='fly'?.10:.23);axis='x';break;
   case 'knee':angle=Math.max(0,-wave)*effort*.22;axis='x';break;
   case 'elbow':angle=Math.max(0,wave)*effort*.12-attack*.12;axis='x';break;
   case 'ear':angle=j.side*(Math.sin(time*1.3)*.018-effort*.06);break;
   case 'tail':angle=Math.sin(time*1.4)*.065-Math.sin(gaitPhase-.5)*effort*.09;axis='y';break;
   case 'head':angle=Math.sin(time*1.1)*.008-attack*.10+wave*effort*.012;axis='x';break;
   case 'spine':j.bone.scale.y=j.restScale.y*(1+Math.sin(time*1.7)*.0025);angle=-attack*.055;axis='x';break;
  }
  j.bone.quaternion.multiply(offset.setFromAxisAngle(axes[axis],angle));
 }
}
export function motionProfile(id){return [6,149].includes(id)?'fly':[65,94,150,151].includes(id)?'float':[3,38,133].includes(id)?'quadruped':id===143?'heavy':'walk'}
const smooth=t=>t*t*t*(10+t*(-15+6*t));
export function locomotionPose(elapsed,duration,id,distance=1){
 const t=Math.max(0,Math.min(1,elapsed/duration)),profile=motionProfile(id);
 const envelope=Math.sin(Math.PI*t),gaitPhase=t*Math.PI*2*Math.min(4,1.5+distance*.5);
 const lift=profile==='fly'?envelope*.13:profile==='float'?envelope*.055:Math.sin(gaitPhase)**2*envelope*(profile==='heavy'?.012:.025);
 return {t,travel:smooth(t),effort:envelope,gaitPhase,profile,lift,lean:-envelope*(profile==='fly'?.07:.025),roll:profile==='float'?0:Math.sin(gaitPhase)*envelope*(profile==='heavy'?.024:.01),turn:Math.min(1,t/.18,(1-t)/.18)};
}
export const DUEL_TIMING={duration:3800,charge:1450,projectile:1810,impact:2100,fall:2450,vanish:3100};
const clamp=t=>Math.max(0,Math.min(1,t));
export function duelPose(elapsed,distance=1){
 const t=clamp(elapsed/DUEL_TIMING.duration),approach=smooth(clamp((elapsed-500)/950));
 const windup=elapsed>=1450&&elapsed<1900?Math.sin(Math.PI*(elapsed-1450)/450):0;
 const hit=elapsed>=1950?smooth(clamp((elapsed-1950)/150)):0;
 const recovery=1-smooth(clamp((elapsed-2320)/550));
 const settle=smooth(clamp((elapsed-3150)/650));
 const standOff=1-Math.min(.65/Math.max(distance,.5),.35),lunge=Math.min(.20,.18/Math.max(distance,1));
 return {t,travel:approach*standOff+hit*lunge*recovery+settle*(1-standOff),lift:0,attack:-windup*.45+hit*recovery,
  impact:elapsed>=DUEL_TIMING.impact,done:t===1,turn:Math.min(1,elapsed/400,(3800-elapsed)/400),
  phase:elapsed<500?'Face your opponent':elapsed<1450?'Closing in':elapsed<1950?'Preparing the strike':elapsed<2450?'The clash':elapsed<3150?'A decisive blow':'Taking the square'};
}
export function defenderPose(elapsed){
 const recoil=clamp((elapsed-DUEL_TIMING.impact)/250),fall=smooth(clamp((elapsed-DUEL_TIMING.fall)/650)),fade=smooth(clamp((elapsed-DUEL_TIMING.vanish)/450));
 return {recoil,fall,fade,guard:elapsed<DUEL_TIMING.impact?.25:0};
}
export function battlePose(elapsed,theatrical=false,distance=1){
 if(theatrical)return duelPose(elapsed,distance);
 const t=Math.max(0,Math.min(1,elapsed/1100));
 const approach=Math.min(1,t/.42);const ease=approach*approach*(3-2*approach);
 const strike=t>=.36&&t<.66?Math.sin((t-.36)/.30*Math.PI):0;
 const settle=t>.66?(t-.66)/.34:0;
 return {t,travel:ease*(.80+.20*settle)+strike*.18,lift:Math.sin(Math.PI*approach)*.3,attack:strike,impact:elapsed>=460,done:t===1};
}

