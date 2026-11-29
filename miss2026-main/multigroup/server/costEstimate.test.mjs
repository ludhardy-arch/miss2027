import test from "node:test";import assert from "node:assert/strict";import {costEstimate} from "../../src/costEstimate.mjs";
test("costs use provider rates, bytes and a clearly separate cumulative Firebase estimate",()=>{
 const s={downloadedBytes:2e9,sdkSnapshotBytesEstimate:1e9,apiReplyBytes:1e9,uploadedBytes:1e9,socketReplyBytes:2e9,usage:{ready:true,rest:8e9,sdk:2e9}};
 const r=costEstimate(s,1);assert.equal(r.firebase,3);assert.equal(r.render,.6);assert.equal(r.total,3.6);assert.equal(r.cumulativeFirebase,10);assert.equal(r.level,"normal");
 assert.equal(costEstimate(s,.9).firebase,2.7);
});
test("missing telemetry is unknown rather than a fabricated zero bill",()=>{
 assert.equal(costEstimate(null),null);assert.equal(costEstimate({downloadedBytes:0}).total,null);assert.equal(costEstimate({downloadedBytes:NaN}),null);
 assert.equal(costEstimate({downloadedBytes:20e9,apiReplyBytes:0,uploadedBytes:0}).level,"critical");
});
