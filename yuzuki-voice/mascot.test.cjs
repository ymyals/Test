const test=require("node:test");
const assert=require("node:assert/strict");
const {mascotClamp,mascotDefault,mascotIsDrag}=require("./mascot.js");
test("clamps saved position",()=>assert.deepEqual(mascotClamp({x:-20,y:999},{width:1200,height:800},{width:214,height:250}),{x:8,y:542}));
test("default position",()=>assert.deepEqual(mascotDefault({width:1200,height:800},{width:214,height:250}),{x:696,y:460}));
test("small viewport",()=>assert.deepEqual(mascotClamp({x:100,y:100},{width:100,height:100},{width:200,height:200}),{x:0,y:0}));
test("drag threshold",()=>{assert.equal(mascotIsDrag(3,4),false);assert.equal(mascotIsDrag(6,0),true);});
