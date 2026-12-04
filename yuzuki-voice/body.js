"use strict";
const YV_BODY_WIDTH=512,YV_BODY_HEIGHT=768;
const YV_BODY_PIVOTS=[[357,415],[172,82],[265,53]];
function bodyAngles(seconds,mood,level=0,moving=true,reaction=0){
 if(!moving)return [0,0,0];
 const gain=({happy:1.25,affectionate:1.15,surprised:1.25,angry:.8,sad:.45,sleeping:.25,thinking:.65,shy:.75})[mood]??1;
 const l=Math.max(0,Math.min(1,Number(level)||0));
 const t=Number.isFinite(seconds)?seconds:0;
 const r=Math.max(-1,Math.min(1,Number(reaction)||0));
 return [Math.sin(t*1.8)*2.1*gain,Math.sin(t*2.3)*1.45*gain+Math.sin(t*10)*l*.65+r*1.3,Math.sin(t*2.3+.9)*1.45*gain+Math.sin(t*10+.5)*l*.65+r*.9].map(n=>Math.max(-3,Math.min(3,n)));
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
function drawBody(ctx,img,angles,face=-1,emotion=-1){
 const w=YV_BODY_WIDTH,h=YV_BODY_HEIGHT;
 ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(7,11);ctx.scale(.972,.972);
 for(let i=1;i<=3;i++){
  const [x,y]=YV_BODY_PIVOTS[i-1];ctx.save();ctx.translate(x,y);ctx.rotate(angles[i-1]*Math.PI/180);ctx.translate(-x,-y);
  ctx.drawImage(img,i%2*w,Math.floor(i/2)*h,w,h,0,0,w,h);ctx.restore();
 }
 ctx.drawImage(img,0,0,w,h,0,0,w,h);
 if([3072,6144].includes(img.naturalHeight)&&[4,5,6].includes(face))ctx.drawImage(img,face%2*w,Math.floor(face/2)*h,w,h,0,0,w,h);
 if(img.naturalHeight===6144&&Number.isInteger(emotion)&&emotion>=8&&emotion<=15&&face!==5&&face!==6)ctx.drawImage(img,emotion%2*w,Math.floor(emotion/2)*h,w,h,0,0,w,h);
 ctx.restore();
}
if(typeof module!=="undefined")module.exports={bodyAngles,drawBody,bodyFaceFrame,bodyEmotionFrame,earReaction};
