import test from "node:test";import assert from "node:assert/strict";import {conditionalWrite} from "./conditional.mjs";
test("unchanged authoritative state does not send a write",async()=>{
 const state={vote:"already recorded"};
 const r=await conditionalWrite({read:async()=>({state,etag:"a"}),write:async()=>{throw Error("unexpected write");},operation:root=>({state:root,result:{accepted:true,alreadyRecorded:true}})});
 assert.equal(r.body.alreadyRecorded,true);assert.equal(r.state,state);
});
