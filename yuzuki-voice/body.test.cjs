const test=require("node:test");const assert=require("node:assert/strict");const {bodyAngles,drawBody}=require("./body.js");
test("disabled motion",()=>assert.deepEqual(bodyAngles(1,"happy",1,false),[0,0,0]));
test("limited rotations",()=>{for(let t=0;t<20;t+=.03)assert.ok(bodyAngles(t,"happy",1).every(n=>Math.abs(n)<=3));});
test("layer order and balanced transforms",()=>{const a=[];const ctx=new Proxy({},{get:(_,k)=>(...v)=>a.push([k,...v])});drawBody(ctx,{},[0,0,0]);assert.deepEqual(a.filter(x=>x[0]==="drawImage").map(x=>x.slice(2,4)),[[512,0],[0,768],[512,768],[0,0]]);assert.equal(a.filter(x=>x[0]==="save").length,a.filter(x=>x[0]==="restore").length);});
