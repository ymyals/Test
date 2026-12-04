const test=require("node:test");
const assert=require("node:assert/strict");
const {cleanText,splitText,emotionFor}=require("./core.js");
test("remove URLs, code and emoji",()=>assert.equal(cleanText("こんにちは🦊 https://example.com\n"+String.fromCharCode(96).repeat(3)+"code"+String.fromCharCode(96).repeat(3)),"こんにちは"));
test("split respects sentence boundaries and length",()=>{
 const input="あ".repeat(55)+"。"+"い".repeat(70)+"！";
 const chunks=splitText(input,60);
 assert.equal(chunks.join(""),input);assert.ok(chunks.every(x=>Array.from(x).length<=60));assert.ok(chunks[0].endsWith("。"));
});
test("long unpunctuated text",()=>assert.deepEqual(splitText("あ".repeat(121),60).map(s=>s.length),[60,60,1]));
test("emotion rules",()=>{assert.equal(emotionFor("嬉しいのじゃ！").name,"happy");assert.equal(emotionFor("照れてしまうのじゃ").name,"shy");assert.equal(emotionFor("説明するぞ").name,"neutral");});

const {stripPromptEcho}=require('./core.js');
test('stripPromptEcho removes exact leading prompt only',()=>{assert.equal(stripPromptEcho("質問\n答えです","質問"),"答えです");assert.equal(stripPromptEcho("質問","質問"),"");assert.equal(stripPromptEcho("回答中に\n質問\nを引用","質問"),"回答中に\n質問\nを引用");assert.equal(stripPromptEcho("質問について答えます","質問"),"質問について答えます");assert.equal(stripPromptEcho("一行\n二行\n回答","一行\n二行"),"回答");});
