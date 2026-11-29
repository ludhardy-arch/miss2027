// Completion markers are local UX state, never used to authorize or calculate results.
export function resultShowKey(gameId,uid,groupId){return "miss2027-viewed-v2:"+JSON.stringify([String(gameId),uid,groupId]);}
export function hasViewedShow(stores,{gameId,uid,groupId,single=false}){
 const keys=[resultShowKey(gameId,uid,groupId),"miss2027-show-"+gameId+"-"+uid+"-"+groupId];
 if(single)keys.push("miss2027-show-"+gameId+"-"+uid);
 return stores.some(store=>keys.some(key=>{try{return store.getItem(key)==="done";}catch{return false;}}));
}
export function rememberViewedShow(stores,{gameId,uid,groupId}){
 for(const store of stores)try{store.setItem(resultShowKey(gameId,uid,groupId),"done");}catch{}
}
export function initialResultScreen(groups,seen){
 return groups.length===1&&!seen[groups[0].id]?{mode:"show",id:groups[0].id}:{mode:"menu"};
}

export function allShowsViewed(groups,seen){return groups.length>0&&groups.every(g=>seen[g.id]===true);}
