"use strict";
const YV_RELOAD_MESSAGE="拡張機能との接続が切れました。ChatGPTページを再読み込みしてください。";
function yvRuntimeAvailable(api){
 try{return !!(api?.runtime?.id&&typeof api.runtime.sendMessage==="function");}catch{return false;}
}
function yvContextLost(api,error){
 if(!yvRuntimeAvailable(api))return true;
 const message=String(error?.message||error||"");
 return /extension context invalidated|extension context (?:is )?invalid|extension has been unloaded/i.test(message);
}
async function yvBridgeCall(api,operation,onLost){
 try{
  if(!yvRuntimeAvailable(api))throw Error(YV_RELOAD_MESSAGE);
  return await operation(api);
 }catch(error){
  if(yvContextLost(api,error)){onLost?.();throw Error(YV_RELOAD_MESSAGE);}
  throw error;
 }
}
if(typeof module!=="undefined")module.exports={YV_RELOAD_MESSAGE,yvRuntimeAvailable,yvContextLost,yvBridgeCall};
