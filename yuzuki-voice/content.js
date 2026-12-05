(()=>{
 "use strict";
 if(document.getElementById("yuzuki-voice-panel"))return;
 const defaults={auto:false,emotion:true,avatar:true,avatarMotion:true,lipSync:true,mascot:true,fullBody:true,seatedMode:false,seatedFreeze:true,seatedFringeMotion:false,seatedDebug:false,petting:true,hairMotion:true,accessoryMotion:true,sleeveMotion:true,ribbonMotion:true,headMotion:true,gazeTracking:true,gestureMotion:true,armMotion:true,legMotion:true,jointMotion:true,physicsMotion:true,mascotSize:200,volume:80,speed:1,steps:4,voice:"yuzuki",chunk:100};
 let cfg={...defaults},token=0,playing=null,lastText="",phase="idle",resumeGate=null;
 let route=location.pathname,baseline=null,lastUser=null,armed=false,seenGenerating=false,changedAt=Date.now(),sig="",handled="",first=true, initialized=false, lastAnswerId="", pendingSince=0;
 const host=document.createElement("div");host.id="yuzuki-voice-panel";
 host.style.cssText="position:fixed;right:16px;bottom:100px;z-index:2147483646";
 const root=host.attachShadow({mode:"open"});
 root.innerHTML='<style>:host{font:13px system-ui,sans-serif;color:#222} .panel{width:248px;max-height:calc(100dvh - 125px);overflow:auto;box-sizing:border-box;background:#f9f5ff;border:1px solid #b9a8ce;border-radius:14px;padding:10px;box-shadow:0 5px 20px #0003;color:#30243c} header{display:flex;justify-content:space-between;align-items:center;font-weight:700;margin-bottom:6px} button,input,select{font:inherit;color:inherit;color-scheme:light} select,input[type=text]{background:#fff;color:#30243c} button{background:#fff;border:1px solid #c9b9db;border-radius:7px;padding:5px 8px;cursor:pointer} button:hover{background:#eee3fa} button:disabled{opacity:.5;cursor:default} label{display:flex;justify-content:space-between;align-items:center;gap:6px;margin:7px 0} input[type=range]{width:100px} input[type=text]{width:100px;border:1px solid #c9b9db;border-radius:5px;padding:4px} .buttons{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px} #status{font-size:12px;overflow-wrap:anywhere;max-height:100px;overflow:auto;margin:6px 0;color:#614b75} .small{font-size:11px;color:#78688a} #mascotDock{position:fixed;z-index:2147483645;touch-action:none;user-select:none;text-align:center;box-sizing:border-box;padding:6px;border-radius:18px;background:#f9f5fff0;border:1px solid #b9a8ce;box-shadow:0 5px 18px #0003;} #mascotDock[data-fullbody=true]{background:transparent;border-color:transparent;box-shadow:none;} #mascotDock[data-fullbody=true] #avatarMood,#mascotDock[data-fullbody=true] #mascotBubble{display:table;margin:auto;background:#f9f5fff0;border-radius:8px;padding:2px 6px;} #mascotDock[data-fullbody=true] #mascotBubble[hidden]{display:none!important;} #mascotDock #avatarCanvas{cursor:grab;touch-action:none;} #mascotDock[data-dragging=true] #avatarCanvas{cursor:grabbing;animation:none!important;transform:none!important;} #mascotDock #avatarWrap{margin:0!important;} #mascotBubble{max-width:100%;font-size:12px;overflow-wrap:anywhere;color:#614b75;padding:4px 2px;} #mascotTools{display:flex;justify-content:center;gap:4px;margin-top:3px;} #mascotTools button{padding:3px 6px;font-size:11px;} #avatarCanvas{transform-origin:50% 85%;} #avatarWrap[data-motion=emotion-body] #avatarCanvas{animation:none;transition:none;transform-origin:50% 96%;transform:var(--yv-gesture,none);} #avatarWrap[data-motion=voice] #avatarCanvas{animation:none;transform:translateY(calc(var(--yv-level,0) * -3px)) scale(calc(1 + var(--yv-level,0) * .015));transition:transform 70ms linear}  #avatarWrap[data-motion=idle] #avatarCanvas{animation:yv-breathe 4s ease-in-out infinite} #avatarWrap[data-motion=talking] #avatarCanvas{animation:yv-talk .8s ease-in-out infinite} #avatarWrap[data-motion=sleeping] #avatarCanvas{animation:yv-sleep 5s ease-in-out infinite} @keyframes yv-breathe{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}} @keyframes yv-talk{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px) rotate(.5deg)}} @keyframes yv-sleep{0%,100%{transform:translateY(0)}50%{transform:translateY(1px) scale(.992)}} @media(prefers-reduced-motion:reduce){#avatarCanvas{animation:none!important;transform:none!important}} [hidden]{display:none!important}</style><div class="panel"><header>🦊 Yuzuki Voice 0.6.28 <button id="collapse" title="折りたたむ">−</button></header><div id="body"><div id="avatarInline"><div id="avatarWrap" hidden style="text-align:center;margin:4px 0 8px"><canvas id="avatarCanvas" width="180" height="180" role="img" aria-label="雪月" style="width:144px;height:144px;border-radius:16px;display:block;margin:auto;border:1px solid #d9c8e8"></canvas><div id="avatarMood" class="small" style="margin-top:3px">通常</div></div></div><button id="reloadPage" hidden style="margin-bottom:6px">ページを再読み込み</button><div id="status" role="status">初期化中</div><div id="diag" class="small">回答検知: 確認中</div><details><summary>読み上げ対象プレビュー</summary><div id="preview" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:150px;overflow:auto;font-size:12px"></div></details><label>自動読み上げ<input id="auto" type="checkbox"></label><label>感情判定<input id="emotion" type="checkbox"></label><label>雪月の表情表示<input id="avatar" type="checkbox"></label><label>待機・会話アニメ<input id="avatarMotion" type="checkbox"></label><label>音声連動・瞬き<input id="lipSync" type="checkbox"></label><label>独立マスコット<input id="mascot" type="checkbox"></label><label>全身マスコット<input id="fullBody" type="checkbox"></label><label>新・座り姿モード（試験）<input id="seatedMode" type="checkbox"></label><div class="buttons"><button id="seatedImport">座りモデルを読み込む</button><button id="seatedRemove" hidden>座りモデルを解除</button><button id="seatedUpgrade" hidden>v0.7の顔を精密分離（試験）</button><input id="seatedFile" type="file" accept=".json,application/json" hidden></div><div class="small">座り姿は別保存。OFFで従来の雪月に戻ります。</div><label>切り抜き確認（静止）<input id="seatedFreeze" type="checkbox"></label><label>座り姿・前髪の揺れ（試験）<input id="seatedFringeMotion" type="checkbox"></label><label>拡大デバッグ表示<input id="seatedDebug" type="checkbox"></label><label>頭なで反応<input id="petting" type="checkbox"></label><label>髪の揺れ（前髪・横髪）<input id="hairMotion" type="checkbox"></label><label>鈴・房飾りの揺れ<input id="accessoryMotion" type="checkbox"></label><label>袖の揺れ（試作）<input id="sleeveMotion" type="checkbox"></label><label>帯リボンの揺れ（試作）<input id="ribbonMotion" type="checkbox"></label><label>首・頭の動き（試作）<input id="headMotion" type="checkbox"></label><label>視線のマウス追従<input id="gazeTracking" type="checkbox"></label><label>感情別の全身モーション<input id="gestureMotion" type="checkbox"></label><label>腕・袖の連動（試作）<input id="armMotion" type="checkbox"></label><label>脚・足の動き（試作）<input id="legMotion" type="checkbox"></label><label>肘・膝・手首の動き（試作）<input id="jointMotion" type="checkbox"></label><label>簡易物理演算（慣性・余韻）<input id="physicsMotion" type="checkbox"></label><div class="small">全身表示の頭の上で、クリックせずにマウスを左右に往復。</div><div class="buttons"><button id="bodyImport">全身素材を読み込む</button><button id="bodyRemove" hidden>全身素材を解除</button><input id="bodyFile" type="file" accept="image/png" hidden></div><label>表示サイズ<select id="mascotSize"><option value="144">小 (144px)</option><option value="200">中 (200px)</option><option value="260">大 (260px)</option><option value="360">特大 (360px)</option><option value="512">2.56倍 (512px)</option><option value="768">3.84倍 (768px)</option><option value="1024">原画幅 (1024px)</option><option value="0">画面に合わせる</option></select></label><div class="small">独立マスコットの幅。縦横比を保持し、画面内に収めます。</div><div class="buttons"><button id="mascotReset">表示位置を戻す</button></div><div id="avatarDetail" class="small" style="text-align:center"></div><div class="buttons"><button id="avatarImport">表情画像を読み込む</button><button id="avatarRemove" hidden>既定画像に戻す</button><input id="avatarFile" type="file" accept="image/png" hidden></div><label>音量 <output id="vol"></output><input id="volume" type="range" min="0" max="100"></label><label>再生速度<select id="speed"><option value="0.8">0.8</option><option value="0.9">0.9</option><option value="1">1.0</option><option value="1.1">1.1</option><option value="1.2">1.2</option></select></label><label>Steps<select id="steps"><option>4</option><option>6</option><option>8</option></select></label><label>音声ID<input id="voice" type="text" maxlength="64"></label><label>分割文字数<select id="chunk"><option>60</option><option>100</option><option>140</option></select></label><div class="buttons"><button id="play">最新を再生</button><button id="pause">一時停止</button><button id="stop">停止</button><button id="health">接続確認</button><button id="test">音声テスト</button><button id="selection">選択範囲を再生</button><button id="report">診断コピー</button></div><p class="small">音声生成先: 127.0.0.1:8088</p></div></div><div id="mascotDock" hidden><div id="mascotBubble" hidden></div><div id="mascotTools"><button id="mascotSettings" title="設定を開く・閉じる">設定</button><button id="mascotPlay">再生</button><button id="mascotStop">停止</button></div></div>';
 document.documentElement.append(host);
 const el=id=>root.getElementById(id);
 const seatDebugPanel=document.createElement("section");
 seatDebugPanel.id="seatedDebugPanel";seatDebugPanel.hidden=true;
 seatDebugPanel.style.cssText="position:fixed;top:12px;left:12px;width:min(600px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;background:#f9f5ff;color:#30243c;border:1px solid #b9a8ce;border-radius:12px;padding:10px;box-sizing:border-box;box-shadow:0 5px 20px #0004;z-index:2147483647";
 seatDebugPanel.innerHTML='<header>座りモデル・切り抜き確認 <button id="seatDebugClose">閉じる</button></header><label>表示<select id="seatDebugView"><option value="live">現在の表示</option><option value="rest">静止再合成</option><option value="base">本体のみ</option><option value="layer">個別パーツ</option><option value="without">選択パーツを除いた再合成</option><option value="skin">顔の肌・額（切抜き）</option><option value="fringe">前髪・頬の毛束（切抜き）</option><option value="outerhair">後ろ髪・外側の毛束</option><option value="earsTail">狐耳・尻尾</option><option value="ornaments">髪飾り・鈴・リボン</option><option value="clothes">着物・袖・垂れ布</option><option value="limbs">手・腕・脚</option><option value="underlays">前髪の補完下地（参考）</option><option value="brows">眉の原画参考（v0.16以降）</option><option value="facebase">顔の下地（補完試作）</option><option value="fringemotion">前髪の移動テスト（v0.18以降）</option><option value="faceoriginal">顔下地に使用した原画の肌</option><option value="browpigment">眉の色抽出（参考・v0.17）</option><option value="eyes">目元の原画切抜き</option><option value="gaze">視線テスト（v0.9以降）</option><option value="lids">まぶたテスト（v0.10以降）</option><option value="mouth">口パク・表情テスト（v0.11）</option><option value="combined">前髪・表情の統合テスト（v0.19以降）</option></select></label><label>パーツ<select id="seatDebugLayer"></select></label><label>倍率（原画比）<select id="seatDebugZoom"><option value=".5">0.5x</option><option value="1" selected>1x</option><option value="2">2x</option><option value="4">4x</option><option value="8">8x</option></select></label><label>確認背景<select id="seatDebugBackground"><option value="checker">市松模様</option><option value="dark">黒</option><option value="light">白</option><option value="mid">灰色</option></select></label><label>境界・軸・名前<input id="seatDebugBounds" type="checkbox"></label><div class="buttons"><button id="seatDebugFace">顔へ</button><button id="seatDebugFeet">足へ</button></div><div id="seatDebugGaze" hidden><label>視線 X <input id="seatGazeX" type="range" min="-1" max="1" step=".1" value="0"></label><label>視線 Y <input id="seatGazeY" type="range" min="-1" max="1" step=".1" value="0"></label><button id="seatGazeReset">中央に戻す</button></div><div id="seatDebugLids" hidden><label>右目の閉じ具合 <input id="seatLidR" type="range" min="0" max="1" step=".01" value="0"></label><label>左目の閉じ具合 <input id="seatLidL" type="range" min="0" max="1" step=".01" value="0"></label><div class="buttons"><button id="seatLidOpen">開眼</button><button id="seatLidHalf">半目</button><button id="seatLidClosed">閉眼</button></div><label>旧方式と比較（4段階）<input id="seatLegacyLids" type="checkbox"></label><div class="small">本人から見た左右。0=開眼、1=閉眼。v0.13は連続変形、旧素材は4段階。</div></div><div id="seatDebugMouth" hidden><label>口の形<select id="seatMouthShape"><option value="open">原画・開口</option><option value="closed">閉じ口</option><option value="small">小さな開口</option><option value="round">丸い開口</option></select></label><div class="small">視線・まぶたも同時に確認できます。眉・額は個別パーツから確認。</div></div><div id="seatDebugFringeMotion" hidden><label>右前髪の毛先 <input id="seatFringeR" type="range" min="-1" max="1" step=".05" value="0"></label><label>中央前髪の毛先 <input id="seatFringeAmount" type="range" min="-1" max="1" step=".05" value="0"></label><label>左前髪の毛先 <input id="seatFringeL" type="range" min="-1" max="1" step=".05" value="0"></label><label>隠れ肌の補完表示<input id="seatFringeFill" type="checkbox" checked></label><button id="seatFringeReset">原画に戻す</button><div class="small">本人から見た左右。中央最大±3px、左右最大±2px（v0.19）。根元は固定。統合テストでは連続変形。</div></div><div id="seatDebugInfo" class="small"></div><div id="seatDebugScroll" style="margin-top:6px;height:min(58vh,500px);overflow:auto;background-color:#333;background-image:conic-gradient(#555 25%,#333 0 50%,#555 0 75%,#333 0);background-size:20px 20px;overscroll-behavior:contain"><canvas id="seatDebugCanvas" width="1024" height="1536" style="display:block;max-width:none;max-height:none;image-rendering:pixelated"></canvas></div><div class="small">スクロールで移動。静止再合成・本体・個別パーツで境目を比較。</div>';
 root.append(seatDebugPanel);
 let seatDebugModel=null,seatDebugRest=null,seatDebugKey="",seatDebugSource=null;
 function seatDebugCenter(x,y){
  const sc=el("seatDebugScroll"),z=Number(el("seatDebugZoom").value);
  sc.scrollLeft=x*z-sc.clientWidth/2;sc.scrollTop=y*z-sc.clientHeight/2;
 }
 function seatDebugSize(){
  const c=el("seatDebugCanvas"),sc=el("seatDebugScroll"),old=Number(c.dataset.zoom)||1,z=Number(el("seatDebugZoom").value);
  const x=(sc.scrollLeft+sc.clientWidth/2)/old,y=(sc.scrollTop+sc.clientHeight/2)/old;
  c.style.width=1024*z+"px";c.style.height=1536*z+"px";c.dataset.zoom=String(z);seatDebugCenter(x,y);
 }
 function updateSeatDebug(){
  const visible=!!(cfg.seatedDebug&&cfg.avatar&&useSeated()&&!contextLost);
  if(!visible){seatDebugPanel.hidden=true;return;}
  const opening=seatDebugPanel.hidden;seatDebugPanel.hidden=false;
  if(seatDebugModel!==seatedModel){
   seatDebugModel=seatedModel;seatDebugRest=document.createElement("canvas");seatDebugRest.width=1024;seatDebugRest.height=1536;
   seatedDraw(seatDebugRest.getContext("2d"),seatedModel,seatedPose(0,"neutral",0,false,0,cfg,false),true);
   const sel=el("seatDebugLayer");sel.replaceChildren();
   for(const l of seatedModel.layers){const o=document.createElement("option");o.value=l.id;o.textContent=seatedLayerLabel(l.id);o.title=l.id;sel.append(o);}
   sel.value="eye_R_patch";seatDebugKey="";
  }
  if(opening){seatDebugSize();seatDebugCenter(512,305);seatDebugKey="";}
  const mode=el("seatDebugView").value,id=el("seatDebugLayer").value,bounds=el("seatDebugBounds").checked;
  const gaze=[Number(el("seatGazeX").value),Number(el("seatGazeY").value)],lids=[Number(el("seatLidR").value),Number(el("seatLidL").value)];const mouthShape=el("seatMouthShape").value,legacyLids=el("seatLegacyLids").checked;el("seatDebugGaze").hidden=!["gaze","lids","mouth","combined"].includes(mode);el("seatDebugLids").hidden=!["lids","mouth","combined"].includes(mode);el("seatDebugMouth").hidden=!["mouth","combined"].includes(mode);const fringeAmount=Number(el("seatFringeAmount").value),fringeFill=el("seatFringeFill").checked,fringeAmounts=[Number(el("seatFringeR").value),fringeAmount,Number(el("seatFringeL").value)];el("seatFringeR").disabled=el("seatFringeL").disabled=seatedModel.schemaVersion<15;el("seatDebugFringeMotion").hidden=!["fringemotion","combined"].includes(mode);
  const bg=el("seatDebugBackground").value,scroll=el("seatDebugScroll");scroll.style.backgroundColor=({checker:"#333",dark:"#111",light:"#fff",mid:"#808080"}[bg]||"#333");scroll.style.backgroundImage=bg==="checker"?"conic-gradient(#555 25%,#333 0 50%,#555 0 75%,#333 0)":"none";
  const key=mode+":"+id+":"+bounds+":"+gaze.join(",")+":"+lids.join(",")+":"+mouthShape+":"+legacyLids+":"+fringeAmounts.join(",")+":"+fringeFill,source=mode==="live"?avatarRendered+":"+lastBodyFrame:"rest";
  if(key===seatDebugKey&&source===seatDebugSource)return;
  seatDebugKey=key;seatDebugSource=source;
  const ctx=el("seatDebugCanvas").getContext("2d"),layer=seatedModel.layers.find(l=>l.id===(mode==="base"?"body_remainder":id));
  const grouped=["skin","fringe","brows","facebase","faceoriginal","browpigment","eyes","outerhair","earsTail","ornaments","clothes","limbs","underlays"].includes(mode),group=grouped?seatedDebugGroup(seatedModel,mode):[];
  ctx.clearRect(0,0,1024,1536);
  if(grouped){for(const l of group)ctx.drawImage(l.img,l.x,l.y,l.w,l.h);}
  else if(mode==="live")ctx.drawImage(avatarCanvas,0,0,1024,1536);
  else if(mode==="rest")ctx.drawImage(seatDebugRest,0,0);
  else if(mode==="fringemotion")seatedDrawFringePartsTrial(ctx,seatedModel,fringeAmounts,fringeFill);
  else if(["gaze","lids","mouth","combined"].includes(mode)){const pose=seatedPose(0,"neutral",0,false,0,cfg,false);pose.gaze=gaze;if(mode!=="gaze"){pose.lids=lids;pose.legacyLids=legacyLids;}if(mode==="mouth"||mode==="combined")pose.mouthShape=mouthShape;if(mode==="combined"){pose.fringe=fringeAmounts;pose.fringeFill=fringeFill;}seatedDraw(ctx,seatedModel,pose,true);}
  else if(mode==="without")seatedDraw(ctx,seatedModel,seatedPose(0,"neutral",0,false,0,cfg,false),true,id);
  else if(layer)ctx.drawImage(layer.img,layer.x,layer.y,layer.w,layer.h);
  if(bounds){
   ctx.save();ctx.lineWidth=1;ctx.font="13px sans-serif";
   const shown=mode==="fringemotion"?seatedModel.layers.filter(l=>YV_SEATED_FRINGE_SPECS.some(spec=>spec[0]===l.id||spec[1]===l.id)):grouped?group:mode==="base"||mode==="layer"||mode==="without"?[layer].filter(Boolean):seatedModel.layers;
   for(const l of shown){ctx.strokeStyle="#00e5ff";ctx.strokeRect(l.x+.5,l.y+.5,l.w,l.h);const [x,y]=l.pivot;ctx.beginPath();ctx.moveTo(x-5,y);ctx.lineTo(x+5,y);ctx.moveTo(x,y-5);ctx.lineTo(x,y+5);ctx.stroke();ctx.fillStyle="#101020";ctx.fillRect(l.x,l.y,ctx.measureText(l.id).width+6,16);ctx.fillStyle="#fff";ctx.fillText(l.id,l.x+3,l.y+12);}
   ctx.restore();
  }
  el("seatDebugInfo").textContent=mode==="combined"?(seatedModel.schemaVersion>=15?"前髪3毛束・視線・まぶた・口形の同時試験":"前髪の統合にはv0.19以降が必要です"):mode==="fringemotion"?(seatedModel.schemaVersion>=15?"右・中央・左の独立移動 | "+(fringeFill?"下地表示":"下地非表示"):seatedModel.schemaVersion>=14?"中央前髪 | 毛先 "+seatedFringeOffset(fringeAmount,305)+"px | "+(fringeFill?"下地表示":"下地非表示"):"v0.18以降の素材が必要です"):grouped?group.length+" layers | "+({brows:"眉の原画参考（髪を含む・通常描画しない）",skin:"顔と露出した額のみ（隠れ部分未補完）",fringe:"前髪と頬・あごの毛束（粗分離含む）",facebase:"顔下地・隠れ部分は推定（参考専用）",faceoriginal:"顔下地に保持した原画画素のみ",browpigment:"眉の色抽出・髪の線混入あり（参考専用）",eyes:"原画の目元パーツのみ",outerhair:"後ろ髪・外側の毛束（可視部）",earsTail:"狐耳・尻尾（可視部）",ornaments:"飾り・鈴・リボン（可視部）",clothes:"着物・袖・垂れ布（可視部）",limbs:"手・腕・脚（可視部）",underlays:"移動時の補完肌・通常は非表示"}[mode]+(group.length?"":" | 対応する新しいモデルを読み込んでください")):layer&&(mode==="base"||mode==="layer"||mode==="without")?seatedLayerLabel(layer.id)+" | "+layer.id+" | "+layer.w+"×"+layer.h+" | x="+layer.x+" y="+layer.y+" | pivot="+layer.pivot.join(","):"1024×1536 | "+seatedModel.layers.length+" layers"+(cfg.seatedFreeze?" | 静止確認":" | 動作試験")+(bounds?" | 枠は原画座標":"");
 }
 el("seatDebugClose").onclick=()=>{el("seatedDebug").checked=false;el("seatedDebug").dispatchEvent(new Event("change"));};
 for(const id of ["seatDebugView","seatDebugBounds","seatDebugLayer","seatDebugBackground"])el(id).addEventListener("change",()=>{seatDebugKey="";updateSeatDebug();if(id==="seatDebugLayer"){const l=seatedModel?.layers.find(l=>l.id===el(id).value);if(l)seatDebugCenter(l.x+l.w/2,l.y+l.h/2);}});
 for(const id of ["seatGazeX","seatGazeY"])el(id).addEventListener("input",()=>{seatDebugKey="";updateSeatDebug();});
 el("seatGazeReset").onclick=()=>{el("seatGazeX").value="0";el("seatGazeY").value="0";seatDebugKey="";updateSeatDebug();};
 for(const id of ["seatLidR","seatLidL"])el(id).addEventListener("input",()=>{seatDebugKey="";updateSeatDebug();});
 for(const [id,v] of [["seatLidOpen",0],["seatLidHalf",.67],["seatLidClosed",1]])el(id).onclick=()=>{el("seatLidR").value=String(v);el("seatLidL").value=String(v);seatDebugKey="";updateSeatDebug();};
 el("seatMouthShape").onchange=el("seatLegacyLids").onchange=()=>{seatDebugKey="";updateSeatDebug();};
 el("seatFringeR").oninput=el("seatFringeL").oninput=el("seatFringeAmount").oninput=el("seatFringeFill").onchange=()=>{seatDebugKey="";updateSeatDebug();};
 el("seatFringeReset").onclick=()=>{el("seatFringeR").value=el("seatFringeL").value=el("seatFringeAmount").value="0";seatDebugKey="";updateSeatDebug();};
 el("seatDebugZoom").onchange=seatDebugSize;
 el("seatDebugFace").onclick=()=>seatDebugCenter(512,305);
 el("seatDebugFeet").onclick=()=>seatDebugCenter(512,1280);
 let contextLost=false,watchTimer=null;
 const status=s=>{el("status").textContent=contextLost?YV_RELOAD_MESSAGE:s;};
 el("reloadPage").onclick=()=>location.reload();
 function markContextLost(){
  if(contextLost)return;
  contextLost=true;initialized=false;armed=false;token++;phase="idle";seatDebugPanel.hidden=true;
  el("avatarWrap").style.removeProperty("--yv-gesture");el("avatarWrap").dataset.motion="off";
  if(resumeGate){resumeGate(false);resumeGate=null;}
  if(playing){const audio=playing;playing=null;audio.pause();audio.dispatchEvent(new Event("yv-stop"));}
  envelope=null;mouthOpen=false;level=0;blinkUntil=0;
  if(faceRAF){cancelAnimationFrame(faceRAF);faceRAF=0;}
  if(watchTimer!==null){clearInterval(watchTimer);watchTimer=null;}
  observer.disconnect();
  for(const id of ["play","pause","stop","test","health","selection","mascotPlay","mascotStop","avatarImport","avatarRemove","bodyImport","bodyRemove","seatedImport","seatedRemove","seatedUpgrade","mascotReset",...Object.keys(defaults)])el(id).disabled=true;
  el("reloadPage").hidden=false;
  el("diag").textContent="拡張機能との通信が無効になりました";
  status(YV_RELOAD_MESSAGE);
 }
 function runtimeReady(){
  if(contextLost)return false;
  if(!yvRuntimeAvailable(globalThis.chrome)){markContextLost();return false;}
  return true;
 }
 function sendRuntime(message){return yvBridgeCall(globalThis.chrome,api=>api.runtime.sendMessage(message),markContextLost);}
 function storageCall(method,...args){return yvBridgeCall(globalThis.chrome,api=>api.storage.local[method](...args),markContextLost);}

 let mascotPosition=null,mascotPositionLoaded=false,mascotDrag=null,mascotReactionUntil=0,mascotReaction="happy",mascotBubbleText="",mascotBubbleUntil=0;
 const dock=el("mascotDock"),avatarCanvas=el("avatarCanvas");
 avatarCanvas.tabIndex=0;avatarCanvas.setAttribute("title","クリックで反応、ドラッグで移動。全身表示では頭を左右になでると反応");
 function viewportSize(){return {width:window.innerWidth,height:window.innerHeight};}
 function dockSize(){const r=dock.getBoundingClientRect();return {width:r.width,height:r.height};}
 function positionMascot(){
  if(dock.hidden||mascotDrag)return;
  const v=viewportSize(),b=dockSize(),p=mascotPosition?mascotClamp(mascotPosition,v,b):mascotDefault(v,b);
  dock.style.left=p.x+"px";dock.style.top=p.y+"px";
 }
 function saveMascotPosition(){
  storageCall("set",{yvMascotPosition:mascotPosition}).catch(()=>{});
 }
 function layoutMascot(){
  const wrap=el("avatarWrap"),detached=!!cfg.mascot;
  const parent=detached?dock:el("avatarInline");
  if(wrap.parentElement!==parent){if(detached)dock.prepend(wrap);else parent.append(wrap);}
  const full=useFullBody(),ratio=full?1.5:1;
  dock.hidden=!(detached&&cfg.avatar&&(atlasImage||full));dock.dataset.fullbody=String(full);
  const size=detached?mascotDisplaySize(cfg.mascotSize,viewportSize(),ratio):144;
  avatarCanvas.style.width=size+"px";avatarCanvas.style.height=(size*ratio)+"px";avatarCanvas.style.border=full?"0":"1px solid #d9c8e8";avatarCanvas.style.borderRadius=full?"0":"16px";
  dock.style.width=(size+14)+"px";
  if(!dock.hidden)positionMascot();
 }
 function mascotVisible(){return cfg.mascot?!dock.hidden:!el("body").hidden;}
 function showMascotBubble(text,ms=3000){
  mascotBubbleText=text;mascotBubbleUntil=Date.now()+ms;updateMascotBubble();
 }
 function updateMascotBubble(){
  const bubble=el("mascotBubble"),show=Date.now()<mascotBubbleUntil&&!!mascotBubbleText;
  if(bubble.hidden===show){bubble.hidden=!show;positionMascot();}
  if(bubble.textContent!==(show?mascotBubbleText:"")){bubble.textContent=show?mascotBubbleText:"";positionMascot();}
 }
 function reactMascot(){
  if(phase!=="idle"||generating())return;
  const sleepy=avatarState==="sleeping";
  avatarActivity=Date.now();
  const reactions=[["happy","ふふっ、嬉しいのじゃ！"],["shy","も、もう……照れるのじゃ。"],["affectionate","そばにおるぞ。"],["surprised","ほわっ！？"]];
  const r=sleepy?["surprised","ふぁ……おはようなのじゃ。"]:reactions[Math.floor(Math.random()*reactions.length)];
  mascotReaction=r[0];mascotReactionUntil=Date.now()+2800;setAvatar(r[0]);showMascotBubble(r[1],2800);
 }
 avatarCanvas.addEventListener("pointerdown",e=>{
  if(!cfg.mascot||!e.isPrimary||e.button!==0)return;
  const r=dock.getBoundingClientRect();
  mascotDrag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top,moved:false};
  avatarCanvas.setPointerCapture(e.pointerId);e.preventDefault();
 });
 avatarCanvas.addEventListener("pointermove",e=>{
  const d=mascotDrag;if(!d||d.id!==e.pointerId)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.moved&&!mascotIsDrag(dx,dy))return;
  d.moved=true;dock.dataset.dragging="true";
  const p=mascotClamp({x:d.left+dx,y:d.top+dy},viewportSize(),dockSize());
  dock.style.left=p.x+"px";dock.style.top=p.y+"px";
 });
 function finishMascotDrag(e,cancel=false){
  const d=mascotDrag;if(!d||d.id!==e.pointerId)return;
  mascotDrag=null;dock.dataset.dragging="false";
  if(d.moved){mascotPositionLoaded=true;const r=dock.getBoundingClientRect();mascotPosition=mascotClamp({x:r.left,y:r.top},viewportSize(),dockSize());saveMascotPosition();positionMascot();}
  else if(!cancel)reactMascot();
 }
 avatarCanvas.addEventListener("pointerup",e=>finishMascotDrag(e));
 avatarCanvas.addEventListener("pointercancel",e=>finishMascotDrag(e,true));
 avatarCanvas.addEventListener("lostpointercapture",e=>finishMascotDrag(e,true));
 avatarCanvas.addEventListener("click",()=>{if(!cfg.mascot)reactMascot();});
 avatarCanvas.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();reactMascot();}});
 el("mascotReset").onclick=()=>{mascotPosition=null;mascotPositionLoaded=true;positionMascot();saveMascotPosition();status("雪月の表示位置を戻しました");};
 el("mascotSettings").onclick=()=>el("collapse").click();
 el("mascotPlay").onclick=()=>el("play").click();
 el("mascotStop").onclick=()=>el("stop").click();
 window.addEventListener("resize",()=>{layoutMascot();ensureFaceLoop();});
 storageCall("get","yvMascotPosition").then(v=>{
  if(mascotPositionLoaded)return;
  mascotPositionLoaded=true;
  const p=v.yvMascotPosition;
  if(Number.isFinite(p?.x)&&Number.isFinite(p?.y))mascotPosition={x:p.x,y:p.y};
  positionMascot();
 }).catch(()=>{});
 const avatarFaces={
  neutral:[0,"通常"],happy:[1,"喜び"],shy:[2,"照れ"],surprised:[3,"驚き"],
  sad:[4,"悲しみ"],angry:[5,"怒り"],affectionate:[6,"親しみ"],thinking:[7,"考え中"],sleeping:[8,"うとうと"]
 };
 let atlasImage=null,avatarState="neutral",avatarRendered="",avatarActivity=Date.now(),avatarLoadSeq=0,avatarSource="none";
 let envelope=null,faceRAF=0,blinkUntil=0,nextBlink=0,mouthOpen=false,level=0;
 let bodyImage=null,bodyLoadSeq=0,lastBodyFrame=0,seatedModel=null,seatedSeq=0;
 let earReactionAt=-Infinity,earReactionDirection=0;
 let petGesture=null,petStarted=-Infinity,petUntil=0,petCooldownUntil=0;
 function cancelPetting(){petGesture=null;petUntil=0;}
 function petAllowed(){return cfg.petting&&cfg.avatar&&cfg.avatarMotion&&useFullBody()&&(useSeated()||bodyImage?.naturalHeight>=3072)&&!reducedMotion.matches&&!document.hidden&&mascotVisible()&&!mascotDrag&&phase==="idle"&&!seenGenerating;}
 function petAmount(now){return petAllowed()&&now<petUntil?petMotion(now-petStarted,petUntil-petStarted):0;}
 avatarCanvas.addEventListener("pointermove",e=>{
  if(e.pointerType!=="mouse"||e.buttons!==0||!petAllowed()){petGesture=null;return;}
  const now=performance.now();if(now<petCooldownUntil){petGesture=null;return;}
  const r=avatarCanvas.getBoundingClientRect();if(!r.width||!r.height)return;
  const result=petStroke(petGesture,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,now);petGesture=result.state;
  if(!result.trigger||generating())return;
  petGesture=null;petStarted=now;petUntil=now+YV_PET_DURATION;petCooldownUntil=petUntil+900;
  avatarActivity=Date.now();mascotReaction="affectionate";mascotReactionUntil=Date.now()+YV_PET_DURATION;
  const lines=["ふふっ、くすぐったいのじゃ。","なんだか心がぽかぽかするのう。","ふふっ、気持ちよいのじゃ。"];
  setAvatar("affectionate");showMascotBubble(lines[Math.floor(Math.random()*lines.length)],YV_PET_DURATION);
 });
 avatarCanvas.addEventListener("pointerleave",()=>{petGesture=null;});
 avatarCanvas.addEventListener("pointerdown",()=>{cancelPetting();});
 avatarCanvas.addEventListener("pointerenter",e=>{if(e.pointerType!=="mouse"||!useFullBody()||mascotDrag||avatarState==="sleeping")return;const r=avatarCanvas.getBoundingClientRect();earReactionDirection=e.clientX<r.left+r.width/2?-1:1;earReactionAt=performance.now();});
 function useSeated(){return seatedActive(cfg,seatedModel);}
 function useFullBody(){return !!(cfg.fullBody&&(useSeated()||bodyImage));}
 function refreshBody(){seatPhysicsState=null;gestureState=null;armState=null;legState=null;jointState=null;physicsState=null;cancelPetting();avatarRendered="";lastBodyFrame=0;blinkUntil=0;nextBlink=0;layoutMascot();renderAvatar();ensureFaceLoop();}
 function loadBody(data){return new Promise((resolve,reject)=>{
  if(typeof data!=="string"||!data.startsWith("data:image/png;base64,")||data.length>2000000){reject(Error("全身用PNGは1.4MB以下です"));return;}
  const img=new Image();img.onload=()=>((img.naturalWidth===1024&&[1536,3072,6144,7680].includes(img.naturalHeight))||hasAccessories(img))?resolve(img):reject(Error("全身用PNGは1024×1536・3072・6144・7680pxまたは1536・1537・1538・1539・1540・2048×7680pxです"));img.onerror=()=>reject(Error("全身画像を開けません"));img.src=data;
 });}
 el("bodyImport").onclick=()=>el("bodyFile").click();
 el("bodyFile").onchange=async()=>{
  const file=el("bodyFile").files?.[0];el("bodyFile").value="";if(!file)return;
  const seq=++bodyLoadSeq;
  try{if(file.size>1400000)throw Error("全身用PNGは1.4MB以下です");const data=await readAtlas(file),img=await loadBody(data);if(seq!==bodyLoadSeq)return;
   await storageCall("set",{yvBodyAtlas:data});if(seq!==bodyLoadSeq)return;bodyImage=img;cfg.fullBody=true;el("fullBody").checked=true;refreshBody();await storageCall("set",{yvSettings:cfg});status("全身素材を読み込みました");
  }catch(e){if(seq===bodyLoadSeq)status("全身画像エラー: "+e.message);}
 };
 el("bodyRemove").onclick=async()=>{const seq=++bodyLoadSeq;try{await storageCall("remove","yvBodyAtlas");if(seq!==bodyLoadSeq)return;bodyImage=null;refreshBody();status("従来の表情表示に戻しました");}catch(e){status("全身素材解除エラー: "+e.message);}};
 el("seatedImport").onclick=()=>el("seatedFile").click();
 el("seatedFile").onchange=async()=>{
  const file=el("seatedFile").files?.[0];el("seatedFile").value="";if(!file)return;
  const seq=++seatedSeq;
  try{
   if(file.size>YV_SEATED_MAX)throw Error("座りモデルは4MB以下です");
   const pack=JSON.parse(await file.text()),model=await seatedLoad(pack);if(seq!==seatedSeq)return;
   await storageCall("set",{yvSeatedModel:pack});if(seq!==seatedSeq)return;
   seatedModel=model;cfg.seatedMode=true;cfg.fullBody=true;el("seatedMode").checked=true;el("fullBody").checked=true;
   refreshBody();await storageCall("set",{yvSettings:cfg});status(model.fullMatteRefined?"座りモデルを読み込みました。全体の輪郭・色かぶり補正済みです":model.hairMatteRefined?"座りモデルを読み込みました。左側の髪の輪郭・色かぶり補正済みです":model.edgeAlphaCleanup?"座りモデルを読み込みました。輪郭の半透明処理済みです":model.backgroundCleanup?"座りモデルを読み込みました。背景除去修正済みです":"座りモデルを読み込みました。従来素材は保持しています");
  }catch(e){if(seq===seatedSeq)status("座りモデルエラー: "+e.message);}
 };
 el("seatedRemove").onclick=async()=>{const seq=++seatedSeq;try{await storageCall("remove","yvSeatedModel");if(seq!==seatedSeq)return;seatedModel=null;seatDebugModel=null;seatDebugRest=null;cfg.seatedMode=false;el("seatedMode").checked=false;refreshBody();await storageCall("set",{yvSettings:cfg});status("従来モデルに戻しました");}catch(e){status("座りモデル解除エラー: "+e.message);}};
 el("seatedUpgrade").onclick=async()=>{
  if(seatedModel?.schemaVersion!==4||contextLost)return;
  const seq=++seatedSeq;el("seatedUpgrade").disabled=true;
  try{
   const stored=await storageCall("get","yvSeatedModel");
   const pack=await seatedUpgradeFace(stored.yvSeatedModel),model=await seatedLoad(pack);
   if(seq!==seatedSeq)return;
   await storageCall("set",{yvSeatedModel:pack});if(seq!==seatedSeq)return;
   seatedModel=model;cfg.seatedFreeze=true;el("seatedFreeze").checked=true;refreshBody();
   await storageCall("set",{yvSettings:cfg});status("顔の可視部分を48レイヤーへ分離しました。顔は固定表示です");
  }catch(e){if(seq===seatedSeq)status("顔分離エラー: "+e.message);}
  finally{if(!contextLost)el("seatedUpgrade").disabled=false;}
 };
 const initialSeatedSeq=seatedSeq;
 storageCall("get","yvSeatedModel").then(async v=>{if(!v.yvSeatedModel)return;const model=await seatedLoad(v.yvSeatedModel);if(initialSeatedSeq!==seatedSeq)return;seatedModel=model;refreshBody();}).catch(e=>status("座りモデル復元エラー: "+e.message));
 const initialBodySeq=bodyLoadSeq;
 storageCall("get","yvBodyAtlas").then(async v=>{if(!v.yvBodyAtlas)return;const img=await loadBody(v.yvBodyAtlas);if(bodyLoadSeq!==initialBodySeq)return;bodyImage=img;refreshBody();}).catch(()=>{});
 const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
 function avatarCell(mood){
  const [index,label]=avatarFaces[mood]||avatarFaces.neutral;
  return {index,label};
 }
 let rigPointer=null,rigPose=[0,0,0,0],rigAt=0,rigCanvas=null,rigFailed=false;
 let gestureState=null,armState=null,legState=null,jointState=null,physicsState=null,seatPhysicsState=null;
 window.addEventListener("pointermove",e=>{if(!contextLost&&cfg.gazeTracking&&e.pointerType==="mouse")rigPointer={x:e.clientX,y:e.clientY};},{passive:true});
 window.addEventListener("blur",()=>{rigPointer=null;});
 document.addEventListener("pointerout",e=>{if(!e.relatedTarget)rigPointer=null;},{passive:true});
 function rigFrame(now,canvas,moving,pet,face,emotion,voiceLevel){
  const supported=hasCheekHair(bodyImage)&&!rigFailed,headOn=supported&&moving&&cfg.headMotion,gazeOn=supported&&moving&&cfg.gazeTracking&&gazeAllowed(face,emotion,avatarState,pet);
  const look=gazeOn?gazeTarget(rigPointer,canvas.getBoundingClientRect()):[0,0];
  const head=headOn?headTarget(now/1000,avatarState,voiceLevel,pet,look[0]):[0,0];
  rigPose=smoothHeadRig(rigPose,[...head,...look],rigAt?now-rigAt:33,headOn,gazeOn);rigAt=now;
  return rigPose;
 }
 function renderAvatar(){
  const full=useFullBody(),show=!!(cfg.avatar&&(atlasImage||full)),animated=atlasImage?.naturalHeight===2160;
  const enabled=cfg.avatarMotion&&cfg.lipSync&&!reducedMotion.matches;
  const active=!!(playing&&!playing.paused&&!playing.ended);
  const blink=enabled&&animated&&avatarState!=="sleeping"&&performance.now()<blinkUntil;
  const mouth=enabled&&animated&&active&&mouthOpen;
  const wrap=el("avatarWrap");wrap.hidden=!show;
  if(dock.hidden===!!(cfg.mascot&&show)||wrap.parentElement!==(cfg.mascot?dock:el("avatarInline"))||dock.dataset.fullbody!==String(full))layoutMascot();el("avatarRemove").hidden=avatarSource!=="custom";el("bodyRemove").hidden=!bodyImage;el("seatedRemove").hidden=!seatedModel;el("seatedUpgrade").hidden=seatedModel?.schemaVersion!==4;
  const detail=useSeated()?"座り姿："+seatedModel.layers.length+"レイヤー・原寸合成":full?(hasJoints(bodyImage)?"全身：肘・膝・手首・独立髪・9表情":hasLegs(bodyImage)?"全身：独立脚・腕・袖・髪・鈴・9表情":hasArms(bodyImage)?"全身：独立腕・袖・髪・鈴・9表情":hasCheekHair(bodyImage)?"全身：頬横髪・独立髪・鈴・9表情":hasCords(bodyImage)?"全身：独立髪・紐付き鈴・房飾り・9表情":hasAccessories(bodyImage)?"全身：独立髪・鈴・房飾り・9表情":bodyImage.naturalHeight===7680?"全身：独立髪パーツ・9表情・瞬き・口パク":bodyImage.naturalHeight===6144?"全身：9表情・耳・尻尾・瞬き・口パク":bodyImage.naturalHeight===3072?"全身：耳・尻尾・瞬き・口パク":"全身試作：耳・尻尾（顔は固定）"):animated?"瞬き・口パク対応素材":atlasImage?"音量連動（静止画素材）":"表情画像未設定";
  if(el("avatarDetail").textContent!==detail)el("avatarDetail").textContent=detail;
  const mode=!cfg.avatarMotion||useSeated()&&cfg.seatedFreeze?"off":full&&cfg.gestureMotion?"emotion-body":active&&enabled?"voice":active?"talking":avatarState==="sleeping"?"sleeping":"idle";
  if(wrap.dataset.motion!==mode)wrap.dataset.motion=mode;
  wrap.style.setProperty("--yv-level",String(active&&enabled?level:0));
  if(!useSeated()||!show||!cfg.seatedDebug)seatDebugPanel.hidden=true;
  if(!show){seatPhysicsState=null;gestureState=null;armState=null;legState=null;jointState=null;physicsState=null;wrap.style.removeProperty("--yv-gesture");avatarRendered="";return;}
  if(!useSeated())seatPhysicsState=null;
  if(full){
   const canvas=avatarCanvas,now=performance.now(),moving=cfg.avatarMotion&&!reducedMotion.matches&&!document.hidden&&mascotVisible()&&!mascotDrag;
   const cw=useSeated()?1024:512,ch=useSeated()?1536:768;
   if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;avatarRendered="";}
   const pet=moving?petAmount(now):0;
   if(useSeated()){
    gestureState=null;armState=null;legState=null;jointState=null;physicsState=null;wrap.style.removeProperty("--yv-gesture");
    const seatMoving=moving&&!cfg.seatedFreeze;
    if(!seatMoving||!cfg.physicsMotion)seatPhysicsState=null;
    const key="seated:"+avatarState+":"+seatMoving+":"+cfg.hairMotion+":"+cfg.accessoryMotion+":"+cfg.legMotion+":"+cfg.lipSync+":"+cfg.seatedFringeMotion+":"+cfg.gazeTracking+":"+cfg.physicsMotion;
    if(avatarRendered!==key||(seatMoving&&now-lastBodyFrame>=33)){
     const pose=seatedPose(now/1000,avatarState,active?level:0,seatMoving&&enabled&&now<blinkUntil,pet,cfg,seatMoving);
     if(seatedModel.schemaVersion>=6&&seatMoving&&cfg.gazeTracking&&avatarState!=="sleeping"&&pet<.5)pose.gaze=gazeTarget(rigPointer,canvas.getBoundingClientRect());
     if(seatedModel.schemaVersion>=7&&seatMoving&&cfg.lipSync){const close=avatarState==="sleeping"?1:Math.max(seatedBlinkAmount(now,blinkUntil),pet>.75?1:0);pose.lids=[close,close];}
     if(seatedModel.schemaVersion>=8){seatedModel.mouthStage=seatMoving&&cfg.lipSync?seatedMouthStage(level,active,seatedModel.mouthStage):undefined;pose.mouthShape=seatedModel.mouthStage;}
     if(seatMoving&&cfg.hairMotion&&cfg.seatedFringeMotion&&seatedModel.schemaVersion>=15)pose.fringe=seatedFringeIdle(now/1000,avatarState,active?level:0,pet);
     const secondary=seatedPhysicsStep(seatPhysicsState,now,pose,cfg,seatMoving&&cfg.physicsMotion);seatPhysicsState=secondary.state;
     seatedDraw(canvas.getContext("2d"),seatedModel,secondary.pose,true);
     avatarRendered=key;lastBodyFrame=now;const label=avatarCell(avatarState).label;el("avatarMood").textContent=label;canvas.setAttribute("aria-label","雪月（座り姿）："+label);
    }
    updateSeatDebug();return;
   }
   if(!moving||!cfg.gestureMotion){gestureState=null;wrap.style.removeProperty("--yv-gesture");}
   if(!moving||!cfg.armMotion||!hasArms(bodyImage))armState=null;
   if(!moving||!cfg.legMotion||!hasLegs(bodyImage))legState=null;
   if(!moving||!cfg.jointMotion||!hasJoints(bodyImage))jointState=null;
   if(!moving||!cfg.physicsMotion)physicsState=null;
   const eyes=pet>0?petEyes(now-petStarted):"normal";
   const face=bodyFaceFrame(bodyImage.naturalHeight>=3072,avatarState==="sleeping"||eyes==="closed"||eyes==="normal"&&enabled&&moving&&now<blinkUntil,enabled&&moving&&active&&mouthOpen);
   const emotion=bodyEmotionFrame(bodyImage.naturalHeight>=6144,eyes==="half"?8:avatarCell(avatarState).index,face);
   const key="body:"+avatarState+":"+moving+":"+face+":"+emotion+":"+cfg.hairMotion+":"+cfg.accessoryMotion+":"+cfg.sleeveMotion+":"+cfg.ribbonMotion+":"+cfg.headMotion+":"+cfg.gazeTracking+":"+cfg.gestureMotion+":"+cfg.armMotion+":"+cfg.legMotion+":"+cfg.jointMotion+":"+cfg.physicsMotion;
   if(avatarRendered!==key||(moving&&now-lastBodyFrame>=33)){
    if(moving&&cfg.gestureMotion){gestureState=gestureStep(gestureState,now,avatarState,active&&cfg.lipSync?level:0,pet);wrap.style.setProperty("--yv-gesture",gestureTransform(gestureState.pose));}
    const reaction=moving&&avatarState!=="sleeping"?earReaction((now-earReactionAt)/1000,earReactionDirection):0;
    const hair=hairSway(now/1000,avatarState,active&&cfg.lipSync?level:0,pet,moving&&cfg.hairMotion);
    const bangs=bangSway(now/1000,avatarState,active&&cfg.lipSync?level:0,pet,moving&&cfg.hairMotion);
    const accessories=hasAccessories(bodyImage)?accessoryAngles(now/1000,avatarState,active&&cfg.lipSync?level:0,pet,moving&&cfg.accessoryMotion):[0,0,0,0];
    const sleeves=sleeveSway(now/1000,avatarState,active&&cfg.lipSync?level:0,pet,moving&&cfg.sleeveMotion&&hasCords(bodyImage));
    const ribbons=ribbonSway(now/1000,avatarState,active&&cfg.lipSync?level:0,pet,moving&&cfg.ribbonMotion&&hasCords(bodyImage));
    const cheekHair=cheekHairAngles(now/1000,avatarState,active&&cfg.lipSync?level:0,pet,moving&&cfg.hairMotion&&hasCheekHair(bodyImage));
    const pose=rigFrame(now,canvas,moving,pet,face,emotion,active&&cfg.lipSync?level:0);
    armState=armStep(armState,now,avatarState,active&&cfg.lipSync?level:0,pet,moving&&cfg.armMotion&&hasArms(bodyImage));
    legState=legStep(legState,now,avatarState,active&&cfg.lipSync?level:0,pet,moving&&cfg.legMotion&&hasLegs(bodyImage));
    jointState=jointStep(jointState,now,avatarState,active&&cfg.lipSync?level:0,pet,moving&&cfg.jointMotion&&hasJoints(bodyImage),cfg.armMotion,cfg.legMotion);
    const angles=bodyAngles(now/1000,avatarState,active&&cfg.lipSync?level:0,moving,reaction,pet);
    physicsState=physicsStep(physicsState,now,physicsRoot(gestureState?.pose,pose,armState.pose,legState.pose,jointState.pose),moving&&cfg.physicsMotion,{
     hair:cfg.hairMotion,bangs:cfg.hairMotion,cheekHair:cfg.hairMotion&&hasCheekHair(bodyImage),
     accessories:cfg.accessoryMotion&&hasAccessories(bodyImage),sleeves:cfg.sleeveMotion&&hasCords(bodyImage),ribbons:cfg.ribbonMotion&&hasCords(bodyImage),tail:true
    },(avatarState==="sleeping"?.2:1)*(1-.7*pet));
    const finalAngles=angles.slice();finalAngles[0]=physicsMix([angles[0]],physicsState,"tail")[0];
    const args=[bodyImage,finalAngles,face,emotion,physicsMix(hair,physicsState,"hair"),physicsMix(bangs,physicsState,"bangs"),physicsMix(accessories,physicsState,"accessories"),physicsMix(sleeves,physicsState,"sleeves"),physicsMix(ribbons,physicsState,"ribbons"),physicsMix(cheekHair,physicsState,"cheekHair"),armState.pose,legState.pose,jointState.pose];
    const ctx=canvas.getContext("2d");
    if(pose.some(n=>n!==0)){
     try{
      if(!rigCanvas){rigCanvas=document.createElement("canvas");rigCanvas.width=512;rigCanvas.height=768;}
      const rc=rigCanvas.getContext("2d",{willReadFrequently:true});
      drawBody(rc,...args);applyHeadRig(rc,pose,emotion);
      ctx.clearRect(0,0,512,768);ctx.drawImage(rigCanvas,0,0);
     }catch(e){rigFailed=true;rigPose=[0,0,0,0];drawBody(ctx,...args);status("首・視線の描画を停止しました: "+e.message);}
    }else drawBody(ctx,...args);
    lastBodyFrame=now;avatarRendered=key;
    const label=avatarCell(avatarState).label;el("avatarMood").textContent=label;canvas.setAttribute("aria-label","雪月："+label);
   }
   return;
  }
  gestureState=null;armState=null;legState=null;jointState=null;physicsState=null;wrap.style.removeProperty("--yv-gesture");
  if(avatarCanvas.width!==180||avatarCanvas.height!==180){avatarCanvas.width=180;avatarCanvas.height=180;avatarRendered="";}
  const key=avatarState+":"+blink+":"+mouth;
  if(avatarRendered===key)return;
  const cell=avatarCell(avatarState),frame=avatarFrame(cell.index,{animated,blink,mouth});
  const canvas=el("avatarCanvas"),ctx=canvas.getContext("2d");
  ctx.clearRect(0,0,180,180);ctx.drawImage(atlasImage,frame.x,frame.y,180,180,0,0,180,180);
  el("avatarMood").textContent=cell.label;canvas.setAttribute("aria-label","雪月："+cell.label);
  avatarRendered=key;
 }
 function faceLoop(now){
  faceRAF=0;if(contextLost)return;
  if(!cfg.avatar||!cfg.avatarMotion||(!useFullBody()&&(!cfg.lipSync||!atlasImage))||document.hidden||!mascotVisible()||reducedMotion.matches){level=0;mouthOpen=false;blinkUntil=0;renderAvatar();return;}
  const active=!!(playing&&!playing.paused&&!playing.ended);
  level=active?speechLevel(envelope,playing.currentTime):0;
  mouthOpen=active&&nextMouthOpen(mouthOpen,level);
  if(avatarState==="sleeping"){blinkUntil=0;nextBlink=0;}
  else if(cfg.lipSync&&(useFullBody()?(useSeated()||bodyImage?.naturalHeight>=3072):atlasImage?.naturalHeight===2160)){
   if(!nextBlink)nextBlink=now+2500+Math.random()*2500;
   if(now>=nextBlink){blinkUntil=now+(useSeated()&&seatedModel?.schemaVersion>=7?YV_SEATED_BLINK_MS:140);nextBlink=now+3000+Math.random()*3500;}
  }
  renderAvatar();
  if(useFullBody()||active||atlasImage?.naturalHeight===2160)faceRAF=requestAnimationFrame(faceLoop);
 }
 function ensureFaceLoop(){
  if(contextLost)return;
  if(!faceRAF&&cfg.avatar&&cfg.avatarMotion&&(useFullBody()||cfg.lipSync&&atlasImage)&&!document.hidden&&mascotVisible()&&!reducedMotion.matches&&(useFullBody()||atlasImage?.naturalHeight===2160||playing&&!playing.paused&&!playing.ended))faceRAF=requestAnimationFrame(faceLoop);
 }
 function resetFaceAudio(){envelope=null;level=0;mouthOpen=false;renderAvatar();}
 document.addEventListener("visibilitychange",()=>{if(document.hidden){if(faceRAF)cancelAnimationFrame(faceRAF);faceRAF=0;level=0;mouthOpen=false;blinkUntil=0;renderAvatar();}else{nextBlink=0;ensureFaceLoop();}});
 reducedMotion.addEventListener("change",()=>{renderAvatar();ensureFaceLoop();});
 function setAvatar(mood){avatarState=Object.hasOwn(avatarFaces,mood)?mood:"neutral";renderAvatar();ensureFaceLoop();}
 function avatarIdle(){cancelPetting();avatarActivity=Date.now();mascotReactionUntil=0;setAvatar("neutral");}
 function loadAtlas(data,bundled=false){
  return new Promise((resolve,reject)=>{
   if(typeof data!=="string"||(!bundled&&(!data.startsWith("data:image/png;base64,")||data.length>8000000))||(bundled&&data!==chrome.runtime.getURL("assets/yuzuki-expressions.png"))){reject(Error("540×540または540×2160の専用PNGを選択してください"));return;}
   const img=new Image();
   img.onload=()=>{if(img.naturalWidth!==540||![540,2160].includes(img.naturalHeight))reject(Error("専用画像は540×540または540×2160pxです"));else resolve(img);};
   img.onerror=()=>reject(Error("画像を開けません"));
   img.src=data;
  });
 }
 function readAtlas(file){
  return new Promise((resolve,reject)=>{
   if(!file||file.type!=="image/png"||file.size>5500000){reject(Error("専用PNGを選択してください（5.5MB以下）"));return;}
   const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error("画像の読み込みに失敗しました"));reader.readAsDataURL(file);
  });
 }
 el("avatarImport").onclick=()=>el("avatarFile").click();
 el("avatarFile").onchange=async()=>{
  const file=el("avatarFile").files?.[0];el("avatarFile").value="";
  if(!file)return;
  const seq=++avatarLoadSeq;
  try{
   const data=await readAtlas(file),img=await loadAtlas(data);
   if(seq!==avatarLoadSeq)return;
   await storageCall("set",{yvAvatarAtlas:data});
   if(seq!==avatarLoadSeq)return;
   atlasImage=img;avatarSource="custom";avatarRendered="";avatarIdle();status("雪月の表情画像を読み込みました");
  }catch(e){if(seq===avatarLoadSeq)status("画像エラー: "+e.message);}
 };
 async function useDefaultAtlas(seq){
  try{
   const img=await loadAtlas(chrome.runtime.getURL("assets/yuzuki-expressions.png"),true);
   if(seq!==avatarLoadSeq)return false;
   atlasImage=img;avatarSource="bundled";avatarRendered="";renderAvatar();ensureFaceLoop();return true;
  }catch{
   if(seq===avatarLoadSeq){atlasImage=null;avatarSource="none";avatarRendered="";renderAvatar();}
   return false;
  }
 }
 el("avatarRemove").onclick=async()=>{
  const seq=++avatarLoadSeq;
  try{
   await storageCall("remove","yvAvatarAtlas");
   const ok=await useDefaultAtlas(seq);
   if(seq===avatarLoadSeq)status(ok?"既定の表情画像に戻しました":"既定画像がありません。表情画像を読み込んでください");
  }catch(e){if(seq===avatarLoadSeq)status("画像解除エラー: "+e.message);}
 };
 const initialAtlasSeq=avatarLoadSeq;
 storageCall("get","yvAvatarAtlas").then(async v=>{
  if(v.yvAvatarAtlas){
   try{
    const img=await loadAtlas(v.yvAvatarAtlas);
    if(initialAtlasSeq!==avatarLoadSeq)return;
    atlasImage=img;avatarSource="custom";avatarRendered="";renderAvatar();ensureFaceLoop();return;
   }catch{}
  }
  if(initialAtlasSeq===avatarLoadSeq)await useDefaultAtlas(initialAtlasSeq);
 }).catch(()=>{if(initialAtlasSeq===avatarLoadSeq)useDefaultAtlas(initialAtlasSeq);});
 const selectors={
  assistant:'[data-message-author-role="assistant"],[data-author-role="assistant"],[data-role="assistant"],[data-turn="assistant"],[data-testid="conversation-turn-assistant"]',
  user:'[data-message-author-role="user"],[data-author-role="user"],[data-role="user"],[data-turn="user"],[data-testid="conversation-turn-user"]'
 };
 const turnSelector='[data-testid^="conversation-turn-"],article,[data-turn-id]';
 const actionSelector='[data-testid="good-response-turn-action-button"],[data-testid="bad-response-turn-action-button"],[data-testid="read-aloud-turn-action-button"],[data-testid="regenerate-turn-action-button"],button[aria-label="Good response"],button[aria-label="Bad response"],button[aria-label="Read aloud"],button[aria-label="良い回答"],button[aria-label="悪い回答"],button[aria-label="読み上げ"]';
 let roots=[document],rootScanAt=0,detectionMode="none", cachedAnswer=null, knownAtArm=new Set(), previousCompleted=new Set(), anchorAtArm=null;
 let promptContext=null, promptByAnswer=new Map(), spokenIds=new Set();
 const nodeIds=new WeakMap();let nextNodeId=0;
 function localId(node){if(!nodeIds.has(node))nodeIds.set(node,"local-"+(++nextNodeId));return nodeIds.get(node);}
 const contentHints="p,li,blockquote,pre,h1,h2,h3,h4,[data-message-content],[data-testid=message-content],.markdown,.prose";
 function scanRoots(){
  if(Date.now()-rootScanAt<1500)return;
  rootScanAt=Date.now();roots=[document];
  for(let i=0;i<roots.length&&roots.length<100;i++){
   for(const node of roots[i].querySelectorAll("*")){
    if(node===host)continue;
    if(node.shadowRoot&&roots.length<100)roots.push(node.shadowRoot);
   }
  }
 }
 function queryDeep(selector){scanRoots();return roots.flatMap(r=>Array.from(r.querySelectorAll(selector)));}
 function visible(node){
  // display:contents itself has no client rectangles; children may still be visible.
  for(let n=node;n;n=n.parentElement||n.getRootNode()?.host||null){
   if(n.hidden||n.getAttribute("aria-hidden")==="true")return false;
   const style=getComputedStyle(n);
   if(style.display==="none"||style.visibility==="hidden"||style.visibility==="collapse")return false;
  }
  return true;
 }
 let lastEchoRemoved=0;
 const directBodySelector="[data-talvt-turn-state] > [data-spacing]";
 function talvtBody(turn){
  if(!turn)return null;
  const children=Array.from(turn.children);
  const toolbar=children.find(n=>n.classList.contains("turn-action-controls"));
  if(!toolbar||!toolbar.querySelector(actionSelector))return null;
  const bodies=children.filter(n=>n.hasAttribute("data-spacing"));
  return bodies.length===1?bodies[0]:null;
 }
 function bodyFromAction(action){
  return talvtBody(action?.closest("[data-talvt-turn-state]"));
 }
 function confirmedBodies(){
  return queryDeep(directBodySelector).filter(body=>{
   const turn=body.parentElement;
   return !!turn&&Array.from(turn.children).filter(n=>n.hasAttribute("data-spacing")).length===1&&Array.from(turn.children).some(n=>n.classList.contains("turn-action-controls")&&!!n.querySelector(actionSelector));
  });
 }
 function keyedTurns(){return queryDeep("[data-turn-key]");}
 function latest(role){
  if(role==="assistant"){
   const bodies=confirmedBodies();
   if(bodies.length){
    const last=bodies.at(-1),owner=last.closest("[data-turn-key]");
    if(queryDeep(selectors.user).some(n=>owner&&!owner.contains(n)&&!!(owner.compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING))){
     detectionMode="waiting-turn";return null;
    }
    detectionMode="direct-spacing";return last;
   }
   if(keyedTurns().length){detectionMode="waiting-turn";return null;}
  }
  const candidates=queryDeep(selectors[role]).filter(visible);
  if(candidates.length){
   if(role==="assistant")detectionMode="role";
   return candidates.filter(n=>!candidates.some(p=>p!==n&&p.contains(n))).at(-1)||null;
  }
  if(role==="assistant")detectionMode="none";
  return null;
 }
 function snapshot(node){
  if(!node)return null;
  const copy=document.createElement("div");
  const body=Array.from(node.querySelectorAll(".markdown,[data-message-content], [data-testid='message-content']"));
  if(node.matches(".markdown,[data-message-content],[data-testid='message-content']"))body.unshift(node);
  const targets=node.matches("[data-spacing]")?[node]:body.length?body.filter(n=>!body.some(p=>p!==n&&p.contains(n))):[node];
  function cloneVisible(n){
   if(n.nodeType===Node.TEXT_NODE)return n.cloneNode();
   if(n.nodeType!==Node.ELEMENT_NODE)return document.createDocumentFragment();
   if(n!==node&&(n.matches(selectors.user)||n.matches("pre,code,table,button,svg,script,style,textarea,input,select,nav,footer,[role=button],[aria-hidden=true],[hidden],.sr-only,.turn-action-controls,[data-testid*='citation'],[data-testid*='turn-action'],[data-message-author-role='user'],[data-turn='user']")||getComputedStyle(n).display==="none"))return document.createDocumentFragment();
   const out=document.createElement("span");
   if(n.matches("br"))out.append("\n");
   const source=n.shadowRoot||n;
   if(n.localName==="slot"){
    const assigned=n.assignedNodes({flatten:true});
    for(const child of assigned.length?assigned:n.childNodes)out.append(cloneVisible(child));
   }else for(const child of source.childNodes)out.append(cloneVisible(child));
   if(n.matches("p,li,h1,h2,h3,h4,blockquote,div,section,article"))out.append("\n");
   return out;
  }
  for(const part of targets)copy.append(cloneVisible(part),"\n");
  let text=cleanText(copy.textContent.replace(/^\s*(ChatGPT said:?|ChatGPT\s*の(?:発言|回答)[:：]?)\s*/i,""));
  if(!text&&node.hasAttribute("data-spacing")&&!node.querySelector(selectors.user)&&!node.querySelector("pre,code,table,button,input,textarea,select,script,style,[role=button],[aria-hidden=true],.turn-action-controls"))text=cleanText(node.innerText||"");
  return {id:node.closest("[data-turn-key]")?.getAttribute("data-turn-key")||node.getAttribute("data-message-id")||node.closest("[data-message-id]")?.getAttribute("data-message-id")||node.closest("[data-content-search-turn-key]")?.getAttribute("data-content-search-turn-key")||node.closest("[data-turn-id]")?.getAttribute("data-turn-id")||node.closest("[data-testid^='conversation-turn-']")?.getAttribute("data-testid")||localId(node),node,text};
 }
 function capturePrompt(target){
  const input=target?.closest?.('#prompt-textarea,[contenteditable=true][role=textbox],textarea[data-testid="prompt-textarea"]')||document.querySelector('#prompt-textarea,textarea[data-testid="prompt-textarea"],main [contenteditable=true][role=textbox]');
  const text=cleanText(input?.value??input?.innerText??"");
  if(!text)return;
  const known=new Set([...previousCompleted,...knownAnswers(),...keyedTurns().map(n=>n.getAttribute("data-turn-key")).filter(Boolean)]);
  promptContext={text,known,route:location.pathname};
 }
 function latestSnapshot(){
  const s=snapshot(latest("assistant"));
  lastEchoRemoved=0;
  if(!s)return null;
  if(promptContext&&!promptContext.known.has(s.id)&&(promptContext.route===location.pathname||promptContext.route==="/")){
   if(!promptByAnswer.has(s.id))promptByAnswer.set(s.id,promptContext.text);
  }
  const prompt=promptByAnswer.get(s.id);
  if(prompt){
   const filtered=stripPromptEcho(s.text,prompt);
   lastEchoRemoved=s.text.length-filtered.length;
   s.text=filtered;
  }
  return s;
 }
 function structuralInfo(n){
  return {tag:n.localName,
   classes:Array.from(n.classList).filter(v=>/^[a-zA-Z][a-zA-Z0-9_-]{0,45}$/.test(v)&&!/[0-9]{5}/.test(v)).slice(0,10),
   attrNames:Array.from(n.attributes).map(a=>a.name).filter(k=>/^(data-|aria-|role$)/.test(k)).slice(0,16),
   testid:(n.getAttribute("data-testid")||"").replace(/[^a-zA-Z_-]/g,"").slice(0,60),
   childCount:n.children.length,paragraphs:n.querySelectorAll("p").length,
   actions:n.querySelectorAll(actionSelector).length,textLength:(n.innerText||"").length};
 }
 function diagnostics(){
  scanRoots();
  return {
   version:"0.6.27",seatedSchema:seatedModel?.schemaVersion||null,seatedLayerCount:seatedModel?.layers.length||0,seatedEdgeAlpha:!!seatedModel?.edgeAlphaCleanup,seatedHairMatteRefined:!!seatedModel?.hairMatteRefined,seatedFullMatteRefined:!!seatedModel?.fullMatteRefined,mascotDisplayedWidth:avatarCanvas.clientWidth,mascotDisplayedHeight:avatarCanvas.clientHeight,seatedFreeze:cfg.seatedFreeze,seatedFringeMotion:cfg.seatedFringeMotion,seatedDebug:cfg.seatedDebug,seatedMode:cfg.seatedMode,seatedLoaded:!!seatedModel,seatedActive:useSeated(),physicsMotion:cfg.physicsMotion,physicsOffsets:physicsState?.offsets||null,jointAtlas:hasJoints(bodyImage),jointMotion:cfg.jointMotion,jointPose:jointState?.pose||null,legAtlas:hasLegs(bodyImage),legMotion:cfg.legMotion,legPose:legState?.pose||null,armAtlas:hasArms(bodyImage),armMotion:cfg.armMotion,armPose:armState?.pose||null,gestureMotion:cfg.gestureMotion,gesturePose:gestureState?.pose||null,headMotion:cfg.headMotion,gazeTracking:cfg.gazeTracking,headRigSupported:hasCheekHair(bodyImage),headRigFailed:rigFailed,cheekHairAtlas:hasCheekHair(bodyImage),ribbonMotion:cfg.ribbonMotion,ribbonSupported:hasCords(bodyImage),sleeveMotion:cfg.sleeveMotion,sleeveSupported:hasCords(bodyImage),cordAtlas:hasCords(bodyImage),accessoryAtlas:hasAccessories(bodyImage),accessoryMotion:cfg.accessoryMotion,runtimeAvailable:yvRuntimeAvailable(globalThis.chrome),contextLost,layeredHair:bodyImage?.naturalHeight===7680,bangMotion:cfg.hairMotion,petting:cfg.petting,hairMotion:cfg.hairMotion,petDurationMs:YV_PET_DURATION,fullBody:useFullBody(),fullBodyFace:bodyImage?.naturalHeight>=3072,fullBodyEmotions:bodyImage?.naturalHeight>=6144,mascot:cfg.mascot,mascotSize:cfg.mascotSize,avatarLoaded:!!atlasImage,avatarSource,avatarState,animatedAtlas:atlasImage?.naturalHeight===2160,lipSync:cfg.lipSync,envelopeWindows:envelope?.values.length||0,prefetch:true,spokenCount:spokenIds.size,promptEchoRemoved:lastEchoRemoved,mode:detectionMode,roots:roots.length, directSpacing:queryDeep(directBodySelector).length, directChecks:queryDeep(directBodySelector).slice(-5).map(n=>({spacingSiblings:Array.from(n.parentElement.children).filter(c=>c.hasAttribute("data-spacing")).length,toolbarSiblings:Array.from(n.parentElement.children).filter(c=>c.classList.contains("turn-action-controls")).length,toolbarActions:Array.from(n.parentElement.children).filter(c=>c.classList.contains("turn-action-controls")).reduce((sum,c)=>sum+c.querySelectorAll(actionSelector).length,0),renderedLength:(n.innerText||"").length,extractedLength:snapshot(n)?.text?.length||0})), actionBodies:confirmedBodies().length, actionChecks:queryDeep(actionSelector).slice(-6).map(n=>({toolbar:!!n.closest(".turn-action-controls"),turn:!!n.closest("[data-talvt-turn-state]"),owner:!!n.closest("[data-turn-key]"),body:!!bodyFromAction(n),extractedLength:snapshot(bodyFromAction(n))?.text?.length||0})), keyedTurns:keyedTurns().length, latestLength:latestSnapshot()?.text?.length||0, talvt:queryDeep("[data-talvt-turn-state]").length, talvtBodies:queryDeep("[data-talvt-turn-state]").map(talvtBody).filter(Boolean).length,
   talvtChecks:queryDeep("[data-talvt-turn-state]").slice(-5).map(t=>({owner:!!t.closest("[data-turn-key],[data-virtualized-turn]"),connected:t.isConnected,children:Array.from(t.children).map(n=>({tag:n.localName,spacing:n.hasAttribute("data-spacing"),toolbar:n.matches(".turn-action-controls"),actions:n.querySelectorAll(actionSelector).length,hidden:n.hidden,ariaHidden:n.getAttribute("aria-hidden"),textLength:(n.innerText||"").length})),extractedLength:snapshot(talvtBody(t))?.text?.length||0})),
   actionPaths:queryDeep(actionSelector).slice(-3).map(action=>{const chain=[];for(let n=action,i=0;n&&i<8;n=n.parentElement,i++){chain.push({node:structuralInfo(n),previous:n.previousElementSibling?structuralInfo(n.previousElementSibling):null});if(n.matches("main,body"))break;}return chain;}),
   assistant:queryDeep(selectors.assistant).length,user:queryDeep(selectors.user).length,
   turns:queryDeep(turnSelector).length,actions:queryDeep(actionSelector).length,
   markdown:queryDeep(".markdown").length,main:queryDeep("main").length,
   roleValues:[...new Set(queryDeep("[data-message-author-role],[data-author-role],[data-turn]").flatMap(n=>["data-message-author-role","data-author-role","data-turn"].map(k=>n.getAttribute(k))).filter(v=>v&&/^[a-zA-Z_-]{1,32}$/.test(v)))].slice(0,20)
  };
 }
 function generating(){
  return !!document.querySelector('button[data-testid="stop-button"],button[data-testid="stop-generating-button"],button[aria-label="Stop generating"],button[aria-label="Stop streaming"],button[aria-label="生成を停止"],button[aria-label="応答を停止"]');
 }
 function sync(){
  for(const k of ["auto","emotion","avatar","avatarMotion","lipSync","mascot","fullBody","seatedMode","seatedFreeze","seatedFringeMotion","seatedDebug","petting","hairMotion","accessoryMotion","sleeveMotion","ribbonMotion","headMotion","gazeTracking","gestureMotion","armMotion","legMotion","jointMotion","physicsMotion"])el(k).checked=!!cfg[k];
  for(const k of ["volume","speed","steps","voice","chunk","mascotSize"])el(k).value=String(cfg[k]);
  el("vol").textContent=cfg.volume+"%";layoutMascot();renderAvatar();ensureFaceLoop();
 }
 storageCall("get","yvSettings").then(v=>{cfg={...defaults,...v.yvSettings};sync();initialized=true;status("準備完了。「音声テスト」で生成確認");}).catch(e=>status(String(e)));
 for(const k of Object.keys(defaults)){
  el(k).addEventListener("change",()=>{
   let v=["auto","emotion","avatar","avatarMotion","lipSync","mascot","fullBody","seatedMode","seatedFreeze","seatedFringeMotion","seatedDebug","petting","hairMotion","accessoryMotion","sleeveMotion","ribbonMotion","headMotion","gazeTracking","gestureMotion","armMotion","legMotion","jointMotion","physicsMotion"].includes(k)?el(k).checked:k==="voice"?el(k).value.trim():Number(el(k).value);
   if(k==="voice"&&!/^[a-zA-Z0-9_-]{1,64}$/.test(v)){status("音声IDが不正です");sync();return;}
   cfg[k]=v;if(["avatar","avatarMotion","fullBody","seatedMode","seatedFreeze","physicsMotion","hairMotion","accessoryMotion","seatedFringeMotion"].includes(k))seatPhysicsState=null;if(["petting","avatar","avatarMotion","fullBody","mascot","seatedMode"].includes(k))cancelPetting();if(k==="seatedMode"){avatarRendered="";lastBodyFrame=0;gestureState=null;armState=null;legState=null;jointState=null;physicsState=null;if(v&&!seatedModel)status("座りモデルを読み込むと切り替わります");}sync();storageCall("set",{yvSettings:cfg}).catch(e=>status(String(e)));
   if(playing){playing.volume=cfg.volume/100;playing.playbackRate=cfg.speed;}
   if(k==="auto"){armed=false;handled=sig;knownAtArm.clear();previousCompleted=knownAnswers();lastAnswerId=latestSnapshot()?.id||"";if(!v)stop(false);status(v?"自動読み上げON。次の回答を待っています":"自動読み上げOFF");}
  });
 }
 el("volume").addEventListener("input",()=>{el("vol").textContent=el("volume").value+"%";if(playing)playing.volume=Number(el("volume").value)/100;});
 function stop(show=true){
  if(!runtimeReady())return;
  token++;phase="idle";avatarIdle();
  if(resumeGate){resumeGate(false);resumeGate=null;}
  if(playing){playing.pause();playing.dispatchEvent(new Event("yv-stop"));playing=null;resetFaceAudio();}
  el("pause").textContent="一時停止";
  sendRuntime({type:"yv-cancel"}).catch(()=>{});
  if(show)status("停止しました");
 }
 async function playBytes(encoded,my){
  const raw=atob(encoded),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
  const url=URL.createObjectURL(new Blob([bytes],{type:"audio/wav"})),audio=new Audio(url);
  try{envelope=wavEnvelope(bytes);}catch{envelope=null;}mouthOpen=false;level=0;
  playing=audio;audio.volume=cfg.volume/100;audio.playbackRate=cfg.speed;
  for(const event of ["play","playing","pause","ended","waiting"])audio.addEventListener(event,()=>{if(playing===audio){renderAvatar();ensureFaceLoop();}});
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
  }finally{audio.pause();if(playing===audio){playing=null;resetFaceAudio();}URL.revokeObjectURL(url);}
 }
 async function speak(text){
  if(!runtimeReady())return;
  if(phase!=="idle"){status("停止してから再生してください");return;}
  if(!text){status("読み上げられる回答がありません");return;}
  const my=++token;lastText=text;const opts={...cfg};phase="generating";setAvatar("thinking");
  const parts=splitText(text,opts.chunk);
  if(!parts.length){phase="idle";avatarIdle();status("読み上げ対象の文章がありません");return;}
  function request(i){
   const mood=emotionFor(parts[i]);
   // Resolve errors as values immediately, including while the previous chunk plays.
   return Promise.resolve().then(()=>{
    if(my!==token)return {ok:false,error:"停止"};
    return sendRuntime({type:"yv-speak",text:parts[i],voice:opts.voice,steps:opts.steps,caption:opts.emotion?mood.caption:""});
   }).catch(e=>({ok:false,error:String(e.message||e)}));
  }
  let pending=request(0);
  try{
   for(let i=0;i<parts.length;i++){
    if(my!==token)return;
    phase="generating";setAvatar("thinking");
    status("生成待ち "+(i+1)+"/"+parts.length+" / "+(opts.emotion?emotionFor(parts[i]).name:"通常"));
    const result=await pending;
    pending=null;
    if(my!==token)return;
    if(!result?.ok)throw Error(result?.error||"APIから応答がありません");
    if(i+1<parts.length)pending=request(i+1);
    status("再生中 "+(i+1)+"/"+parts.length+(pending?" / 次の音声を先行生成":""));
    setAvatar(opts.emotion?emotionFor(parts[i]).name:"neutral");
    if(!await playBytes(result.audio,my))return;
   }
   if(my===token)status("読み上げ完了");
  }catch(e){if(my===token)status("エラー: "+e.message);}
  finally{
   if(my===token){
    if(pending)sendRuntime({type:"yv-cancel"}).catch(()=>{});
    phase="idle";avatarIdle();el("pause").textContent="一時停止";
   }
  }
 }
 el("play").onclick=()=>{
  if(phase!=="idle"){status("停止してから再生してください");return;}
  const s=latestSnapshot();
  if(generating()){status("回答の生成完了後にお試しください");return;}
  if(!s?.text){status("回答を取得できません。「音声テスト」でAPIを確認してください");return;}
  handled=s.id+"|"+s.text;spokenIds.add(s.id);armed=false;speak(s.text);
 };
 el("test").onclick=()=>speak("ふふっ、音声テストなのじゃ。わしの声が聞こえておるかのう？");
 el("selection").addEventListener("pointerdown",e=>e.preventDefault());
 el("selection").onclick=()=>{const selected=window.getSelection()?.toString().trim();if(!selected){status("読み上げたい文章を先に選択してください");return;}speak(cleanText(selected));};
 el("report").onclick=async()=>{const report=JSON.stringify(diagnostics());try{await navigator.clipboard.writeText(report);status("診断情報をコピーしました");}catch{status(report);}};
 el("pause").onclick=async()=>{
  if(!playing){status("再生中の音声がありません");return;}
  if(playing.paused){try{await playing.play();if(resumeGate){resumeGate(true);resumeGate=null;}el("pause").textContent="一時停止";status("再生中");}catch(e){status("再開できません: "+e.message);}}
  else{playing.pause();el("pause").textContent="再開";status("一時停止中");}
 };
 el("stop").onclick=()=>{armed=false;stop();};
 el("health").onclick=async()=>{try{const r=await sendRuntime({type:"yv-health"});status(r?.ok?"接続成功！":"接続失敗: "+(r?.error||"応答なし"));}catch(e){status("接続失敗: "+e.message);}};
 el("collapse").onclick=()=>{el("body").hidden=!el("body").hidden;el("collapse").textContent=el("body").hidden?"+":"−";ensureFaceLoop();};
 function knownAnswers(){
  return new Set(confirmedBodies().map(n=>n.closest("[data-turn-key]")?.getAttribute("data-turn-key")||snapshot(n)?.id).filter(Boolean));
 }
 function arm(current){
  if(!cfg.auto||armed)return;
  knownAtArm=new Set(previousCompleted);
  if(current?.id)knownAtArm.add(current.id);
  anchorAtArm=current?.node?.closest("[data-turn-key]")||current?.node||null;
  armed=true;pendingSince=Date.now();
 }
 function tick(){
  const now=Date.now(),live=latestSnapshot(),u=latest("user"),userKey=u?.getAttribute("data-message-id")||u?.closest("[data-turn-id]")?.getAttribute("data-turn-id")||u||null,g=generating();
  if(phase==="idle"){
   if(g){cancelPetting();avatarActivity=now;setAvatar("thinking");}
   else if(seenGenerating){avatarIdle();}
   else if(now<mascotReactionUntil)setAvatar(mascotReaction);
   else setAvatar(now-avatarActivity>=90000?"sleeping":"neutral");
  }
  updateMascotBubble();
  if(first||route!==location.pathname){
   const preserve=!first&&armed&&route==="/";
   if(!preserve){if(!first)stop(false);cachedAnswer=null;knownAtArm.clear();previousCompleted.clear();spokenIds.clear();promptByAnswer.clear();if(promptContext?.route!==location.pathname)promptContext=null;anchorAtArm=null;armed=false;}
   route=location.pathname;first=false;lastUser=userKey;seenGenerating=g;
   if(live?.text&&!preserve){cachedAnswer={id:live.id,text:live.text,mode:detectionMode,node:live.node};handled=live.id+"|"+live.text;}
   previousCompleted=knownAnswers();
   sig=cachedAnswer?cachedAnswer.id+"|"+cachedAnswer.text:"";changedAt=now;return;
  }
  const newUser=!!userKey&&userKey!==lastUser;
  if(cfg.auto&&(newUser||(g&&!seenGenerating))){
   if(!armed){arm(cachedAnswer);if(phase!=="idle")stop(false);}
  }
  if(userKey)lastUser=userKey;
  const s=live?.text?live:null,key=s?s.id+"|"+s.text:"";
  cachedAnswer=s?{id:s.id,text:s.text,mode:detectionMode,node:s.node}:null;
  const preview=s?.text||"（確定した回答を取得できていません）";
  if(el("preview").textContent!==preview)el("preview").textContent=preview;
  if(key!==sig){sig=key;changedAt=now;}
  if(!g&&seenGenerating)changedAt=now;
  el("diag").textContent="回答検知: "+(s?Array.from(s.text).length+"文字 ("+detectionMode+")":"なし ("+detectionMode+")")+" / "+(g?"回答生成中":armed?"次の回答待ち":cfg.auto?"自動ON":"自動OFF");
  // Do not speak an older virtualized turn or a detached partial answer.
  const owner=live?.node?.closest("[data-turn-key]")||live?.node;
  const afterAnchor=!anchorAtArm?.isConnected||!!(owner&&owner!==anchorAtArm&&(anchorAtArm.compareDocumentPosition(owner)&Node.DOCUMENT_POSITION_FOLLOWING));
  if(initialized&&cfg.auto&&armed&&!g&&live?.text&&s?.id===live.id&&key!==handled&&!spokenIds.has(live.id)&&!knownAtArm.has(live.id)&&afterAnchor&&now-changedAt>1800&&now-pendingSince>1800&&phase==="idle"){
   handled=key;spokenIds.add(live.id);armed=false;speak(s.text);
  }
  for(const id of knownAnswers())previousCompleted.add(id);
  seenGenerating=g;
 }
 function armFromComposer(target){
  cancelPetting();avatarActivity=Date.now();mascotReactionUntil=0;mascotBubbleUntil=0;if(phase==="idle")setAvatar("thinking");
  capturePrompt(target);
  if(!cfg.auto)return;
  const s=latestSnapshot();
  if(s?.text)handled=s.id+"|"+s.text;
  if(phase!=="idle")stop(false);
  armed=false;for(const n of keyedTurns()){const id=n.getAttribute("data-turn-key");if(id)previousCompleted.add(id);}for(const id of knownAnswers())previousCompleted.add(id);arm(s);
 }
 document.addEventListener("click",e=>{
  if(contextLost)return;
  if(e.target instanceof Element&&e.target.closest('button[data-testid="send-button"],button[aria-label="Send prompt"],button[aria-label="Send message"],button[aria-label="メッセージを送信"],button[aria-label="送信"]'))armFromComposer(e.target);
 },true);
 document.addEventListener("keydown",e=>{
  if(contextLost)return;
  if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&e.target instanceof Element&&e.target.closest('#prompt-textarea,[contenteditable=true][role=textbox],textarea[data-testid="prompt-textarea"],main [contenteditable=true],main textarea'))armFromComposer(e.target);
 },true);
 function safeTick(){try{if(!runtimeReady())return;tick();}catch(e){el("diag").textContent="回答検知エラー: "+e.message;}}
 let scheduled=false;
 const observer=new MutationObserver(records=>{
  if(!records.some(r=>r.target!==host&&!host.contains(r.target)))return;
  if(scheduled)return;
  scheduled=true;setTimeout(()=>{scheduled=false;safeTick();},150);
 });
 observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["data-talvt-turn-state","data-turn-key","aria-hidden"]});
 watchTimer=setInterval(safeTick,500);safeTick();
})();
