import React,{useState} from "react";
import {TEST_ORIGIN,testPlayerUrl,testPlayerUrls} from "../testPlayerSession.mjs";

export default function TestPlayerControls(){
 const [count,setCount]=useState(8);
 const [batch,setBatch]=useState([]);
 const [opened,setOpened]=useState(0);
 const [error,setError]=useState("");
 if(window.location.origin!==TEST_ORIGIN)return null;
 function createBatch(count){
  setError("");
  try{
   const urls=testPlayerUrls(window.location.href,count,()=>crypto.randomUUID());
   if(urls.length!==count)throw Error("Impossible de préparer les sessions.");
   // Retain all URLs, including those Safari refuses to open automatically.
   setBatch(urls);let total=0;
   for(const url of urls){
    try{
     const tab=window.open("about:blank","_blank");
     if(!tab)continue;
     tab.opener=null;tab.location.replace(url);total++;
    }catch{}
   }
   setOpened(total);
  }catch(e){setError(e.message||"Création des sessions impossible.");}
 }
 return <div style={{textAlign:"right",margin:"10px 0"}}>
   <button type="button" onClick={()=>{const url=testPlayerUrl(window.location.href,crypto.randomUUID());if(url)window.open(url,"_blank","noopener,noreferrer");}} style={{fontSize:13,padding:"10px 14px"}}>＋ Simuler un nouveau joueur</button>
   <details style={{marginTop:8,textAlign:"left",border:"1px solid #73659b",borderRadius:12,padding:10,background:"rgba(100,65,145,.15)"}}>
    <summary style={{cursor:"pointer",fontWeight:700}}>🧪 TEST — Plusieurs joueurs</summary>
    <p style={{fontSize:13,margin:"10px 0"}}>Chaque joueur possède sa propre session. Inscris-les normalement pour tester tous les parcours.</p>
    <label style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,fontWeight:700}} htmlFor="test-player-count">Nombre de joueurs <span style={{fontSize:23,color:"#e7d0ff"}}>{count}</span></label>
    <input id="test-player-count" type="range" min={1} max={20} step={1} value={count} onChange={e=>setCount(Number(e.target.value))} style={{width:"100%",accentColor:"#ae82e4",margin:"10px 0"}}/>
    <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:12}}><span>1</span><span>20</span></div>
    <button type="button" onClick={()=>createBatch(count)} style={{fontSize:14,padding:"12px 16px",width:"100%"}}>Créer {count} {count===1?"joueur":"joueurs"}</button>
    {error&&<p role="alert">{error}</p>}
    {batch.length>0&&<>
     <p role="status" style={{fontSize:13}}>{batch.length} sessions préparées. {opened} onglet(s) lancé(s). {opened<batch.length?"Le navigateur a pu bloquer certains onglets : utilise les liens ci-dessous.":"Tu peux retrouver chaque session avec son lien."}</p>
     <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
      {batch.map((url,i)=><a key={url} href={url} target="_blank" rel="noopener noreferrer" style={{display:"inline-block",padding:"8px 12px",border:"1px solid #9383c0",borderRadius:8,color:"inherit",textDecoration:"none"}}>Joueur {i+1} ↗</a>)}
     </div>
    </>}
   </details>
 </div>;
}
