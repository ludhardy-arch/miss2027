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
 const [launched,setLaunched]=useState([]);
 const [error,setError]=useState("");
 if(window.location.origin!==TEST_ORIGIN)return null;
 function openOne(url){
  try{
   // Each URL uses its own named Firebase app, in a top-level tab.
   const tab=window.open(url,"_blank");
   if(!tab)return false;
   try{tab.opener=null;}catch{}
   return true;
  }catch{return false;}
 }
 function openAll(urls){
  const opened=[];
  for(const url of urls)if(openOne(url))opened.push(url);
  setLaunched(old=>[...new Set([...old.filter(url=>urls.includes(url)||batch.includes(url)),...opened])]);
 }
 function createBatch(n){
  setError("");
  try{
   const urls=testPlayerUrls(window.location.href,n,()=>crypto.randomUUID());
   if(urls.length!==n)throw Error("Impossible de préparer les sessions.");
   if(batch.length&&!window.confirm("Remplacer la liste des sessions ? Les inscriptions existantes restent dans le jeu."))return;
   setBatch(urls);setLaunched([]);
   try{sessionStorage.setItem(BATCH_KEY,JSON.stringify(urls));}catch{}
   openAll(urls);
  }catch(e){setError(e.message||"Création des sessions impossible.");}
 }
 return <div style={{textAlign:"right",margin:"10px 0"}}>
  <button type="button" onClick={()=>{const url=testPlayerUrl(window.location.href,crypto.randomUUID());if(url)window.open(url,"_blank","noopener,noreferrer");}} style={{fontSize:13,padding:"10px 14px"}}>＋ Simuler un nouveau joueur</button>
  <details style={{marginTop:8,textAlign:"left",border:"1px solid #73659b",borderRadius:12,padding:10,background:"rgba(100,65,145,.15)"}}>
   <summary style={{cursor:"pointer",fontWeight:700}}>🧪 TEST — Plusieurs joueurs {batch.length>0?"("+batch.length+")":""}</summary>
   <p style={{fontSize:13,margin:"10px 0"}}>Ouvre chaque joueur dans un onglet indépendant, comme avec le bouton individuel. Chaque joueur doit ensuite s’inscrire normalement.</p>
   <label style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,fontWeight:700}} htmlFor="test-player-count">Nombre de joueurs <span style={{fontSize:23,color:"#e7d0ff"}}>{count}</span></label>
   <input id="test-player-count" type="range" min={1} max={20} step={1} value={count} onChange={e=>setCount(Number(e.target.value))} style={{width:"100%",accentColor:"#ae82e4",margin:"10px 0"}}/>
   <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:12}}><span>1</span><span>20</span></div>
   <button type="button" onClick={()=>createBatch(count)} style={{fontSize:14,padding:"12px 16px",width:"100%"}}>Créer {count} {count===1?"joueur":"joueurs"}</button>
   {error&&<p role="alert">{error}</p>}
   {batch.length>0&&<>
    <p role="status" style={{fontSize:13}}>{batch.length} liens de sessions distinctes. {launched.length>0?launched.length+" onglet(s) ouvert(s) selon le navigateur. ":""}{launched.length<batch.length?"Si Safari bloque les ouvertures multiples, touche chaque lien ci-dessous pour ouvrir le joueur correspondant.":""}</p>
    <button type="button" onClick={()=>openAll(batch.filter(url=>!launched.includes(url)))} disabled={launched.length===batch.length} style={{marginBottom:10}}>Ouvrir les onglets restants</button>
    <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
     {batch.map((url,i)=><a key={url} href={url} target="_blank" rel="noopener noreferrer" style={{display:"inline-block",padding:"9px 12px",border:"1px solid #9383c0",borderRadius:8,color:"inherit",textDecoration:"none"}}>Joueur {i+1} ↗</a>)}
    </div>
   </>}
  </details>
 </div>;
}
