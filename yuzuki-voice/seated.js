"use strict";
// Opt-in seated prototype; legacy atlas stays separate.
const YV_SEATED_IDS=["ear_R_visible","ear_L_visible","hair_ahoge","tail_visible","pendant_R","pendant_L","lower_leg_R","lower_leg_L","body_remainder","eye_R_patch","eye_L_patch","mouth_patch"];
// v2 adds visible-only material partitions; do not animate until hidden art exists.
const YV_SEATED_NEW_IDS=["hair_back_L_visible","hair_back_R_visible","hair_front_L_visible","hair_front_R_visible","sleeve_ribbon_L_visible","sleeve_ribbon_R_visible","obi_bow_visible","obi_bell_visible","hair_ornament_L_visible","hair_ornament_R_visible"];
const YV_SEATED_V2_IDS=[...YV_SEATED_IDS.slice(0,9),...YV_SEATED_NEW_IDS,...YV_SEATED_IDS.slice(9)];
// v3: additional visible-only body and cloth partitions, held static.
const YV_SEATED_BODY_IDS=["hand_R_visible","hand_L_visible","upper_arm_R_visible","upper_arm_L_visible","chest_kimono_visible","sleeve_R_visible","sleeve_L_visible","kimono_hem_visible","drape_R_visible","drape_L_visible"];
const YV_SEATED_V3_IDS=[...YV_SEATED_V2_IDS.slice(0,-3),...YV_SEATED_BODY_IDS,...YV_SEATED_V2_IDS.slice(-3)];
// v4: visible-only head and upper-leg partitions. No hidden artwork yet.
const YV_SEATED_HEAD_IDS=["hair_pin_visible","face_skin_visible","neck_visible","bangs_center_visible","bangs_R_visible","bangs_L_visible","upper_leg_R_visible","upper_leg_L_visible"];
const YV_SEATED_V4_IDS=[...YV_SEATED_V3_IDS.slice(0,-3),...YV_SEATED_HEAD_IDS,...YV_SEATED_V3_IDS.slice(-3)];
const YV_SEATED_MAX=4000000;
const YV_SEATED_LABELS={hair_back_L_visible:"後ろ髪・左（可視部）",hair_back_R_visible:"後ろ髪・右（可視部）",hair_front_L_visible:"前側の毛束・左",hair_front_R_visible:"前側の毛束・右",sleeve_ribbon_L_visible:"袖リボン・左",sleeve_ribbon_R_visible:"袖リボン・右",obi_bow_visible:"帯の結び目",obi_bell_visible:"帯の鈴",hair_ornament_L_visible:"髪飾り・左",hair_ornament_R_visible:"髪飾り・右",body_remainder:"残りの本体",eye_L_patch:"目元・左",eye_R_patch:"目元・右",mouth_patch:"口元",ear_L_visible:"狐耳・左",ear_R_visible:"狐耳・右",hair_ahoge:"アホ毛",tail_visible:"尻尾",pendant_L:"袖先の房・左",pendant_R:"袖先の房・右",lower_leg_L:"膝下・左",lower_leg_R:"膝下・右"};
Object.assign(YV_SEATED_LABELS,{hand_R_visible:"手・右（可視部）",hand_L_visible:"手・左（可視部）",upper_arm_R_visible:"上腕・右（可視部）",upper_arm_L_visible:"上腕・左（可視部）",chest_kimono_visible:"胸元の着物",sleeve_R_visible:"袖・右（可視部）",sleeve_L_visible:"袖・左（可視部）",kimono_hem_visible:"着物の前裾",drape_R_visible:"垂れ布・右",drape_L_visible:"垂れ布・左"});
Object.assign(YV_SEATED_LABELS,{hair_pin_visible:"小さな髪飾り（可視部）",face_skin_visible:"顔の肌（粗分離）",neck_visible:"首（可視部）",bangs_center_visible:"前髪・中央（可視部）",bangs_R_visible:"前髪・右（可視部）",bangs_L_visible:"前髪・左（可視部）",upper_leg_R_visible:"膝上・右（可視部）",upper_leg_L_visible:"膝上・左（可視部）"});
function seatedLayerLabel(id){return YV_SEATED_LABELS[id]||id;}
function seatedValidate(pack){
 const ids=pack?.schemaVersion===1?YV_SEATED_IDS:pack?.schemaVersion===2?YV_SEATED_V2_IDS:pack?.schemaVersion===3?YV_SEATED_V3_IDS:pack?.schemaVersion===4?YV_SEATED_V4_IDS:null;
 if(!pack||pack.kind!=="yuzuki-seated"||!ids||pack.width!==1024||pack.height!==1536||!Array.isArray(pack.layers)||pack.layers.length!==ids.length)throw Error("座りモデルの形式が違います");
 let bytes=0;
 for(let i=0;i<pack.layers.length;i++){
  const l=pack.layers[i];
  if(!l||l.id!==ids[i]||![l.x,l.y,l.w,l.h].every(Number.isInteger)||l.x<0||l.y<0||l.w<1||l.h<1||l.x+l.w>1024||l.y+l.h>1536||!Array.isArray(l.pivot)||l.pivot.length!==2||!l.pivot.every(Number.isFinite)||l.pivot[0]<0||l.pivot[0]>1024||l.pivot[1]<0||l.pivot[1]>1536||typeof l.png!=="string"||!l.png.startsWith("data:image/png;base64,"))throw Error("座りモデルのレイヤーが不正です: "+i);
  bytes+=l.png.length;if(bytes>YV_SEATED_MAX)throw Error("座りモデルが大きすぎます");
 }
 return pack;
}
async function seatedLoad(pack){
 seatedValidate(pack);
 const layers=await Promise.all(pack.layers.map(l=>new Promise((resolve,reject)=>{
  const img=new Image();img.onload=()=>img.naturalWidth===l.w&&img.naturalHeight===l.h?resolve({...l,img}):reject(Error("画像サイズ不一致: "+l.id));img.onerror=()=>reject(Error("画像を読み込めません: "+l.id));img.src=l.png;
 })));
 return {layers,schemaVersion:pack.schemaVersion};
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
function seatedDraw(ctx,model,pose,native=false,excludedId=null){
 ctx.clearRect(0,0,native?1024:512,native?1536:768);ctx.save();if(!native)ctx.scale(.5,.5);
 for(const l of model.layers){
  if(l.id===excludedId)continue;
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
if(typeof module!=="undefined")module.exports={YV_SEATED_IDS,YV_SEATED_V2_IDS,YV_SEATED_NEW_IDS,YV_SEATED_V3_IDS,YV_SEATED_BODY_IDS,YV_SEATED_V4_IDS,YV_SEATED_HEAD_IDS,seatedLayerLabel,seatedValidate,seatedActive,seatedMesh,seatedPose,seatedDraw};
