import React,{useEffect,useRef,useState} from "react";
import {costEstimate} from "../costEstimate.mjs";
const currency=v=>v===null?"—":new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR",minimumFractionDigits:2,maximumFractionDigits:2}).format(v);
const volume=v=>v===null||!Number.isFinite(v)?"—":v>=1e9?(v/1e9).toFixed(2).replace(".",",")+" Go":(v/1e6).toFixed(2).replace(".",",")+" Mo";
const n=v=>Number.isFinite(v)?v.toLocaleString("fr-FR"):"—";
const color={normal:"#77edb0",watch:"#ffdc78",high:"#ffae6c",critical:"#ff8795",unknown:"#c1cce3"};
const levels={normal:"Sous le repère de 5 €",watch:"Vigilance : 5 €",high:"Attention : 10 €",critical:"Alerte : 20 €",unknown:"Mesure partielle"};
const cell={minWidth:0,padding:"10px 8px",border:"1px solid #496995",borderRadius:12,background:"rgba(17,37,82,.6)",display:"grid",gap:5};
export default function ConsumptionPanel({stats:incomingStats,error}){
 const latest=useRef(incomingStats);
 const [stats,setStats]=useState(incomingStats);
 const [now,setNow]=useState(Date.now);
 const [expanded,setExpanded]=useState(false);
 // Reuse the regular admin poll, but publish the budget display every 30 seconds.
 useEffect(()=>{latest.current=incomingStats;setStats(previous=>previous??incomingStats);},[incomingStats]);
 useEffect(()=>{const timer=setInterval(()=>setStats(latest.current),30000);return()=>clearInterval(timer);},[]);
 const [rate,setRate]=useState(()=>{try{const saved=Number(localStorage.getItem("miss2027-cost-eur-usd"));return saved>0&&saved<=5?String(saved):"1";}catch{return "1";}});
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),5000);return()=>clearInterval(timer);},[]);
 const value=costEstimate(stats,Number(rate));
 const validRate=Number(rate)>0&&Number(rate)<=5;
 const stale=!!error||!Number.isFinite(incomingStats?.sampledAt)||now-incomingStats.sampledAt>30000||!Number.isFinite(stats?.sampledAt)||now-stats.sampledAt>60000;
 const accent=color[value?.level||"unknown"];
 const progress=value?.total===null||!value?0:Math.min(100,value.total/20*100);
 const updateRate=e=>{const v=e.target.value;setRate(v);if(Number(v)>0&&Number(v)<=5)try{localStorage.setItem("miss2027-cost-eur-usd",v);}catch{}};
 const summaryAmount=validRate&&value?.total!=null?currency(value.total):"—";
 const budgetAlert=(validRate&&value?.level==="critical")||!!stats?.chatBudgetReached||!!incomingStats?.chatBudgetReached;
 return <>
  <button type="button" className="regie-kpi" aria-expanded={expanded} aria-controls="regie-consumption" data-regie-alert={budgetAlert?"true":undefined} onClick={()=>setExpanded(x=>!x)}>
   <span className="regie-kpi-icon" aria-hidden="true">📊</span>
   <strong title={stale?"Dernière estimation disponible, données à confirmer":"Coût variable estimé"} aria-label={stale?"Dernière estimation disponible : "+summaryAmount:"Coût variable estimé : "+summaryAmount} style={{whiteSpace:"nowrap",color:stale||!validRate?color.unknown:accent,fontVariantNumeric:"tabular-nums"}}>{summaryAmount}</strong>
   <span>CONSOMMATION {expanded?"⌃":"⌄"}</span>
  </button>
  <section id="regie-consumption" className="regie-expand regie-kpi-detail" aria-label="Consommation et budget" hidden={!expanded}>
  {expanded&&<div style={{display:"grid",gap:12}}>
  <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:6}}>
   <h2 style={{margin:0,fontSize:17,color:"#e4f0ff"}}>📊 CONSOMMATION EN DIRECT</h2>
   <span style={{fontSize:12,color:stale?"#ffd28b":"#77edb0"}}>{stale?"● Données à confirmer":"● Actualisation 30 s"}</span>
  </div>
  {!value?<p role="status">En attente des mesures du serveur…</p>:<>
   <div style={{textAlign:"center",padding:"9px 0"}}>
    <div style={{fontSize:12,color:"#c4d9f9"}}>ESTIMATION VARIABLE · DEPUIS LE DÉMARRAGE</div>
    <strong style={{fontSize:38,color:accent,fontVariantNumeric:"tabular-nums"}}>{validRate?currency(value.total):"—"}</strong>
    <div style={{fontSize:12,color:accent}}>{validRate?levels[value.level]:"Taux de conversion invalide"}</div>
    <div role="meter" aria-label="Repère visuel de 20 euros" aria-valuemin={0} aria-valuemax={20} aria-valuenow={Math.min(20,value.total||0)} style={{height:8,marginTop:9,background:"#253a61",borderRadius:6,overflow:"hidden"}}><div style={{height:"100%",width:progress+"%",background:accent}}/></div>
    <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"#afc4e5",marginTop:4}}><span>0 €</span><span>5 €</span><span>10 €</span><span>20 €</span></div>
   </div>
   <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:9,textAlign:"center"}}>
    <div style={cell}><span>Firebase RTDB</span><strong style={{fontSize:22,color:"#ffe1a0"}}>{validRate?currency(value.firebase):"—"}</strong><small>{volume(value.firebaseBytes)} suivis</small><small style={{color:"#bed3f7"}}>REST mesuré{value.sdk!==null?" + SDK estimé":""}</small></div>
    <div style={cell}><span>Render API</span><strong style={{fontSize:22,color:"#ffe1a0"}}>{validRate?currency(value.render):"—"}</strong><small>{volume(value.renderBytes)} sortants</small><small style={{color:"#bed3f7"}}>JSON API + écritures DB{stats.socketReplyBytes>0?" + WebSocket":""}</small></div>
    <div style={cell}><span>Lectures Firebase</span><strong style={{fontSize:20}}>{n(stats.reads)}</strong><small>{n((stats.cache?.hits||0)+(stats.cache?.coalesced||0))} lectures évitées</small></div>
    <div style={cell}><span>Écritures Firebase</span><strong style={{fontSize:20}}>{n(stats.writes)}</strong><small>{n(stats.conflicts)} conflits</small></div>
   </div>
   {value.cumulativeFirebase!==null&&<div style={{...cell,textAlign:"center"}}><span>Firebase · cumul sauvegardé + session</span><strong style={{fontSize:21,color:"#ffe1a0"}}>{validRate?currency(value.cumulativeFirebase):"—"}</strong><small>Estimation distincte sur plusieurs redémarrages, non mensuelle. Ne pas additionner au montant ci-dessus.</small></div>}
   <div style={{display:"flex",flexWrap:"wrap",justifyContent:"space-between",gap:8,fontSize:12,color:"#bcd0ef"}}><span>Dernière mesure : {Number.isFinite(stats.sampledAt)?new Date(stats.sampledAt).toLocaleTimeString("fr-FR"):"inconnue"}</span><span>Serveur démarré : {Number.isFinite(stats.startedAt)?new Date(stats.startedAt).toLocaleString("fr-FR"):"inconnu"}</span></div>
   <details style={{fontSize:13,color:"#d0e0f9"}}>
    <summary style={{cursor:"pointer",fontWeight:700}}>Détails, tarifs et protections</summary>
    <div style={{display:"grid",gap:8,marginTop:10}}>
     <span>Firebase REST reçu : {volume(value.rest)} · SDK (instantanés estimés) : {volume(value.sdk)}</span>
     <span>API HTTP envoyée : {volume(stats.apiReplyBytes)} · WebSocket envoyé : {volume(stats.socketReplyBytes)} · Écritures JSON envoyées : {volume(stats.uploadedBytes)}</span>
     <span>Votes en attente : {n(stats.votes?.pending)} · Lots : {n(stats.votes?.batches)} · Mémoire : {Number.isFinite(stats.memoryBytes)?Math.round(stats.memoryBytes/1048576)+" Mio":"—"}</span>
     <span>Protection chat : {stats.chatBudgetReached?"Seuil atteint / protection active":stats.chatBudgetBytes>0?"Seuil "+volume(stats.chatBudgetBytes):"Seuil REST non configuré"}</span>
     <span>Suivi cumulatif : {stats.usage?.ready&&stats.usage?.healthy?"actif":stats.usage?"indisponible":"non activé"}{stats.usage?.chatBytes>0?" · seuil chat "+volume(stats.usage.chatBytes):""}{stats.usage?.trendsBytes>0?" · seuil tendances "+volume(stats.usage.trendsBytes):""}</span>
     <label style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>Conversion budgétaire : 1 USD = <input aria-label="Euros pour un dollar" type="number" min="0.01" max="5" step="0.01" value={rate} onChange={updateRate} style={{width:80,padding:6,color:"#fff",background:"#18294c",border:"1px solid #649ad5",borderRadius:6}}/> €</label>
     <small>Tarifs de dépassement : Firebase 1 USD/Go, Render 0,15 USD/Go. Conversion par défaut : 1 USD = 1 € (hypothèse modifiable, pas le taux de change réel). Les repères 5, 10 et 20 € sont visuels, pas des coupures automatiques.</small>
    </div>
   </details>
   <small style={{color:"#d1def3",lineHeight:1.4}}>Estimation partielle hors franchises, taxes, abonnements, stockage, trafic statique (photos), accès Firebase directs et frais réseau non mesurés. Les compteurs de session repartent à zéro au redémarrage. Ce n'est ni la facture réelle ni un plafond garanti.</small>
  </>}
  </div>}
 </section>
 </>;
}
