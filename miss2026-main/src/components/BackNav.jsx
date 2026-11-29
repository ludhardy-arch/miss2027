import React from "react";
import {createPortal} from "react-dom";
import "./BackNav.css";
export default function BackNav({label,onBack,disabled=false,topOffset=0,embedded=false,overlay=false}){
 const button=<button type="button" className="miss-back-nav-button" onClick={onBack} disabled={disabled}><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m12 5-7 7 7 7M5 12h14"/></svg><span>{label}</span></button>;
 if(embedded)return <div className="miss-back-nav-embedded">{button}</div>;
 return <>{!overlay&&<div className="miss-back-nav-space" style={{height:topOffset+58}} aria-hidden="true"/>}{createPortal(<nav className={"miss-back-nav"+(overlay?" miss-back-nav-overlay":"")} aria-label="Navigation retour" style={{"--miss-back-offset":topOffset+"px"}}>{button}</nav>,document.body)}</>;
}
