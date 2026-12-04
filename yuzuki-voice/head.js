"use strict";
// Coordinates are those of the rendered 512x768 canvas, including
// drawBody's 7px/11px translation and .972 scale.
const YV_HEAD_RECT={x:72,y:0,w:288,h:258};
const YV_HEAD_PIVOT=[239,174];
// Measured iris centers in the rendered canvas, not the unscaled atlas.
const YV_GAZE_EYES=[[213.5,134.5,8.5,8],[260.5,128.5,8.5,8]];
const yvClamp=(v,min,max)=>Math.max(min,Math.min(max,Number.isFinite(v)?v:0));
function yvSmoothStep(t){t=yvClamp(t,0,1);return t*t*(3-2*t);}
function headTarget(seconds,mood,level=0,pet=0,lookX=0){
 const t=Number.isFinite(seconds)?seconds:0,l=yvClamp(level,0,1),p=yvClamp(pet,0,1);
 const angles={neutral:0,thinking:4.8,shy:-3.4,happy:2.3,surprised:-2.2,sad:1.2,angry:-1.5,affectionate:-3.2,sleeping:3.4};
 const base=angles[mood]??0;
 const quiet=mood==="sleeping"?.24:1;
 const tilt=(base+Math.sin(t*1.45)*.75*quiet+yvClamp(lookX,-1,1)*.65*quiet)*(1-p)-3.2*p;
 const nod=(Math.sin(t*2.1)*.65*quiet+l*.9*Math.sin(t*5.1))*(1-p)+p*1.1+(mood==="sleeping"?1.5:0);
 return [yvClamp(tilt,-5.5,5.5),yvClamp(nod,-2.5,2.5)];
}
function gazeTarget(pointer,rect){
 if(!pointer||!rect||!Number.isFinite(pointer.x)||!Number.isFinite(pointer.y)||!(rect.width>0&&rect.height>0))return [0,0];
 const x=rect.left+rect.width*236/512,y=rect.top+rect.height*137/768;
 return [yvClamp((pointer.x-x)/Math.max(90,rect.width*.85),-1,1),yvClamp((pointer.y-y)/Math.max(100,rect.height*.55),-1,1)];
}
function gazeAllowed(face,emotion,mood,pet){
 // Expression overlays have different iris silhouettes; keep their original art.
 return face!==5&&face!==6&&emotion===-1&&mood==="neutral"&&pet<.08;
}
function smoothHeadRig(previous,target,elapsed,headOn=true,gazeOn=true){
 const dt=yvClamp(elapsed,0,100),a=1-Math.exp(-dt/180),b=1-Math.exp(-dt/100);
 return [0,1,2,3].map(i=>{
  if(i<2?!headOn:!gazeOn)return 0;
  const max=[5.5,2.5,1,1][i],p=yvClamp(previous?.[i],-max,max),q=yvClamp(target?.[i],-max,max);
  const n=p+(q-p)*(i<2?a:b);
  return Math.abs(n)<.005?0:n;
 });
}
function headSource(x,y,tilt,nod){
 // Inverse map. The face, ears and ornaments move together rigidly;
 // the lower neck/long hair blend smoothly to the stationary body.
 const weight=yvSmoothStep((y-245)/-75)*yvSmoothStep((x-72)/52)*yvSmoothStep((360-x)/32);
 const a=-tilt*Math.PI/180*weight,c=Math.cos(a),s=Math.sin(a);
 const dx=x-YV_HEAD_PIVOT[0],dy=y-YV_HEAD_PIVOT[1]-nod*weight;
 return [YV_HEAD_PIVOT[0]+dx*c-dy*s,YV_HEAD_PIVOT[1]+dx*s+dy*c];
}
function sampleRGBA(src,w,h,x,y,out,idx){
 if(x<0||y<0||x>w-1||y>h-1){out[idx]=out[idx+1]=out[idx+2]=out[idx+3]=0;return;}
 const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1);
 const fx=x-x0,fy=y-y0;
 const i0=4*(y0*w+x0),i1=4*(y0*w+x1),i2=4*(y1*w+x0),i3=4*(y1*w+x1);
 const w0=(1-fx)*(1-fy),w1=fx*(1-fy),w2=(1-fx)*fy,w3=fx*fy;
 const a0=src[i0+3]*w0,a1=src[i1+3]*w1,a2=src[i2+3]*w2,a3=src[i3+3]*w3,alpha=a0+a1+a2+a3;
 out[idx+3]=alpha;
 if(alpha<.01){out[idx]=out[idx+1]=out[idx+2]=0;return;}
 for(let c=0;c<3;c++)out[idx+c]=(src[i0+c]*a0+src[i1+c]*a1+src[i2+c]*a2+src[i3+c]*a3)/alpha;
}
function warpGaze(src,w,h,gx,gy,emotion=-1){
 const xmove=yvClamp(gx,-1,1),ymove=yvClamp(gy,-1,1);
 if((!xmove&&!ymove)||emotion!==-1)return src;
 const out=new Uint8ClampedArray(src),sample=new Uint8ClampedArray(4);
 // Use a constant translation of the iris texture, not a variable
 // displacement field. Keep the lid and outer iris contour unchanged.
 for(const [cx,cy,rx,ry] of YV_GAZE_EYES){
  for(let y=Math.ceil(cy-ry);y<=Math.floor(cy+ry);y++)for(let x=Math.ceil(cx-rx);x<=Math.floor(cx+rx);x++){
   const d=Math.hypot((x-cx)/rx,(y-cy)/ry);if(d>=1)continue;
   const k=yvSmoothStep((1-d)/.4),lx=x-YV_HEAD_RECT.x,ly=y-YV_HEAD_RECT.y,idx=4*(ly*w+lx);
   // The central area uses a rigid translation; only the opacity is
   // feathered at the margin to preserve the silhouette.
   sampleRGBA(src,w,h,lx-xmove*1.35,ly-ymove*.55,sample,0);
   for(let c=0;c<4;c++)out[idx+c]=src[idx+c]*(1-k)+sample[c]*k;
  }
 }
 return out;
}
function warpHeadPixels(src,w,h,tilt,nod){
 tilt=yvClamp(tilt,-5.5,5.5);nod=yvClamp(nod,-2.5,2.5);
 if(!tilt&&!nod)return src;
 const out=new Uint8ClampedArray(src);
 for(let y=0;y<Math.min(h,245);y++){
  const wy=yvSmoothStep((245-y)/75);
  if(!wy)continue;
  for(let x=0;x<w;x++){
   const ax=x+YV_HEAD_RECT.x,wx=yvSmoothStep((ax-72)/52)*yvSmoothStep((360-ax)/32);
   if(!wx)continue;
   const weight=wy*wx,a=-tilt*Math.PI/180*weight,c=Math.cos(a),s=Math.sin(a);
   const dx=ax-YV_HEAD_PIVOT[0],dy=y-YV_HEAD_PIVOT[1]-nod*weight;
   const sx=YV_HEAD_PIVOT[0]+dx*c-dy*s-YV_HEAD_RECT.x,sy=YV_HEAD_PIVOT[1]+dx*s+dy*c;
   sampleRGBA(src,w,h,sx,sy,out,4*(y*w+x));
  }
 }
 return out;
}
function applyHeadRig(ctx,pose,emotion=-1){
 const [tilt,nod,gx,gy]=pose;
 if(!tilt&&!nod&&!gx&&!gy)return;
 const {x,y,w,h}=YV_HEAD_RECT,im=ctx.getImageData(x,y,w,h);
 const gaze=warpGaze(im.data,w,h,gx,gy,emotion);
 const result=warpHeadPixels(gaze,w,h,tilt,nod);
 if(result!==im.data)im.data.set(result);
 ctx.putImageData(im,x,y);
}
if(typeof module!=="undefined")module.exports={YV_HEAD_RECT,headTarget,gazeTarget,gazeAllowed,smoothHeadRig,headSource,warpGaze,warpHeadPixels,applyHeadRig};
