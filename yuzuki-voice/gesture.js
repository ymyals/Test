"use strict";
// [horizontal shift, vertical shift] are percentages of canvas dimensions.
// [rotation] is degrees; scale is a small fraction about the feet.
const YV_GESTURE_NEUTRAL=[0,0,0,1,1];
const yvGestureClamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,Number.isFinite(n)?n:0));
function gesturePulse(t,start,duration){
 const x=(t-start)/duration;
 return x>0&&x<1?Math.sin(Math.PI*x)**2:0;
}
function gestureTarget(seconds,mood,age,level=0,pet=0){
 const t=Number.isFinite(seconds)?seconds:0,a=Math.max(0,Number.isFinite(age)?age:0),l=yvGestureClamp(level,0,1),p=yvGestureClamp(pet,0,1);
 const breath=Math.sin(t*1.65),sway=Math.sin(t*1.1);
 let x=.18*sway,y=-.17*breath-.5*l,r=.22*sway,sx=1+.003*breath,sy=1+.004*breath+.006*l;
 switch(mood){
 case "happy":{
  const hop=gesturePulse(a,0,.64)+.55*gesturePulse(a,.64,.58);
  y-=3.1*hop+.3*Math.sin(t*3);r+=.8*Math.sin(t*2.5);sy+=.014*hop;break;}
 case "surprised":{
  const j=gesturePulse(a,0,.52);
  y-=2.6*j;r-=1.8*j;sx-=.025*j;sy+=.035*j;break;}
 case "shy":
  x-=.45;y+=.65;r-=1.2+.3*sway;sx-=.008;sy-=.017;break;
 case "sad":
  y+=1;r+=.5;sx-=.006;sy-=.024;break;
 case "angry":{
  const stomp=gesturePulse(a,0,.45);
  x+=.28*Math.sin(t*7);y+=.5-.9*stomp;r-=.65;sx+=.011;sy-=.012;break;}
 case "thinking":
  x+=.35;r+=1.1+.35*sway;break;
 case "affectionate":
  r-=1.15+.35*sway;y+=.35;sy-=.009;break;
 case "sleeping":
  x=.12*sway;y=.65+.14*breath;r=1.3+.18*sway;sx=1+.003*breath;sy=.973+.004*breath;break;
 }
 // A pet reaction overrides energetic movements, with a gentle settling pose.
 return [x*(1-p),y*(1-p)+.7*p,r*(1-p)-1.3*p,sx*(1-p)+.996*p,sy*(1-p)+.986*p].map((v,i)=>yvGestureClamp(v,...[[-1.2,1.2],[-4,1.4],[-2.5,2.5],[.965,1.035],[.96,1.045]][i]));
}
function gestureStep(state,now,mood,level=0,pet=0,enabled=true){
 if(!enabled||!Number.isFinite(now))return {mood:null,started:0,last:0,pose:[...YV_GESTURE_NEUTRAL]};
 const valid=state?.mood!==null&&Number.isFinite(state?.last)&&now>=state.last&&now-state.last<1000;
 const changed=!valid||state.mood!==mood;
 const started=changed?now:state.started;
 const dt=valid?Math.min(100,now-state.last):33;
 const target=gestureTarget(now/1000,mood,(now-started)/1000,level,pet);
 const prior=valid?state.pose:YV_GESTURE_NEUTRAL;
 const a=1-Math.exp(-dt/95);
 const pose=target.map((v,i)=>prior[i]+(v-prior[i])*a);
 return {mood,started,last:now,pose};
}
function gestureTransform(pose){
 const [x,y,r,sx,sy]=pose;
 return "translate("+x.toFixed(3)+"%, "+y.toFixed(3)+"%) rotate("+r.toFixed(3)+"deg) scale("+sx.toFixed(4)+", "+sy.toFixed(4)+")";
}
if(typeof module!=="undefined")module.exports={YV_GESTURE_NEUTRAL,gesturePulse,gestureTarget,gestureStep,gestureTransform};
