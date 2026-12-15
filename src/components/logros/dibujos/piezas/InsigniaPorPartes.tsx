// @ts-nocheck
// Pieza portada del diseño de Claude Design (Piezas/Insignia Lanza Codigo.dc.html). Generado con dc2tsx; manda lo que se ve en el diseño. (V104b) Añadido `eco`: el hueco del sitio de la ficha, a media luz con latido (ecoLatido; quieto con «reducir movimiento»). Si se vuelve a generar, repetirlo.
import React from 'react'
import './InsigniaPorPartes.css'

const DCLogic: any = React.Component
const __css = (t: any): React.CSSProperties => { if (!t || typeof t !== "string") return (t || {}) as React.CSSProperties; const o: any = {}; for (const d of t.split(";")) { const i = d.indexOf(":"); if (i < 0) continue; const k = d.slice(0, i).trim(); if (!k) continue; o[k.startsWith("--") ? k : k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = d.slice(i + 1).trim() } return o }
const T = (v) => (<><svg width={v.S} height={v.S} viewBox="0 0 200 200" fill="none" style={{ "overflow": "visible", "flex": "none", "display": "block" } as React.CSSProperties} className="dib"><defs><linearGradient id={`${v.u}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF1B8"></stop><stop offset=".35" stopColor="#E6B84E"></stop><stop offset=".7" stopColor="#B8801C"></stop><stop offset="1" stopColor="#F6D26B"></stop></linearGradient><linearGradient id={`${v.u}k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v.c1}></stop><stop offset="1" stopColor={v.c2}></stop></linearGradient><linearGradient id={`${v.u}b`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFFFF" stopOpacity=".35"></stop><stop offset=".5" stopColor="#FFFFFF" stopOpacity="0"></stop><stop offset="1" stopColor="#000000" stopOpacity=".28"></stop></linearGradient><radialGradient id={`${v.u}m`} cx=".4" cy=".3" r=".9"><stop offset="0" stopColor={v.mf1}></stop><stop offset="1" stopColor={v.mf2}></stop></radialGradient><linearGradient id={`${v.u}rg`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={v.rg1}></stop><stop offset="1" stopColor={v.rg2}></stop></linearGradient><linearGradient id={`${v.u}r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFFFF" stopOpacity=".95"></stop><stop offset=".5" stopColor="#FFFFFF" stopOpacity=".1"></stop><stop offset="1" stopColor="#1A0804" stopOpacity=".6"></stop></linearGradient>{(v.bubs || []).map((b, __k) => (<React.Fragment key={__k}><radialGradient id={b.gid} cx=".35" cy=".3" r=".85"><stop offset="0" stopColor={b.c1}></stop><stop offset="1" stopColor={b.c2}></stop></radialGradient><clipPath id={b.cid}><circle cx={b.x} cy={b.y} r={b.r}></circle></clipPath></React.Fragment>))}<linearGradient id={`${v.u}w`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#FFFFFF" stopOpacity="0"></stop><stop offset=".5" stopColor="#FFFFFF" stopOpacity=".75"></stop><stop offset="1" stopColor="#FFFFFF" stopOpacity="0"></stop></linearGradient>{(v.tiles || []).map((q, __k) => (<React.Fragment key={__k}><clipPath id={q.cid}><path d={q.d}></path></clipPath><linearGradient id={q.gmid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={q.gm1}></stop><stop offset="1" stopColor={q.gm2}></stop></linearGradient><linearGradient id={q.gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={q.c1}></stop><stop offset="1" stopColor={q.c2}></stop></linearGradient></React.Fragment>))}<clipPath id={`${v.u}f`}><path d={v.frameD}></path></clipPath><radialGradient id={`${v.u}s`} cx=".3" cy=".2" r=".85"><stop offset="0" stopColor="#FFFFFF" stopOpacity=".5"></stop><stop offset=".5" stopColor="#FFFFFF" stopOpacity="0"></stop><stop offset="1" stopColor="#000000" stopOpacity=".25"></stop></radialGradient>{(v.pieces || []).map((p, __k) => (<React.Fragment key={__k}><clipPath id={p.cid}><path d={p.d}></path></clipPath><linearGradient id={p.gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={p.c1}></stop><stop offset="1" stopColor={p.c2}></stop></linearGradient></React.Fragment>))}</defs><path d={v.frameD} fill="#2A1A14" fillOpacity={v.bgO}></path><g clipPath={`url(#${v.u}f)`}>{(v.pieces || []).map((p, __k) => (<React.Fragment key={__k}><g style={__css(p.st)}><g clipPath={`url(#${p.cid})`}><g style={__css(p.graySt)}><rect x="-20" y="-20" width="240" height="240" fill="#D6CCB8"></rect><g transform={`translate(${v.cx} ${v.cy}) scale(${v.isc})`}><path d={v.icon} stroke="#B5AA94" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" opacity=".6"></path></g></g><g style={__css(p.colSt)}><rect x="-20" y="-20" width="240" height="240" fill={`url(#${p.gid})`}></rect><rect x="-20" y="-20" width="240" height="240" fill={`url(#${v.u}b)`}></rect><g style={{ "opacity": v.rel } as React.CSSProperties}><rect x="-20" y="-20" width="240" height="240" fill={`url(#${v.u}s)`}></rect><path d={p.dA} fill="#FFFFFF" fillOpacity=".26"></path><path d={p.dB} fill="#1A0804" fillOpacity=".22"></path><path d={p.mid} stroke="#FFFFFF" strokeOpacity=".6" strokeWidth="1.2"></path><path d={p.d} stroke="#FFFFFF" strokeOpacity=".75" strokeWidth="7" transform="translate(-2 -2)"></path><path d={p.d} stroke="#2A0A04" strokeOpacity=".55" strokeWidth="7" transform="translate(2.2 2.2)"></path></g><g transform={`translate(${v.cx} ${v.cy}) scale(${v.isc})`}><path d={v.icon} stroke="#FFF4DA" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round"></path></g></g></g></g></React.Fragment>))}<path d={v.divD} stroke="#1A0804" strokeOpacity={v.rd} strokeWidth="3.4" strokeLinecap="round"></path><path d={v.divD} stroke="#FFFFFF" strokeOpacity=".42" strokeWidth="1.3" strokeLinecap="round"></path></g>{(v.bubs || []).map((b, __k) => (<React.Fragment key={__k}><g style={__css(b.st)}><g style={__css(b.graySt)}><circle cx={b.x} cy={b.y} r={b.r} fill="#D6CCB8" stroke="#B9AE98" strokeWidth="1"></circle><circle cx={b.x} cy={b.y} r={b.r2} fill="#E2DAC8" stroke="#FFFFFF" strokeOpacity=".6" strokeWidth=".8"></circle></g><g style={__css(b.colSt)}><circle cx={b.x} cy={b.y} r={b.r} fill={`url(#${b.gid})`} stroke="#FFFFFF" strokeOpacity=".85" strokeWidth="1.2"></circle>{(b.fac || []).map((fa, __k) => (<React.Fragment key={__k}><path d={fa.d} fill={fa.f} fillOpacity={fa.o}></path></React.Fragment>))}<path d={b.tab} fill={`url(#${b.gid})`} stroke="#FFFFFF" strokeOpacity=".8" strokeWidth=".9" strokeLinejoin="round"></path><path d={b.tab} fill={`url(#${v.u}s)`}></path><ellipse cx={b.hx} cy={b.hy} rx={b.hrx} ry={b.hry} fill="#FFFFFF" fillOpacity=".8" transform={`rotate(-35 ${b.hx} ${b.hy})`}></ellipse><g clipPath={`url(#${b.cid})`}><rect x="-70" y="-20" width="38" height="240" fill={`url(#${v.u}w)`} transform="skewX(-18)"><animate attributeName="x" values="-90;260" dur="4.2s" begin={b.sd} repeatCount="indefinite"></animate></rect></g></g></g></React.Fragment>))}{(v.tiles || []).map((q, __k) => (<React.Fragment key={__k}><g style={__css(q.st)}><g style={__css(q.graySt)}><path d={q.d} fill="#CFC5B0" stroke="#B9AE98" strokeWidth="1" strokeLinejoin="round"></path>{(q.fac || []).map((fa, __k) => (<React.Fragment key={__k}><path d={fa.d} fill={fa.f} fillOpacity={fa.og}></path></React.Fragment>))}<path d={q.dI} fill="#E2DAC8" stroke="#FFFFFF" strokeOpacity=".6" strokeWidth=".8" strokeLinejoin="round"></path><path d={q.diag} stroke="#FFFFFF" strokeOpacity=".35" strokeWidth=".8"></path></g><g style={__css(q.colSt)}><path d={q.d} fill={`url(#${q.gid})`} stroke="#FFFFFF" strokeOpacity=".9" strokeWidth="1.2" strokeLinejoin="round"></path>{(q.fac || []).map((fa, __k) => (<React.Fragment key={__k}><path d={fa.d} fill={fa.f} fillOpacity={fa.o}></path></React.Fragment>))}<path d={q.dI} fill={`url(#${v.u}s)`} stroke="#FFFFFF" strokeOpacity=".8" strokeWidth=".9" strokeLinejoin="round"></path><path d={q.diag} stroke="#FFFFFF" strokeOpacity=".4" strokeWidth=".8"></path><g clipPath={`url(#${q.cid})`}><rect x="-70" y="-20" width="38" height="240" fill={`url(#${v.u}w)`} transform="skewX(-18)"><animate attributeName="x" values="-90;260" dur="4.2s" begin={q.sd} repeatCount="indefinite"></animate></rect></g><g style={{ "opacity": q.gemO } as React.CSSProperties}><path d={`M${q.gx} ${q.gy}m0 -9l8 7l-8 12l-8 -12Z`} fill={`url(#${q.gmid})`} stroke="#FFFFFF" strokeOpacity=".9" strokeWidth="1" strokeLinejoin="round"></path><path d={`M${q.gx} ${q.gy}m0 -9l-8 7h16ZM${q.gx} ${q.gy}m0 -2v14`} fill="#FFFFFF" fillOpacity=".35" stroke="#FFFFFF" strokeOpacity=".6" strokeWidth=".7"></path></g><path d={`M${q.gx} ${q.gy}m0 -5l3 5l-3 5l-3 -5Z`} fill="#FFFFFF" fillOpacity={q.spO} style={{ "filter": "drop-shadow(0 0 4px #FFF1C0)" } as React.CSSProperties}></path></g></g></React.Fragment>))}<g transform={`translate(${v.cx} ${v.cy})`} style={{ "opacity": v.icO, "transition": "opacity 1.2s ease" } as React.CSSProperties}><circle r={v.mr} fill={`url(#${v.u}m)`} stroke={`url(#${v.u}rg)`} strokeWidth="4.5"></circle><circle r={v.mr2} stroke="#FFE9A8" strokeOpacity=".55" strokeWidth="1"></circle><g transform="scale(.62)"><path d={v.rIcon} fill={v.icFill} stroke={v.mi} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" style={{ "filter": `drop-shadow(0 0 3px ${v.mgc})` } as React.CSSProperties}></path></g></g><path d={v.frameD} stroke={`url(#${v.u}g)`} strokeWidth="9" strokeLinejoin="round" strokeOpacity={v.bgO}></path><path d={v.frameD} stroke="#FFF6D2" strokeOpacity={v.hiO} strokeWidth="1.1" strokeLinejoin="round" transform="translate(0 -3.4)"></path></svg></>)

const R=Math.PI/180;
const PAL=[['#FF7A4A','#8A1E0C'],['#FFB04C','#B0560E'],['#F2D04A','#9A7410'],['#C9744E','#5E2412'],['#F08A74','#A02E22'],['#7DBE8A','#2A6A3E'],['#D8A860','#7A4C14']];
const ICON={llaves:'M-14 -14L16 16M14 -14L-16 16M-22 -22a6 6 0 1 0 .1 0ZM22 -22a6 6 0 1 0 .1 0ZM10 20h8M12 14h6M-10 20h-8M-12 14h-6',gema:'M-18 -6L-10 -18H10L18 -6L0 20ZM-18 -6H18M-6 -6L0 20M6 -6L0 20M-10 -18L-6 -6M10 -18L6 -6',trastevere:'M-24 22V-6H-4V22ZM-24 -6L-14 -16L-4 -6M-18 2h4M-18 10h4M12 22V6M12 -14a11 11 0 1 0 .1 0Z',cincel:'M-22 22L-2 2M-6 -2L2 6M2 -6L10 2L24 -12L10 -26Z',baldaquino:'M-12 -22Q-4 -14 -12 -6T-12 10T-12 22M12 -22Q4 -14 12 -6T12 10T12 22M-20 -24H20',luz:'M0 -22a22 22 0 1 0 .1 0ZM0 -22V22M-8 -10Q-14 0 -8 10',acueducto:'M-24 22V0A12 12 0 0 1 0 0V22M0 22V0A12 12 0 0 1 24 0V22M-24 -8H24',fuente:'M-22 16H22M-14 16Q-14 6 0 6T14 16M0 6V-12M-8 -8Q0 -22 8 -8M-4 -14Q0 -20 4 -14',puerta:'M-14 22V-18H14V22ZM-14 22L-4 18V-14L-14 -18M4 2h4',estrella:'M0 -26L6.5 -8.9L24.7 -8L10.5 3.4L15.3 21L0 11L-15.3 21L-10.5 3.4L-24.7 -8L-6.5 -8.9Z',volcan:'M-28 22L-11 -12Q0 -6 11 -12L28 22ZM-11 -12Q0 -19 11 -12M-3 -12L-6 -24M3 -12L7 -26M0 -14L0 -30',burbujas:'M-14 10a12 12 0 1 0 .1 0ZM10 -4a15 15 0 1 0 .1 0ZM14 22a8 8 0 1 0 .1 0ZM-4 -22a8 8 0 1 0 .1 0Z',mirador:'M-26 -20H26V20H-26ZM0 -20V20M-26 4Q-13 -4 0 4T26 4',ola:'M-28 6Q-18 -6 -9 6T9 6T28 6M-28 18Q-18 6 -9 18T9 18T28 18M-6 -16a7 7 0 1 0 14 0a7 7 0 1 0 -14 0',casa:'M-24 22V-2L0 -22L24 -2V22ZM-7 22V6H7V22Z',isla:'M-27 10V2Q-27 -4 -22 -6L-19 -24H-9L-6 -6Q-1 -4 -1 2V10a13 13 0 0 1 -26 0ZM27 10V2Q27 -4 22 -6L19 -24H9L6 -6Q1 -4 1 2V10a13 13 0 0 1 26 0ZM-6 -14Q0 -19 6 -14M-1 0H1M-19 10a5 5 0 1 0 10 0a5 5 0 1 0 -10 0ZM9 10a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z',uvas:'M-12 -6a7 7 0 1 0 .1 0ZM2 -6a7 7 0 1 0 .1 0ZM-5 6a7 7 0 1 0 .1 0ZM-18 6a7 7 0 1 0 .1 0ZM8 6a7 7 0 1 0 .1 0ZM-5 18a7 7 0 1 0 .1 0ZM-5 -14Q-3 -24 6 -26'};
const COL={
 'r1':{shape:'oct',ic:'estrella',c:['#888','#444'],n:8,rel:1,relIcon:1,arc:1,pal:[["#EE5A44","#8E1F18"],["#58B8F2","#2C73C6"],["#40B1DE","#1B6AA6"],["#9D66D0","#52288C"],["#5A92E6","#2A4FA2"],["#EE8CB0","#B03C70"],["#F7CB52","#C48A1C"],["#7DBB62","#3A7832"]],mf:["#C23A6A","#5A0E2E"],rg:["#FFD0E0","#E0508A"],mi:'#FFF0F6',mgc:'#FF7AA8',star:1},
 'r2':{shape:'shield',ic:'llaves',c:['#888','#444'],n:3,rel:1,relIcon:1,arc:1,pal:[["#FFE27A","#D9A21A"],["#FFFFFF","#D8D0BE"],["#E05A4A","#8A1A12"]],mf:["#FFF6D8","#E0B450"],rg:["#FFF1B8","#B8801C"],mi:'#7A1A12',mgc:'#FFE08A',star:0},
 'r3':{shape:'diamond',ic:'gema',c:['#888','#444'],n:4,rel:1,relIcon:1,arc:1,pal:[['#FFEDB0','#C99A32'],['#FFE59A','#BE8C24'],['#F8DC8C','#B88420'],['#FFEAA8','#C4932C']],mf:["#1C3A8A","#0A1640"],rg:["#CFE4FF","#5A90E0"],mi:'#EAF4FF',mgc:'#7AB8FF',star:0},
 'r4':{shape:'sq',ic:'trastevere',c:['#888','#444'],n:4,rel:1,relIcon:1,arc:1,pal:[["#D8B8F0","#8A5AC0"],["#C09AE8","#6A3AA8"],["#E8D0F8","#A880D0"],["#A878D8","#5A2A98"]],mf:["#2A3050","#12162A"],rg:["#FFF1C8","#C99A4C"],mi:'#F3D59A',mgc:'#E6B84E',star:0},
 'r5':{shape:'arch',ic:'cincel',c:['#888','#444'],n:4,rel:1,relIcon:1,arc:1,pal:[["#FFFFFF","#D0D4DA"],["#F4F6F8","#B8BEC8"],["#E8ECF0","#A8B0BC"],["#FBFBFC","#C8CED6"]],mf:["#2A3050","#12162A"],rg:["#FFF1C8","#C99A4C"],mi:'#F3D59A',mgc:'#E6B84E',star:0},
 'r6':{shape:'circ',ic:'baldaquino',c:['#888','#444'],n:5,rel:1,relIcon:1,arc:1,pal:[["#F0C890","#A8662A"],["#E0A060","#8A4A1A"],["#FFE0A8","#C88A3A"],["#D08A4A","#7A3A12"],["#F4D0A0","#B0702A"]],mf:["#2A3050","#12162A"],rg:["#FFF1C8","#C99A4C"],mi:'#F3D59A',mgc:'#E6B84E',star:0},
 'r7':{shape:'hex',ic:'luz',c:['#888','#444'],n:3,rel:1,relIcon:1,arc:1,pal:[["#E05068","#5A0A1E"],["#B02A48","#3A0612"],["#F08A9A","#7A1A30"]],mf:["#2A3050","#12162A"],rg:["#FFF1C8","#C99A4C"],mi:'#F3D59A',mgc:'#E6B84E',star:0},
 'r8':{shape:'pent',ic:'acueducto',c:['#888','#444'],n:6,rel:1,relIcon:1,arc:1,pal:[["#F0E4C4","#B8A478"],["#D8C8A0","#8A7A52"],["#EADCB8","#A89868"],["#C8B888","#7A6A42"],["#F4ECD0","#C0AE82"],["#DCCCA4","#948462"]],mf:["#2A3050","#12162A"],rg:["#FFF1C8","#C99A4C"],mi:'#F3D59A',mgc:'#E6B84E',star:0},
 'r9':{shape:'oval',ic:'isla',c:['#888','#444'],n:3,rel:1,relIcon:1,arc:1,pal:[["#FFB868","#E0501A"],["#FF8A9A","#C02A5A"],["#FFDC80","#E0901A"]],mf:["#2A3050","#12162A"],rg:["#FFF1C8","#C99A4C"],mi:'#F3D59A',mgc:'#E6B84E',star:0},
 'r10':{shape:'hexf',ic:'fuente',c:['#888','#444'],n:7,rel:1,relIcon:1,arc:1,pal:[["#9AEAF8","#1A9AC8"],["#6ADAD8","#0A7A8A"],["#B8F0F0","#2AA0B8"],["#4AC0E8","#0A5A98"],["#8AE0E0","#1A8A9A"],["#C8F4F8","#3AA8C0"],["#5ACCF0","#1070B0"]],mf:["#2A3050","#12162A"],rg:["#FFF1C8","#C99A4C"],mi:'#F3D59A',mgc:'#E6B84E',star:0},
 'r11':{shape:'oct2',ic:'puerta',c:['#888','#444'],n:5,rel:1,relIcon:1,arc:1,pal:[["#6AE0AA","#0A6A48"],["#3AC0A0","#06584A"],["#9AF0C8","#1A8A64"],["#4AD0B0","#0A6A5A"],["#7AE8B8","#0E7A58"]],mf:["#2A3050","#12162A"],rg:["#FFF1C8","#C99A4C"],mi:'#F3D59A',mgc:'#E6B84E',star:0},
 '1':{shape:'oct',ic:'estrella',c:['#F2603A','#8A1E0C'],n:7,rel:1,relIcon:1,star:1},
 '2':{shape:'circ',ic:'burbujas',c:['#68A878','#1F4A32'],n:7,rel:1,bub:1,pal:[['#FFB070','#C0481A'],['#FFD25A','#B8760A'],['#FFF4DC','#D8B27A'],['#7A5A52','#2A1A16'],['#7ED49A','#1E7A48'],['#F08A9A','#B02A4A'],['#8AC8F0','#1C68B0']]},
 '3':{shape:'diamond',ic:'volcan',c:['#D04A62','#4A1030'],n:7,rel:1,relIcon:1,jag:1,pal:[['#FFE066','#FF6A00'],['#FF9A1A','#C41E00'],['#FF4A0A','#8A0A00'],['#FFC23A','#E03A00'],['#FF2E0A','#6A0000'],['#FF7A1A','#A81000'],['#FFD04A','#D83A00']]},
 '4':{shape:'arch',ic:'isla',c:['#72BCDC','#1F4E6E'],n:6,rel:1,relIcon:1,arc:1,pal:[['#CFEAFF','#2E7FD0'],['#8CC8F5','#1A5CB0'],['#EEF7FF','#7FA8D8'],['#6AA8F0','#1A3E94'],['#BCC8FF','#4A5ED0'],['#DCEEFF','#5A94D0']]},
 '5':{shape:'oval',ic:'ola',c:['#44C4C0','#14626E'],n:7,rel:1,relIcon:1,arc:1,pal:[['#FFE9B8','#D49A4A'],['#35C0C8','#0A6A80'],['#FFF4D8','#E0B66A'],['#1AA0B8','#08506A'],['#F8D898','#C88A38'],['#5AD8D0','#0C7C90'],['#FFEAC0','#D9A24E']]},
 '6':{shape:'pent',ic:'casa',c:['#E8946E','#8A3A2A'],n:6,rel:1,relIcon:1,arc:1,pal:[['#F8ECDF','#C9A98A'],['#E58A5C','#9A3A1E'],['#F4C26A','#B8761A'],['#FFFFFF','#CFC2B0'],['#D8704A','#7A2A14'],['#A6BA70','#4A5E26']]},
 '7':{shape:'sq',ic:'uvas',c:['#9A5AAE','#3E1A4E'],n:3,rel:1,relIcon:1,arc:1,pal:[['#C078D8','#5A1A78'],['#E85A7A','#7A0E34'],['#8ACC78','#2E6A28']]}
};
const poly=(n,r,a0)=>Array.from({length:n},(_,i)=>[100+Math.cos((a0+i*360/n)*R)*r,100+Math.sin((a0+i*360/n)*R)*r]);
const bez=(p0,p1,p2,p3,n=10)=>Array.from({length:n},(_,i)=>{const t=(i+1)/n,u=1-t;return[u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]];});
const arc=(cx,cy,rx,ry,a0,a1,n=24)=>Array.from({length:n+1},(_,i)=>{const a=(a0+(a1-a0)*i/n)*R;return[cx+Math.cos(a)*rx,cy+Math.sin(a)*ry];});
const SHAPES={
 oct:()=>({pts:poly(8,97,-112.5),c:[100,100]}),
 hex:()=>({pts:poly(6,97,-90),c:[100,100]}),
 circ:()=>({pts:poly(72,97,0),c:[100,100]}),
 diamond:()=>({pts:[[100,3],[197,100],[100,197],[3,100]],c:[100,100]}),
 pent:()=>({pts:poly(5,97,-90),c:[100,106]}),
 oval:()=>({pts:arc(100,100,97,82,0,360,48).slice(0,48),c:[100,100]}),
 hexf:()=>({pts:poly(6,97,0),c:[100,100]}),
 oct2:()=>({pts:poly(8,97,-90),c:[100,100]}),
 shield:()=>({pts:[[100,5],[182,22],[182,100],...bez([182,100],[182,150],[140,185],[100,197]),...bez([100,197],[60,185],[18,150],[18,100]),[18,22]],c:[100,98]}),
 arch:()=>({pts:[[22,196],[22,92],...arc(100,92,78,86,180,360),[178,196]],c:[100,112]}),
 sq:()=>({pts:[[44,6],[156,6],...arc(156,44,38,38,-90,0,8),[194,156],...arc(156,156,38,38,0,90,8),[44,194],...arc(44,156,38,38,90,180,8),[6,44],...arc(44,44,38,38,180,270,8)],c:[100,100]})
};
const dist=(pts,c,ang)=>{const dx=Math.cos(ang*R),dy=Math.sin(ang*R);let best=1e9;for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];const ex=q[0]-p[0],ey=q[1]-p[1],den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)continue;const t=((p[0]-c[0])*ey-(p[1]-c[1])*ex)/den,s=((p[0]-c[0])*dy-(p[1]-c[1])*dx)/den;if(t>0&&s>=0&&s<=1&&t<best)best=t;}return best;};

