// @ts-nocheck
// Pieza portada del diseño de Claude Design (Piezas/Emblema Sitio.dc.html). Generado con dc2tsx; manda lo que se ve en el diseño.
import React from 'react'
import './EmblemaSitio.css'

const DCLogic: any = React.Component
const __css = (t: any): React.CSSProperties => { if (!t || typeof t !== "string") return (t || {}) as React.CSSProperties; const o: any = {}; for (const d of t.split(";")) { const i = d.indexOf(":"); if (i < 0) continue; const k = d.slice(0, i).trim(); if (!k) continue; o[k.startsWith("--") ? k : k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = d.slice(i + 1).trim() } return o }
const T = (v) => (<><div style={{ "width": "104px", "height": "120px", "transform": `scale(${v.k})`, "transformOrigin": "top left", "position": "relative" } as React.CSSProperties} className="dib"><div style={{ "position": "absolute", "inset": "0", "borderRadius": "50px 50px 14px 14px", "padding": "2.5px", "boxSizing": "border-box", "background": v.rim, "boxShadow": "0 8px 18px -8px rgba(0,0,0,.6)" } as React.CSSProperties}><div style={{ "position": "relative", "width": "100%", "height": "100%", "borderRadius": "48px 48px 12px 12px", "overflow": "hidden", "background": v.bg } as React.CSSProperties}><svg viewBox="0 0 104 120" width="100%" height="100%" style={{ "position": "absolute", "inset": "0" } as React.CSSProperties} fill="none" stroke={v.ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">{(v.isP) ? (<><circle cx="52" cy="48" r="9" fill="#E8913A" stroke="none" style={{ "animation": "esiGlow 2.6s ease-in-out infinite" } as React.CSSProperties}></circle><path d="M12 92L42 50L48 54L56 50L62 54L92 92"></path><path d="M44 50c-6-8 6-12 2-20 6 4 0 10 6 14 6-6 0-14 8-22" strokeDasharray="60" style={{ "animation": "esiSmoke 3.6s ease-in-out infinite" } as React.CSSProperties} strokeWidth="2.2"></path><path d="M20 100h64M26 100V82M34 100V86M70 100V84M78 100V88" strokeWidth="2.4"></path><path d="M22 82h8M30 86h8M66 84h8M74 88h8" strokeWidth="2.2"></path></>) : null}{(v.isS) ? (<><text x="52" y="72" textAnchor="middle" fontSize="34" fontFamily="Georgia,serif" fill={v.ink} stroke="none">?</text></>) : null}</svg><span style={{ "position": "absolute", "top": "0", "bottom": "0", "left": "0", "width": "18px", "background": "linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent)", "animation": v.shine } as React.CSSProperties}></span></div></div></div></>)

class EmblemaSitio extends DCLogic {
  renderVals(){const p=this.props;const kd=p.kind||'pompeya';const s=Number(p.scale)||1;const sil=kd==='sil';
    return{k:s,isP:kd==='pompeya',isS:sil,
      rim:sil?'linear-gradient(135deg,#5A5E6E,#2C3042)':'linear-gradient(135deg,#F6E7BD,#B9944F 45%,#F0DCA6 70%,#A88541)',
      bg:sil?'radial-gradient(circle at 50% 30%,#2A2F45,#171B2C)':'radial-gradient(circle at 50% 30%,#2B3A63,#10152A 78%)',
      ink:sil?'rgba(255,253,248,.35)':'#F3D59A',
      shine:sil?'none':'esiShine 4.4s 1.2s ease-in-out infinite'};}
}

EmblemaSitio.defaultProps = {"kind":"pompeya","scale":1}

EmblemaSitio.prototype.render = function () { return T(this.renderVals()) }
export default EmblemaSitio as unknown as React.ComponentType<any>
