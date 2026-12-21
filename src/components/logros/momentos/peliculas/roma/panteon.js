// ============================================================================
//  JUTRIP · Película del emblema oculto · PANTEÓN
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: panteon.mp3
//
//  Uso:
//    import { crearPelicula } from './panteon.js';
//    const peli = crearPelicula(canvas, { onHueco: h => { ...colocar el emblema de cristal de la app... } });
//    peli.iniciar(audio);   // 30 imágenes/s; si se pasa el <audio>, va sincronizada con él
//    peli.parar();
//
//  La película dura 40 s. Al final NO se acaba: la última pantalla (fondo y rayos) sigue moviéndose
//  hasta que la app la cierre con «Seguir».
//  Los textos del final («¡Has descubierto…!», título, frase, lugar, botón) NO están: los pone la app.
// ============================================================================

// ------------------------------- AJUSTES -----------------------------------
// Frases de la historia (arriba de la pantalla). a / b = segundo de la HISTORIA en que entran y salen.
// Lo que va entre <i>…</i> sale dorado y en cursiva; <br> es salto de línea.
export const FRASES = [
 {a:4.4,b:7.4,sup:'Roma · año 125',txt:'Un templo<br>para <i>todos los dioses</i>.'},
 {a:8.0,b:11.4,sup:'Una esfera perfecta',txt:'<i>43 metros</i> de alto<br>y 43 de ancho.'},
 {a:12.0,b:15.4,sup:'5 anillos de casetones',txt:'Cada uno,<br><i>más pequeño</i> que el de abajo.'},
 {a:16.0,b:19.3,sup:'El óculo',txt:'Un agujero de <i>9 metros</i><br>abierto al cielo.'},
 {a:19.9,b:22.5,sup:'Casi 2.000 años después',txt:'Nadie ha construido<br>una cúpula <i>igual</i>.'}];
export const AJUSTES = {
  fps: 30,
  letraTitulo: "'Instrument Serif', Georgia, serif",   // tienen que estar cargadas en la app
  letraPequena: "'Geist Mono', ui-monospace, monospace",
  tamTexto: 88,            // tamaño de las frases (en el dibujo de 1080 px de ancho)
  marcarHueco: false,         // true = dibuja un círculo donde va el emblema (solo para probar)
};
// Momentos clave en segundos REALES de la película (coinciden con el mp3).
export const MOMENTOS = {"espera": 0, "estalla": 5.22, "naceLuz": 28.58, "emblema": 30.28, "textosApp": 30.78, "fin": 40.0};
// El emblema de esta película (ver la carpeta /emblemas): id en la app.
export const EMBLEMA = 'panteon';

// ============================================================================
export function crearPelicula(canvas, opciones = {}) {
 const AJ = { ...AJUSTES, ...(opciones.ajustes || {}) };
 const LETRA_TITULO = AJ.letraTitulo, LETRA_PEQUENA = AJ.letraPequena, __TAM = AJ.tamTexto, __TAM_EMB = 820;
 const off = document.createElement('canvas'); off.width = 1080; off.height = 1920; const __ctx = off.getContext('2d');
 const dc = canvas.getContext('2d');
 let __h = null; const __hueco = h => { __h = h; };

// ---------- tiempos clave ----------
const K={estalla:3.6,nace:22.3,implota:22.9,blanco:23.85,emblema:24.0,nombre:24.5,fin:33.4};
const FR=FRASES;
const c=__ctx,W=1080,H=1920;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),pr=(t,a,b)=>cl((t-a)/(b-a)),mix=(a,b,x)=>a+(b-a)*x;
const eo=x=>1-(1-x)**3,ei=x=>x*x*x,eio=x=>x<.5?4*x*x*x:1-(-2*x+2)**3/2;
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const TAU=Math.PI*2;
// ---------- sprites de luz (perlas) ----------
function sprite(r,g,b){const k=document.createElement('canvas');k.width=k.height=64;const x=k.getContext('2d');const gr=x.createRadialGradient(32,32,0,32,32,32);
 gr.addColorStop(0,`rgba(255,255,245,1)`);gr.addColorStop(.12,`rgba(${r},${g},${b},1)`);gr.addColorStop(.35,`rgba(${r},${g},${b},.35)`);gr.addColorStop(1,`rgba(${r},${g},${b},0)`);x.fillStyle=gr;x.fillRect(0,0,64,64);return k}
