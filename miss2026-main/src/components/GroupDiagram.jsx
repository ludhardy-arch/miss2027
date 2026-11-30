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

function Crown(){return <svg viewBox="0 0 48 34" aria-hidden="true" fill="currentColor"><path d="M3 9l10 8L24 3l11 14 10-8-7 20H10L3 9Zm9 23h24v2H12z"/><circle cx="3" cy="7" r="3"/><circle cx="24" cy="3" r="3"/><circle cx="45" cy="7" r="3"/></svg>}
function Laurel({right=false}){return <svg className="ge-laurel" viewBox="0 0 20 34" aria-hidden="true" fill="currentColor" style={right?{transform:"scaleX(-1)"}:undefined}><path d="M16 33C3 23 3 12 12 2" fill="none" stroke="currentColor" strokeWidth="1.2"/><path d="M9 10Q2 7 3 1Q10 3 9 10M7 16Q0 15 0 8Q7 9 7 16M8 23Q1 23 0 17Q7 17 8 23M13 29Q5 31 2 24Q10 24 13 29M10 12Q11 4 17 4Q17 10 10 12M9 20Q11 12 17 12Q17 18 9 20M12 27Q13 19 19 19Q20 25 12 27"/></svg>}
export default function GroupDiagram(){
 return <section className="groups-explainer" aria-label="Un seul jeu, un, deux ou trois groupes, un résultat par groupe">
  <style>{`
   .groups-explainer{box-sizing:border-box;width:100%;margin:12px auto 0;padding:12px 8px;border:1.5px solid #e8c879;border-radius:17px;background:radial-gradient(ellipse at 50% 0%,#173b6b,#091b36 55%,#090f27);box-shadow:0 0 12px #e8c87940,inset 0 0 18px #8562c41a;color:#fff;text-align:center;isolation:isolate}
   .groups-explainer .ge-brand{display:flex;align-items:center;justify-content:center;gap:7px;margin:0 auto 10px;color:#ffe098;font:italic 700 clamp(27px,7vw,39px)/1.1 Georgia,serif;text-shadow:0 0 9px #f6c76b55}
   .groups-explainer .ge-brand span{color:#fff7e6}.groups-explainer .ge-brand svg{width:37px;height:29px;flex:none}
   .groups-explainer .ge-title{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;margin:0 0 17px;padding:8px 5px;border:1.5px solid #d49cf6;border-radius:12px;background:linear-gradient(145deg,#451b68,#24133e);box-shadow:0 0 10px #bd64e75c,inset 0 -2px 6px #eab96b26;color:#fff;font-size:clamp(15px,4.2vw,23px);font-weight:900;line-height:1.2}
   .groups-explainer .ge-title b{display:block;color:#2d200a;background:linear-gradient(150deg,#fff1bc,#e8b54d);border:1px solid #fff0be;border-radius:8px;padding:5px 8px;font-size:clamp(16px,4.6vw,25px);box-shadow:0 0 7px #f3c86b55;white-space:nowrap}
   .groups-explainer .ge-game{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;box-sizing:border-box;width:64%;max-width:260px;min-height:56px;margin:auto;padding:5px 8px 9px;border:1.5px solid #f4d284;border-radius:18px;background:linear-gradient(155deg,#204a7f,#10284c 70%);box-shadow:0 0 12px #69b8ff65,inset 0 0 9px #6dbbff30;color:#fff;font-size:clamp(17px,4.7vw,24px);font-weight:900;line-height:1.15}
   .groups-explainer .ge-game>svg{width:28px;height:21px;color:#f8cf78}
   .groups-explainer .ge-game-label{display:flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap}.groups-explainer .ge-laurel{width:15px;height:27px;color:#f5ce79;flex:none}
   .groups-explainer .ge-branches{display:block;width:100%;height:34px;overflow:visible;color:#f9d477;filter:drop-shadow(0 0 3px #f0bf5a)}
   .groups-explainer .ge-groups{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;align-items:stretch}
   .groups-explainer .ge-group{box-sizing:border-box;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:10px 3px 7px;border:1.5px solid var(--ge-edge);border-radius:12px;background:linear-gradient(155deg,var(--ge-top),var(--ge-bottom));box-shadow:0 0 10px color-mix(in srgb,var(--ge-edge) 48%,transparent),inset 0 0 8px #ffffff12;color:#fff}
   .groups-explainer .ge-label{font-size:clamp(10px,2.9vw,15px);line-height:1.1}
   .groups-explainer .ge-name{font-size:clamp(11px,3.55vw,19px);font-weight:900;line-height:1.2;white-space:nowrap;letter-spacing:-.02em}
   .groups-explainer .ge-result{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;box-sizing:border-box;width:100%;min-height:45px;margin-top:8px;padding:5px 1px;border-radius:8px;border:1px solid #fff0bd;background:linear-gradient(145deg,#fff0bb,#e7b448);color:#32220b;font-weight:900;font-size:clamp(11px,3.25vw,15px);line-height:1.12;box-shadow:0 0 7px #ffdb7b55}
   .groups-explainer .ge-result svg{flex:none;width:19px;height:19px}
   .groups-explainer .ge-end{display:flex;align-items:center;justify-content:center;gap:5px;margin-top:13px;padding:10px 3px;border:1.5px solid #f0c66f;border-radius:12px;color:#ffe5a8;background:linear-gradient(155deg,#372719,#191727);box-shadow:0 0 9px #edb95b45;font-size:clamp(12px,3.5vw,19px);font-weight:900;line-height:1.2}
   .groups-explainer .ge-end svg{flex:none;width:18px;height:18px}
   @media(min-width:500px){.groups-explainer{padding:16px}.groups-explainer .ge-groups{gap:12px}.groups-explainer .ge-group{padding:12px 6px 9px}.groups-explainer .ge-branches{height:40px}.groups-explainer .ge-result{flex-direction:row;min-height:38px}}
  `}</style>
  <div className="ge-brand"><Crown/><span>Miss<b style={{color:"#f8d37e"}}>2027</b></span></div>
  <div className="ge-title"><span>UN SEUL JEU =</span><b>1, 2 OU 3 GROUPES</b></div>
  <div className="ge-game"><Crown/><span className="ge-game-label"><Laurel/>Un seul jeu<Laurel right/></span></div>
  <svg className="ge-branches" viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true">
   <path d="M150 0V10H50Q48 10 48 12V24M150 10H250Q252 10 252 12V24M150 10V24" fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round"/>
   {[48,150,252].map(x=><path key={x} d={`M${x-4} 22L${x} 29L${x+4} 22Z`} fill="currentColor"/>)}
  </svg>
  <div className="ge-groups">{groups.map(g=><div key={g.name} className="ge-group" style={{"--ge-top":g.top,"--ge-bottom":g.bottom,"--ge-edge":g.edge}}>
   <GroupIcon kind={g.kind}/>
   <span className="ge-label">Groupe</span><strong className="ge-name">{g.name}</strong>
   <span className="ge-result"><Trophy/><span>Son résultat</span></span>
  </div>)}</div>
  <div className="ge-end"><Trophy/> UN RÉSULTAT PAR GROUPE <Trophy/></div>
 </section>;
}
