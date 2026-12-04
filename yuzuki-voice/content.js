(()=>{
 "use strict";
 if(document.getElementById("yuzuki-voice-panel"))return;
 const defaults={auto:false,emotion:true,volume:80,speed:1,steps:4,voice:"yuzuki",chunk:100};
 let cfg={...defaults},token=0,playing=null,lastText="",phase="idle",resumeGate=null;
 let route=location.pathname,baseline=null,lastUser=null,armed=false,seenGenerating=false,changedAt=Date.now(),sig="",handled="",first=true, initialized=false, lastAnswerId="", pendingSince=0;
 const host=document.createElement("div");host.id="yuzuki-voice-panel";
 host.style.cssText="position:fixed;right:16px;bottom:100px;z-index:2147483646";
 const root=host.attachShadow({mode:"open"});
 root.innerHTML='<style>:host{font:13px system-ui,sans-serif;color:#222} .panel{width:248px;background:#f9f5ff;border:1px solid #b9a8ce;border-radius:14px;padding:10px;box-shadow:0 5px 20px #0003;color:#30243c} header{display:flex;justify-content:space-between;align-items:center;font-weight:700;margin-bottom:6px} button,input,select{font:inherit;color:inherit} button{background:#fff;border:1px solid #c9b9db;border-radius:7px;padding:5px 8px;cursor:pointer} button:hover{background:#eee3fa} button:disabled{opacity:.5;cursor:default} label{display:flex;justify-content:space-between;align-items:center;gap:6px;margin:7px 0} input[type=range]{width:100px} input[type=text]{width:100px;border:1px solid #c9b9db;border-radius:5px;padding:4px} .buttons{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px} #status{font-size:12px;overflow-wrap:anywhere;max-height:100px;overflow:auto;margin:6px 0;color:#614b75} .small{font-size:11px;color:#78688a} [hidden]{display:none!important}</style><div class="panel"><header>🦊 Yuzuki Voice 0.1.1 <button id="collapse" title="折りたたむ">−</button></header><div id="body"><div id="status" role="status">初期化中</div><div id="diag" class="small">回答検知: 確認中</div><label>自動読み上げ<input id="auto" type="checkbox"></label><label>感情判定<input id="emotion" type="checkbox"></label><label>音量 <output id="vol"></output><input id="volume" type="range" min="0" max="100"></label><label>再生速度<select id="speed"><option value="0.8">0.8</option><option value="0.9">0.9</option><option value="1">1.0</option><option value="1.1">1.1</option><option value="1.2">1.2</option></select></label><label>Steps<select id="steps"><option>4</option><option>6</option><option>8</option></select></label><label>音声ID<input id="voice" type="text" maxlength="64"></label><label>分割文字数<select id="chunk"><option>60</option><option>100</option><option>140</option></select></label><div class="buttons"><button id="play">最新を再生</button><button id="pause">一時停止</button><button id="stop">停止</button><button id="health">接続確認</button><button id="test">音声テスト</button></div><p class="small">音声生成先: 127.0.0.1:8088</p></div></div>';
 document.documentElement.append(host);
 const el=id=>root.getElementById(id);
 const status=s=>{el("status").textContent=s;};
 function latest(role){
 const primary=Array.from(document.querySelectorAll('[data-message-author-role="'+role+'"]')).filter(n=>n.getClientRects().length>0);
 if(primary.length)return primary.at(-1);
 return Array.from(document.querySelectorAll('main [data-turn="'+role+'"],main [data-testid="conversation-turn-'+role+'"]')).filter(n=>n.getClientRects().length>0).at(-1)||null;
 }
 function snapshot(node){
  if(!node)return null;
  const body=node.querySelectorAll(".markdown");
  const copy=document.createElement("div");
  if(body.length){for(const part of body){if(!part.parentElement?.closest(".markdown"))copy.append(part.cloneNode(true),document.createTextNode("\n"));}}
  else copy.append(node.cloneNode(true));
  copy.querySelectorAll("pre,code,table,button,svg,script,style,textarea,[aria-hidden=true],[data-testid*='citation']").forEach(n=>n.remove());
  copy.querySelectorAll("p,li,h1,h2,h3,h4,blockquote,br").forEach(n=>n.append(document.createTextNode("\n")));
  const text=cleanText(copy.textContent);
  return {id:node.getAttribute("data-message-id")||node.closest("[data-message-id]")?.getAttribute("data-message-id")||node.closest("[data-turn-id]")?.getAttribute("data-turn-id")||"",node,text};
 }
 function generating(){
  return !!document.querySelector('button[data-testid="stop-button"],button[data-testid="stop-generating-button"],button[aria-label="Stop generating"],button[aria-label="Stop streaming"],button[aria-label="生成を停止"],button[aria-label="応答を停止"]');
 }
 function sync(){
  for(const k of ["auto","emotion"])el(k).checked=!!cfg[k];
  for(const k of ["volume","speed","steps","voice","chunk"])el(k).value=String(cfg[k]);
  el("vol").textContent=cfg.volume+"%";
 }
 chrome.storage.local.get("yvSettings").then(v=>{cfg={...defaults,...v.yvSettings};sync();initialized=true;status("準備完了。「音声テスト」で生成確認");}).catch(e=>status(String(e)));
 for(const k of Object.keys(defaults)){
  el(k).addEventListener("change",()=>{
   let v=["auto","emotion"].includes(k)?el(k).checked:k==="voice"?el(k).value.trim():Number(el(k).value);
   if(k==="voice"&&!/^[a-zA-Z0-9_-]{1,64}$/.test(v)){status("音声IDが不正です");sync();return;}
   cfg[k]=v;sync();chrome.storage.local.set({yvSettings:cfg}).catch(e=>status(String(e)));
   if(playing){playing.volume=cfg.volume/100;playing.playbackRate=cfg.speed;}
   if(k==="auto"){armed=false;handled=sig;lastAnswerId=snapshot(latest("assistant"))?.id||"";if(!v)stop(false);status(v?"自動読み上げON。次の回答を待っています":"自動読み上げOFF");}
  });
 }
 el("volume").addEventListener("input",()=>{el("vol").textContent=el("volume").value+"%";if(playing)playing.volume=Number(el("volume").value)/100;});
 function stop(show=true){
  token++;phase="idle";
  if(resumeGate){resumeGate(false);resumeGate=null;}
  if(playing){playing.pause();playing.dispatchEvent(new Event("yv-stop"));playing=null;}
  el("pause").textContent="一時停止";
  chrome.runtime.sendMessage({type:"yv-cancel"}).catch(()=>{});
  if(show)status("停止しました");
 }
 async function playBytes(encoded,my){
  const raw=atob(encoded),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
  const url=URL.createObjectURL(new Blob([bytes],{type:"audio/wav"})),audio=new Audio(url);
  playing=audio;audio.volume=cfg.volume/100;audio.playbackRate=cfg.speed;
  try{
   const ended=new Promise((resolve,reject)=>{
    audio.addEventListener("ended",()=>resolve(true),{once:true});
    audio.addEventListener("yv-stop",()=>resolve(false),{once:true});
    audio.addEventListener("error",()=>resolve(false),{once:true});
   });
   try{await audio.play();}
   catch(e){
    if(e.name!=="NotAllowedError")throw e;
    if(my!==token)return false;
    status("自動再生がブロックされました。「再開」を押してください");el("pause").textContent="再開";
    const resumed=await new Promise(resolve=>{resumeGate=resolve;});
    if(!resumed||my!==token)return false;
   }
   if(my!==token)return false;
   phase="playing";el("pause").textContent="一時停止";
   const ok=await ended;
   if(!ok&&my===token)throw Error("音声再生に失敗しました");
   return ok;
  }finally{audio.pause();if(playing===audio)playing=null;URL.revokeObjectURL(url);}
 }
 async function speak(text){
  if(phase!=="idle"){status("停止してから再生してください");return;}
  if(!text){status("読み上げられる回答がありません");return;}
  const my=++token;lastText=text;const opts={...cfg};phase="generating";
  const parts=splitText(text,opts.chunk);
  if(!parts.length){phase="idle";status("読み上げ対象の文章がありません");return;}
  try{
   for(let i=0;i<parts.length;i++){
    if(my!==token)return;
    phase="generating";const mood=emotionFor(parts[i]);
    status("生成中 "+(i+1)+"/"+parts.length+" / "+(opts.emotion?mood.name:"通常"));
    const result=await chrome.runtime.sendMessage({type:"yv-speak",text:parts[i],voice:opts.voice,steps:opts.steps,caption:opts.emotion?mood.caption:""});
    if(my!==token)return;
    if(!result?.ok)throw Error(result?.error||"APIから応答がありません");
    status("再生中 "+(i+1)+"/"+parts.length);
    if(!await playBytes(result.audio,my))return;
   }
   if(my===token)status("読み上げ完了");
  }catch(e){if(my===token)status("エラー: "+e.message);}
  finally{if(my===token){phase="idle";el("pause").textContent="一時停止";}}
 }
 el("play").onclick=()=>{const s=snapshot(latest("assistant"));if(generating()){status("回答の生成完了後にお試しください");return;}if(!s?.text){status("回答を取得できません。「音声テスト」でAPIを確認してください");return;}handled=s.id+"|"+s.text;armed=false;speak(s.text);};
 el("test").onclick=()=>speak("ふふっ、音声テストなのじゃ。わしの声が聞こえておるかのう？");
 el("pause").onclick=async()=>{
  if(!playing){status("再生中の音声がありません");return;}
  if(playing.paused){try{await playing.play();if(resumeGate){resumeGate(true);resumeGate=null;}el("pause").textContent="一時停止";status("再生中");}catch(e){status("再開できません: "+e.message);}}
  else{playing.pause();el("pause").textContent="再開";status("一時停止中");}
 };
 el("stop").onclick=()=>{armed=false;stop();};
 el("health").onclick=async()=>{try{const r=await chrome.runtime.sendMessage({type:"yv-health"});status(r?.ok?"接続成功！":"接続失敗: "+(r?.error||"応答なし"));}catch(e){status("接続失敗: "+e.message);}};
 el("collapse").onclick=()=>{el("body").hidden=!el("body").hidden;el("collapse").textContent=el("body").hidden?"+":"−";};
 function tick(){
  const now=Date.now(),s=snapshot(latest("assistant")),u=latest("user"),userKey=u?.getAttribute("data-message-id")||u?.closest("[data-turn-id]")?.getAttribute("data-turn-id")||u||null,g=generating();
  const key=s?s.id+"|"+s.text:"";
  el("diag").textContent="回答検知: "+(s?Array.from(s.text).length+"文字":"なし")+" / "+(g?"回答生成中":armed?"次の回答待ち":cfg.auto?"自動ON":"自動OFF");
  if(first||route!==location.pathname){
   const preserve=!first&&(g||seenGenerating||armed)&&route==="/";
   if(!first&&!preserve)stop(false);
   route=location.pathname;first=false;baseline=key;lastUser=userKey;armed=g||preserve;seenGenerating=g;sig=key;changedAt=now;handled=preserve?"":key;lastAnswerId=s?.id||"";pendingSince=armed?now:0;return;
  }
  const newUser=!!userKey&&userKey!==lastUser;
  const newAnswer=!!s?.id&&!!lastAnswerId&&s.id!==lastAnswerId;
  if((g&&!seenGenerating)||newUser||newAnswer){
   if(!armed){pendingSince=now;armed=true;}
   if(phase!=="idle")stop(false);
  }
  if(userKey)lastUser=userKey;
  if(s?.id)lastAnswerId=s.id;
  if(key!==sig){sig=key;changedAt=now;}
  if(!baseline&&key&&!armed&&!g){baseline=key;handled=key;}
  if(initialized&&cfg.auto&&armed&&!g&&s?.text&&key!==handled&&now-changedAt>2500&&now-pendingSince>2500&&phase==="idle"){
   handled=key;armed=false;speak(s.text);
  }
  seenGenerating=g;
 }
 function safeTick(){try{tick();}catch(e){el("diag").textContent="回答検知エラー: "+e.message;}}
 setInterval(safeTick,500);safeTick();
})();
