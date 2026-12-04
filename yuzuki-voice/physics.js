"use strict";
// Secondary motion only. Units match the existing renderer's input arrays.
// Each channel is an independent damped spring driven by parent velocity.
const YV_PHYSICS_GROUPS={
 hair:{k:48,d:8,limits:[3,3],cap:[8,8]},
 bangs:{k:70,d:11,limits:[1.1,1.1,1.1],cap:[3.2,3.2,3.2]},
 cheekHair:{k:55,d:9,limits:[1.1,1.1],cap:[3,3]},
 accessories:{k:34,d:5,limits:[2,2,3,3],cap:[5.8,5.8,8.5,8.5]},
 sleeves:{k:35,d:7,limits:[5,5],cap:[14,14]},
 ribbons:{k:30,d:5,limits:[3,3],cap:[9,9]},
 tail:{k:24,d:5,limits:[1.6],cap:[4.3]}
};
const yvPhysicsFinite=n=>Number.isFinite(n)?n:0;
const yvPhysicsClamp=(n,limit)=>Math.max(-limit,Math.min(limit,yvPhysicsFinite(n)));
function physicsRoot(gesture,head,arms,legs,joints){
 const n=yvPhysicsFinite;
 return [n(gesture?.[0]),n(gesture?.[1]),n(gesture?.[2]),n(head?.[0]),n(head?.[1]),n(arms?.[0])+n(joints?.[0]),n(arms?.[1])+n(joints?.[1]),n(legs?.[0])+n(joints?.[4]),n(legs?.[1])+n(joints?.[5])];
}
function physicsDrive(v){
 const [x,y,r,h,n,a,b,l,q]=v;
 // Opposite signs for vertical acceleration of left/right suspended pieces
 // approximate their mirrored rest geometry. Rotation drives shared sway.
 const head=-.22*r-.28*h-.10*x;
 const lift=-.19*y-.045*n;
 return {
  hair:[head+lift,head-lift],
  bangs:[head*.35+lift*.18,head*.42,head*.35-lift*.18],
  cheekHair:[head*.48+lift*.15,head*.48-lift*.15],
  accessories:[head*.8+lift*.6,head*.8-lift*.6,-.25*r-.19*x-.24*y,-.25*r-.19*x+.24*y],
  sleeves:[-.28*r-.25*x-.38*a-.42*y,-.28*r-.25*x-.38*b+.42*y],
  ribbons:[-.24*r-.20*x-.24*y-.10*l,-.24*r-.20*x+.24*y-.10*q],
  tail:[-.16*r-.16*x-.12*y]
 };
}
function physicsSpring(x,v,target,dt,k,d,limit){
 // Semi-implicit Euler with small bounded substeps. No large catch-up step.
 const steps=Math.max(1,Math.ceil(dt/(1/120))),h=dt/steps;
 for(let i=0;i<steps;i++){
  v+=(k*(target-x)-d*v)*h;
  x+=v*h;
  if(Math.abs(x)>limit){x=yvPhysicsClamp(x,limit);if(Math.sign(v)===Math.sign(x))v=0;}
 }
 if(Math.abs(x)<.0001&&Math.abs(v)<.0001&&target===0){x=0;v=0;}
 return [x,v];
}
function physicsStep(previous,now,root,enabled=true,mask={},quiet=1){
 if(!enabled||!Number.isFinite(now))return null;
 const current=Array.from({length:9},(_,i)=>yvPhysicsFinite(root?.[i]));
 const valid=!!previous&&now>=previous.last&&now-previous.last<=250;
 const dt=valid?(now-previous.last)/1000:0;
 const speed=valid&&dt>0?current.map((n,i)=>yvPhysicsClamp((n-previous.root[i])/dt,90)):Array(9).fill(0);
 const drive=physicsDrive(speed),groups={},offsets={};
 const gain=Math.max(0,Math.min(1,yvPhysicsFinite(quiet)));
 for(const [key,def] of Object.entries(YV_PHYSICS_GROUPS)){
  const on=mask[key]!==false;
  const prior=valid&&on?previous.groups[key]:null;
  const values=def.limits.map((limit,i)=>{
   if(!on)return [0,0];
   const x=yvPhysicsClamp(prior?.[i]?.[0],limit),v=yvPhysicsFinite(prior?.[i]?.[1]);
   return physicsSpring(x,v,yvPhysicsClamp(drive[key][i]*gain,limit),dt,def.k,def.d,limit);
  });
  groups[key]=values;offsets[key]=values.map(pair=>pair[0]);
 }
 return {last:now,root:current,groups,offsets};
}
function physicsMix(base,state,key){
 if(!state||!YV_PHYSICS_GROUPS[key])return base;
 const def=YV_PHYSICS_GROUPS[key],offset=state.offsets[key];
 return base.map((n,i)=>i<def.cap.length?yvPhysicsClamp(n+(offset?.[i]||0),def.cap[i]):n);
}
if(typeof module!=="undefined")module.exports={YV_PHYSICS_GROUPS,physicsRoot,physicsDrive,physicsSpring,physicsStep,physicsMix};
