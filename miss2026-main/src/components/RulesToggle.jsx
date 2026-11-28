import React from "react";

// Shared visual landmark for every rules/help disclosure.
// Keep the original home-page violet gradient, border and glow.
export default function RulesToggle({open,controls,onToggle,compact=false,children}){
  const prominent=controls==="howto-rules"&&!compact;
  return <>
    {prominent&&<style>{`
      @keyframes miss-rules-invite {
        0%,100% { transform: translateY(0); }
        50% { transform: translateY(4px); }
      }
      @keyframes miss-rules-halo {
        0%,100% { opacity:.25; }
        50% { opacity:.8; }
      }
      .miss-rules-invite:not([aria-expanded="true"]) .miss-rules-arrow { animation: miss-rules-invite 1.8s ease-in-out infinite; }
      .miss-rules-invite:not([aria-expanded="true"])::after { content:""; position:absolute; inset:-3px; border-radius:inherit; border:2px solid #e2a6ff; box-shadow:0 0 15px #d88aff; pointer-events:none; animation:miss-rules-halo 2.4s ease-in-out infinite; }
      .miss-rules-invite:focus-visible { outline:3px solid white; outline-offset:5px; }
      @media(prefers-reduced-motion:reduce) {
        .miss-rules-invite:not([aria-expanded="true"])::after,
        .miss-rules-invite:not([aria-expanded="true"]) .miss-rules-arrow { animation:none; }
      }
    `}</style>}
    <button type="button" aria-expanded={open} aria-controls={controls} onClick={onToggle} className={prominent?"miss-rules-invite":undefined}
    style={{display:"flex",alignItems:"center",justifyContent:"center",position:"relative",boxSizing:"border-box",width:"100%",height:prominent?"auto":compact?52:74,minHeight:prominent?92:compact?52:74,padding:compact?"12px 34px":"16px 42px",borderRadius:13,border:"2px solid #e2a6ff",background:"linear-gradient(135deg,#512578,#8944b4,#512578)",color:"#fff",fontSize:compact?15:18,fontWeight:800,cursor:"pointer",boxShadow:"0 0 6px #d88aff, 0 0 18px rgba(200,105,255,.75), 0 0 32px rgba(166,71,242,.42), inset 0 0 12px rgba(226,166,255,.28)"}}>
    {prominent?<span style={{display:"grid",gap:6,textAlign:"center",lineHeight:1.3}}>
      <span style={{fontSize:"clamp(20px,5.5vw,24px)",fontWeight:900}}>{children}</span>
      <span style={{fontSize:13,fontWeight:600,color:"#f5e5ff"}}>{open?"Appuie ici pour refermer":"Appuie ici pour découvrir les règles"}</span>
    </span>:children}
    <span aria-hidden="true" style={{position:"absolute",right:compact?13:18,fontSize:prominent?26:20,lineHeight:1,transform:open?"rotate(180deg)":"rotate(0deg)",transition:"transform .18s ease"}}><span className={prominent?"miss-rules-arrow":undefined} style={{display:"inline-block"}}>⌄</span></span>
  </button>
  </>;
}
