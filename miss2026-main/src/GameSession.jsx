import React,{useContext,useEffect,useRef,useState} from "react";
import {useNavigate} from "react-router-dom";
import {AppContext} from "./context/AppContext";
import {auth} from "./firebase";
import {playerSessionKey} from "./testPlayerSession.mjs";
import {contestAccessClosed,submitRecoverableVote} from "./sessionRecovery.mjs";
import Player from "./pages/Player";
import Waiting from "./pages/Waiting";
import MultiGroupChat from "./components/MultiGroupChat";
import FinalShow from "./components/FinaleOverlay";
import GroupShowMenu from "./components/GroupShowMenu";


const API="https://miss2027-test-api.onrender.com";
const errors={player_removed:"La régie a retiré ton inscription du concours.",not_registered:"Inscription introuvable. Retourne à l’accueil.",game_changed:"La partie a été réinitialisée.",round_changed:"Le tour a changé.",votes_closed:"Les votes sont fermés.",invalid_vote:"Sélection non valide.",invalid_favorite:"Choisis ton coup de cœur parmi les 12 Miss.",already_voted:"Ton vote est déjà enregistré.",chat_blocked:"Ton accès au chat est bloqué.",invalid_message:"Message invalide (500 caractères maximum).",too_many_requests:"Trop de demandes. Réessaie dans un instant."};
async function request(path,body){
 const user=auth.currentUser;
 if(window.location.origin!=="https://miss2027-test.onrender.com"||!user)throw Error("Session test indisponible.");
 const token=await user.getIdToken();
 const res=await fetch(API+path,{method:body===undefined?"GET":"POST",headers:{Authorization:"Bearer "+token,...(body===undefined?{}:{"Content-Type":"application/json"})},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(45000),cache:"no-store"});
 const data=await res.json();
 if(!res.ok)throw Object.assign(Error(errors[data.error]||"Serveur temporairement indisponible."),{code:data.error});
 if(auth.currentUser?.uid!==user.uid)throw Error("La session a changé.");
 return data;
}

