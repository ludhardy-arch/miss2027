import React from "react";

const groups=[
  {name:"Famille",kind:"family",top:"#1761b9",bottom:"#102c66",edge:"#81d4ff"},
  {name:"Amis",kind:"friends",top:"#a7207d",bottom:"#581448",edge:"#ff9ddc"},
  {name:"Collègues",kind:"work",top:"#14858c",bottom:"#094750",edge:"#72eeed"}
];

function GroupIcon({kind}){
 return <svg viewBox="0 0 48 36" width="38" height="30" aria-hidden="true" fill="currentColor">
  {kind==="work"?<><path d="M17 7V4a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3h-4V5h-6v2Z"/><rect x="4" y="9" width="40" height="26" rx="4"/><path d="M4 19h40" stroke="#11646d" strokeWidth="2"/><rect x="20" y="16" width="8" height="8" rx="2" fill="#11646d"/></>:<>
   <circle cx="24" cy="8" r="7"/><circle cx="8" cy="13" r="5"/><circle cx="40" cy="13" r="5"/>
   <path d="M12 35v-8a12 12 0 0 1 24 0v8ZM0 32v-8a8 8 0 0 1 12-7 15 15 0 0 0-3 10v5ZM48 32v-8a8 8 0 0 0-12-7 15 15 0 0 1 3 10v5Z"/>
  </>}
 </svg>;
}
function Trophy(){return <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="currentColor"><path d="M7 3h10v3h4v3c0 3-2 5-6 6a5 5 0 0 1-2 2v3h4v2H7v-2h4v-3a5 5 0 0 1-2-2c-4-1-6-3-6-6V6h4V3Zm0 5H5v1c0 1.5 1 2.8 3 3.5L7 8Zm10 0-1 4.5c2-.7 3-2 3-3.5V8Z"/></svg>}

export default function GroupDiagram(){
 return <section className="groups-explainer" aria-label="Un seul jeu, un, deux ou trois groupes, un résultat par groupe">
  <style>{`
   .groups-explainer{box-sizing:border-box;width:100%;margin:12px auto 0;padding:12px 8px 10px;border:1.5px solid #e8c879;border-radius:17px;background:linear-gradient(155deg,#10294d,#09172e 80%);box-shadow:0 0 12px #e8c87930;color:#fff;text-align:center;isolation:isolate}
   .groups-explainer .ge-title{display:block;margin:0 0 12px;padding:8px 4px;border:1.5px solid #6aff9f;border-radius:12px;background:linear-gradient(120deg,#145f39,#083f29);box-shadow:0 0 10px #26ed7745;color:#fff;font-size:clamp(12px,3.8vw,22px);font-weight:900;line-height:1.3}
   .groups-explainer .ge-title b{color:#c6ff8c}
   .groups-explainer .ge-game{display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:39%;min-height:44px;margin:auto;padding:8px 4px;border:2px solid #75ffa5;border-radius:12px;background:linear-gradient(155deg,#239a45,#0b512d);box-shadow:0 0 13px #40fa6766,inset 0 0 13px #84ff8826;font-size:clamp(13px,4vw,23px);font-weight:900;line-height:1.15}
   .groups-explainer .ge-branches{display:block;width:100%;height:28px;overflow:visible;color:#78ffa0;filter:drop-shadow(0 0 3px #36ff77)}
   .groups-explainer .ge-groups{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;align-items:stretch}
   .groups-explainer .ge-group{box-sizing:border-box;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 2px 6px;border:1.5px solid var(--ge-edge);border-radius:11px;background:linear-gradient(155deg,var(--ge-top),var(--ge-bottom));box-shadow:0 0 9px color-mix(in srgb,var(--ge-edge) 45%,transparent);color:#fff}
   .groups-explainer .ge-label{font-size:clamp(10px,2.9vw,15px);line-height:1.1}
   .groups-explainer .ge-name{font-size:clamp(11px,3.4vw,19px);font-weight:900;line-height:1.2;white-space:nowrap;letter-spacing:-.02em}
   .groups-explainer .ge-result{display:flex;align-items:center;justify-content:center;gap:3px;box-sizing:border-box;width:100%;margin-top:5px;padding:5px 1px;border-radius:6px;border:1px solid #ffe6a3;background:linear-gradient(145deg,#ffe49b,#e5af39);color:#302004;font-weight:900;font-size:clamp(10px,2.9vw,14px);line-height:1.1;white-space:nowrap}
   .groups-explainer .ge-result svg{flex:none}
   .groups-explainer .ge-end{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:10px;padding:6px 2px;border:1px solid #e8c879;border-radius:9px;color:#ffe4a0;background:#2c2416;font-size:clamp(11px,3.1vw,17px);font-weight:900;line-height:1.2}
   @media(min-width:500px){.groups-explainer{padding:16px}.groups-explainer .ge-groups{gap:12px}.groups-explainer .ge-group{padding:12px 6px 8px}.groups-explainer .ge-branches{height:35px}}
  `}</style>
  <div className="ge-title">UN SEUL JEU = <b>1, 2 OU 3 GROUPES</b></div>
  <div className="ge-game">Un seul jeu</div>
  <svg className="ge-branches" viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true">
   <path d="M150 0V10H50Q48 10 48 12V24M150 10H250Q252 10 252 12V24M150 10V24" fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round"/>
   {[48,150,252].map(x=><path key={x} d={`M${x-4} 22L${x} 29L${x+4} 22Z`} fill="currentColor"/>)}
  </svg>
  <div className="ge-groups">{groups.map(g=><div key={g.name} className="ge-group" style={{"--ge-top":g.top,"--ge-bottom":g.bottom,"--ge-edge":g.edge}}>
   <GroupIcon kind={g.kind}/>
   <span className="ge-label">Groupe</span><strong className="ge-name">{g.name}</strong>
   <span className="ge-result"><Trophy/> Résultat</span>
  </div>)}</div>
  <div className="ge-end"><Trophy/> UN RÉSULTAT PAR GROUPE <Trophy/></div>
 </section>;
}
