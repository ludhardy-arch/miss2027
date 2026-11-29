import test from "node:test";
import assert from "node:assert/strict";
import {MAX_PLAYERS,createGroup,joinGroup,registerPublic,membershipIds} from "./registration.mjs";
import {acceptInvitation,manageGroup,deleteGroup} from "./management.mjs";
import {conditionalWrite} from "./conditional.mjs";
import {createVoteQueue} from "./loadControl.mjs";
const digest="a".repeat(64);
function fixture(count){
 const registration={groups:{},membership:{}};
 for(let i=0;i<count;i++){
  const uid="u"+i,id="g"+Math.floor(i/29);
  registration.groups[id]??={name:id,type:"private",ownerUid:uid,secret:"secret",members:{},inviteDigest:digest};
  registration.groups[id].members[uid]={pseudo:uid};registration.membership[uid]=id;
 }
 return {rooms:{miss2027:{gameId:"g",tour:1,connectionsOpen:true}},events:{miss2027:{registration}}};
}
const reg=r=>r.events.miss2027.registration;
const newGroup=(s,uid)=>createGroup(s,{uid,id:"new-"+uid,name:"New "+uid,pseudo:uid,secret:"secret",now:1,additional:true});
const join=(s,uid,id="g0")=>joinGroup(s,{uid,id,pseudo:uid,verifiedSecret:"secret",now:1,additional:true});
const pub=(r,uid)=>registerPublic(r,{uid,pseudo:uid,now:1});
test("exact national limit: the thousandth is accepted and every new route rejects the 1001st",()=>{
 assert.equal(MAX_PLAYERS,1000);
 const r=fixture(999),a=pub(r,"last");assert.ok(a.result);assert.equal(Object.keys(reg(a.state).membership).length,1000);
 const full=a.state;
 assert.equal(pub(full,"extra").code,"contest_full");
 assert.equal(newGroup(reg(full),"extra").code,"contest_full");
 assert.equal(join(reg(full),"extra").code,"contest_full");
 assert.equal(acceptInvitation(full,{uid:"extra",digest,pseudo:"extra",now:1,additional:true}).code,"contest_full");
 assert.equal(Object.keys(reg(r).membership).length,999);
});
test("existing players can reconnect, create or join another group at full capacity",()=>{
 const r=fixture(1000);
 assert.ok(pub(r,"u0").result.alreadyRegistered);
 const a=newGroup(reg(r),"u0");assert.ok(a.result);
 const b=join(a.state,"u0","g1");assert.ok(b.result);
 assert.equal(membershipIds(b.state,"u0").length,3);
 assert.equal(Object.keys(b.state.membership).length,1000);
 assert.ok(acceptInvitation(r,{uid:"u0",digest,pseudo:"u0",now:1}).result.alreadyRegistered);
});
test("rejoin approval cannot bypass the cap",()=>{
 const r=fixture(1000);reg(r).groups.g0.removedMembers={extra:{pseudo:"extra",removedAt:1,requestedAt:2}};
 assert.equal(manageGroup(r,{uid:"u0",groupId:"g0",action:"accept_rejoin",targetUid:"extra"}).code,"contest_full");
 assert.ok(reg(r).groups.g0.removedMembers.extra);
});
test("removal of a unique player frees a place; never evict existing users",()=>{
 const r=fixture(1000);const out=deleteGroup(r,{groupId:"g34",gameId:"g",confirmed:true,confirmation:"SUPPRIMER"});assert.ok(out.result);
 assert.ok(pub(out.state,"extra").result);
 const over=fixture(1001);assert.ok(pub(over,"u0").result.alreadyRegistered);assert.equal(pub(over,"extra").code,"contest_full");
});
test("simultaneous public registrations through the batch queue cannot exceed 1000",async()=>{
 let root=fixture(999);
 const q=createVoteQueue(async operation=>{const result=operation(root);root=result.state;return {status:200,body:result.result,state:root};},{maxPending:20,maxBatch:20});
 const results=await Promise.all(Array.from({length:10},(_,i)=>q.enqueue(r=>pub(r,"extra"+i))));
 assert.equal(results.filter(x=>x.status===200).length,1);assert.equal(results.filter(x=>x.body.error==="contest_full").length,9);assert.equal(Object.keys(reg(root).membership).length,1000);
});
test("conditional retry after concurrent registration rechecks national capacity",async()=>{
 let reads=0,writes=0;
 const r=await conditionalWrite({read:async()=>({state:fixture(++reads===1?999:1000),etag:String(reads)}),write:async()=>{writes++;return {ok:false};},operation:r=>pub(r,"extra")});
 assert.equal(r.body.error,"contest_full");assert.equal(writes,1);
});
