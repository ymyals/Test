"use strict";
const YV_BODY_WIDTH=512,YV_BODY_HEIGHT=768;
const YV_BODY_PIVOTS=[[357,415],[172,82],[265,53]];
function bodyAngles(seconds,mood,level=0,moving=true,reaction=0,pet=0){
 if(!moving)return [0,0,0];
 const gain=({happy:1.25,affectionate:1.15,surprised:1.25,angry:.8,sad:.45,sleeping:.25,thinking:.65,shy:.75})[mood]??1;
 const l=Math.max(0,Math.min(1,Number(level)||0));
 const t=Number.isFinite(seconds)?seconds:0;
 const r=Math.max(-1,Math.min(1,Number(reaction)||0));
 const p=Math.max(0,Math.min(1,Number(pet)||0));
 const ordinary=[Math.sin(t*1.8)*2.1*gain,Math.sin(t*2.3)*1.45*gain+Math.sin(t*10)*l*.65+r*1.3,Math.sin(t*2.3+.9)*1.45*gain+Math.sin(t*10+.5)*l*.65+r*.9];
 // Blend toward a gentle outward ear tilt and a faster tail wag.
 const pleased=[Math.sin(t*5.5)*3,-2.1+Math.sin(t*5)*.45,2.1+Math.sin(t*5+.9)*.45];
 return ordinary.map((n,i)=>Math.max(-3,Math.min(3,n*(1-p)+pleased[i]*p)));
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
function drawHairBody(ctx,img,hair){
 const w=YV_BODY_WIDTH,h=YV_BODY_HEIGHT,bands=hairBands(hair);
 if(!bands.length){ctx.drawImage(img,0,0,w,h,0,0,w,h);return;}
 ctx.drawImage(img,0,0,w,180,0,0,w,180);
 for(const b of bands){
  // Outside the selected hair regions the source/destination are identical.
  // Empty margins absorb the shift; never composite a second copy of the hair.
  ctx.drawImage(img,0,b.y,b.x1,b.h,b.dx1,b.y,b.x1-b.dx1,b.h);
  ctx.drawImage(img,b.x1,b.y,b.x2-b.x1,b.h,b.x1,b.y,b.x2-b.x1,b.h);
  ctx.drawImage(img,b.x2,b.y,w-b.x2,b.h,b.x2,b.y,w-b.x2+b.dx2,b.h);
 }
 ctx.drawImage(img,0,350,w,h-350,0,350,w,h-350);
}
function drawBody(ctx,img,angles,face=-1,emotion=-1,hair=[0,0]){
 const w=YV_BODY_WIDTH,h=YV_BODY_HEIGHT;
 ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(7,11);ctx.scale(.972,.972);
 for(let i=1;i<=3;i++){
  const [x,y]=YV_BODY_PIVOTS[i-1];ctx.save();ctx.translate(x,y);ctx.rotate(angles[i-1]*Math.PI/180);ctx.translate(-x,-y);
  ctx.drawImage(img,i%2*w,Math.floor(i/2)*h,w,h,0,0,w,h);ctx.restore();
 }
 drawHairBody(ctx,img,hair);
 if([3072,6144].includes(img.naturalHeight)&&[4,5,6].includes(face))ctx.drawImage(img,face%2*w,Math.floor(face/2)*h,w,h,0,0,w,h);
 if(img.naturalHeight===6144&&Number.isInteger(emotion)&&emotion>=8&&emotion<=15&&face!==5&&face!==6)ctx.drawImage(img,emotion%2*w,Math.floor(emotion/2)*h,w,h,0,0,w,h);
 ctx.restore();
}
if(typeof module!=="undefined")module.exports={bodyAngles,drawBody,bodyFaceFrame,bodyEmotionFrame,earReaction,petStroke,petMotion,petEyes,hairSway,hairBands,YV_PET_DURATION};