class InsigniaPorPartes extends DCLogic {
  u='il'+Math.random().toString(36).slice(2,7);
  renderVals(){
    const p=this.props,k=String(p.col||'1'),S=Number(p.size)||200,u=this.u,C=COL[k]||COL['1'];
    const lit=String(p.set==null?'':p.set).split(',').filter(x=>x!=='').map(Number);
    const nw=p.nw==null||p.nw===''?-1:Number(p.nw),ph=Number(p.ph==null?4:p.ph);
    // (V104b) `eco`: el hueco de ESTE sitio, pintado como cuando se gana pero a media luz y con un latido suave; con «reducir movimiento», quieto. Solo si ese hueco aún no está ganado.
    const eco=p.eco==null||p.eco===''?-1:Number(p.eco),QUIETO=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ecoSt=j=>j===eco&&!lit.includes(j)&&j!==nw;const ECOCOL='opacity:.55'+(QUIETO?'':';animation:ecoLatido 2.6s ease-in-out infinite');
    const n=C.n,a0=-90,jit=[0,9,-7,11,-9,6,-6];
    const SH=SHAPES[C.shape](),pts=SH.pts,cc=SH.c,cx=cc[0],cy=cc[1];
    const f=x=>x.toFixed(1),FAR=320;
    const ang=Array.from({length:n},(_,j)=>a0+j*360/n+0);
    const pieces=[],divs=[];
    for(let j=0;j<n;j++){const A=ang[j],B=j===n-1?ang[0]+360:ang[j+1],m=(A+B)/2;
      let d='M'+f(cx)+' '+f(cy);const K=Math.max(2,Math.ceil((B-A)/40));for(let q=0;q<=K;q++){const a=(A+(B-A)*q/K)*R;d+='L'+f(cx+Math.cos(a)*FAR)+' '+f(cy+Math.sin(a)*FAR);}d+='Z';
      const mA=A*R,mm=m*R;const far=(a)=>f(cx+Math.cos(a)*FAR)+' '+f(cy+Math.sin(a)*FAR);
      const dA='M'+f(cx)+' '+f(cy)+'L'+far(mA)+'L'+far((A+m)/2*R)+'L'+far(mm)+'Z',dB='M'+f(cx)+' '+f(cy)+'L'+far(mm)+'L'+far((m+B)/2*R)+'L'+far(B*R)+'Z';
      const dmid=dist(pts,cc,m),mid='M'+f(cx)+' '+f(cy)+'L'+f(cx+Math.cos(mm)*dmid)+' '+f(cy+Math.sin(mm)*dmid);
      const isNew=j===nw,on=lit.includes(j)||(isNew&&ph>=3);
      const o=[Math.cos(m*R)*70,Math.sin(m*R)*70];
      let st0='';
      if(isNew){
        if(ph===0)st0=`transform:translate(${f(o[0])}px,${f(o[1])}px) scale(1.5);opacity:0;transform-origin:100px 100px;transition:none`;
        else if(ph===1)st0='transform:none;opacity:1;transform-origin:100px 100px;transition:transform .9s cubic-bezier(.2,.8,.25,1),opacity .5s;filter:drop-shadow(0 0 7px #FFE9A8)';
        else if(ph===2)st0='transform:scale(1.07);transform-origin:100px 100px;transition:transform .14s;filter:drop-shadow(0 0 9px #FFE9A8)';
        else if(ph===3)st0='transform:none;transform-origin:100px 100px;transition:transform .2s;filter:drop-shadow(0 0 8px #FFF1C0)';
        else st0='transition:filter .8s';
      }
      const pc=C.rel?PAL[j%7]:C.c;
      pieces.push({d,dA,dB,mid,cid:u+'k'+j,gid:u+'p'+j,c1:pc[0],c2:pc[1],st:st0,graySt:'opacity:'+(on&&!isNew?0:1),colSt:ecoSt(j)?ECOCOL:'opacity:'+(on?1:0)+(isNew?';transition:opacity 1s ease-out':'')});
      const de=dist(pts,cc,A);divs.push(`M${f(cx)} ${f(cy)}L${f(cx+Math.cos(A*R)*de)} ${f(cy+Math.sin(A*R)*de)}`);
    }
    const tiles=[];
    if(C.rel&&!C.bub){const M=x=>f(x[0])+' '+f(x[1]),PD=a=>'M'+a.map(M).join('L')+'Z';
      for(let j=0;j<n;j++){const A=ang[j],B=j===n-1?ang[0]+360:ang[j+1],mdl=(A+B)/2;
        const pt=(a,k)=>{const dd=dist(pts,cc,a)*k;return[cx+Math.cos(a*R)*dd,cy+Math.sin(a*R)*dd];};
        const zz=(a)=>{const KS=[.07,.3,.5,.72,1.02],OF=[0,7,-7,6,0],dd=dist(pts,cc,a),ux=Math.cos(a*R),uy=Math.sin(a*R);return KS.map((k,i)=>[cx+ux*dd*k-uy*OF[i],cy+uy*dd*k+ux*OF[i]]);};
        const q0=C.jag?[...zz(A),...zz(B).reverse()]:C.arc?[pt(A,.07),...Array.from({length:7},(_,i)=>pt(A+(B-A)*i/6,1.02)),pt(B,.07)]:[pt(A,.07),pt(A,1.02),pt(B,1.02),pt(B,.07)];
        const NV=q0.length,mx0=q0.reduce((s,v)=>s+v[0],0)/NV,my0=q0.reduce((s,v)=>s+v[1],0)/NV;
        const sh0=q0.map(v=>[mx0+(v[0]-mx0)*.985,my0+(v[1]-my0)*.985]);
        const mx=mx0,my=my0;
        const ins=sh0.map(v=>[mx+(v[0]-mx)*.58,my+(v[1]-my)*.58]);
        const fac=sh0.map((v,i)=>{const w=sh0[(i+1)%NV],ex=w[0]-v[0],ey=w[1]-v[1],L=Math.hypot(ex,ey)||1,nx=ey/L,ny=-ex/L,o2=(Math.sign((mx-v[0])*nx+(my-v[1])*ny)||1);const lv=((-nx*o2)+(-ny*o2))/1.414;return{d:PD([v,w,ins[(i+1)%NV],ins[i]]),f:lv>0?'#FFFFFF':'#1A0804',o:Math.min(.6,Math.abs(lv)*.7+.1).toFixed(2),og:(Math.min(.6,Math.abs(lv)*.7+.1)*.55).toFixed(2)};});
        const pc=(C.pal||PAL)[j%(C.pal?C.pal.length:7)],isNew=j===nw,on=lit.includes(j)||(isNew&&ph>=3),m=mdl*R,o=[Math.cos(m)*70,Math.sin(m)*70];
        let st0='';
        if(isNew){if(ph===0)st0='transform:translate('+f(o[0])+'px,'+f(o[1])+'px) scale(1.5);opacity:0;transform-origin:100px 100px;transition:none';else if(ph===1)st0='transform:none;opacity:1;transform-origin:100px 100px;transition:transform .9s cubic-bezier(.2,.8,.25,1),opacity .5s;filter:drop-shadow(0 0 7px #FFE9A8)';else if(ph===2)st0='transform:scale(1.07);transform-origin:100px 100px;transition:transform .14s;filter:drop-shadow(0 0 9px #FFE9A8)';else if(ph===3)st0='transform:none;transform-origin:100px 100px;transition:transform .2s;filter:drop-shadow(0 0 8px #FFF1C0)';}
        tiles.push({d:PD(sh0),dI:PD(ins),fac,diag:sh0.map((v,i)=>'M'+M(v)+'L'+M(ins[i])).join(''),gid:u+'t'+j,cid:u+'tc'+j,c1:pc[0],c2:pc[1],gem:pc[0],gmid:u+'gm'+j,gm1:C.gems?C.gems[j][0]:'#fff',gm2:C.gems?C.gems[j][1]:'#fff',gemO:C.gems?1:0,spO:C.gems?0:.85,gx:f(mx),gy:f(my),sd:(j*.55).toFixed(2)+'s',st:st0,graySt:'opacity:'+(on&&!isNew?0:1),colSt:ecoSt(j)?ECOCOL:'opacity:'+(on?1:0)+(isNew?';transition:opacity 1s ease-out':'')});}}
    const bubs=[];
    if(C.bub){const BP=[[62,64,34],[118,46,22],[152,86,28],[108,106,24],[54,128,26],[100,156,28],[152,148,22]];
      BP.forEach(([x,y,rr],j)=>{const pc=C.pal[j],isNew=j===nw,on=lit.includes(j)||(isNew&&ph>=3),dx=x-100,dy=y-100,dl=Math.hypot(dx,dy)||1,o=[dx/dl*70,dy/dl*70];
        let st0='';
        if(isNew){if(ph===0)st0='transform:translate('+f(o[0])+'px,'+f(o[1])+'px) scale(1.5);opacity:0;transform-origin:100px 100px;transition:none';else if(ph===1)st0='transform:none;opacity:1;transform-origin:100px 100px;transition:transform .9s cubic-bezier(.2,.8,.25,1),opacity .5s;filter:drop-shadow(0 0 7px #FFE9A8)';else if(ph===2)st0='transform:scale(1.07);transform-origin:100px 100px;transition:transform .14s;filter:drop-shadow(0 0 9px #FFE9A8)';else if(ph===3)st0='transform:none;transform-origin:100px 100px;transition:transform .2s;filter:drop-shadow(0 0 8px #FFF1C0)';}
        const NS=12,ri=rr*.66,P2=(rad,k)=>{const an=(k*360/NS-90)*R;return f(x+Math.cos(an)*rad)+' '+f(y+Math.sin(an)*rad);};
        const fac=Array.from({length:NS},(_,k)=>{const mid=((k+.5)*360/NS-90)*R,lv=Math.cos(mid-(-135*R));return{d:'M'+P2(rr,k)+'L'+P2(rr,k+1)+'L'+P2(ri,k+1)+'L'+P2(ri,k)+'Z',f:lv>0?'#FFFFFF':'#1A0804',o:(Math.min(.65,Math.abs(lv)*.7+.08)*(k%2?.8:1)).toFixed(2),og:(Math.min(.65,Math.abs(lv)*.7+.08)*.5).toFixed(2)};});
        const tab='M'+Array.from({length:NS},(_,k)=>P2(ri,k)).join('L')+'Z';
        bubs.push({x:f(x),y:f(y),r:rr,rr:rr-2.5,r2:ri.toFixed(1),fac,tab,hx:(x-rr*.28).toFixed(1),hy:(y-rr*.36).toFixed(1),hrx:(rr*.24).toFixed(1),hry:(rr*.11).toFixed(1),gid:u+'bg'+j,cid:u+'bc'+j,c1:pc[0],c2:pc[1],sd:(j*.6).toFixed(2)+'s',st:st0,graySt:'opacity:'+(on&&!isNew?0:1),colSt:ecoSt(j)?ECOCOL:'opacity:'+(on?1:0)+(isNew?';transition:opacity 1s ease-out':'')});});}
    const frameD='M'+pts.map(q=>f(q[0])+' '+f(q[1])).join('L')+'Z';
    const done=(lit.length+(nw>=0&&!lit.includes(nw)&&ph>=4?1:0))>=n;const MF=done?(C.mf||['#5A1A08','#1A0600']):['#F6F4EE','#C9C5BA'],RG=done?(C.rg||['#FFF1B8','#B8801C']):['#FFFFFF','#A9A396'];return{S,u,cx,cy,mf1:MF[0],mf2:MF[1],rg1:RG[0],rg2:RG[1],mi:done?(C.mi||'#FFD27A'):'#9C978B',mgc:done?(C.mgc||'#FF8A2A'):'rgba(0,0,0,0)',c1:C.c[0],c2:C.c[1],isc:1.35,rel:C.rel?1:0,bgO:(C.rel||p.med)?0:1,hiO:(C.rel||p.med)?0:.5,rd:C.rel?.55:0,icon:C.rel?'':ICON[C.ic],icFill:C.star?(done?(C.mi||'#FFD27A'):'#B8B3A6'):'none',mr:C.relIcon?27:0,mr2:C.relIcon?22:0,rIcon:C.relIcon?ICON[C.ic]:'',icO:1,pieces:(C.rel||p.med)?[]:pieces,tiles:p.med?[]:tiles,bubs:p.med?[]:bubs,frameD:p.med?'M0 0':frameD,divD:(C.rel||p.med)?'':divs.join('')};
  }
}

