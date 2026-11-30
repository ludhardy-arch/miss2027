import test from "node:test";
import assert from "node:assert/strict";
import {inboxKey,contactKey,createContact,changeContact,contactList,contactUnread,validContactNonce,validSupportSecret,supportId,appendSupport,visitorThread,readSupport} from "./visitorInbox.mjs";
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

test("browser support is private, encrypted and supports replies without e-mail",()=>{
 const secret="a".repeat(64),other="b".repeat(64),thread=supportId(secret);
 assert.equal(validSupportSecret(secret),true);assert.equal(validSupportSecret(thread.slice(0,32)),false);
 const first=appendSupport(null,{id:thread,side:"visitor",nonce:"1".repeat(32),name:"Test",text:"Bonjour",now:100,key});
 assert.equal(first.result.sent,true);assert.equal(contactUnread(first.state),1);
 assert.equal(JSON.stringify(first.state).includes("Bonjour"),false);
 assert.equal(JSON.stringify(first.state).includes(secret),false);
 assert.deepEqual(visitorThread(supportId(other),first.state[supportId(other)],key).messages,[]);
 const response=appendSupport(first.state,{id:thread,side:"admin",nonce:"2".repeat(32),text:"Bienvenue",now:200,key});
 assert.equal(visitorThread(thread,response.state[thread],key).unread,1);
 assert.equal(contactList(response.state,key)[0].messages[1].text,"Bienvenue");
 const duplicate=appendSupport(response.state,{id:thread,side:"admin",nonce:"2".repeat(32),text:"Bienvenue",now:300,key});
 assert.equal(duplicate.result.alreadySent,true);assert.equal(visitorThread(thread,duplicate.state[thread],key).messages.length,2);
 const ack=readSupport(response.state[thread],2);assert.equal(visitorThread(thread,ack.state,key).unread,0);
 assert.equal(readSupport(ack.state,1).code,"invalid_fields");
 const read=changeContact(response.state,{id:thread,action:"read",now:400});assert.equal(contactUnread(read.state),0);
 const next=appendSupport(read.state,{id:thread,side:"visitor",nonce:"3".repeat(32),text:"Merci",now:500,key});
 assert.equal(contactUnread(next.state),1);
 assert.equal(appendSupport(null,{id:thread,side:"admin",nonce:"4".repeat(32),text:"Non",now:0,key}).code,"message_not_found");
});
test("support acknowledgement does not clear a later reply",()=>{
 const id=supportId("c".repeat(64)),add=(s,side,n)=>appendSupport(s,{id,side,nonce:String(n).repeat(32),text:"message "+n,now:n,key}).state;
 let a=add(null,"visitor",1);a=add(a,"admin",2);a=add(a,"admin",3);
 const marked=readSupport(a[id],2).state;
 assert.equal(visitorThread(id,marked,key).unread,1);
 assert.equal(readSupport(marked,2).state.visitorSeen,2);
});
