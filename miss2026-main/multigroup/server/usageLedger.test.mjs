import test from "node:test";import assert from "node:assert/strict";import {createUsageLedger} from "./usageLedger.mjs";
test("durable checkpoint replacement, restart baseline and independent guard thresholds",async()=>{
 const rows={old:{rest:100,sdk:20}};let now={rest:50,sdk:10},writes=0;
 const ledger=createUsageLedger({load:async()=>rows,save:async v=>{rows.boot=v;writes++;},current:()=>now,chatBytes:180,trendsBytes:250});
 await ledger.initialize();assert.equal(ledger.status().total,180);assert.equal(ledger.status().chatExceeded,true);assert.equal(ledger.status().trendsExceeded,false);
 await ledger.checkpoint();await ledger.checkpoint();assert.equal(writes,1);
 now={rest:130,sdk:10};await ledger.checkpoint();assert.equal(ledger.status().total,260);
 const resumed=createUsageLedger({load:async()=>rows,save:async()=>{},current:()=>({rest:0,sdk:0})});await resumed.initialize();assert.equal(resumed.status().total,260);
});
test("failed checkpoint is visible, retry recovers without duplicate counting",async()=>{
 let fail=true;const l=createUsageLedger({load:async()=>({}),save:async()=>{if(fail)throw Error("offline");},current:()=>({rest:9,sdk:1})});
 await l.initialize();await assert.rejects(l.checkpoint());assert.equal(l.status().healthy,false);fail=false;await l.checkpoint();assert.equal(l.status().healthy,true);assert.equal(l.status().total,10);
});
