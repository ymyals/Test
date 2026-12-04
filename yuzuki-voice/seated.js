"use strict";
// Opt-in seated prototype; legacy atlas stays separate.
const YV_SEATED_IDS=["ear_R_visible","ear_L_visible","hair_ahoge","tail_visible","pendant_R","pendant_L","lower_leg_R","lower_leg_L","body_remainder","eye_R_patch","eye_L_patch","mouth_patch"];
const YV_SEATED_MAX=4000000;
function seatedValidate(pack){
 if(!pack||pack.kind!=="yuzuki-seated"||pack.schemaVersion!==1||pack.width!==1024||pack.height!==1536||!Array.isArray(pack.layers)||pack.layers.length!==YV_SEATED_IDS.length)throw Error("座りモデルの形式が違います");
 let bytes=0;
 for(let i=0;i<pack.layers.length;i++){
  const l=pack.layers[i];
  if(!l||l.id!==YV_SEATED_IDS[i]||![l.x,l.y,l.w,l.h].every(Number.isInteger)||l.x<0||l.y<0||l.w<1||l.h<1||l.x+l.w>1024||l.y+l.h>1536||!Array.isArray(l.pivot)||l.pivot.length!==2||!l.pivot.every(Number.isFinite)||l.pivot[0]<0||l.pivot[0]>1024||l.pivot[1]<0||l.pivot[1]>1536||typeof l.png!=="string"||!l.png.startsWith("data:image/png;base64,"))throw Error("座りモデルのレイヤーが不正です: "+i);
  bytes+=l.png.length;if(bytes>YV_SEATED_MAX)throw Error("座りモデルが大きすぎます");
 }
 return pack;
}
async function seatedLoad(pack){
 seatedValidate(pack);
 const layers=await Promise.all(pack.layers.map(l=>new Promise((resolve,reject)=>{
  const img=new Image();img.onload=()=>img.naturalWidth===l.w&&img.naturalHeight===l.h?resolve({...l,img}):reject(Error("画像サイズ不一致: "+l.id));img.onerror=()=>reject(Error("画像を読み込めません: "+l.id));img.src=l.png;
 })));
 return {layers};
}
function seatedActive(cfg,model){return !!(cfg.fullBody&&cfg.seatedMode&&model);}
const yvSeatClamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(v)?v:0));
function seatedMesh(w,h,cy,amount,n=4){
 const a=yvSeatClamp(amount,-.68,.18),center=yvSeatClamp(cy,0,h);
 const points=[];
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  const x=w*i/n,y=h*j/n,weight=i===0||i===n||j===0||j===n?0:Math.sin(Math.PI*i/n)*Math.sin(Math.PI*j/n);
  points.push({x,y,u:x,v:y+(y-center)*a*weight});
 }
 const triangles=[];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;
  triangles.push([points[a],points[b],points[d]],[points[a],points[d],points[c]]);
 }
 return triangles;
}
function seatedDrawPatch(ctx,l,amount){
 const {img,x,y,w,h,pivot}=l;
 ctx.drawImage(img,x,y,w,h);
 if(Math.abs(amount)<.015)return;
 ctx.save();ctx.translate(x,y);
 for(const [a,b,c] of seatedMesh(w,h,pivot[1]-y,amount)){
  const dx1=b.x-a.x,dy1=b.y-a.y,dx2=c.x-a.x,dy2=c.y-a.y,det=dx1*dy2-dx2*dy1;
  const v1=b.v-a.v,v2=c.v-a.v,B=(v1*dy2-v2*dy1)/det,D=(dx1*v2-dx2*v1)/det,F=a.v-B*a.x-D*a.y;
  ctx.save();ctx.beginPath();ctx.moveTo(a.u,a.v);ctx.lineTo(b.u,b.v);ctx.lineTo(c.u,c.v);ctx.closePath();ctx.clip();ctx.transform(1,B,0,D,0,F);ctx.drawImage(img,0,0,w,h);ctx.restore();
 }
 ctx.restore();
}
function seatedPose(t,mood,voice=0,blink=false,pet=0,cfg={},moving=true){
 if(!moving)return {ears:[0,0],hair:0,pendants:[0,0],legs:[0,0],eye:0,mouth:0};
 const l=yvSeatClamp(voice,0,1),p=yvSeatClamp(pet,0,1);
 const gain=(mood==="sleeping"?.12:mood==="sad"?.35:mood==="happy"?1.35:1)*(1-.65*p);
 return {ears:[Math.sin(t*2.4)*.8*gain,Math.sin(t*2.4+.9)*.8*gain],hair:cfg.hairMotion?Math.sin(t*2.7)*1.2*gain:0,pendants:cfg.accessoryMotion?[Math.sin(t*2.1)*1.7*gain,Math.sin(t*2.1+.8)*1.7*gain]:[0,0],legs:cfg.legMotion?[Math.sin(t*2.3)*.65*gain,Math.sin(t*2.3+Math.PI)*.65*gain]:[0,0],eye:cfg.lipSync&&(blink||mood==="sleeping"||p>.75)?-.68:0,mouth:cfg.lipSync?-.42+.6*l:0};
}
function seatedDraw(ctx,model,pose,native=false){
 ctx.clearRect(0,0,native?1024:512,native?1536:768);ctx.save();if(!native)ctx.scale(.5,.5);
 for(const l of model.layers){
  const {id,img,x,y,w,h,pivot}=l;
  if(id.startsWith("eye_")){seatedDrawPatch(ctx,l,pose.eye);continue;}
  if(id==="mouth_patch"){seatedDrawPatch(ctx,l,pose.mouth);continue;}
  const i=id.includes("_R")?0:1;
  let angle=id.startsWith("ear_")?pose.ears[i]:id==="hair_ahoge"?pose.hair:id.startsWith("pendant_")?pose.pendants[i]:0;
  ctx.save();
  if(id.startsWith("lower_leg_")){
   const k=Math.tan(pose.legs[i]*Math.PI/180);ctx.transform(1,0,k,1,-k*y,0);
  }else if(angle){
   const k=Math.tan(angle*Math.PI/180);ctx.transform(1,0,k,1,-k*pivot[1],0);
  }
  ctx.drawImage(img,x,y,w,h);ctx.restore();
 }
 ctx.restore();
}
if(typeof module!=="undefined")module.exports={YV_SEATED_IDS,seatedValidate,seatedActive,seatedMesh,seatedPose,seatedDraw};
