// Cache is a convenience, never authority for identity or committed votes.
export function contestAccessClosed(data){return data?.connectionsOpen===false&&data?.finaleStarted!==true;}
export function restoredPlayer(uid,data,manualExit=false){
 if(!uid||manualExit||contestAccessClosed(data)||!data?.group?.entered||!data.group.id||!data.gameId)return null;
 return {role:"player",uid,pseudo:data.group.pseudo,groupId:data.group.id,groupName:data.group.name,gameId:String(data.gameId)};
}
export function draftKeys(gameId,tour,uid){
 return {draft:`miss2027_${gameId}_${tour===3?"ranking":"selection"}_tour${tour}_${uid}`,favorite:`miss2027_${gameId}_favorite_tour1_${uid}`};
}
export function readSaved(storage,key,fallback){
 for(const store of storage){
  try{const raw=store?.getItem(key);if(raw!==null&&raw!==undefined)return JSON.parse(raw);}catch{}
 }
 return fallback;
}
export function writeSaved(storage,key,value){
 let success=false;
 for(const store of storage){try{store?.setItem(key,JSON.stringify(value));if(store)success=true;}catch{}}
 return success;
}
export function sanitizeDraft(raw,tour,allowed){
 const eligible=new Set(allowed);
 if(tour!==3)return Array.isArray(raw)?[...new Set(raw.map(Number))].filter(id=>eligible.has(id)).slice(0,tour===1?12:5):[];
 const result={},used=new Set();
 if(raw&&typeof raw==="object"&&!Array.isArray(raw))for(const [id,rank] of Object.entries(raw)){
  if(eligible.has(Number(id))&&Number.isInteger(rank)&&rank>=1&&rank<=5&&!used.has(rank)){result[id]=rank;used.add(rank);}
 }
 return result;
}

 // A failed HTTP response does not prove the ballot was rejected.
 export async function submitRecoverableVote(request,ballot){
   try{
     const result=await request("/game/vote",ballot);
     if(result?.accepted===true)return result;
     throw Error("Confirmation du vote absente.");
   }catch(error){
     // Do not resubmit automatically: verify the durable ballot first.
     let state;
     try{state=await request("/game/state");}catch{}
     if(state?.gameId===ballot.gameId){
       const saved=state.ownVote?.["tour"+ballot.tour];
       if(Array.isArray(saved)){
         if(JSON.stringify(saved)===JSON.stringify(ballot.selection)&&(ballot.tour!==1||state.ownVote.favorite===ballot.favorite))return {accepted:true,alreadyRecorded:true};
         throw Object.assign(Error("Un autre vote est déjà enregistré pour ce tour."),{code:"already_voted"});
       }
       if(error?.code)throw error;
     }
     if(error?.code&&["invalid_vote","invalid_favorite","votes_closed","round_changed","game_changed","player_removed","not_registered","already_voted"].includes(error.code))throw error;
     throw Object.assign(Error("Confirmation indisponible. Tes choix sont conservés sur cet appareil. Vérifie la connexion puis réessaie si les votes sont encore ouverts."),{code:"vote_unconfirmed"});
   }
 }
