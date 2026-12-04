"use strict";
// Decode the amplitude envelope once, without adding a second audio output or
// requiring AudioContext permissions. Standard PCM / IEEE float WAV only.
function wavEnvelope(bytes,windowMs=40){
 if(!(bytes instanceof Uint8Array)||bytes.length<12)return null;
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const tag=o=>String.fromCharCode(...bytes.subarray(o,o+4));
 if(tag(0)!=="RIFF"||tag(8)!=="WAVE")return null;
 let fmt=null,data=null;
 for(let p=12;p+8<=bytes.length;){
  const id=tag(p),size=v.getUint32(p+4,true),start=p+8,end=start+size;
  if(end>bytes.length)return null;
  if(id==="fmt "&&size>=16){
   let format=v.getUint16(start,true);
   if(format===65534&&size>=40)format=v.getUint16(start+24,true);
   fmt={format,channels:v.getUint16(start+2,true),rate:v.getUint32(start+4,true),align:v.getUint16(start+12,true),bits:v.getUint16(start+14,true)};
  }else if(id==="data"&&!data)data={start,size};
  p=end+(size%2);
 }
 if(!fmt||!data)return null;
 const {format,channels,rate,align,bits}=fmt,step=bits/8;
 if(!Number.isFinite(windowMs)||windowMs<10||windowMs>200||!channels||channels>32||rate<1000||rate>384000||align<channels*step||!((format===1&&[8,16,24,32].includes(bits))||(format===3&&bits===32)))return null;
 const frames=Math.floor(data.size/align),win=Math.max(1,Math.round(rate*windowMs/1000));
 if(!frames||frames/rate>600)return null;
 const values=new Float32Array(Math.ceil(frames/win));
 function sample(o){
  if(format===3){const n=v.getFloat32(o,true);return Number.isFinite(n)?Math.max(-1,Math.min(1,n)):0;}
  if(bits===8)return (v.getUint8(o)-128)/128;
  if(bits===16)return v.getInt16(o,true)/32768;
  if(bits===24){let n=v.getUint8(o)|(v.getUint8(o+1)<<8)|(v.getUint8(o+2)<<16);if(n&0x800000)n-=0x1000000;return n/8388608;}
  return v.getInt32(o,true)/2147483648;
 }
 for(let i=0;i<values.length;i++){
  let sum=0,count=0;
  for(let f=i*win;f<Math.min(frames,(i+1)*win);f++){
   // Average energy across channels rather than mixing opposite phases.
   for(let c=0;c<channels;c++){const n=sample(data.start+f*align+c*step);sum+=n*n;count++;}
  }
  values[i]=Math.sqrt(sum/Math.max(1,count));
 }
 const sorted=Array.from(values).sort((a,b)=>a-b),reference=Math.max(.035,sorted[Math.floor((sorted.length-1)*.9)]||0);
 return {values,secondsPerWindow:win/rate,reference};
}
function speechLevel(envelope,seconds){
 if(!envelope||!Number.isFinite(seconds)||seconds<0)return 0;
 const n=envelope.values[Math.floor(seconds/envelope.secondsPerWindow)]||0;
 return Math.min(1,Math.max(0,(n-.012)/Math.max(.025,envelope.reference*.85)));
}
function nextMouthOpen(wasOpen,level){return level>=(wasOpen?.16:.28);}
function avatarFrame(index,{animated=false,blink=false,mouth=false}={}){
 return {x:index%3*180,y:Math.floor(index/3)*180+(animated?(blink&&mouth?1620:mouth?1080:blink?540:0):0)};
}
if(typeof module!=="undefined")module.exports={wavEnvelope,speechLevel,nextMouthOpen,avatarFrame};
