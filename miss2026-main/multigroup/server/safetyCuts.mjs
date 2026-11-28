// Explicit, reversible emergency controls. No vote or message is deleted.
export function safetyCuts(root){
 const room=root?.rooms?.miss2027?.safetyCuts||{},event=root?.events?.miss2027?.safetyCuts||{};
 return {chat:room.chat===true||event.chat===true,trends:room.trends===true||event.trends===true};
}
export function changeSafetyCuts(root,{gameId,kind,paused,confirmed}){
 const room=root?.rooms?.miss2027,event=root?.events?.miss2027||{};
 if(!room?.gameId||String(room.gameId)!==gameId)return {code:"game_changed"};
 if(confirmed!==true||typeof paused!=="boolean"||!["chat","trends","all"].includes(kind))return {code:"invalid_cut"};
 const cuts=safetyCuts(root);
 if(kind==="all"){cuts.chat=paused;cuts.trends=paused;}else cuts[kind]=paused;
 return {state:{...root,rooms:{...root.rooms,miss2027:{...room,safetyCuts:cuts}},events:{...root.events,miss2027:{...event,safetyCuts:cuts}}},result:{accepted:true,safetyCuts:cuts}};
}
