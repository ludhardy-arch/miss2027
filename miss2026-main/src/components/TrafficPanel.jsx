import React,{useEffect,useRef,useState} from "react";
import {trafficAdminExcluded,setTrafficAdminExcluded} from "../siteTraffic.mjs";
const FIVE=300000,HOUR=3600000;
const num=n=>Number.isFinite(n)?n.toLocaleString("fr-FR"):"—";
const time=t=>new Date(t).toLocaleTimeString("fr-FR",{timeZone:"Europe/Paris",hour:"2-digit",minute:"2-digit"});
const full=t=>new Date(t).toLocaleString("fr-FR",{timeZone:"Europe/Paris",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});
function rows(data,period){
 if(!data)return [];
 const step=period==="7j"?HOUR:period==="24h"?3*FIVE:FIVE,slots=period==="7j"?168:period==="24h"?96:72;
 const end=Math.floor(data.sampledAt/step)*step,source=period==="7j"?data.hour:data.five,base=period==="7j"?HOUR:FIVE;
 return Array.from({length:slots},(_,i)=>{const t=end-(slots-1-i)*step;let value=0;
  for(let k=t;k<t+step;k+=base)value+=Number(source?.[k]||0);
  return {t,value,known:t+step>data.startedAt};
 });
}
const sum=(data,start,step)=>Object.entries(data||{}).reduce((n,[k,v])=>Number(k)>=start&&Number(k)<start+step?n+Number(v):n,0);
const cell={border:"1px solid #466d99",borderRadius:13,padding:"12px 8px",background:"rgba(18,42,79,.75)",display:"grid",gap:4,textAlign:"center",minWidth:0};
export default function TrafficPanel({request,registeredCount}){
 const [data,setData]=useState(null),[error,setError]=useState(""),[period,setPeriod]=useState("6h"),[expanded,setExpanded]=useState(false),[selected,setSelected]=useState(null);
 const requestRef=useRef(request);requestRef.current=request;
 const [excluded,setExcluded]=useState(trafficAdminExcluded),[resetBusy,setResetBusy]=useState(false),[actionNotice,setActionNotice]=useState("");
 const resetting=useRef(false),version=useRef(0);
 useEffect(()=>{const sync=()=>setExcluded(trafficAdminExcluded());window.addEventListener("storage",sync);window.addEventListener("miss-traffic-preference",sync);return()=>{window.removeEventListener("storage",sync);window.removeEventListener("miss-traffic-preference",sync);};},[]);
 function toggleExclusion(){const next=!trafficAdminExcluded();if(!setTrafficAdminExcluded(next)){setActionNotice("Impossible de mémoriser le réglage dans ce navigateur.");return;}setExcluded(next);setActionNotice(next?"Ce navigateur est exclu des prochaines visites. Ses onglets actifs disparaissent sous 2 min 30.":"Exclusion administrateur désactivée. Le choix de confidentialité reste respecté.");}
 async function resetTraffic(){
  if(resetting.current||!window.confirm("Effacer définitivement tout l’historique de fréquentation, y compris les visites des autres personnes ? Les inscriptions, votes et messages seront conservés."))return;
  resetting.current=true;version.current++;setResetBusy(true);setActionNotice("");
  try{const v=await requestRef.current("/admin/traffic/reset",{confirmed:true});if(v.reset!==true||!Number.isFinite(v.sampledAt)||!Number.isFinite(v.active))throw Error("Non confirmé");setData(v);setSelected(null);setError("");setActionNotice("Historique remis à zéro. Les prochaines ouvertures seront comptabilisées.");}
  catch{setActionNotice("Remise à zéro non confirmée. Actualise les statistiques avant de réessayer.");}
  finally{resetting.current=false;setResetBusy(false);}
 }
 useEffect(()=>{
  let alive=true,busy=false;
  async function poll(){if(!alive||busy||resetting.current||document.visibilityState==="hidden")return;busy=true;const seq=version.current;
   try{const v=await requestRef.current("/admin/traffic");if(!Number.isFinite(v?.sampledAt)||!Number.isFinite(v?.active))throw Error("Mesure indisponible");if(alive&&seq===version.current){setData(v);setError("");}}
   catch{if(alive&&seq===version.current)setError("Actualisation impossible. Dernières données conservées.");}finally{busy=false;}
  }
  void poll();const timer=setInterval(poll,15000);document.addEventListener("visibilitychange",poll);window.addEventListener("online",poll);
  return()=>{alive=false;clearInterval(timer);document.removeEventListener("visibilitychange",poll);window.removeEventListener("online",poll);};
 },[]);
 const points=rows(data,period),known=points.filter(p=>p.known),max=Math.max(1,...known.map(p=>p.value));
 const peak=known.reduce((p,x)=>!p||x.value>p.value?x:p,null),chosen=points.find(p=>p.t===selected&&p.known);
 const total24=data?Object.values(data.five||{}).reduce((a,b)=>a+b,0):null;
 const lastHour=data?sum(data.five,Math.floor(data.sampledAt/FIVE)*FIVE-11*FIVE,12*FIVE):null;
 const total7=data?Object.values(data.hour||{}).reduce((a,b)=>a+b,0):null;
 const width=640,height=155,w=width/Math.max(1,points.length);
 const nearCapacity=Number.isFinite(registeredCount)&&registeredCount>=900;
 const trafficAlert=nearCapacity||!!error||data?.archiveHealthy===false;
 return <>
  <button type="button" className="regie-kpi regie-traffic-tile" aria-expanded={expanded} aria-controls="regie-traffic" data-regie-alert={trafficAlert?"true":undefined} title={error||(nearCapacity?registeredCount+" inscrits sur 1 000 : capacité proche":data?.archiveHealthy===false?"Historique indisponible":undefined)} onClick={()=>setExpanded(v=>!v)}>
   <span className="regie-kpi-icon" aria-hidden="true">📈</span>
   <strong className="regie-service-count" style={{color:error?"#ffd48a":"#80f3b3"}}>{num(data?.active)} actif(s)</strong>
   <span>FRÉQUENTATION DU SITE {expanded?"⌃":"⌄"}</span>
  </button>
  {expanded&&<div id="regie-traffic" className="regie-expand regie-kpi-detail regie-traffic-detail" style={{display:"grid",gap:12}}>
   <div style={{display:"grid",gap:8,padding:12,border:"1px solid #55749e",borderRadius:10,background:"#162b4c"}}>
    <strong style={{fontSize:14}}>Mes propres visites</strong>
    <button type="button" aria-pressed={excluded} onClick={toggleExclusion} style={{padding:"10px 12px",border:"1px solid "+(excluded?"#80f3b3":"#7f9cc1"),borderRadius:9,background:excluded?"#155139":"#243f6a",color:"#fff",fontSize:13}}>{excluded?"✓ Ce navigateur est exclu · Réactiver":"Exclure ce navigateur des statistiques"}</button>
    <small style={{color:"#c4d5ef",lineHeight:1.45}}>À activer une fois sur chacun de tes navigateurs. Les visites déjà enregistrées ne sont pas modifiées.</small>
    <button type="button" disabled={resetBusy||!data?.archiveHealthy} onClick={()=>void resetTraffic()} style={{padding:"9px 12px",border:"1px solid #e996a6",borderRadius:9,background:"#663044",color:"#fff",fontSize:13}}>{resetBusy?"Remise à zéro…":"Remettre à zéro les statistiques"}</button>
    <small style={{color:"#c4d5ef"}}>Efface l’historique des visites de tous les visiteurs, sans toucher au jeu. Les onglets encore actifs restent visibles.</small>
    {actionNotice&&<p role="status" style={{margin:0,fontSize:13,color:"#ffe1a0"}}>{actionNotice}</p>}
   </div>
   {nearCapacity&&<p role="status" style={{margin:0,color:"#ffb5b5",fontWeight:800}}>{registeredCount} inscrits sur 1 000 : capacité proche.</p>}
   <div style={{fontSize:12,color:error?"#ffcc86":"#80f3b3"}}>{error|| (data?"● EN DIRECT · actualisation 15 s":"Connexion aux statistiques…")}</div>
   <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:8}}>
    {[["Onglets actifs",data?.active,"Signal reçu depuis moins de 2 min 30"],["Visites · 1 h",lastHour,"Dernières tranches de 5 minutes"],["Visites · 24 h",total24,"Dernières 24 heures"],["Visites · 7 j",total7,"Derniers 7 jours"]].map(([label,value,hint])=><div style={cell} key={label}><span style={{fontSize:12,color:"#bcd0ed"}}>{label}</span><strong style={{fontSize:28,color:"#a4f8cf",fontVariantNumeric:"tabular-nums"}}>{num(value)}</strong><small style={{fontSize:10,color:"#bcd0ed"}}>{hint}</small></div>)}
   </div>
   <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}><strong style={{flex:1,fontSize:14}}>Historique des visites</strong>{["6h","24h","7j"].map(p=><button key={p} type="button" aria-pressed={p===period} onClick={()=>{setPeriod(p);setSelected(null);}} style={{padding:"7px 12px",border:"1px solid #7f9cc1",borderRadius:8,background:p===period?"#307b9b":"#1a3358",color:"#fff",fontSize:12}}>{p==="7j"?"7 jours":p==="24h"?"24 h":"6 h"}</button>)}</div>
   {data&&<><div style={{background:"#101e37",borderRadius:10,padding:"10px 8px"}}>
    <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"#bcd0ed"}}><span>Visites / {period==="7j"?"heure":period==="24h"?"15 min":"5 min"}</span><span>Maximum : {num(peak?.value??0)}</span></div>
    <svg viewBox={"0 0 "+width+" "+height} width="100%" role="img" aria-label="Histogramme des visites" style={{display:"block",marginTop:8}}>
     {[0,.5,1].map(x=><line key={x} x1="0" x2={width} y1={height-8-x*(height-16)} y2={height-8-x*(height-16)} stroke="#344c6c" strokeDasharray="3 4"/>)}
     {points.map((p,i)=>{const h=p.known?Math.max(2,p.value/max*(height-16)):0;return <g key={p.t}><rect x={i*w} y="0" width={w} height={height} fill="transparent" onClick={()=>setSelected(p.t)}/>{p.known&&<rect pointerEvents="none" x={i*w+.5} width={Math.max(1,w-1)} y={height-8-h} height={h} rx="1" fill={p.t===selected?"#ffe1a0":p.value?"#62d7c1":"#354d68"}/>}<title>{full(p.t)} : {p.known?num(p.value)+" visite(s)":"Non mesuré"}</title></g>;})}
    </svg>
    <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"#bcd0ed"}}><span>{period==="7j"?full(points[0]?.t):time(points[0]?.t)}</span><span>{period==="7j"?full(points.at(-1)?.t):time(points.at(-1)?.t)}</span></div>
   </div><div style={{background:"#233b5c",padding:10,borderRadius:9,fontSize:13}}>{chosen?full(chosen.t)+" : "+num(chosen.value)+" visite(s)":peak?.value>0?"Pic : "+num(peak.value)+" visite(s) · "+full(peak.t):"Aucune visite enregistrée sur cette période."}</div>
   {!data.archiveHealthy&&<small style={{color:"#ffd48a"}}>Historique temporairement indisponible : sauvegarde à confirmer.</small>}
   <small style={{color:"#bcd0ed",lineHeight:1.5}}>Mesure depuis le {full(data.startedAt)} · Mise à jour {time(data.sampledAt)} (heure française). Les visites correspondent à des ouvertures de page, pas à des personnes uniques. La régie est exclue. Les onglets actifs sont une estimation ; les robots et visiteurs refusant la mesure peuvent modifier les chiffres.</small></>}
  </div>}
 </>;
}