export default function GameSession({user,setUser,waiting}){
 const national=useContext(AppContext),navigate=useNavigate();
 const [view,setView]=useState(null),[failure,setFailure]=useState("");
 const [showGroup,setShowGroup]=useState(null);
 const serial=useRef(0),alive=useRef(false),missing=useRef(0);
 const leave=()=>{try{sessionStorage.setItem(playerSessionKey("miss_manual_exit"),user.uid);}catch{}setUser(null);navigate("/login",{replace:true});};
 const gameLive=useRef(false),confirmed=useRef(null);
 function receive(data){
   if(contestAccessClosed(data)){setView(null);setUser(null);navigate("/login",{replace:true});return;}
   if(!data.group?.id){setFailure("Vérification de ton inscription en cours…");return;}
   if(data.group.id!==user.groupId){setUser(old=>({...old,groupId:data.group.id,groupName:data.group.name}));return;}
   missing.current=0;
   if(data.gameId!==user.gameId){confirmed.current=null;setView(null);setShowGroup(null);setUser(old=>({...old,gameId:data.gameId}));return;}
   const ack=confirmed.current;
   if(ack?.gameId===data.gameId&&ack.uid===user.uid)data={...data,ownVote:{...data.ownVote,...ack.votes}};
   setView(data);setFailure("");
 }
 async function refresh(){
   const seq=++serial.current;
   try{
     const data=await request("/game/state");
     if(!alive.current||seq!==serial.current)return;
     receive(data);
   }catch(e){
     if(!alive.current||seq!==serial.current)return;
     if(e.code==="lobby_required"){
       setView(null);setUser(null);navigate("/login",{replace:true});return;
     }
     if(e.code==="player_removed"){setView(null);setFailure(e.message);return;}
     if(e.code==="not_registered"){
       if(++missing.current>=2)setFailure("Inscription introuvable après vérification. Réessaie ou retourne volontairement à l’accueil.");
       else setFailure("Vérification de ton inscription en cours…");
       return;
     }
     setFailure(e.message);
   }
 }
 useEffect(()=>{
   alive.current=true;missing.current=0;setView(null);setFailure("");gameLive.current=false;
   let active=true,socket=null,connecting=false,handshake=null,retryTimer=null,pollTimer=null,polling=false,attempt=0;
   const enabled=import.meta.env.VITE_TEST_GAME_WEBSOCKET==="true"&&window.location.origin==="https://miss2027-test.onrender.com";
   const clearHandshake=()=>{clearTimeout(handshake);handshake=null;};
   async function poll(){
     if(!active||polling||gameLive.current||document.visibilityState==="hidden")return;
     polling=true;try{await refresh();}finally{polling=false;}
   }
   function schedulePoll(){
     if(!active||gameLive.current||pollTimer!==null)return;
     pollTimer=setTimeout(async()=>{pollTimer=null;await poll();schedulePoll();},20000+Math.random()*10000);
   }
   function retrySocket(){
     if(!active||!enabled||retryTimer!==null||socket||connecting)return;
     retryTimer=setTimeout(()=>{retryTimer=null;void connect();},Math.min(90000,2000*2**Math.min(attempt++,6))+Math.random()*8000);
   }
   async function connect(){
     if(!active||!enabled||socket||connecting||document.visibilityState==="hidden")return;
     connecting=true;
     try{
       const current=auth.currentUser;if(!current||current.uid!==user.uid)throw Error("session_changed");
       const token=await current.getIdToken();
       if(!active||socket||auth.currentUser?.uid!==user.uid)return;
       const ws=new WebSocket("wss://miss2027-test-api.onrender.com/game/live");socket=ws;
       handshake=setTimeout(()=>{if(socket===ws&&!gameLive.current)ws.close();},15000);
       ws.onopen=()=>{if(active&&socket===ws)ws.send(JSON.stringify({type:"subscribe",token}));};
       ws.onmessage=event=>{
         if(!active||socket!==ws)return;
         try{
           const frame=JSON.parse(event.data);
           if(frame.type!=="game"||!frame.view?.group?.id){ws.close();return;}
           clearHandshake();attempt=0;gameLive.current=true;serial.current++;
           clearTimeout(pollTimer);pollTimer=null;
           receive(frame.view);
         }catch{ws.close();}
       };
       ws.onerror=()=>ws.close();
       ws.onclose=()=>{if(socket!==ws)return;socket=null;clearHandshake();gameLive.current=false;if(active){schedulePoll();retrySocket();}};
     }catch{connecting=false;retrySocket();}
     finally{connecting=false;}
   }
   void poll();schedulePoll();if(enabled)retrySocket();
   const visible=()=>{if(document.visibilityState==="visible"){if(!gameLive.current){clearTimeout(pollTimer);pollTimer=null;pollTimer=setTimeout(async()=>{pollTimer=null;await poll();schedulePoll();},500+Math.random()*4500);retrySocket();}}};
   const offline=()=>{if(socket)socket.close();gameLive.current=false;setFailure("Réseau interrompu. Tes choix sont conservés.");schedulePoll();};
   document.addEventListener("visibilitychange",visible);
   window.addEventListener("online",visible);
   window.addEventListener("offline",offline);
   return()=>{active=false;alive.current=false;serial.current++;gameLive.current=false;clearHandshake();clearTimeout(pollTimer);clearTimeout(retryTimer);if(socket){const ws=socket;socket=null;ws.onclose=null;ws.close();}document.removeEventListener("visibilitychange",visible);window.removeEventListener("online",visible);window.removeEventListener("offline",offline);};
 },[user.uid,user.groupId,user.gameId]);
 // Refresh immediately whenever the national controls accessible to players change.
 useEffect(()=>{if(alive.current&&!gameLive.current&&view&&(national.tour!==view.tour||national.finaleStarted!==view.finaleStarted||national.votesOpen!==view.votesOpen||(national.connectionsLoaded&&national.connectionsOpen!==view.connectionsOpen)||(national.gameId&&national.gameId!=="loading"&&national.gameId!==view.gameId)))void refresh();},[national.tour,national.finaleStarted,national.votesOpen,national.gameId,national.connectionsLoaded,national.connectionsOpen]);
 async function vote(tour,selection,favorite){
   if(!view||failure)throw Error("Connexion en cours. Réessaie.");
   const result=await submitRecoverableVote(request,{gameId:view.gameId,tour,selection,...(tour===1?{favorite}:{})});
   if(result.accepted!==true)throw Error("Le vote n’a pas été confirmé.");
   const prior=confirmed.current?.gameId===view.gameId&&confirmed.current.uid===user.uid?confirmed.current.votes:{};
   const acknowledged={...prior,["tour"+tour]:selection,...(tour===1?{favorite}:{})};
   confirmed.current={gameId:view.gameId,uid:user.uid,votes:acknowledged};
   setView(old=>old?.gameId===view.gameId?{...old,ownVote:{...old.ownVote,...acknowledged}}:old);
   await refresh();
 }
 if(!view)return <main className="tv-page"><p role="status">{failure||"Connexion à ton groupe…"}</p>{failure&&<button onClick={()=>void refresh()}>Réessayer</button>}<button onClick={leave}>Retour à l’accueil</button></main>;
 const finals=view.finals||[];const selectedFinal=finals.find(f=>f.group.id===showGroup);
 const cuts=national.safetyCuts||view.safetyCuts||{};
 const context={...national,safetyCuts:cuts,tour:view.tour,votesOpen:view.votesOpen&&!failure,adminSelections:view.adminSelections,gameId:view.gameId,players:{[user.pseudo]:view.ownVote},groupTrend:cuts.trends?null:view.trend,updateFirstRoundWithFavorite:(_pseudo,selection,favorite)=>vote(1,selection,favorite),updatePlayerVote:(_pseudo,tour,selection)=>vote(tour,selection)};
 return <AppContext.Provider value={context}>
   {failure&&<p role="alert" style={{textAlign:"center",color:"#ffb3b3"}}>{failure} <button onClick={()=>void refresh()}>Réessayer</button></p>}
   {view.finaleStarted?(view.final?(finals.length>1&&!selectedFinal?<GroupShowMenu groups={finals.map(f=>f.group)} showKeyPrefix={"miss2027-show-"+view.final.version+"-"+user.uid+"-"} onSelect={id=>{try{sessionStorage.removeItem("miss2027-show-"+view.final.version+"-"+user.uid+"-"+id);}catch{}setShowGroup(id);}}/>:<><FinalShow key={selectedFinal?.group.id||view.group.id} frozenRanking={(selectedFinal||view.final).local} national={selectedFinal||view.final} groupName={selectedFinal?.group.name||view.group.name} showKey={"miss2027-show-"+view.final.version+"-"+user.uid+(finals.length>1?"-"+selectedFinal.group.id:"")}/>{finals.length>1&&<button type="button" onClick={()=>setShowGroup(null)} style={{position:"fixed",top:"max(8px,env(safe-area-inset-top))",right:8,zIndex:2147483647,width:"auto",padding:"9px 13px",minHeight:38,fontSize:13}}>Mes autres résultats</button>}</>):<main className="tv-page tv-show-v3"><h2>Le show final arrive !</h2><p>Résultats en attente.</p><button onClick={()=>void refresh()}>Actualiser</button></main>):waiting?<Waiting user={user}/>:<Player user={user} setUser={setUser}/>}
   {!view.finaleStarted&&<MultiGroupChat user={user} groups={view.groups||[view.group]} request={request}/>}
 </AppContext.Provider>;
}
