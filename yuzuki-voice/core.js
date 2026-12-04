"use strict";
function cleanText(s) {
 return String(s||"").replace(/https?:\/\/[^\s、。！？）】]+/gi,"").replace(/```[\s\S]*?```/g,"").replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,"").replace(/[ \t]+/g," ").replace(/\n{2,}/g,"\n").trim();
}

function splitText(s,max=140) {
 const chars=Array.from(cleanText(s)), result=[]; let start=0;
 while(start<chars.length){
  let end=Math.min(start+max,chars.length);
  if(end<chars.length){
   let best=-1, fallback=-1;
   for(let i=start;i<end;i++){
    if(/[。！？!?\n]/.test(chars[i]))best=i+1;
    if(/[、，,；; ]/.test(chars[i]))fallback=i+1;
   }
   if(best>start)end=best;
   else if(fallback>start+Math.floor(max/2))end=fallback;
  }
  const part=chars.slice(start,end).join("").trim();if(part)result.push(part);start=end;
 }
 return result;
}

function emotionFor(s) {
 const rules=[
 ["surprised",/ほわっ|ひゃうっ|びっくり|まさか|！？|!?\?!/,"驚いた様子で、自然な抑揚をつけて話す。"],
 ["shy",/照れ|恥ずかし|そ、そんな|も、もう/,"少し照れた柔らかな声で、自然に間を取りながら話す。"],
 ["sad",/寂しい|悲しい|切ない|つらかった|残念じゃ/,"静かで切なげな声で、優しくゆっくり話す。"],
 ["angry",/こらっ|許せぬ|よくないことじゃろ|怒っておる/,"少し語気を強めつつ、優しさを残して話す。"],
 ["happy",/嬉しい|やった|楽しみ|すごいのじゃ|おおっ|成功じゃ/,"嬉しそうに明るく、声を弾ませて話す。"],
 ["affectionate",/ふふっ|一緒に|おかえり|お疲れさま/,"親しみを込めて、柔らかく穏やかに話す。"]
 ];
 for(const [name,re,caption] of rules)if(re.test(s))return {name,caption};
 return {name:"neutral",caption:"穏やかで優しく、落ち着いた自然な抑揚で話す。"};
}

 // Remove only a complete leading copy of the just-submitted prompt, never
 // a quotation in the middle of the assistant answer.
 function stripPromptEcho(answer,prompt){
  const text=cleanText(answer), input=cleanText(prompt);
  if(!input)return text;
  if(text===input)return "";
  if(text.startsWith(input+"\n"))return text.slice(input.length).trim();
  return text;
 }

if(typeof module!=="undefined")module.exports={cleanText,splitText,emotionFor,stripPromptEcho};
