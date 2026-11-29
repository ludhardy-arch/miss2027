import React,{useState,useCallback} from "react";
import FinalShow from "./FinaleOverlay";
import GroupShowMenu from "./GroupShowMenu";
import PlayerFeedback from "./PlayerFeedback";
import {hasViewedShow,rememberViewedShow,initialResultScreen,allShowsViewed} from "./finalResultsNavigation.mjs";
function stores(){const result=[];try{result.push(window.localStorage);}catch{}try{result.push(window.sessionStorage);}catch{}return result;}
export default function FinalResultsFlow({uid,gameId,final,group,finals,onLeave,onHome,feedbackRequest}){
 const rows=Array.isArray(finals)&&finals.length?finals:[{...final,group}];
 const groups=rows.map(f=>f.group);
 const [seen,setSeen]=useState(()=>Object.fromEntries(groups.map(g=>[g.id,hasViewedShow(stores(),{gameId,uid,groupId:g.id,single:groups.length===1})])));
 const [screen,setScreen]=useState(()=>initialResultScreen(groups,seen));
 const complete=useCallback(()=>{
  if(screen.mode!=="show"||!screen.id)return;
  rememberViewedShow(stores(),{gameId,uid,groupId:screen.id});
  setSeen(old=>old[screen.id]?old:{...old,[screen.id]:true});
 },[screen.mode,screen.id,gameId,uid]);
 const menu=()=>{setScreen({mode:"menu"});window.scrollTo(0,0);};
 const chosen=rows.find(f=>f.group.id===screen.id);
 const home=allShowsViewed(groups,seen)?onHome:null;
 const feedback=home&&feedbackRequest?<PlayerFeedback gameId={gameId} request={feedbackRequest}/>:null;
 if(screen.mode==="national")return <FinalShow key="national" frozenRanking={[]} national={final} groupName="Classement national" initialScene="results" nationalOnly onReturn={menu} onHome={home} feedback={feedback}/>;
 if(chosen&&(screen.mode==="show"||screen.mode==="ranking"))return <FinalShow key={screen.mode+":"+chosen.group.id} frozenRanking={chosen.local} national={chosen} groupName={chosen.group.type==="public"?chosen.group.name:"Groupe "+chosen.group.name} initialScene={screen.mode==="show"?"intro":"results"} onShowComplete={screen.mode==="show"?complete:null} onReturn={menu} onHome={home} feedback={feedback}/>;
 return <GroupShowMenu groups={groups} seen={seen} onSelect={(id,mode)=>{if(mode==="ranking"&&!seen[id])return;setScreen({id,mode});}} onNational={()=>setScreen({mode:"national"})} onLeave={onLeave} onHome={onHome}/>;
}
