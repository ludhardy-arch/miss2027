import React,{useState} from "react";
import {TEST_ORIGIN,testPlayerUrl,testPlayerUrls,testPlayerAppName} from "../testPlayerSession.mjs";

const BATCH_KEY="miss2027-test-batch-v1";
function loadBatch(){
 try{
  const urls=JSON.parse(sessionStorage.getItem(BATCH_KEY)||"[]");
  if(Array.isArray(urls)&&urls.length<=20&&new Set(urls).size===urls.length&&urls.every(url=>typeof url==="string"&&testPlayerAppName(url)))return urls;
 }catch{}
 return [];
}
export default function TestPlayerControls(){
 const [count,setCount]=useState(8);
 const [batch,setBatch]=useState(loadBatch);
 const [selected,setSelected]=useState(0);
 const [expanded,setExpanded]=useState(false);
 const [error,setError]=useState("");
 if(window.location.origin!==TEST_ORIGIN)return null;
 function createBatch(count){
  setError("");
  try{
   const urls=testPlayerUrls(window.location.href,count,()=>crypto.randomUUID());
   if(urls.length!==count)throw Error("Impossible de préparer les sessions.");
   if(batch.length&&!window.confirm("Remplacer les sessions affichées ? Les inscriptions déjà enregistrées restent dans le jeu."))return;
   setSelected(0);setBatch(urls);setExpanded(true);
   try{sessionStorage.setItem(BATCH_KEY,JSON.stringify(urls));}catch{}
  }catch(e){setError(e.message||"Création des sessions impossible.");}
 }
 return <div style={{textAlign:"right",margin:"10px 0"}}>
   <button type="button" onClick={()=>{const url=testPlayerUrl(window.location.href,crypto.randomUUID());if(url)window.open(url,"_blank","noopener,noreferrer");}} style={{fontSize:13,padding:"10px 14px"}}>＋ Simuler un nouveau joueur</button>
   <details style={{marginTop:8,textAlign:"left",border:"1px solid #73659b",borderRadius:12,padding:10,background:"rgba(100,65,145,.15)"}}>
    <summary style={{cursor:"pointer",fontWeight:700}}>🧪 TEST — Plusieurs joueurs {batch.length>0?"("+batch.length+")":""}</summary>
    <p style={{fontSize:13,margin:"10px 0"}}>Chaque joueur possède sa propre session. Inscris-les normalement pour tester tous les parcours.</p>
    <label style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,fontWeight:700}} htmlFor="test-player-count">Nombre de joueurs <span style={{fontSize:23,color:"#e7d0ff"}}>{count}</span></label>
    <input id="test-player-count" type="range" min={1} max={20} step={1} value={count} onChange={e=>setCount(Number(e.target.value))} style={{width:"100%",accentColor:"#ae82e4",margin:"10px 0"}}/>
    <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:12}}><span>1</span><span>20</span></div>
    <button type="button" onClick={()=>createBatch(count)} style={{fontSize:14,padding:"12px 16px",width:"100%"}}>Créer {count} {count===1?"joueur":"joueurs"}</button>
    {error&&<p role="alert">{error}</p>}
    {batch.length>0&&<>
     <p role="status" style={{fontSize:13}}>{batch.length} sessions préparées, sans fenêtres pop-up. Les inscriptions se font dans chaque session.</p>
     <button type="button" onClick={()=>setExpanded(v=>!v)} style={{marginBottom:8}}>{expanded?"Masquer l’espace joueurs":"Afficher l’espace joueurs"}</button>
     <div hidden={!expanded}>
      <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:10}}>
       {batch.map((url,i)=><button type="button" key={url} aria-pressed={i===selected} onClick={()=>setSelected(i)} style={{padding:"8px 10px",fontSize:13,background:i===selected?"#65408b":"#30354b",color:"#fff",border:"1px solid "+(i===selected?"#e7d0ff":"#776a97"),borderRadius:8}}>Joueur {i+1}</button>)}
      </div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,marginBottom:8}}>
       <strong>Joueur {selected+1} / {batch.length}</strong>
       <a href={batch[selected]} target="_blank" rel="noopener noreferrer" style={{color:"#e7d0ff",fontSize:13}}>Ouvrir en onglet ↗</a>
      </div>
      {batch.map((url,i)=><iframe key={url} title={"Session joueur "+(i+1)} src={url} loading="eager" style={{display:i===selected?"block":"none",width:"100%",height:"75vh",minHeight:480,border:"1px solid #9383c0",borderRadius:10,background:"#111827"}}/>)}
     </div>
    </>}
   </details>
 </div>;
}
