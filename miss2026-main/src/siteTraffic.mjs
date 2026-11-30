// The identifier exists only in this page's memory. Never use a login or device identifier.
const PREF="miss2027-audience-optout",ADMIN_PREF="miss2027-audience-admin-excluded";
export function trafficAdminExcluded(){try{return localStorage.getItem(ADMIN_PREF)==="1";}catch{return false;}}
export function setTrafficAdminExcluded(value){try{localStorage.setItem(ADMIN_PREF,value?"1":"0");if(trafficAdminExcluded()!==value)return false;window.dispatchEvent(new Event("miss-traffic-preference"));return true;}catch{return false;}}
export function trafficOptedOut(){try{return localStorage.getItem(PREF)==="1";}catch{return false;}}
export function setTrafficOptOut(value){try{localStorage.setItem(PREF,value?"1":"0");}catch{}window.dispatchEvent(new Event("miss-traffic-preference"));}
export function startSiteTraffic(){
 const origin=window.location.origin;
 const api=origin==="https://miss2027.onrender.com"?"https://miss2027-api.onrender.com":origin==="https://miss2027-test.onrender.com"?"https://miss2027-test-api.onrender.com":null;
 if(!api||new URL(location.href).searchParams.has("regie")||new URL(location.href).searchParams.has("testPlayer")||/^#\/admin(?:[/?]|$)/.test(location.hash))return;
 if(!globalThis.crypto?.getRandomValues)return;
 const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,"0")).join("");
 let opened=false,busy=false,lastAttempt=0;
 async function pulse(){
  if(busy||document.visibilityState!=="visible"||trafficOptedOut()||trafficAdminExcluded()||navigator.globalPrivacyControl===true||navigator.doNotTrack==="1"||Date.now()-lastAttempt<10000)return;
  busy=true;lastAttempt=Date.now();
  try{
   const res=await fetch(api+"/traffic/pulse",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,kind:opened?"ping":"open"}),credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(8000)});
   if(res.ok)opened=true;
  }catch{}finally{busy=false;}
 }
 const timer=setInterval(pulse,60000);document.addEventListener("visibilitychange",pulse);window.addEventListener("online",pulse);window.addEventListener("miss-traffic-preference",pulse);
 void pulse();
 return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",pulse);window.removeEventListener("online",pulse);window.removeEventListener("miss-traffic-preference",pulse);};
}
