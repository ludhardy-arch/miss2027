import test from "node:test";
import assert from "node:assert/strict";
import {inboxKey,contactKey,createContact,changeContact,contactList,contactUnread,validContactNonce} from "./visitorInbox.mjs";
const key=inboxKey("test secret");
const id=contactKey("visitor","a".repeat(32)),msg={id,name:"",email:"",text:"Bravo pour ce jeu !",now:1234,key};
test("visitor contact does not require registration or contact details and retries are idempotent",()=>{
 const a=createContact(null,msg);assert.equal(a.result.sent,true);assert.equal(contactList(a.state,key)[0].pseudo,"Visiteur");assert.equal(a.state[id].text,undefined);assert.equal(JSON.stringify(a.state).includes(msg.text),false);assert.equal(a.state[id].uid,undefined);
 const b=createContact(a.state,msg);assert.equal(b.result.alreadySent,true);assert.equal(contactList(b.state,key).length,1);assert.equal(contactUnread(b.state),1);
});
test("visitor inbox validates fields and is bounded",()=>{
 assert.equal(createContact(null,{...msg,text:" "}).code,"invalid_fields");
 assert.equal(createContact(null,{...msg,email:"invalid"}).code,"invalid_fields");
 assert.equal(createContact(null,{...msg,text:"x".repeat(1001)}).code,"invalid_fields");
 assert.equal(validContactNonce("bad"),false);
 assert.equal(createContact(Object.fromEntries(Array.from({length:150},(_,i)=>["x"+i,{}])),msg).code,"inbox_full");
});
test("visitor messages can be marked read or deleted without changing other messages",()=>{
 let state=createContact(null,msg).state;
 const other=contactKey("other","b".repeat(32));state=createContact(state,{...msg,id:other}).state;
 const read=changeContact(state,{id,action:"read",now:2000});assert.equal(contactUnread(read.state),1);
 const del=changeContact(read.state,{id,action:"delete",now:3000});assert.equal(del.result.deleted,true);assert.equal(contactList(del.state,key).length,1);assert.equal(del.state[other].read,false);
});