InsigniaPorPartes.defaultProps = {"col":"1","set":"","med":false,"nw":"","ph":4,"size":200}

InsigniaPorPartes.prototype.render = function () { return T(this.renderVals()) }
export default InsigniaPorPartes as unknown as React.ComponentType<any>

/**
 * (V28) EL POLÍGONO EXACTO DEL TROZO `k` de la insignia `col` (en el cuadrado de 0 a 200 del dibujo): la forma de la baldosa tal cual la pinta esta pieza (sector del trozo, recortado por el contorno de la insignia).
 * Sirve para enseñar SOLO ese trozo, entero, en el círculo de su sitio (colección por dentro), sin restos de los vecinos. Mismo cálculo que las baldosas de arriba (`q0` y `sh0`).
 */
export function poligonoDelTrozo(col: string, k: number): [number, number][] | null {
  const C = COL[String(col)]
  if (!C) return null
  if (C.bub) {
    const BP = [[62, 64, 34], [118, 46, 22], [152, 86, 28], [108, 106, 24], [54, 128, 26], [100, 156, 28], [152, 148, 22]]
    const b = BP[k]
    return b ? Array.from({ length: 28 }, (_, i) => [b[0] + Math.cos((i * 2 * Math.PI) / 28) * b[2] * 0.9, b[1] + Math.sin((i * 2 * Math.PI) / 28) * b[2] * 0.9] as [number, number]) : null
  }
  const SH = SHAPES[C.shape]()
  const pts = SH.pts
  const cc = SH.c
  const cx = cc[0]
  const cy = cc[1]
  const n = C.n
  if (!(k >= 0 && k < n)) return null
  const A = -90 + (k * 360) / n
  const B = -90 + ((k + 1) * 360) / n
  const pt = (a: number, kk: number): [number, number] => {
    const dd = dist(pts, cc, a) * kk
    return [cx + Math.cos(a * R) * dd, cy + Math.sin(a * R) * dd]
  }
  const zz = (a: number): [number, number][] => {
    const KS = [0.07, 0.3, 0.5, 0.72, 1.02]
    const OF = [0, 7, -7, 6, 0]
    const dd = dist(pts, cc, a)
    const ux = Math.cos(a * R)
    const uy = Math.sin(a * R)
    return KS.map((kk, i) => [cx + ux * dd * kk - uy * OF[i], cy + uy * dd * kk + ux * OF[i]] as [number, number])
  }
  const q0: [number, number][] = C.jag
    ? [...zz(A), ...zz(B).reverse()]
    : C.arc
      ? [pt(A, 0.07), ...Array.from({ length: 7 }, (_, i) => pt(A + ((B - A) * i) / 6, 1.02)), pt(B, 0.07)]
      : [pt(A, 0.07), pt(A, 1.02), pt(B, 1.02), pt(B, 0.07)]
  const mx = q0.reduce((s, v) => s + v[0], 0) / q0.length
  const my = q0.reduce((s, v) => s + v[1], 0) / q0.length
  return q0.map((v) => [mx + (v[0] - mx) * 0.985, my + (v[1] - my) * 0.985] as [number, number])
}

/** (V28c) Lo que hace falta para recortar la baldosa de una colección por partes: el centro de su forma (de 0 a 200), cuántos trozos tiene y si es de burbujas. */
export function geometriaDeColeccion(col: string): { cx: number; cy: number; n: number; burbujas: boolean } | null {
  const C = COL[String(col)]
  if (!C) return null
  if (C.bub) return { cx: 100, cy: 100, n: 7, burbujas: true }
  const SH = SHAPES[C.shape]()
  return { cx: SH.c[0], cy: SH.c[1], n: C.n, burbujas: false }
}
