import test from "node:test";
import assert from "node:assert/strict";
import {feedbackKey,feedbackEntry,feedbackPlayer,feedbackArchive,feedbackUnread,feedbackList,readFeedback} from "./feedback.mjs";
import {resetContest} from "./reset.mjs";
test("feedback requires published current game",()=>{
 assert.equal(feedbackPlayer({}, "player","g").code,"game_changed");
 assert.equal(feedbackPlayer({rooms:{miss2027:{gameId:"g"}}},"player","g").code,"feedback_not_open");
});
test("feedback is bounded and idempotent per player/game",()=>{
 const args={gameId:"g",pseudo:"Player",text:"  Mon avis  ",now:123};
 assert.equal(feedbackEntry(null,{...args,text:" "}).code,"invalid_feedback");
 assert.equal(feedbackEntry(null,{...args,text:"a".repeat(2001)}).code,"invalid_feedback");
 const a=feedbackEntry(null,args);
 assert.equal(a.state.text,"Mon avis");assert.equal(a.state.read,false);
 assert.equal(feedbackEntry(a.state,{...args,text:"duplicate"}).state,a.state);
 assert.notEqual(feedbackKey("g","u"),feedbackKey("h","u"));
 assert.notEqual(feedbackKey("g","u"),feedbackKey("g","v"));
 const id=feedbackKey("g","u"),archive={[id]:a.state};
 assert.equal(feedbackUnread(archive),1);assert.equal(feedbackList(archive)[0].id,id);
 const read=readFeedback(a.state,456);
 assert.equal(read.state.readAt,456);assert.equal(feedbackUnread({[id]:read.state}),0);
 assert.equal(readFeedback(null,456).code,"feedback_not_found");
});
test("both resets preserve the separate feedback archive",()=>{
 const archive={miss2027:{[feedbackKey("g","u")]:{text:"avis",read:false}}};
 const root={rooms:{miss2027:{gameId:"g",tour:1}},feedbackArchive:archive};
 const game=resetContest(root,"game","g2");
 assert.deepEqual(feedbackArchive(game.state),archive.miss2027);
 const registrations=resetContest(game.state,"registrations","g3");
 assert.deepEqual(feedbackArchive(registrations.state),archive.miss2027);
});
