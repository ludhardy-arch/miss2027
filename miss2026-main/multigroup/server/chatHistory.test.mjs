import test from "node:test";
import assert from "node:assert/strict";
import {chatAction,chatView,remindNonVoters,verifyNonVoterReminders,CHAT_HISTORY_LIMIT} from "./chat.mjs";
const fixture=()=>({rooms:{miss2027:{gameId:"g",tour:1,votesOpen:true}},events:{miss2027:{registration:{groups:{a:{name:"A",members:Object.fromEntries(Array.from({length:30},(_,i)=>["u"+i,{pseudo:"P"+i}]))}},membership:Object.fromEntries(Array.from({length:30},(_,i)=>["u"+i,"a"]))}}}});
test("a room retains exactly the latest 30 messages",()=>{
 let r=fixture();
 for(let i=0;i<80;i++)r=chatAction(r,{uid:"u0",groupId:"a",text:"m"+i,id:"m"+i,now:i}).state;
 assert.equal(CHAT_HISTORY_LIMIT,30);
 assert.equal(Object.keys(r.events.miss2027.chats.a).length,30);
 const v=chatView(r,{uid:"u1",groupId:"a"}).result.messages;
 assert.equal(v.length,30);assert.equal(v[0].id,"m50");assert.equal(v.at(-1).id,"m79");
 assert.equal(chatView(r,{uid:"admin",admin:true,groupId:"a"}).result.messages.length,30);
});
test("30 simultaneous private reminders do not retain any older chat rows or lose receipts",()=>{
 let r=fixture();
 r=chatAction(r,{uid:"u0",text:"previous",id:"previous",now:1}).state;
 const out=remindNonVoters(r,{uid:"admin",admin:true,gameId:"g",tour:1,id:"bulk",now:100000});
 assert.equal(out.result.sent,30);assert.equal(Object.keys(out.state.events.miss2027.chats.a).length,30);
 assert.equal(verifyNonVoterReminders(out.state,out.result.receipts,"g",1),true);
 assert.equal(chatView(out.state,{uid:"u29",groupId:"a"}).result.voteReminder.text,"Merci de valider votre vote !");
});