const SP_ORO=sprite(255,206,110),SP_CAL=sprite(255,170,80),SP_PAL=sprite(255,236,190),SP_AGU=sprite(120,200,210);
const emb={};const _src='emblema_foro.png';
// ---------- cielo ----------
const EST=Array.from({length:240},()=>[rnd()*W,rnd()*H*.7,rnd()*1.8+.3,rnd()*6.28]);
// ---------- el Panteón: la fachada, la esfera perfecta y la cúpula vista desde abajo ----------
const CX=540,CY=960,A=380,B=380,OA=380,OB=380,ZM=1,OY=0;
let t_actual=0;
function trazos(lista,t,f,al){ // dibuja polilíneas que aparecen poco a poco, con la punta de luz
 c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';c.lineCap='round';
 for(const s of lista){const k=pr(t,s.t,s.t+(s.d||.8));if(k<=0)continue;let pts=s.pts.map(p=>f(p));const m=Math.max(2,Math.ceil(pts.length*eo(k)));pts=pts.slice(0,m);
  const col=s.col||'255,226,170';c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=`rgba(${col},${al*.16})`;c.lineWidth=8;c.stroke();c.strokeStyle=`rgba(${col},${al*(s.a||.9)})`;c.lineWidth=s.w||2;c.stroke();
  if(k<1){const p=pts[pts.length-1];c.globalAlpha=al;c.drawImage(SP_PAL,p[0]-13,p[1]-13,26,26);c.globalAlpha=1}}
 c.restore()}
