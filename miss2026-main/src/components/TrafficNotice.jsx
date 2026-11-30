import React,{useState} from "react";
import {trafficOptedOut,setTrafficOptOut} from "../siteTraffic.mjs";
export default function TrafficNotice(){
 const [off,setOff]=useState(()=>trafficOptedOut());
 return <div style={{textAlign:"center",padding:"8px 12px 14px",fontSize:11,color:"#aebbd1",lineHeight:1.5}}>
  Mesure de fréquentation sans cookie, statistiques agrégées sur 7 jours.{" "}
  <button type="button" style={{background:"transparent",border:0,boxShadow:"none",padding:0,margin:0,color:"inherit",fontSize:"inherit",textDecoration:"underline"}} onClick={()=>{setTrafficOptOut(!off);setOff(!off);}}>{off?"Réactiver la mesure":"Refuser la mesure"}</button>
 </div>;
}
