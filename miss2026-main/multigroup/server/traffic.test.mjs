import test from "node:test";
import assert from "node:assert/strict";
import {createTrafficLimiter,createWriteScheduler,trafficLane,TRAFFIC_LIMITS} from "./loadControl.mjs";
test("chat quota exhaustion leaves vote and admin quotas intact",()=>{
 let now=1;const t=createTrafficLimiter({clock:()=>now,limits:{...TRAFFIC_LIMITS,chat:100}});
 for(let i=0;i<100;i++)assert.equal(t.allow("chat","u"+i),true);
 assert.equal(t.allow("chat","extra"),false);
 for(let i=0;i<1500;i++){assert.equal(t.allow("vote","u"+i),true);assert.equal(t.allow("state","u"+i),true);}
 assert.equal(t.allow("admin","regie"),true);
 assert.equal(trafficLane("/admin/votes","POST",false),"registration");
 assert.equal(trafficLane("/admin/votes","POST",true),"admin");
 for(let i=1;i<12;i++)assert.equal(t.allow("vote","u0"),true);
 assert.equal(t.allow("vote","u0"),false);
 now+=60000;assert.equal(t.allow("chat","extra"),true);
});
test("queued admin then vote precede ordinary writes and chat",async()=>{
 const q=createWriteScheduler(),calls=[];let release;
 const first=q.run("chat",()=>new Promise(r=>{release=r;}));
 await Promise.resolve();
 const chat=q.run("chat",()=>calls.push("chat"));
 const normal=q.run("normal",()=>calls.push("normal"));
 const vote=q.run("vote",()=>calls.push("vote"));
 const admin=q.run("admin",()=>calls.push("admin"));
 release();await Promise.all([first,chat,normal,vote,admin]);
 assert.deepEqual(calls,["admin","vote","normal","chat"]);
});
test("expired queued work never executes",async()=>{
 const q=createWriteScheduler({waitMs:10});let release,executed=false;
 const first=q.run("normal",()=>new Promise(r=>{release=r;}));
 await Promise.resolve();
 const result=await q.run("chat",()=>{executed=true;});
 assert.equal(result.status,503);release();await first;assert.equal(executed,false);
});

import {createVoteQueue} from "./loadControl.mjs";
import {registerPublic,MAX_PLAYERS} from "./registration.mjs";
import {enterGame,castVote,advanceRound,publishFinal} from "./game.mjs";
import {conditionalWrite} from "./conditional.mjs";
import {CANDIDATES} from "../../src/data/candidates.js";
test("1000 fictional public players register, enter, vote three rounds and publish, without duplicate ballots",async()=>{
 const n=MAX_PLAYERS,ids=CANDIDATES.map(c=>c.id),first=ids.slice(0,12),five=first.slice(0,5);
 let root={rooms:{miss2027:{gameId:"load-test",tour:1,connectionsOpen:true,votesOpen:false,finaleStarted:false}},events:{miss2027:{}}},etag=0,writes=0;
 const change=operation=>conditionalWrite({operation,read:async()=>({state:root,etag:String(etag)}),write:async(next,match)=>{assert.equal(match,String(etag));root=next;etag++;writes++;return {ok:true,state:root};}});
 const q=createVoteQueue(change,{windowMs:0,maxBatch:64,maxPending:1800});
 const users=Array.from({length:n},(_,i)=>"player"+i);
 const all=async fn=>{const result=await Promise.all(users.map(uid=>q.enqueue(state=>fn(state,uid))));assert.equal(result.filter(x=>x.status===200).length,n);};
 await all((state,uid)=>registerPublic(state,{uid,pseudo:uid,now:1}));
 assert.equal(Object.keys(root.events.miss2027.registration.membership).length,n);
 assert.equal(Object.keys(root.events.miss2027.registration.groups).length,Math.ceil(n/30));
 await all((state,uid)=>enterGame(state,{uid,now:2}));
 for(let tour=1;tour<=3;tour++){
  root.rooms.miss2027.votesOpen=true;
  await all((state,uid)=>castVote(state,{uid,gameId:"load-test",tour,selection:tour===1?first:five,favorite:first[0],now:tour+2}));
  root.rooms.miss2027.votesOpen=false;
  const advanced=await change(state=>advanceRound(state,{gameId:"load-test",tour,selection:tour===1?first:five}));
  assert.equal(advanced.status,200);
 }
 const final=await change(state=>publishFinal(state,{gameId:"load-test"}));
 assert.equal(final.status,200);assert.equal(final.body.total,n);
 assert.equal(Object.keys(root.events.miss2027.votes).length,n);
 assert.equal(Object.keys(root.events.miss2027.results.perPlayer).length,n);
 assert.ok(writes<=125,"writes: "+writes);
});