const L=(pts,t,o={})=>({pts,t:t+rnd()*.05,...o});
function arcP(cx,cy,r,a0,a1,n=40){const p=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}return p}
// A) la fachada: 8 columnas, frontón y la inscripción de Agripa
const FA=[];const SUELO=1380;
FA.push(L([[-330,SUELO],[330,SUELO]],3.9,{w:2.6}));
for(let i=0;i<8;i++){const x=-280+i*80;FA.push(L([[x-14,SUELO],[x-12,SUELO-360]],4.2+i*.06));FA.push(L([[x+14,SUELO],[x+12,SUELO-360]],4.24+i*.06));FA.push(L([[x-22,SUELO-360],[x+22,SUELO-360]],4.5+i*.06,{w:2.4}));FA.push(L([[x-20,SUELO-8],[x+20,SUELO-8]],4.2+i*.06))}
FA.push(L([[-320,SUELO-360],[320,SUELO-360],[320,SUELO-420],[-320,SUELO-420],[-320,SUELO-360]],5.0,{w:2.4}));
FA.push(L([[-336,SUELO-420],[0,SUELO-560],[336,SUELO-420]],5.4,{w:2.6}));FA.push(L([[-300,SUELO-430],[0,SUELO-545],[300,SUELO-430]],5.6,{a:.5}));
// detrás: el cilindro y la cúpula baja (lo que se ve desde la plaza)
FA.push(L(arcP(0,SUELO-470,420,Math.PI*1.08,Math.PI*1.92,40),6.0,{col:'230,210,180',a:.6}));
FA.push(L([[-440,SUELO],[-440,SUELO-470]],6.1,{col:'230,210,180',a:.5}));FA.push(L([[440,SUELO],[440,SUELO-470]],6.1,{col:'230,210,180',a:.5}));
// B) el corte: una esfera perfecta dentro del edificio
const SB=[];const R=360,BC=[0,1020];
SB.push(L([[-R,BC[1]],[-R,BC[1]+R],[R,BC[1]+R],[R,BC[1]]],8.0,{w:2.6}));
SB.push(L(arcP(0,BC[1],R,Math.PI,Math.PI*1.5-.1,30),8.3,{w:2.6}));SB.push(L(arcP(0,BC[1],R,Math.PI*1.5+.1,Math.PI*2,30),8.3,{w:2.6}));
for(let k=1;k<=5;k++){const a0=Math.PI+k*.2;SB.push(L([[Math.cos(a0)*R,BC[1]+Math.sin(a0)*R],[Math.cos(a0)*(R-24),BC[1]+Math.sin(a0)*(R-24)]],8.6+k*.08,{a:.6}));const a1=Math.PI*2-k*.2;SB.push(L([[Math.cos(a1)*R,BC[1]+Math.sin(a1)*R],[Math.cos(a1)*(R-24),BC[1]+Math.sin(a1)*(R-24)]],8.6+k*.08,{a:.6}))}
// C) la cúpula desde abajo: 5 anillos de 28 casetones, cada vez más pequeños, y el óculo
const AN=[[470,385],[385,312],[312,250],[250,198],[198,156]],OC=110;
const CAS=[];AN.forEach(([r0,r1],k)=>{for(let i=0;i<28;i++){const a0=i/28*TAU+.02,a1=(i+1)/28*TAU-.02;CAS.push({k,a0,a1,r0,r1,t:12.0+k*.55+i*.012})}});
let VIS=[0,0,0];
const CEN=()=>[CX,t_actual<5?960:960];
// ---------- intro: incertidumbre ----------
// ---------- intro: «viene algo» (la brasa que late y la grieta del primer tramo) ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
function intro(t,tr){
 if(t>=4.4)return;
 let lat=0,n=0;LATS.forEach((b,i)=>{lat=Math.max(lat,Math.exp(-((tr-b)**2)*(i<4?34:40+i*6)));if(tr>=b)n++});
 const f=1-pr(t,3.6,4.4),O=(a)=>`rgba(255,214,150,${a*f})`,OB=(a)=>`rgba(255,240,210,${a*f})`;
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';
 const brillo=(x,y,r,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,210,140,${a*f})`);g.addColorStop(1,'rgba(255,160,80,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)};
 const estalla=(x,y)=>{const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const R=60+bum*900;const g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,`rgba(255,245,215,${bum})`);g.addColorStop(.3,`rgba(255,190,100,${.6*bum})`);g.addColorStop(1,'rgba(255,150,60,0)');c.fillStyle=g;c.fillRect(x-R,y-R,2*R,2*R);
  const q=pr(t,3.6,4.4);for(let i=0;i<48;i++){const a=i*2.399,v=220+(i*97)%600;c.globalAlpha=1-q;c.drawImage(SP_ORO,x+Math.cos(a)*v*q-6,y+Math.sin(a)*v*q-6,12,12)}c.globalAlpha=1}};
 const cx=540,cy=780;
 for(let i=0;i<8;i++){const k=pr(tr,LATS[i]-.05,LATS[i]+.3);if(k<=0)continue;const r=110+i*48;c.strokeStyle=O(.18+.35*k*(i===n-1?.5+lat:.6));c.lineWidth=2;c.beginPath();c.arc(cx,cy,r*eo(k),0,TAU);c.stroke();
  for(let q=0;q<16;q++){const a=q/16*TAU+i*.2,x=cx+Math.cos(a)*(r-20),y=cy+Math.sin(a)*(r-20);c.strokeRect(x-8,y-8,16,16)}}
 c.fillStyle=OB(.7+.3*lat);c.beginPath();c.arc(cx,cy,54,0,TAU);c.fill();brillo(cx,cy,120+lat*120,.5);
 const g=c.createLinearGradient(0,cy,0,1500);g.addColorStop(0,O(.3+.2*lat));g.addColorStop(1,O(0));c.fillStyle=g;c.beginPath();c.moveTo(cx-54,cy);c.lineTo(cx+54,cy);c.lineTo(cx+150,1480);c.lineTo(cx-150,1480);c.fill();
 c.fillStyle=O(.25+.3*lat);c.beginPath();c.ellipse(cx,1480,170,34,0,0,TAU);c.fill();
 estalla(cx,cy);
 c.restore();
}

const bk2=x=>{const c1=1.9,c3=c1+1;return x<=0?0:1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
// ---------- el Panteón ----------
function cielo(t){const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#100B07');g.addColorStop(.6,'#1A120B');g.addColorStop(1,'#080504');c.fillStyle=g;c.fillRect(0,0,W,H)}
function suelo(t){}
function basilica(t){}
function perlas(t){
 const imp=eio(pr(t,K.implota,K.blanco-.05));
 const vA=pr(t,3.6,4.2)*(1-pr(t,7.6,8.4)),vB=pr(t,7.8,8.4)*(1-pr(t,11.6,12.3)),vC=pr(t,11.7,12.6);
 // A) fachada, que se aleja al entrar
 if(vA>0){const zA=mix(1,1.6,eio(pr(t,7.2,8.4)));const f=([x,y])=>[CX+x*zA,960+(y-1000)*zA];trazos(FA,t,f,vA);
  // inscripción de Agripa en el friso
  const k=pr(t,5.6,6.6)*vA;if(k>0){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=k;c.fillStyle='rgba(255,226,160,.95)';c.textAlign='center';c.textBaseline='middle';c.font=`600 ${Math.round(30*zA)}px Georgia,serif`;const[px,py]=f([0,SUELO-390]);c.fillText('M·AGRIPPA·L·F·COS·TERTIVM·FECIT',px,py);c.restore()}}
 // B) la esfera perfecta: un compás de luz la dibuja y dos flechas miden 43 m
 if(vB>0){const f=([x,y])=>[CX+x,y];trazos(SB,t,f,vB);
  c.save();c.globalCompositeOperation='lighter';
  const ck=pr(t,8.6,10.6);if(ck>0){const a=-Math.PI/2+ck*TAU;c.setLineDash([10,8]);c.strokeStyle=`rgba(255,236,190,${.9*vB})`;c.lineWidth=2.4;c.beginPath();c.arc(CX,BC[1],R,-Math.PI/2,a);c.stroke();c.setLineDash([]);
   c.strokeStyle=`rgba(255,236,190,${.6*vB*(ck<1?1:.3)})`;c.lineWidth=1.6;c.beginPath();c.moveTo(CX,BC[1]);c.lineTo(CX+Math.cos(a)*R,BC[1]+Math.sin(a)*R);c.stroke();c.globalAlpha=vB;c.drawImage(SP_PAL,CX+Math.cos(a)*R-14,BC[1]+Math.sin(a)*R-14,28,28);c.globalAlpha=1}
  const mk=pr(t,10.2,11.2)*vB;if(mk>0){c.strokeStyle=`rgba(255,220,150,${mk})`;c.lineWidth=2;c.fillStyle=`rgba(255,226,170,${mk})`;c.font="600 40px 'Geist Mono',monospace";c.textAlign='center';
   c.beginPath();c.moveTo(CX-R,BC[1]+R+60);c.lineTo(CX-R+2*R*eo(mk),BC[1]+R+60);c.stroke();c.fillText('43 m',CX,BC[1]+R+110);
   c.beginPath();c.moveTo(CX+R+50,BC[1]-R);c.lineTo(CX+R+50,BC[1]-R+2*R*eo(mk));c.stroke();c.save();c.translate(CX+R+100,BC[1]);c.rotate(-Math.PI/2);c.fillText('43 m',0,0);c.restore()}
  c.restore()}
 // C) la cúpula desde abajo
 if(vC>0){const rot=t*.035,zc=mix(.75,1,eio(pr(t,11.7,13)))*mix(1,1.06,eio(pr(t,15.8,19)));const al=vC*(1-pr(imp,.7,1));
  c.save();c.translate(CX,960);c.rotate(rot);c.scale(zc,zc);
  // piedra de la cúpula
  const g=c.createRadialGradient(0,0,OC,0,0,520);g.addColorStop(0,'#4A3A2A');g.addColorStop(1,'#1E160F');c.globalAlpha=al;c.fillStyle=g;c.beginPath();c.arc(0,0,520,0,TAU);c.fill();
  // casetones: marcos escalonados que aparecen anillo a anillo
  for(const q of CAS){const k=pr(t,q.t,q.t+.4);if(k<=0)continue;const s=eo(k);const am=(q.a0+q.a1)/2;
   for(let p=0;p<3;p++){const ins=p*.18,r0=mix(q.r0,q.r1,ins*.5)+0,r1=mix(q.r1,q.r0,ins*.5),aa0=mix(q.a0,am,ins),aa1=mix(q.a1,am,ins);
    c.beginPath();c.arc(0,0,mix(r1,r0,1-s*0+0),aa0,aa1);c.arc(0,0,r1,aa1,aa0,true);c.closePath();
    c.fillStyle=p===2?'rgba(20,14,9,.65)':'rgba(0,0,0,0)';c.fill();c.strokeStyle=`rgba(255,${226-p*20},${170-p*20},${(.75-p*.18)*s})`;c.lineWidth=1.6-p*.4;c.stroke()}}
  // anillos y bandas
  c.strokeStyle='rgba(255,226,170,.5)';c.lineWidth=2;for(const[r0]of AN){const k=pr(t,11.9,12.6);if(k>0){c.beginPath();c.arc(0,0,r0,0,TAU*eo(k));c.stroke()}}
  // el óculo: se abre al cielo
  const ok=pr(t,16.0,17.2);c.beginPath();c.arc(0,0,OC,0,TAU);c.fillStyle='#0D0906';c.fill();
  if(ok>0){c.save();c.beginPath();c.arc(0,0,OC*eo(ok),0,TAU);c.clip();const sk=c.createRadialGradient(0,0,0,0,0,OC);sk.addColorStop(0,'#BFE0FF');sk.addColorStop(1,'#5E9BD6');c.fillStyle=sk;c.fillRect(-OC,-OC,2*OC,2*OC);
   for(let i=0;i<3;i++){const x=((t*18+i*90)%(OC*3))-OC*1.5;c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.ellipse(x,-30+i*30,46,12,0,0,TAU);c.fill()}c.restore();
   c.strokeStyle='rgba(255,240,210,.9)';c.lineWidth=3;c.beginPath();c.arc(0,0,OC,0,TAU);c.stroke()}
  c.restore();
  // rayos que bajan por el óculo y la mancha de sol que recorre los casetones como un reloj
  if(ok>0){c.save();c.globalCompositeOperation='lighter';const gl=c.createRadialGradient(CX,960,OC*zc*.6,CX,960,OC*zc*3.2);gl.addColorStop(0,`rgba(255,245,215,${.55*ok*al})`);gl.addColorStop(1,'rgba(255,220,160,0)');c.fillStyle=gl;c.fillRect(0,0,W,H);
   for(let i=0;i<10;i++){const a=i/10*TAU+t*.05;c.globalAlpha=.12*ok*al;c.fillStyle='rgb(255,236,200)';c.beginPath();c.moveTo(CX+Math.cos(a)*OC*zc,960+Math.sin(a)*OC*zc);c.lineTo(CX+Math.cos(a-.06)*1400,960+Math.sin(a-.06)*1400);c.lineTo(CX+Math.cos(a+.06)*1400,960+Math.sin(a+.06)*1400);c.fill()}
   const sol=pr(t,17.4,23);if(sol>0){const a=-2.4+sol*2.2+rot,r=300*zc;const sx=CX+Math.cos(a)*r,sy2=960+Math.sin(a)*r;const gs=c.createRadialGradient(sx,sy2,4,sx,sy2,120*zc);gs.addColorStop(0,`rgba(255,240,200,${.75*al})`);gs.addColorStop(1,'rgba(255,210,140,0)');c.globalAlpha=1;c.fillStyle=gs;c.save();c.translate(sx,sy2);c.rotate(a);c.scale(1,.6);c.translate(-sx,-sy2);c.fillRect(sx-130*zc,sy2-130*zc,260*zc,260*zc);c.restore()}
   c.restore()}}
}
function arena(t){}
// ---------- el final: nace una luz en el centro y aparece el emblema ----------
function luz(t){
 const k=pr(t,K.nace,K.blanco);if(k<=0||t>=K.emblema+.6)return;
 const [cx,cy]=CEN();const e=ei(k);
 c.save();c.globalCompositeOperation='lighter';
 const R=40+e*1500+Math.sin(t*40)*6*k;
 const g=c.createRadialGradient(cx,cy,0,cx,cy,R);g.addColorStop(0,`rgba(255,250,230,${.5+.5*k})`);g.addColorStop(.15,`rgba(255,215,140,${.25+.6*e})`);g.addColorStop(1,'rgba(255,160,60,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
 // columna de luz que sube desde la arena
 const bw=8+e*220;const bg=c.createLinearGradient(cx-bw,0,cx+bw,0);bg.addColorStop(0,'rgba(255,220,150,0)');bg.addColorStop(.5,`rgba(255,245,215,${.15+.7*e})`);bg.addColorStop(1,'rgba(255,220,150,0)');c.fillStyle=bg;c.fillRect(cx-bw,0,2*bw,cy);
 // rayos que salen del centro
 for(let j=0;j<14;j++){const a=j/14*TAU+t*.3;c.globalAlpha=.25*e;c.fillStyle='rgb(255,225,160)';c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a-.04)*2200,cy+Math.sin(a-.04)*2200);c.lineTo(cx+Math.cos(a+.04)*2200,cy+Math.sin(a+.04)*2200);c.fill()}
 c.restore();
 const bl=pr(t,K.blanco-.35,K.blanco)*(1-pr(t,K.emblema+.05,K.emblema+.6));if(bl>0){c.fillStyle=`rgba(255,248,232,${bl})`;c.fillRect(0,0,W,H)}
}
const CH=Array.from({length:90},()=>({x:rnd(),v:rnd()*.6+.3,p:rnd()*TAU,s:rnd()*.8+.4}));
function emblema(t){
 if(t<K.emblema){emblemaReal(t,540,800);return}
 const d=t-K.emblema;
 // fondo de la revelación: noche dorada
 const fg=c.createLinearGradient(0,0,0,H);fg.addColorStop(0,'#040714');fg.addColorStop(.5,'#0A1030');fg.addColorStop(1,'#03050E');c.fillStyle=fg;c.fillRect(0,0,W,H);
 const ex=W/2,ey=800;
 c.save();c.globalCompositeOperation='lighter';
 const g=c.createRadialGradient(ex,ey,20,ex,ey,900);g.addColorStop(0,'rgba(255,214,140,.55)');g.addColorStop(.4,'rgba(200,130,50,.18)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
 for(let j=0;j<24;j++){const a=j/24*TAU+d*.12;c.globalAlpha=.11*(j%2?1:.6);c.fillStyle='rgb(255,220,150)';c.beginPath();c.moveTo(ex,ey);c.lineTo(ex+Math.cos(a-.05)*1500,ey+Math.sin(a-.05)*1500);c.lineTo(ex+Math.cos(a+.05)*1500,ey+Math.sin(a+.05)*1500);c.fill()}
 // polvo dorado que cae despacio
 for(const q of CH){const y=((q.p*300+d*q.v*160)%H);c.globalAlpha=.5*Math.abs(Math.sin(d*2+q.p));c.drawImage(SP_ORO,q.x*W-8*q.s,y-8*q.s,16*q.s,16*q.s)}
 c.restore();
 // el emblema real: aparece de golpe (pequeño rebote)
 emblemaReal(t,ex,ey);
 // destellos alrededor
 c.save();c.globalCompositeOperation='lighter';for(let j=0;j<8;j++){const a=j*.785+.3,r=430+Math.sin(d*2+j)*20,tw=Math.max(0,Math.sin(d*3.2+j*1.7));c.globalAlpha=tw*pr(d,.3,.8);const s=10+tw*14;c.drawImage(SP_PAL,ex+Math.cos(a)*r*.9-s,ey+Math.sin(a)*r*.95-s,2*s,2*s)}c.restore();
}

// ---------- el emblema: lo pone la app encima (aquí solo se avisa de dónde y de qué tamaño) ----------
function emblemaReal(t,ex,ey){
 if(t<K.emblema){__hueco(null);return}
 const d=t-K.emblema,pop=(d<.14?mix(1.14,.98,d/.14):d<.3?mix(.98,1,(d-.14)/.16):1)*(1+.012*Math.sin(d*1.6));
 __hueco({x:ex,y:ey,tam:__TAM_EMB*pop,segundos:d});
 const fl=Math.exp(-d*9)*.9;if(fl>.01){c.save();c.setTransform(1,0,0,1,0,0);c.fillStyle=`rgba(255,246,225,${fl.toFixed(3)})`;c.fillRect(0,0,W,H);c.restore()}
}
// ---------- frases de la historia (dibujadas en el canvas) ----------
function __segs(linea){const out=[];linea.replace(/<i>(.*?)<\/i>|([^<]+)/g,(m,i,n)=>{out.push(i!==undefined?{t:i,i:true}:{t:n,i:false});return m});return out}
function textos(t){
 const f=FR.find(f=>t>=f.a-.3&&t<f.b+.4);if(!f)return;
 const a=eo(pr(t,f.a,f.a+.7))*(1-pr(t,f.b,f.b+.4));if(a<=0)return;
 c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=a;c.globalCompositeOperation='source-over';const dy=(1-a)*28;
 c.textAlign='center';c.textBaseline='alphabetic';c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=24;
 c.font=`600 ${Math.round(__TAM*.41)}px ${LETRA_PEQUENA}`;c.fillStyle='rgba(243,216,143,.9)';c.fillText(f.sup,540,173+__TAM*.41+dy);
 const lineas=f.txt.split('<br>');let T=__TAM,mx=0;
 for(const l of lineas){let w=0;for(const p of __segs(l)){c.font=`${p.i?'italic ':''}400 ${T}px ${LETRA_TITULO}`;w+=c.measureText(p.t).width}mx=Math.max(mx,w)}
 if(mx>900)T=T*900/mx;                     // si una frase es muy larga, se hace un poco más pequeña para que quepa siempre
 let y=173+__TAM*.41+__TAM*.5+T*.82+dy;
 for(const l of lineas){const s=__segs(l);let w=0;for(const p of s){c.font=`${p.i?'italic ':''}400 ${T}px ${LETRA_TITULO}`;p.w=c.measureText(p.t).width;w+=p.w}
  let x=540-w/2;c.textAlign='left';for(const p of s){c.font=`${p.i?'italic ':''}400 ${T}px ${LETRA_TITULO}`;c.fillStyle=p.i?'#F3D88F':'#F4EADA';c.fillText(p.t,x,y);x+=p.w}y+=T*1.08}
 c.restore();
}
// ---------- un instante ----------
const ESTIR=1.25,EXTRA=4.6750; // la historia va 1,25 veces más despacio: todo se dibuja con calma
function tHist(t0){return t0<3.6?t0:(t0<3.6+18.7*ESTIR?3.6+(t0-3.6)/ESTIR:t0-EXTRA)}
function render(tr){
 const t=tHist(tr-D);
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.shadowBlur=0;
 t_actual=t;
 if(t<K.emblema){
  emblemaReal(t,0,0);cielo(t);
    suelo(t);intro(t,tr);basilica(t);perlas(t);arena(t);luz(t);
  const v=c.createRadialGradient(W/2,H*.5,H*.25,W/2,H*.5,H*.78);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=v;c.fillRect(0,0,W,H);
  const tp=c.createLinearGradient(0,0,0,520);tp.addColorStop(0,'rgba(10,6,2,.9)');tp.addColorStop(1,'rgba(10,6,2,0)');c.fillStyle=tp;c.fillRect(0,0,W,520);
 }else{emblema(t);const v=c.createRadialGradient(W/2,H*.46,H*.3,W/2,H*.46,H*.8);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.5)');c.fillStyle=v;c.fillRect(0,0,W,H)}
 textos(t);
}


 // --- pantallas de cualquier forma: el dibujo 9:16 va centrado y se rellenan los bordes con el propio fondo ---
 function pegar() {
  const cw = canvas.width, ch = canvas.height; let s, ox, oy;
  if (ch / cw >= 1920 / 1080) { s = Math.min(ch / 1920, cw / 1080 * 1.12); } else { s = Math.min(cw / 1080, ch / 1920 * 1.12); }
  ox = (cw - 1080 * s) / 2; oy = (ch - 1920 * s) / 2;   // se recorta un poco por los lados (máx. ~5 % por lado) y el resto se rellena con el fondo
  dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalAlpha = 1; dc.globalCompositeOperation = 'source-over';
  if (oy > 0) { dc.drawImage(off, 0, 0, 1080, 3, 0, 0, cw, oy + 1); dc.drawImage(off, 0, 1917, 1080, 3, 0, ch - oy - 1, cw, oy + 1); }
  if (ox > 0) { dc.drawImage(off, 0, 0, 3, 1920, 0, 0, ox + 1, ch); dc.drawImage(off, 1077, 0, 3, 1920, cw - ox - 1, 0, ox + 1, ch); }
  dc.drawImage(off, ox, oy, 1080 * s, 1920 * s);
  const h = __h ? { visible: true, x: ox + __h.x * s, y: oy + __h.y * s, tam: __h.tam * s, segundos: __h.segundos } : { visible: false };
  if (AJ.marcarHueco && h.visible) { dc.save(); dc.setLineDash([10, 8]); dc.strokeStyle = '#0ff'; dc.lineWidth = 3; dc.beginPath(); dc.arc(h.x, h.y, h.tam / 2, 0, Math.PI * 2); dc.stroke(); dc.restore(); }
  if (opciones.onHueco) opciones.onHueco(h);
 }
 // h = { visible, x, y, tam, segundos } en píxeles del canvas: centro del emblema y ancho de su caja de 600×600.
 function dibujar(segundo) { render(segundo); pegar(); }
 let raf = 0, t0 = 0, au = null;
 function bucle() { const tr = (au && !au.paused && au.currentTime > 0) ? au.currentTime : (performance.now() - t0) / 1000; dibujar(tr); raf = requestAnimationFrame(bucle); }
 function iniciar(audio) { parar(); au = audio || null; t0 = performance.now(); if (au) { au.currentTime = 0; au.play().catch(() => {}); } raf = requestAnimationFrame(bucle); }
 function parar() { cancelAnimationFrame(raf); raf = 0; }
 return { dibujar, iniciar, parar, duracion: 40, momentos: MOMENTOS };
}
