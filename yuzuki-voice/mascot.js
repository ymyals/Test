"use strict";
function mascotClamp(point,viewport,box,margin=8){
 const maxX=Math.max(0,viewport.width-box.width),maxY=Math.max(0,viewport.height-box.height);
 const minX=Math.min(margin,maxX),minY=Math.min(margin,maxY);
 return {x:Math.round(Math.max(minX,Math.min(Math.max(minX,maxX-margin),Number.isFinite(point?.x)?point.x:maxX-margin))),y:Math.round(Math.max(minY,Math.min(Math.max(minY,maxY-margin),Number.isFinite(point?.y)?point.y:maxY-margin)))};
}
function mascotDefault(viewport,box){
 return mascotClamp({x:viewport.width-box.width-290,y:viewport.height-box.height-90},viewport,box);
}
function mascotIsDrag(dx,dy){return dx*dx+dy*dy>=36;}
// CSS display width only; never resize the model's native rendering surface.
function mascotDisplaySize(requested,viewport,ratio=1.5){
 const n=Number(requested),desired=[144,200,260,360,512,768,1024,0].includes(n)?n:200;
 const r=Number.isFinite(ratio)&&ratio>0?ratio:1.5;
 const available=Math.max(1,Math.min(Math.max(1,viewport.width-30),Math.max(1,(viewport.height-110)/r)));
 return Math.max(1,Math.floor(Math.min(desired===0?available:desired,available)));
}
if(typeof module!=="undefined")module.exports={mascotClamp,mascotDefault,mascotIsDrag,mascotDisplaySize};
