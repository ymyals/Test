"use strict";
const YV_BODY_WIDTH=512,YV_BODY_HEIGHT=768;
const YV_BODY_PIVOTS=[[357,415],[172,82],[265,53]];
const YV_BODY_LIMITS=[4.3,3.8,3.8],YV_ACCESSORY_LIMITS=[5.8,5.8,8.5,8.5];
function bodyAngles(seconds,mood,level=0,moving=true,reaction=0,pet=0){
 if(!moving)return [0,0,0];
 const gain=({happy:1.25,affectionate:1.15,surprised:1.25,angry:.8,sad:.45,sleeping:.25,thinking:.65,shy:.75})[mood]??1;
 const l=Math.max(0,Math.min(1,Number(level)||0));
 const t=Number.isFinite(seconds)?seconds:0;
 const r=Math.max(-1,Math.min(1,Number(reaction)||0));
 const p=Math.max(0,Math.min(1,Number(pet)||0));
 const ordinary=[Math.sin(t*1.8)*2.5*gain,Math.sin(t*2.3)*1.7*gain+Math.sin(t*10)*l*.78+r*1.5,Math.sin(t*2.3+.9)*1.7*gain+Math.sin(t*10+.5)*l*.78+r*1.05];
 // Blend toward a gentle outward ear tilt and a faster tail wag.
 const pleased=[Math.sin(t*5.5)*3.6,-2.4+Math.sin(t*5)*.55,2.4+Math.sin(t*5+.9)*.55];
 return ordinary.map((n,i)=>Math.max(-YV_BODY_LIMITS[i],Math.min(YV_BODY_LIMITS[i],(n*(1-p)+pleased[i]*p)*1.15)));
}
// New atlases retain the four original body cells and add three transparent
// overlays below. The original body image has an open mouth.
function bodyFaceFrame(supported,blink,mouthOpen){
 if(!supported)return -1;
 return blink?(mouthOpen?5:6):(mouthOpen?-1:4);
}
// Cells 8..15 are eye overlays for emotions 1..8. A closed-eye
// blink or sleep frame takes precedence over the expression.
function bodyEmotionFrame(supported,index,face){
 return supported&&Number.isInteger(index)&&index>=1&&index<=8&&face!==5&&face!==6?7+index:-1;
}
function earReaction(seconds,direction){
 if(!Number.isFinite(seconds)||seconds<0||seconds>=.9)return 0;
 return Math.sign(direction||0)*Math.sin(seconds*18)*Math.pow(1-seconds/.9,2);
}
// Head-region mouse strokes use normalized canvas coordinates, so the
// gesture works at any mascot size. No button press is needed.
function petStroke(state,x,y,now){
 const empty={state:null,trigger:false};
 if(![x,y,now].every(Number.isFinite)||x<.25||x>.66||y<.025||y>.235)return empty;
 if(!state||now<state.start||now-state.start>1800||now-state.last>500){
  return {state:{start:now,last:now,x,dir:0,distance:0,turns:0},trigger:false};
 }
 const dx=x-state.x;
 if(Math.abs(dx)<.026)return {state:{...state,last:now},trigger:false};
 const dir=Math.sign(dx),turns=state.turns+(state.dir&&dir!==state.dir?1:0),distance=state.distance+Math.abs(dx);
 if(turns>=2&&distance>=.24&&now-state.start>=180)return {state:null,trigger:true};
 return {state:{...state,x,last:now,dir,turns,distance},trigger:false};
}
const YV_PET_DURATION=4600;
function petMotion(elapsed,duration=YV_PET_DURATION){
 if(!Number.isFinite(elapsed)||!Number.isFinite(duration)||duration<=0||elapsed<0||elapsed>=duration)return 0;
 const attack=Math.min(180,duration*.15),holdEnd=attack+Math.min(1400,duration*.35);
 if(elapsed<attack)return elapsed/attack;
 if(elapsed<holdEnd)return 1;
 const t=(elapsed-holdEnd)/(duration-holdEnd);
 return (1-t)*(1-t)*(1+2*t);
}
function petEyes(elapsed){
 if(!Number.isFinite(elapsed)||elapsed<70||elapsed>=YV_PET_DURATION)return "normal";
 if(elapsed<2700)return "closed";
 if(elapsed<4100)return "half";
 return "normal";
}
// Localized horizontal strip deformation of the existing, aligned body cell.
// Preserve the central face and clothing. Hair roots and ends of the region
// are stationary, and the outer locks lag behind each other.
function hairSway(seconds,mood,level=0,pet=0,moving=true){
 if(!moving||!Number.isFinite(seconds))return [0,0];
 const gain=({sleeping:.3,sad:.55,thinking:.65,happy:1.15,surprised:1.1,affectionate:1.1})[mood]??1;
 const l=Math.max(0,Math.min(1,Number(level)||0)),p=Math.max(0,Math.min(1,Number(pet)||0));
 const amp=(4.8*gain+1.5*l+1.5*p);
 const t=seconds*1.9;
 return [Math.sin(t)*amp,Math.sin(t-.85)*amp].map(v=>Math.max(-8,Math.min(8,v)));
}
const YV_HAIR_POINTS=[[180,160,315],[210,150,322],[240,135,340],[270,119,352],[300,110,358],[330,96,370],[350,90,375]];
function hairBands(hair){
 const left=Math.max(-8,Math.min(8,Number(hair?.[0])||0)),right=Math.max(-8,Math.min(8,Number(hair?.[1])||0));
 if(Math.abs(left)+Math.abs(right)<.02)return [];
 const bands=[];
 for(let y=180;y<350;y+=10){
  const h=Math.min(10,350-y),mid=y+h/2;
  const i=YV_HAIR_POINTS.findIndex(p=>p[0]>=mid);
  const a=YV_HAIR_POINTS[i-1],b=YV_HAIR_POINTS[i],t=(mid-a[0])/(b[0]-a[0]);
  const x1=Math.round(a[1]+(b[1]-a[1])*t),x2=Math.round(a[2]+(b[2]-a[2])*t);
  const weight=Math.pow(Math.sin(Math.PI*(mid-180)/170),1.6);
  bands.push({y,h,x1,x2,dx1:left*weight,dx2:right*weight});
 }
 return bands;
}
// Measured against the 512x768 Yuzuki body cell. The region narrows
// between the eyes at the fringe tips. All boundary coordinates stay fixed.
function bangSway(seconds,mood,level=0,pet=0,moving=true){
 if(!moving||!Number.isFinite(seconds))return [0,0,0];
 const gain=({sleeping:.22,sad:.45,thinking:.6,happy:1,surprised:.95,affectionate:1.08})[mood]??.85;
 const l=Math.max(0,Math.min(1,Number(level)||0)),p=Math.max(0,Math.min(1,Number(pet)||0));
 const amp=2.4*gain+.45*l+.65*p,t=seconds*2.35;
 return [Math.sin(t-.75)*amp,Math.sin(t)*amp*.65,Math.sin(t+.7)*amp*.85].map(v=>Math.max(-3.2,Math.min(3.2,v)));
}
function bangBands(bangs){
 const shifts=[0,1,2].map(i=>Math.max(-3.2,Math.min(3.2,Number(bangs?.[i])||0)));
 if(shifts.every(x=>Math.abs(x)<.02))return [];
 const bands=[];
 for(let y=56;y<120;y+=8){
  const h=Math.min(8,120-y),mid=y+h/2;
  const taper=Math.max(0,Math.min(1,(mid-96)/20));
  const left=186+32*taper,right=272-26*taper;
  const src=[left,left+(right-left)*.25,(left+right)/2,left+(right-left)*.75,right];
  const weight=Math.pow(Math.sin(Math.PI*(mid-56)/64),1.4);
  const dst=src.map((x,i)=>i===0||i===4?x:x+shifts[i-1]*weight);
  bands.push({y,h,src,dst});
 }
 return bands;
}
function drawUpperBody(ctx,img,bangs,end){
 const w=YV_BODY_WIDTH,bands=bangBands(bangs);
 if(!bands.length){ctx.drawImage(img,0,0,w,end,0,0,w,end);return;}
 ctx.drawImage(img,0,0,w,56,0,0,w,56);
 for(const b of bands){
  // Repartition the strip exactly once: contiguous source/destination edges,
  // no duplicated semi-transparent pixels or gaps between moving locks.
  const s=[0,...b.src,w],d=[0,...b.dst,w];
  for(let i=0;i<s.length-1;i++)ctx.drawImage(img,s[i],b.y,s[i+1]-s[i],b.h,d[i],b.y,d[i+1]-d[i],b.h);
 }
 ctx.drawImage(img,0,120,w,end-120,0,120,w,end-120);
}
function drawHairBody(ctx,img,hair,bangs){
 const w=YV_BODY_WIDTH,h=YV_BODY_HEIGHT,bands=hairBands(hair);
 if(!bands.length){drawUpperBody(ctx,img,bangs,h);return;}
 drawUpperBody(ctx,img,bangs,180);
 for(const b of bands){
  // Outside the selected hair regions the source/destination are identical.
  // Empty margins absorb the shift; never composite a second copy of the hair.
  ctx.drawImage(img,0,b.y,b.x1,b.h,b.dx1,b.y,b.x1-b.dx1,b.h);
  ctx.drawImage(img,b.x1,b.y,b.x2-b.x1,b.h,b.x1,b.y,b.x2-b.x1,b.h);
  ctx.drawImage(img,b.x2,b.y,w-b.x2,b.h,b.x2,b.y,w-b.x2+b.dx2,b.h);
 }
 ctx.drawImage(img,0,350,w,h-350,0,350,w,h-350);
}
// Atlas v4: original aligned cells 0..15 plus hair layers 16..18.
const YV_HAIR_PIVOTS=[[177,169],[299,170],[228,53]];
function layeredHairAngles(hair,bangs){
 const clamp=(v,limit)=>Math.max(-limit,Math.min(limit,Number.isFinite(v)?v:0));
 return [clamp((Number(hair?.[0])||0)*2.2/8,2.2),clamp((Number(hair?.[1])||0)*2.2/8,2.2),clamp((Number(bangs?.[1])||0)*4.1/2.1,4.1)];
}
function drawHairLayer(ctx,img,index,degrees){
 const w=YV_BODY_WIDTH,h=YV_BODY_HEIGHT,[x,y]=YV_HAIR_PIVOTS[index];
 const cell=16+index;
 ctx.save();ctx.translate(x,y);ctx.rotate(degrees*Math.PI/180);ctx.translate(-x,-y);
 ctx.drawImage(img,cell%2*w,Math.floor(cell/2)*h,w,h,0,0,w,h);ctx.restore();
}
// The third column holds four aligned accessory layers. The first two
// columns remain identical in layout to the original hair atlas.
// A transparent extra column identifies the cord atlas without changing cell coordinates.
function hasJoints(img){return img?.naturalWidth===2048&&img?.naturalHeight===7680;}
function hasLegs(img){return (img?.naturalWidth===1540&&img?.naturalHeight===7680)||hasJoints(img);}
function hasArms(img){return (img?.naturalWidth===1539&&img?.naturalHeight===7680)||hasLegs(img);}
function hasCheekHair(img){return (img?.naturalWidth===1538&&img?.naturalHeight===7680)||hasArms(img);}
function hasCords(img){return (img?.naturalWidth===1537&&img?.naturalHeight===7680)||hasCheekHair(img);}
function hasAccessories(img){return (img?.naturalWidth===1536&&img?.naturalHeight===7680)||hasCords(img);}
const YV_CORD_PIVOTS=[[170,441],[317,439]];
const YV_ACCESSORY_PIVOTS=[[162,148],[309,137],[145,531],[337,531]];
function accessoryAngles(seconds,mood,level=0,pet=0,moving=true){
 if(!moving||!Number.isFinite(seconds))return [0,0,0,0];
 const gain=({sleeping:.22,sad:.5,thinking:.7,happy:1.2,surprised:1.15,affectionate:1.15})[mood]??1;
 const l=Math.max(0,Math.min(1,Number(level)||0)),p=Math.max(0,Math.min(1,Number(pet)||0));
 const t=seconds;
 const head=3.45*gain+.92*l+.92*p,waist=4.83*gain+1.38*l+1.265*p;
 // Phase offsets approximate the delayed sway of suspended ornaments.
 return [
  Math.sin(t*2.35-.65)*head,
  Math.sin(t*2.35-1.5)*head,
  Math.sin(t*1.8-1.1)*waist,
  Math.sin(t*1.8-2.05)*waist
 ].map((n,i)=>Math.max(-YV_ACCESSORY_LIMITS[i],Math.min(YV_ACCESSORY_LIMITS[i],n)));
}
function drawAccessoryLayer(ctx,img,index,degrees){
 const cord=hasCords(img)&&index>=2;
 const w=YV_BODY_WIDTH,h=YV_BODY_HEIGHT,[x,y]=cord?YV_CORD_PIVOTS[index-2]:YV_ACCESSORY_PIVOTS[index];
 // Longer pendulums travel farther at the same angle. Limit their swing
 // and preserve the previous response curve for the original shorter layers.
 const limit=cord?6.2:YV_ACCESSORY_LIMITS[index],angle=Math.max(-limit,Math.min(limit,(Number.isFinite(degrees)?degrees:0)*(cord?.78:1)));
 ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);ctx.translate(-x,-y);
 ctx.drawImage(img,1024,index*h,w,h,0,0,w,h);ctx.restore();
}
// Localized deformation of the lower hanging sleeves, preserving the hands and center.
function sleeveSway(seconds,mood,level=0,pet=0,moving=true){
 if(!moving||!Number.isFinite(seconds))return [0,0];
 const gain=({sleeping:.23,sad:.5,thinking:.65,happy:1.2,surprised:1.15,affectionate:1.15})[mood]??1;
 const l=Math.max(0,Math.min(1,Number(level)||0)),p=Math.max(0,Math.min(1,Number(pet)||0));
 const amp=8.05*gain+2.3*l+1.725*p;
 return [Math.sin(seconds*1.65-.7)*amp,Math.sin(seconds*1.65-1.6)*amp].map(n=>Math.max(-14,Math.min(14,n)));
}
function sleeveBands(sleeves){
 const shifts=[0,1].map(i=>Math.max(-14,Math.min(14,Number.isFinite(sleeves?.[i])?sleeves[i]:0)));
 if(shifts.every(n=>Math.abs(n)<.02))return [];
 const bands=[];
 for(let y=420;y<560;y+=10){
  const h=10,t=(y+h/2-420)/140,k=Math.pow(Math.sin(Math.PI*t/2),1.5);
  const left=Math.round(156-32*t),right=Math.round(323+42*t);
  bands.push({y,h,src:[0,82,left,right,400,512],dst:[0,82+shifts[0]*k,left,right,400+shifts[1]*k,512]});
 }
 return bands;
}
// The obi knot and bells (above y=284) stay fixed. Warp only the
// central hanging ribbon region, with stationary borders and a tapered seam.
function ribbonSway(seconds,mood,level=0,pet=0,moving=true){
 if(!moving||!Number.isFinite(seconds))return [0,0];
 const gain=({sleeping:.22,sad:.5,thinking:.65,happy:1.2,surprised:1.15,affectionate:1.15})[mood]??1;
 const l=Math.max(0,Math.min(1,Number(level)||0)),p=Math.max(0,Math.min(1,Number(pet)||0));
 const amp=5.5*gain+1.2*l+1.1*p;
 return [Math.sin(seconds*2-.8)*amp,Math.sin(seconds*2-1.45)*amp].map(n=>Math.max(-9,Math.min(9,n)));
}
function ribbonBands(ribbons){
 const s=[0,1].map(i=>Math.max(-9,Math.min(9,Number.isFinite(ribbons?.[i])?ribbons[i]:0)));
 if(s.every(n=>Math.abs(n)<.02))return [];
 const out=[];
 for(let y=284;y<372;y+=8){
  const h=Math.min(8,372-y),t=(y+h/2-284)/88;
  const k=Math.pow(Math.sin(Math.PI*t),1.3);
  // The right ribbon flares out toward its tip. Keep the surrounding
  // kimono and the edges of the region fixed.
  const a=218-6*t,b=244+3*t,c=275+12*t,d=302+8*t;
  out.push({y,h,src:[0,a,b,c,d,512],dst:[0,a,b+s[0]*k,c+s[1]*k,d,512]});
 }
 return out;
}
function drawClothBody(ctx,img,sleeves,ribbons){
 const w=YV_BODY_WIDTH,h=YV_BODY_HEIGHT;
 const bands=hasCords(img)?[...ribbonBands(ribbons),...(hasArms(img)?[]:sleeveBands(sleeves))]:[];
 let y=0;
 for(const b of bands){
  if(b.y>y)ctx.drawImage(img,0,y,w,b.y-y,0,y,w,b.y-y);
  for(let i=0;i<b.src.length-1;i++){
   ctx.drawImage(img,b.src[i],b.y,b.src[i+1]-b.src[i],b.h,b.dst[i],b.y,b.dst[i+1]-b.dst[i],b.h);
  }
  y=b.y+b.h;
 }
 if(y<h)ctx.drawImage(img,0,y,w,h-y,0,y,w,h-y);
}
// Two cheek locks, separated from the body and face overlays. Their
// small angular range protects the reconstructed area beneath each lock.
const YV_CHEEK_PIVOTS=[[177,122],[291,117]];
function cheekHairAngles(seconds,mood,level=0,pet=0,moving=true){
 if(!moving||!Number.isFinite(seconds))return [0,0];
 const gain=({sleeping:.22,sad:.5,thinking:.65,happy:1.15,surprised:1.1,affectionate:1.15})[mood]??1;
 const l=Math.max(0,Math.min(1,Number(level)||0)),p=Math.max(0,Math.min(1,Number(pet)||0));
 const amp=1.8*gain+.45*l+.5*p;
 return [Math.sin(seconds*2.2-.7)*amp,Math.sin(seconds*2.2-1.5)*amp].map(n=>Math.max(-3,Math.min(3,n)));
}
function drawCheekHair(ctx,img,index,degrees){
 const w=YV_BODY_WIDTH,h=YV_BODY_HEIGHT,[x,y]=YV_CHEEK_PIVOTS[index];
 const angle=Math.max(-3,Math.min(3,Number.isFinite(degrees)?degrees:0));
 ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);ctx.translate(-x,-y);
 ctx.drawImage(img,1024,(4+index)*h,w,h,0,0,w,h);ctx.restore();
}
// Shoulders in the original 512x768 atlas coordinate system.
// First prototype: each arm, hand and sleeve is a single cut-out.
// Only outward rotations are allowed, avoiding overlap with the chest.
const YV_ARM_PIVOTS=[[181,195],[291,195]];
function armTarget(seconds,mood,age,level=0,pet=0){
 const t=Number.isFinite(seconds)?seconds:0,a=Math.max(0,Number.isFinite(age)?age:0);
 const l=Math.max(0,Math.min(1,Number(level)||0)),p=Math.max(0,Math.min(1,Number(pet)||0));
 const pulse=(start,duration)=>{const u=(a-start)/duration;return u>0&&u<1?Math.sin(Math.PI*u)**2:0;};
 let left=.5+.4*Math.sin(t*1.4)+.3*l,right=.5+.4*Math.sin(t*1.4-.8)+.3*l;
 switch(mood){
 case "happy":left+=2.2+2*pulse(0,.7);right+=2.5+2*pulse(.13,.7);break;
 case "surprised":left+=3.7*pulse(0,.55);right+=5.6*pulse(0,.55);break;
 case "affectionate":right+=5.9*pulse(0,.65)+5.9*pulse(.65,.65);left+=.5;break;
 case "thinking":left+=1.5;break;
 case "angry":left+=.7+.5*Math.sin(t*5);right+=.7+.5*Math.sin(t*5+.9);break;
 case "shy":left*=.3;right*=.3;break;
 case "sad":left*=.2;right*=.2;break;
 case "sleeping":left*=.12;right*=.12;break;
 }
 return [Math.max(0,Math.min(5,left*(1-p))),-Math.max(0,Math.min(7,right*(1-p)))];
}
function armStep(state,now,mood,level=0,pet=0,enabled=true){
 if(!enabled||!Number.isFinite(now))return {mood:null,started:0,last:0,pose:[0,0]};
 const valid=!!state&&state.mood!==null&&Number.isFinite(state.last)&&now>=state.last&&now-state.last<1000;
 const started=valid&&state.mood===mood?state.started:now;
 const target=armTarget(now/1000,mood,(now-started)/1000,level,pet);
 const prev=valid?state.pose:[0,0],dt=valid?Math.min(100,now-state.last):33,a=1-Math.exp(-dt/95);
 return {mood,started,last:now,pose:target.map((v,i)=>prev[i]+(v-prev[i])*a)};
}
// Joint pose: left/right elbow, left/right wrist, left/right knee.
const YV_ELBOW_SEAM=305,YV_WRIST_PIVOTS=[[110,393],[361,393]];
const yvJointClamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(n)?n:0));
function jointTarget(seconds,mood,age,level=0,pet=0){
 const t=Number.isFinite(seconds)?seconds:0,a=Math.max(0,Number.isFinite(age)?age:0),l=yvJointClamp(level,0,1),p=yvJointClamp(pet,0,1);
 const pulse=(start,duration)=>{const u=(a-start)/duration;return u>0&&u<1?Math.sin(Math.PI*u)**2:0;};
 let e=[.35+.3*Math.sin(t*1.7),.35+.3*Math.sin(t*1.7-.7)],w=[.6*Math.sin(t*2),.6*Math.sin(t*2-.8)],k=[0,0];
 switch(mood){
 case "happy":e[0]+=1.6+1.1*pulse(0,.64);e[1]+=1.6+1.1*pulse(.12,.64);w[0]+=2*pulse(0,.64);w[1]-=2*pulse(.12,.64);k=[.8*pulse(0,.64),.8*pulse(.64,.58)];break;
 case "surprised":e=e.map(n=>n+2.4*pulse(0,.52));w=[2.5*pulse(0,.52),-2.5*pulse(0,.52)];k=[.8*pulse(0,.52),.8*pulse(0,.52)];break;
 case "affectionate":e[1]+=1.5*pulse(0,1.3);w[1]+=4*Math.sin(a*2*Math.PI/.65)*Math.max(pulse(0,.65),pulse(.65,.65));break;
 case "thinking":e[0]+=1.1;w[0]+=.9;break;
 case "angry":e=e.map(n=>n+.5);k=[.9*pulse(0,.4)+.7*pulse(.8,.4),.9*pulse(.4,.4)];break;
 case "shy":case "sad":e=e.map(n=>n*.3);w=w.map(n=>n*.25);break;
 case "sleeping":e=[0,0];w=[0,0];break;
 }
 if(mood!=="sleeping"){e=e.map(n=>n+.2*l);w=w.map(n=>n*(1+.1*l));}
 return [yvJointClamp(e[0]*(1-p),0,3),-yvJointClamp(e[1]*(1-p),0,3),yvJointClamp(w[0]*(1-p),-4,4),yvJointClamp(w[1]*(1-p),-4,4),yvJointClamp(k[0]*(1-p),0,.9),-yvJointClamp(k[1]*(1-p),0,.9)];
}
function jointStep(state,now,mood,level=0,pet=0,enabled=true,armOn=true,legOn=true){
 if(!enabled||!Number.isFinite(now))return {mood:null,started:0,last:0,pose:[0,0,0,0,0,0]};
 const valid=!!state&&state.mood!==null&&Number.isFinite(state.last)&&now>=state.last&&now-state.last<1000;
 const started=valid&&state.mood===mood?state.started:now,dt=valid?Math.min(100,now-state.last):33,a=1-Math.exp(-dt/90);
 const target=jointTarget(now/1000,mood,(now-started)/1000,level,pet),prev=valid?state.pose:[0,0,0,0,0,0];
 const pose=target.map((v,i)=>((i<4&&!armOn)||(i>=4&&!legOn))?0:prev[i]+(v-prev[i])*a);
 return {mood,started,last:now,pose};
}
function elbowMatrix(index,degrees){
 const angle=index===0?yvJointClamp(degrees,0,3):yvJointClamp(degrees,-3,0);
 const k=-Math.tan(angle*Math.PI/180);
 return [1,0,k,1,-k*YV_ELBOW_SEAM,0];
}
function drawSleeveCell(ctx,img,col,row,index,sleeves){
 const w=YV_BODY_WIDTH,h=YV_BODY_HEIGHT;
 const shifts=[0,0];shifts[index]=(Number(sleeves?.[index])||0)*.35;
 const bands=sleeveBands(shifts);
 if(!bands.length)ctx.drawImage(img,col,row,w,h,0,0,w,h);
 else{
  ctx.drawImage(img,col,row,w,420,0,0,w,420);
  for(const b of bands){
   const ids=index===0?[0,1,2,5]:[0,3,4,5];
   for(let j=0;j<ids.length-1;j++){
    const a=ids[j],z=ids[j+1];
    ctx.drawImage(img,col+b.src[a],row+b.y,b.src[z]-b.src[a],b.h,b.dst[a],b.y,b.dst[z]-b.dst[a],b.h);
   }
  }
  ctx.drawImage(img,col,row+560,w,h-560,0,560,w,h-560);
 }
}
function drawArmLayer(ctx,img,index,degrees,sleeves,joints=[]){
 const w=YV_BODY_WIDTH,h=YV_BODY_HEIGHT,[x,y]=YV_ARM_PIVOTS[index],row=(6+index)*h;
 const angle=index===0?Math.max(0,Math.min(5,Number(degrees)||0)):Math.max(-7,Math.min(0,Number(degrees)||0));
 const elbow=index===0?yvJointClamp(joints[index],0,3):yvJointClamp(joints[index],-3,0);
 const wrist=yvJointClamp(joints[2+index],-4,4);
 ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);ctx.translate(-x,-y);
 // Exact old art at rest, and unchanged legacy render path.
 if(!hasJoints(img)||(Math.abs(elbow)<.025&&Math.abs(wrist)<.025))drawSleeveCell(ctx,img,1024,row,index,sleeves);
 else{
  ctx.drawImage(img,1536,index*h,w,h,0,0,w,h);
  ctx.save();ctx.transform(...elbowMatrix(index,elbow));
  drawSleeveCell(ctx,img,1536,(2+index)*h,index,sleeves);
  const [wx,wy]=YV_WRIST_PIVOTS[index];
  ctx.save();ctx.translate(wx,wy);ctx.rotate(wrist*Math.PI/180);ctx.translate(-wx,-wy);
  ctx.drawImage(img,1536,(4+index)*h,w,h,0,0,w,h);ctx.restore();
  ctx.restore();
 }
 ctx.restore();
}
// The two knee-down layers meet the fixed upper leg at y=526.
// Shear about that seam rather than rotate: no diagonal cut or gap at the knee.
const YV_LEG_SEAM=526,YV_LEG_MAX=2.4;
function legTarget(seconds,mood,age,level=0,pet=0){
 const t=Number.isFinite(seconds)?seconds:0,a=Math.max(0,Number.isFinite(age)?age:0);
 const p=Math.max(0,Math.min(1,Number(pet)||0)),l=Math.max(0,Math.min(1,Number(level)||0));
 const pulse=(start,duration)=>{const u=(a-start)/duration;return u>0&&u<1?Math.sin(Math.PI*u)**2:0;};
 let left=.1+.1*Math.sin(t*1.2),right=.1+.1*Math.sin(t*1.2+.9);
 switch(mood){
 case "happy":left+=2.1*pulse(0,.64);right+=2.1*pulse(.64,.58);break;
 case "surprised":left+=1.4*pulse(0,.52);right+=2.2*pulse(0,.52);break;
 case "angry":left+=2.2*pulse(0,.4)+1.7*pulse(.8,.4);right+=2.2*pulse(.4,.4);break;
 case "affectionate":right+=1.2*pulse(0,.65);break;
 case "thinking":left+=.4;break;
 case "shy":case "sad":left*=.2;right*=.2;break;
 case "sleeping":left=right=0;break;
 }
 if(mood!=="sleeping"){left+=.08*l;right+=.08*l;}
 return [Math.max(0,Math.min(YV_LEG_MAX,left*(1-p))),-Math.max(0,Math.min(YV_LEG_MAX,right*(1-p)))];
}
function legStep(state,now,mood,level=0,pet=0,enabled=true){
 if(!enabled||!Number.isFinite(now))return {mood:null,started:0,last:0,pose:[0,0]};
 const valid=!!state&&state.mood!==null&&Number.isFinite(state.last)&&now>=state.last&&now-state.last<1000;
 const started=valid&&state.mood===mood?state.started:now;
 const target=legTarget(now/1000,mood,(now-started)/1000,level,pet);
 const prev=valid?state.pose:[0,0],dt=valid?Math.min(100,now-state.last):33,a=1-Math.exp(-dt/75);
 return {mood,started,last:now,pose:target.map((v,i)=>prev[i]+(v-prev[i])*a)};
}
function legMatrix(index,degrees){
 const n=Number.isFinite(degrees)?degrees:0;
 const angle=index===0?Math.max(0,Math.min(YV_LEG_MAX,n)):Math.max(-YV_LEG_MAX,Math.min(0,n));
 const k=-Math.tan(angle*Math.PI/180),sy=1-Math.abs(angle)/YV_LEG_MAX*.014;
 return [1,0,k,sy,-k*YV_LEG_SEAM,YV_LEG_SEAM*(1-sy)];
}
function kneeMatrix(index,degrees,knee){
 const angle=index===0?yvJointClamp(degrees,0,2.4):yvJointClamp(degrees,-2.4,0);
 const extra=index===0?yvJointClamp(knee,0,.9):yvJointClamp(knee,-.9,0);
 const k=-Math.tan((angle+extra)*Math.PI/180),sy=1-Math.abs(angle)/2.4*.014-Math.abs(extra)/.9*.008;
 return [1,0,k,sy,-k*YV_LEG_SEAM,YV_LEG_SEAM*(1-sy)];
}
function drawLegLayer(ctx,img,index,degrees,knee=0){
 const w=YV_BODY_WIDTH,h=YV_BODY_HEIGHT;
 ctx.save();ctx.transform(...(hasJoints(img)?kneeMatrix(index,degrees,knee):legMatrix(index,degrees)));
 ctx.drawImage(img,1024,(8+index)*h,w,h,0,0,w,h);
 ctx.restore();
}
function drawBody(ctx,img,angles,face=-1,emotion=-1,hair=[0,0],bangs=[0,0,0],accessories=[0,0,0,0],sleeves=[0,0],ribbons=[0,0],cheekHair=[0,0],arms=[0,0],legs=[0,0],joints=[0,0,0,0,0,0]){
 const w=YV_BODY_WIDTH,h=YV_BODY_HEIGHT;
 ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(7,11);ctx.scale(.972,.972);
 for(let i=1;i<=3;i++){
  const [x,y]=YV_BODY_PIVOTS[i-1];ctx.save();ctx.translate(x,y);ctx.rotate(angles[i-1]*Math.PI/180);ctx.translate(-x,-y);
  ctx.drawImage(img,i%2*w,Math.floor(i/2)*h,w,h,0,0,w,h);ctx.restore();
 }
 const layered=img.naturalHeight===7680;
 const ha=layered?layeredHairAngles(hair,bangs):null;
 if(layered){if(hasLegs(img))for(let i=0;i<2;i++)drawLegLayer(ctx,img,i,legs[i],joints[4+i]);drawClothBody(ctx,img,sleeves,ribbons);if(hasArms(img))for(let i=0;i<2;i++)drawArmLayer(ctx,img,i,arms[i],sleeves,joints);drawHairLayer(ctx,img,0,ha[0]);drawHairLayer(ctx,img,1,ha[1]);}
 else drawHairBody(ctx,img,hair,bangs);
 if([3072,6144,7680].includes(img.naturalHeight)&&[4,5,6].includes(face))ctx.drawImage(img,face%2*w,Math.floor(face/2)*h,w,h,0,0,w,h);
 if([6144,7680].includes(img.naturalHeight)&&Number.isInteger(emotion)&&emotion>=8&&emotion<=15&&face!==5&&face!==6)ctx.drawImage(img,emotion%2*w,Math.floor(emotion/2)*h,w,h,0,0,w,h);
 if(layered)drawHairLayer(ctx,img,2,ha[2]);
 if(hasCheekHair(img))for(let i=0;i<2;i++)drawCheekHair(ctx,img,i,cheekHair[i]);
 if(hasAccessories(img))for(let i=0;i<4;i++)drawAccessoryLayer(ctx,img,i,accessories[i]);
 ctx.restore();
}
if(typeof module!=="undefined")module.exports={bodyAngles,drawBody,bodyFaceFrame,bodyEmotionFrame,earReaction,petStroke,petMotion,petEyes,hairSway,hairBands,bangSway,bangBands,layeredHairAngles,hasAccessories,hasCords,accessoryAngles,sleeveSway,sleeveBands,ribbonSway,ribbonBands,hasCheekHair,cheekHairAngles,hasArms,armTarget,armStep,hasLegs,legTarget,legStep,legMatrix,hasJoints,jointTarget,jointStep,elbowMatrix,kneeMatrix,YV_PET_DURATION};
