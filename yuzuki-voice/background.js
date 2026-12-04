"use strict";
const API="http://127.0.0.1:8088";
const allowed=new Set(["https://chatgpt.com","https://chat.openai.com"]);
const active=new Map();
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(!sender.tab||sender.frameId!==0||!allowed.has(sender.origin||new URL(sender.url).origin))return false;
 if(!["yv-health","yv-speak","yv-cancel"].includes(msg?.type))return false;
 const key=sender.tab.id;
 if(msg.type==="yv-cancel"){const current=active.get(key);if(current){active.delete(key);current.abort();}reply({ok:true});return false;}
 if(msg.type==="yv-speak"&&active.has(key)){reply({ok:false,error:"生成中です。少し待って再試行してください。"});return false;}
 (async()=>{
  const controller=new AbortController();
  if(msg.type==="yv-speak")active.set(key,controller);
  const timer=setTimeout(()=>controller.abort(),25000);
  try{
   if(msg.type==="yv-health"){
    const res=await fetch(API+"/health",{signal:controller.signal,cache:"no-store",redirect:"error"});
    if(!res.ok)throw Error("HTTP "+res.status);
    return {ok:true};
   }
   const input=typeof msg.text==="string"?msg.text.trim():"";
   if(!input||Array.from(input).length>200)throw Error("読み上げ文字数が不正です");
   const steps=[4,6,8].includes(msg.steps)?msg.steps:4;
   const voice=typeof msg.voice==="string"&&/^[a-zA-Z0-9_-]{1,64}$/.test(msg.voice)?msg.voice:"yuzuki";
   const caption=typeof msg.caption==="string"?msg.caption.slice(0,300):"";
   const irodori={num_steps:steps};
   if(caption)irodori.caption=caption;
   const res=await fetch(API+"/v1/audio/speech",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"irodori-tts",input,voice,response_format:"wav",irodori}),signal:controller.signal,redirect:"error"});
   if(!res.ok)throw Error("HTTP "+res.status+": "+(await res.text()).slice(0,400));
   const bytes=new Uint8Array(await res.arrayBuffer());
   if(bytes.length<12||bytes.length>8*1024*1024||String.fromCharCode(...bytes.slice(0,4))!=="RIFF")throw Error("WAV応答が不正です");
   let raw="";
   for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
   return {ok:true,audio:btoa(raw)};
  }catch(e){return {ok:false,error:e.name==="AbortError"?"生成が中断またはタイムアウトしました（25秒）":String(e.message||e)};}
  finally{clearTimeout(timer);if(active.get(key)===controller)active.delete(key);}
 })().then(reply,()=>reply({ok:false,error:"通信に失敗しました"}));
 return true;
});
chrome.tabs.onRemoved.addListener(id=>active.get(id)?.abort());
