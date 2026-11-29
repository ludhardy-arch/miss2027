import test from "node:test";
import assert from "node:assert/strict";
import {renamePseudo} from "./renamePseudo.mjs";
import {recoveryCandidate} from "./recovery.mjs";
import {membershipViews} from "./registration.mjs";
import {conditionalWrite} from "./conditional.mjs";
const make=()=>({rooms:{miss2027:{gameId:"g",tour:1,votesOpen:false}},events:{miss2027:{registration:{groups:{a:{type:"private",name:"A",ownerUid:"u",secret:"secret",inviteCard:{digest:"x"},members:{u:{pseudo:"Soirée",joinedAt:1},v:{pseudo:"Autre",joinedAt:2}}},b:{type:"private",name:"B",ownerUid:"w",secret:"secret2",members:{u:{pseudo:"Soirée",joinedAt:3}}},c:{type:"public",name:"C",members:{u:{pseudo:"Soirée",joinedAt:4}}}},membership:{u:["a","b","c"],v:"a"}},players:{u:{groupId:"a",enteredAt:5}},chatModeration:{u:true},chats:{a:{m:{uid:"u",author:"Soirée",text:"bonjour"}}}}}});
test("rename keeps identity, memberships, ownership, passwords, invitation, moderation and chat history",()=>{
 const root=make(),before=root.events.miss2027;const out=renamePseudo(root,{uid:"u",pseudo:"Alice",expectedPseudo:"Soirée"});
 assert.equal(out.result.pseudo,"Alice");assert.deepEqual(membershipViews(out.state.events.miss2027.registration,"u").map(g=>g.pseudo),["Alice","Alice","Alice"]);
 const after=out.state.events.miss2027;assert.deepEqual(after.players,before.players);assert.deepEqual(after.chats,before.chats);assert.deepEqual(after.chatModeration,before.chatModeration);
 assert.equal(after.registration.groups.a.ownerUid,"u");assert.equal(after.registration.groups.a.secret,"secret");assert.deepEqual(after.registration.groups.a.inviteCard,before.registration.groups.a.inviteCard);
 assert.equal(recoveryCandidate(out.state,{requesterUid:"new",pseudo:"Alice",adminUid:"admin"}).result.uid,"u");assert.equal(recoveryCandidate(out.state,{requesterUid:"new",pseudo:"Soirée",adminUid:"admin"}).code,"recovery_invalid");
 assert.equal(before.registration.groups.a.members.u.pseudo,"Soirée");
});
test("reject duplicate normalized pseudo, missing account, stale rename and reserved names",()=>{
 const r=make();for(const [uid,pseudo,expectedPseudo,code] of [["u"," ÀUTRE ","Soirée","pseudo_taken"],["unknown","Alice","Soirée","not_registered"],["u","Alice","Old","pseudo_changed"],["u","ADMIN","Soirée","pseudo_reserved"]])assert.equal(renamePseudo(r,{uid,pseudo,expectedPseudo}).code,code);
 r.events.miss2027.registration.excluded={u:{pseudo:"soiree"}};assert.equal(renamePseudo(r,{uid:"u",pseudo:"Alice",expectedPseudo:"Soirée"}).code,"player_removed");
});
test("locked contest and ballots remain untouched; successful retries are idempotent",()=>{
 const root=make();root.events.miss2027.votes={u:{tour1:[1,2]}};
 assert.equal(renamePseudo(root,{uid:"u",pseudo:"Alice",expectedPseudo:"Soirée"}).code,"pseudo_locked");
 const first=renamePseudo(make(),{uid:"u",pseudo:"Alice",expectedPseudo:"Soirée"});const second=renamePseudo(first.state,{uid:"u",pseudo:"Alice",expectedPseudo:"Soirée"});assert.equal(second.state,first.state);
});
test("CAS retry refuses a name already claimed concurrently",async()=>{
 const root=make();let reads=0,writes=0;
 const result=await conditionalWrite({read:async()=>{reads++;const state=make();if(reads>1)state.events.miss2027.registration.groups.a.members.v.pseudo="Alice";return {state,etag:String(reads)};},write:async()=>{writes++;return {ok:false};},operation:r=>renamePseudo(r,{uid:"u",pseudo:"Alice",expectedPseudo:"Soirée"})});
 assert.equal(result.body.error,"pseudo_taken");assert.equal(writes,1);
});
