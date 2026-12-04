const test=require("node:test");
const assert=require("node:assert/strict");
const {wavEnvelope,speechLevel,nextMouthOpen,avatarFrame}=require("./motion.js");
test("silent and loud PCM16 windows",()=>{
 const b=Buffer.alloc(44+960*2);
 b.write("RIFF",0);b.writeUInt32LE(b.length-8,4);b.write("WAVEfmt ",8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(16000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write("data",36);b.writeUInt32LE(1920,40);
 for(let i=320;i<640;i++)b.writeInt16LE(16000,44+i*2);
 const e=wavEnvelope(b);assert.equal(e.values.length,3);assert.equal(speechLevel(e,0),0);assert.ok(speechLevel(e,.05)>.8);assert.equal(speechLevel(e,.1),0);assert.equal(wavEnvelope(b.subarray(0,-2)),null);
});
test("mouth threshold hysteresis",()=>{assert.equal(nextMouthOpen(false,.2),false);assert.equal(nextMouthOpen(true,.2),true);assert.equal(nextMouthOpen(true,.05),false);});
test("legacy and animated atlas frame coordinates",()=>{assert.deepEqual(avatarFrame(8,{animated:true,blink:true,mouth:true}),{x:360,y:1980});assert.deepEqual(avatarFrame(8,{animated:false,blink:true,mouth:true}),{x:360,y:360});});
