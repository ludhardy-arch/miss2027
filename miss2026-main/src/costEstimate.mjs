// Budget estimate only: observed/estimated JSON payloads, not provider billing.
// USD tariffs are configurable as a local budget EUR/USD multiplier.
// Source: firebase.google.com/pricing and render.com/docs/outbound-bandwidth
export const RATES={firebaseUsdPerGB:1,renderUsdPerGB:0.15};
const valid=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0;
const bytes=x=>valid(x)?x:0;
export function costEstimate(stats,eurPerUsd=1){
 if(!stats||!valid(stats.downloadedBytes))return null;
 const rate=valid(eurPerUsd)&&eurPerUsd>0?eurPerUsd:1;
 const rest=stats.downloadedBytes,sdk=valid(stats.sdkSnapshotBytesEstimate)?stats.sdkSnapshotBytesEstimate:null;
 const firebaseBytes=rest+bytes(sdk);
 const renderBytes=valid(stats.apiReplyBytes)&&valid(stats.uploadedBytes)?stats.apiReplyBytes+stats.uploadedBytes+bytes(stats.socketReplyBytes):null;
 const firebase=firebaseBytes/1e9*RATES.firebaseUsdPerGB*rate;
 const render=renderBytes===null?null:renderBytes/1e9*RATES.renderUsdPerGB*rate;
 const total=render===null?null:firebase+render;
 const cumulativeFirebase=stats.usage?.ready&&valid(stats.usage.rest)&&valid(stats.usage.sdk)?(stats.usage.rest+stats.usage.sdk)/1e9*rate:null;
 const level=total===null?"unknown":total>=20?"critical":total>=10?"high":total>=5?"watch":"normal";
 return {firebaseBytes,rest,sdk,renderBytes,firebase,render,total,cumulativeFirebase,level};
}
