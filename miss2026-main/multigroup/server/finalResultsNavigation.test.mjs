import test from "node:test";
import assert from "node:assert/strict";
import {hasViewedShow,rememberViewedShow,initialResultScreen,resultShowKey,allShowsViewed} from "../../src/components/finalResultsNavigation.mjs";
const store=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}};
test("final show is remembered independently per player, game and group",()=>{
 const s=store(),a={gameId:"game1",uid:"p",groupId:"Papa"};
 assert.equal(hasViewedShow([s],a),false);rememberViewedShow([s],a);
 assert.equal(hasViewedShow([s],a),true);
 for(const changed of [{groupId:"Medine"},{gameId:"game2"},{uid:"q"}])assert.equal(hasViewedShow([s],{...a,...changed}),false);
 assert.equal(s.getItem(resultShowKey("game1","p","Papa")),"done");
});
test("single unviewed group opens show, seen group or multiple groups open menu",()=>{
 assert.deepEqual(initialResultScreen([{id:"a"}],{}),{mode:"show",id:"a"});
 assert.deepEqual(initialResultScreen([{id:"a"}],{a:true}),{mode:"menu"});
 assert.deepEqual(initialResultScreen([{id:"a"},{id:"b"}],{}),{mode:"menu"});
});
test("old completion markers and unavailable storage are handled",()=>{
 const s=store(),a={gameId:"g",uid:"u",groupId:"a"};
 s.setItem("miss2027-show-g-u","done");assert.equal(hasViewedShow([s],a),false);assert.equal(hasViewedShow([s],{...a,single:true}),true);
 const broken={getItem(){throw Error("blocked")},setItem(){throw Error("blocked")}};
 rememberViewedShow([broken,s],a);assert.equal(hasViewedShow([broken,s],a),true);
});

test("return home unlocks only after every current group show completes",()=>{
 const groups=[{id:"Papa"},{id:"Medine"},{id:"Amis"}];
 assert.equal(allShowsViewed(groups,{}),false);
 assert.equal(allShowsViewed(groups,{Papa:true,Medine:true}),false);
 assert.equal(allShowsViewed(groups,{Papa:true,Medine:true,Amis:true}),true);
 assert.equal(allShowsViewed([{id:"Papa"}],{Papa:true}),true);
 assert.equal(allShowsViewed([],{}),false);
});
