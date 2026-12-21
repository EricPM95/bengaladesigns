// ============================================================================
//  JUTRIP · Película del emblema oculto · FONTANA DE TREVI
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: fontana-de-trevi.mp3
//
//  Uso:
//    import { crearPelicula } from './fontana-de-trevi.js';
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
 {a:4.4,b:7.4,sup:'Roma · año 19 a. C.',txt:'Un acueducto trae<br>el <i>Agua Virgen</i>.'},
 {a:8.0,b:11.4,sup:'Nicola Salvi · 1732–1762',txt:'Treinta años<br>para <i>esculpir el agua</i>.'},
 {a:12.0,b:15.4,sup:'Cada día',txt:'Unos <i>3.000 euros</i><br>en monedas.'},
 {a:16.0,b:19.3,sup:'La leyenda',txt:'De espaldas,<br><i>con la mano derecha</i>…'},
 {a:19.9,b:22.5,sup:'Y entonces…',txt:'<i>volverás a Roma</i>.'}];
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
export const EMBLEMA = 'fontana_de_trevi';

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
// ---------- la Fontana de Trevi: la fachada dibujada con luz y el agua viva ----------
const CX=540,CY=960,A=380,B=380,OA=380,OB=380,ZM=1,OY=0;
let t_actual=0;
function trazos(lista,t,f,al){
 c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';c.lineCap='round';
 for(const s of lista){const k=pr(t,s.t,s.t+(s.d||.8));if(k<=0)continue;let pts=s.pts.map(p=>f(p));const m=Math.max(2,Math.ceil(pts.length*eo(k)));pts=pts.slice(0,m);
  const col=s.col||'240,228,205';c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=`rgba(${col},${al*.16})`;c.lineWidth=7;c.stroke();c.strokeStyle=`rgba(${col},${al*(s.a||.9)})`;c.lineWidth=s.w||1.8;c.stroke();
  if(k<1){const p=pts[pts.length-1];c.globalAlpha=al;c.drawImage(SP_PAL,p[0]-12,p[1]-12,24,24);c.globalAlpha=1}}
 c.restore()}
const L=(pts,t,o={})=>({pts,t:t+rnd()*.05,...o});
const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]];
function arcP(cx,cy,r,a0,a1,n=30){const p=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}return p}
const AGUA=1250;                       // la superficie del agua
const FA=[];
// el palacio entero (Palazzo Poli) con sus ventanas
FA.push(L(rect(60,420,1020,1060),8.0,{a:.55}));FA.push(L([[50,420],[1030,420]],8.1,{w:2.4}));FA.push(L([[50,400],[1030,400]],8.15,{a:.6}));
for(const x0 of[100,190,280,740,830,920])for(const y0 of[480,640,800]){FA.push(L(rect(x0,y0,x0+56,y0+92),8.3+y0/2000+x0/4000,{a:.55}));FA.push(L([[x0-6,y0-8],[x0+62,y0-8]],8.4+y0/2000,{a:.45}))}
// el arco de triunfo central: 4 columnas, cornisa, ático con la inscripción y el grupo de arriba
for(const x of[372,438,642,708]){FA.push(L([[x-12,1000],[x-12,580]],8.6+x/3000,{col:'255,236,200'}));FA.push(L([[x+12,1000],[x+12,580]],8.62+x/3000,{col:'255,236,200'}));FA.push(L([[x-20,580],[x+20,580],[x+20,566],[x-20,566]],8.9,{col:'255,236,200'}))}
FA.push(L(rect(340,520,740,566),9.1,{col:'255,236,200',w:2.2}));FA.push(L(rect(360,380,720,500),9.3,{col:'255,236,200'}));FA.push(L([[330,500],[750,500]],9.35,{col:'255,236,200',w:2.4}));
FA.push(L([[440,380],[540,330],[640,380]],9.5,{col:'255,236,200'}));
// la gran hornacina central
FA.push(L([[470,1000],[470,700]].concat(arcP(540,700,70,Math.PI,Math.PI*2,24)).concat([[610,1000]]),9.6,{col:'255,226,170',w:2.4}));
// la concha (el carro de Océano) y las rocas
const CONCHA=[];for(let i=0;i<=10;i++){const a=Math.PI*(1+i/10);CONCHA.push([[540,1080],[540+Math.cos(a)*90,1080+Math.sin(a)*62]])}
CONCHA.forEach((pp,i)=>FA.push(L(pp,10.2+i*.04,{col:'255,226,170',a:.8})));FA.push(L(arcP(540,1080,90,Math.PI,Math.PI*2,24).map(([x,y])=>[x,1080+(y-1080)*.69]),10.1,{col:'255,226,170',w:2.4}));
function roca(x0,x1,y0,t){const p=[];for(let i=0;i<=14;i++){const u=i/14;p.push([mix(x0,x1,u),y0-Math.sin(u*Math.PI)*(40+rnd()*40)-rnd()*20])}return L(p,t,{col:'200,215,230',a:.7})}
for(let k=0;k<6;k++)FA.push(roca(60+k*165,240+k*165,AGUA-10-rnd()*40,10.4+k*.08));
// la cuenca: el borde de piedra
FA.push(L([[20,AGUA+300],[1060,AGUA+300]],10.8,{a:.6}));
const BASE=([x,y])=>[CX+(x-CX)*.9,AGUA-(AGUA-y)*.84];
const CAS=[[300,1080],[540,1120],[780,1080],[420,1150],[660,1150]].map(BASE);   // cascadas
const VENT=[];for(const x0 of[100,190,280,740,830,920])for(const y0 of[480,640,800])VENT.push([x0,y0]);
// ---------- Trevi «bajo el agua»: el acueducto subterráneo, el agua que esculpe la fuente y la moneda vista desde dentro ----------
const ESTR=Array.from({length:160},()=>[rnd()*W,rnd()*700,rnd()*1.6+.4,rnd()*TAU]);
let finLuz=false;
const CAM_FIN=800,LANDX=540,LANDY=2480,FONDO=2250;        // la cámara baja 800 px bajo el agua; el fondo del estanque
const CEN=()=>finLuz?[LANDX,LANDY-CAM_FIN]:[CX,960];
// partículas de agua que forman la fuente: puntos tomados a lo largo de cada trazo de la fachada
const GOT=[];
for(const s of FA){const p=s.pts.map(BASE);for(let i=1;i<p.length;i++){const[a0,a1]=p[i-1],[b0,b1]=p[i];const n=Math.max(1,Math.round(Math.hypot(b0-a0,b1-a1)/9));
 for(let j=0;j<n;j++){const u=j/n,tx=mix(a0,b0,u),ty=mix(a1,b1,u),sx=tx+(rnd()-.5)*180,sy=AGUA+8;
  GOT.push({tx,ty,sx,sy,qx:(sx+tx)/2+(rnd()-.5)*90,qy:Math.min(sy,ty)-120-rnd()*220,t0:8.7+(AGUA-ty)/780*1.9+rnd()*.35,d:.8+rnd()*.45,ph:rnd()*TAU})}}}
// monedas del fondo, en perspectiva
function monedaSprite(c1,c2,c3){const k=document.createElement('canvas');k.width=k.height=64;const x=k.getContext('2d');
 const g=x.createRadialGradient(24,22,2,32,32,31);g.addColorStop(0,c1);g.addColorStop(.55,c2);g.addColorStop(1,c3);x.fillStyle=g;x.beginPath();x.arc(32,32,30,0,TAU);x.fill();
 x.strokeStyle='rgba(255,245,210,.55)';x.lineWidth=2.5;x.beginPath();x.arc(32,32,26,0,TAU);x.stroke();x.strokeStyle='rgba(90,60,20,.5)';x.lineWidth=1.5;x.beginPath();x.arc(32,32,18,0,TAU);x.stroke();return k}
const M_ORO=monedaSprite('#FFF3C4','#E1B65A','#8A6224'),M_COB=monedaSprite('#FFD9B0','#C47A42','#6E3A18'),M_PLA=monedaSprite('#FFFFFF','#C9CED6','#6E7684');
const MONS=Array.from({length:560},()=>{const d=Math.pow(rnd(),.8);const r=rnd();return{x:-60+rnd()*1200,y:FONDO+20+d*450,d,s:5+d*20,q:.32+rnd()*.22,sp:r<.5?M_ORO:r<.8?M_COB:M_PLA,ph:rnd()*TAU}}).sort((a,b)=>a.d-b.d);
const CAEN=Array.from({length:12},(_,i)=>({x:140+rnd()*800,t0:12.2+i*.32+rnd()*.2,v:rnd()*.4+.8,ph:rnd()*TAU,sp:i%3?M_ORO:M_COB}));
const MOTAS=Array.from({length:130},()=>({x:rnd()*W,y:AGUA+rnd()*1500,s:rnd()*1.6+.6,v:rnd()*14+6,ph:rnd()*TAU}));
const BUR=Array.from({length:70},(_,i)=>({u:i/70,ox:(rnd()-.5)*30,r:2+rnd()*7,v:180+rnd()*160,ph:rnd()*TAU}));
const SALP=Array.from({length:46},()=>({a:Math.PI*(.15+rnd()*.7),v:120+rnd()*360,r:2+rnd()*8}));
const ARENA=Array.from({length:40},()=>({a:rnd()*TAU,v:60+rnd()*200,r:2+rnd()*4}));
const RAYOS=Array.from({length:9},(_,i)=>({x:-120+i*150+rnd()*60,w:50+rnd()*110,a:.05+rnd()*.06,ph:rnd()*TAU}));
// el túnel del acueducto (el Agua Virgen corre bajo tierra): un arco de piedra visto en perspectiva
const ARCO=[[-1,1.0],[-1,-.2]];for(let i=1;i<14;i++){const a=Math.PI+Math.PI*i/14;ARCO.push([Math.cos(a),-.2+Math.sin(a)])}ARCO.push([1,-.2],[1,1.0]);
const CORR=Array.from({length:160},()=>({x:(rnd()-.5)*1.8,ph:rnd()*7,v:2.2+rnd()*1.6}));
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
 const cx=540,agua=1320,cae=ei(pr(t,3.15,3.6)),y=mix(900-Math.min(8,n)*8,agua,cae),gir=Math.abs(Math.cos(tr*4.2));
 c.strokeStyle=O(.45);c.lineWidth=2;for(let i=0;i<5;i++){c.beginPath();for(let x=140;x<=940;x+=20)c.lineTo(x,agua+i*22+Math.sin(x*.02+tr*2+i)*3);c.stroke()}
 brillo(cx,y,70+lat*110,.35+.5*lat);
 c.fillStyle=OB(.9);c.beginPath();c.ellipse(cx,y,46,46*gir+3,0,0,TAU);c.fill();c.strokeStyle=O(.9);c.lineWidth=3;c.beginPath();c.ellipse(cx,y,36,36*gir+2,0,0,TAU);c.stroke();
 c.fillStyle=O(.2);c.beginPath();c.ellipse(cx,agua+60,60*(1-cae*.5),10,0,0,TAU);c.fill();
 estalla(cx,agua);
 c.restore();
}

const bk2=x=>{const c1=1.9,c3=c1+1;return x<=0?0:1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
let ZC=1;
// ---------- la Fontana ----------
function cielo(t){c.fillStyle='#03060A';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
const ola=(x,t)=>AGUA+Math.sin(x*.012+t*1.6)*5+Math.sin(x*.031-t*2.2)*2.5;
// 1) el túnel del acueducto: viajamos por dentro con el agua, hasta la luz de la plaza
const VP=[540,1010],FZ=520;
const P3=(X,Y,z)=>[VP[0]+X*FZ/z,VP[1]+Y*FZ/z];
function suelo(t){
 if(t<3.5||t>8.8)return;
 const u=pr(t,3.6,8.6),trav=6.3*(u*.65+.35*u*u),zEnd=Math.max(.3,6.6-trav);
 c.save();c.globalAlpha=pr(t,3.55,4.4);
 // la salida: la luz de la plaza al fondo del túnel
 c.beginPath();ARCO.forEach(([X,Y],i)=>{const[p,q]=P3(X,Y,zEnd);i?c.lineTo(p,q):c.moveTo(p,q)});c.closePath();
 const[px,py]=P3(0,0,zEnd),gl=c.createRadialGradient(px,py,0,px,py,FZ/zEnd*1.5);gl.addColorStop(0,'rgba(235,252,255,1)');gl.addColorStop(.5,'rgba(120,220,235,.95)');gl.addColorStop(1,'rgba(30,90,120,.95)');c.fillStyle=gl;c.fill();
 // los anillos de piedra (fijos en el mundo; la cámara avanza)
 const zs=[zEnd];for(let i=12;i>=0;i--){const z=.2+i*.62-trav;if(z>.22&&z<zEnd-.05)zs.push(z)}zs.push(.2);
 for(let k=0;k<zs.length-1;k++){const z1=zs[k],z2=zs[k+1],zm=(z1+z2)/2,fog=Math.exp(-zm*.33);
  for(let j=0;j<ARCO.length-1;j++){const[X1,Y1]=ARCO[j],[X2,Y2]=ARCO[j+1],low=((Y1+Y2)/2+1.2)/2.2,sh=.5+.5*Math.sin(t*3.1+j*.8+(zm+trav)*5);
   const b=fog*(.22+.6*low*(.55+.45*sh));c.fillStyle=`rgb(${14+58*b|0},${22+112*b|0},${26+118*b|0})`;
   c.beginPath();const a=P3(X1,Y1,z1),bb=P3(X2,Y2,z1),cc=P3(X2,Y2,z2),d=P3(X1,Y1,z2);c.moveTo(a[0],a[1]);c.lineTo(bb[0],bb[1]);c.lineTo(cc[0],cc[1]);c.lineTo(d[0],d[1]);c.closePath();c.fill();c.strokeStyle=c.fillStyle;c.lineWidth=1;c.stroke()}
  // el canal de agua
  const w1=P3(-1,.72,z1),w2=P3(1,.72,z1),w3=P3(1,.72,z2),w4=P3(-1,.72,z2);c.fillStyle=`rgb(${8+34*fog|0},${48+92*fog|0},${58+96*fog|0})`;c.beginPath();c.moveTo(w1[0],w1[1]);c.lineTo(w2[0],w2[1]);c.lineTo(w3[0],w3[1]);c.lineTo(w4[0],w4[1]);c.closePath();c.fill();
  // juntas de la piedra en las paredes
  c.strokeStyle=`rgba(3,8,10,${.5*fog})`;c.lineWidth=1.5;for(const Y of[.45,.12,-.2])for(const X of[-1,1]){const a=P3(X,Y,z1),b=P3(X,Y,z2);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
  // reflejos que bailan sobre el agua del canal
  c.save();c.globalCompositeOperation='lighter';for(let q=0;q<3;q++){const X=-.7+q*.7+Math.sin(t*1.7+zm*3+q)*.2,a=P3(X-.12,.72,z1),b=P3(X+.12,.72,z1),cc=P3(X+.12,.72,z2),d=P3(X-.12,.72,z2);c.fillStyle=`rgba(150,240,245,${.08*fog})`;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(cc[0],cc[1]);c.lineTo(d[0],d[1]);c.fill()}c.restore();
  // el nervio del arco
  if(k<zs.length-2){const lw=Math.min(16,.05*FZ/z2);c.beginPath();ARCO.forEach(([X,Y],i)=>{const[p,q]=P3(X,Y,z2);i?c.lineTo(p,q):c.moveTo(p,q)});c.strokeStyle=`rgba(4,10,12,${.7*fog+.2})`;c.lineWidth=lw*2;c.stroke();c.strokeStyle=`rgba(150,225,230,${.45*fog})`;c.lineWidth=Math.max(1.2,lw*.35);c.stroke()}}
 // el agua corre hacia nosotros
 c.globalCompositeOperation='lighter';
 for(const p of CORR){const z=.25+(((p.ph-t*p.v)%7)+7)%7;if(z>zEnd)continue;const fog=Math.exp(-z*.3),a=P3(p.x,.72,z),b=P3(p.x,.72,z+.2);c.strokeStyle=`rgba(200,250,255,${.55*fog})`;c.lineWidth=Math.min(7,1+2.4/z);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
 // el reflejo del agua en la bóveda
 const g2=c.createRadialGradient(VP[0],VP[1]+260,40,VP[0],VP[1]+260,900);g2.addColorStop(0,'rgba(90,200,210,.18)');g2.addColorStop(1,'rgba(90,200,210,0)');c.fillStyle=g2;c.fillRect(0,0,W,H);
 c.restore();
}
// 2) la plaza de noche: el agua sube y esculpe la fuente; luego se vuelve mármol
function plaza(t){
 const g=c.createLinearGradient(0,0,0,AGUA);g.addColorStop(0,'#050A1A');g.addColorStop(.7,'#0E1A33');g.addColorStop(1,'#1A2436');c.fillStyle=g;c.fillRect(0,-60,W,AGUA+80);
 for(const[x,y,r,f]of ESTR){c.fillStyle=`rgba(230,240,255,${.25+.5*Math.abs(Math.sin(t+f))})`;c.fillRect(x,y,r,r)}
 const pk=pr(t,10.9,12.2);
 if(pk>0){const a=BASE([60,330]),b=BASE([1020,1060]);const gg=c.createLinearGradient(0,a[1],0,AGUA);gg.addColorStop(0,`rgba(120,100,78,${.18*pk})`);gg.addColorStop(1,`rgba(255,214,150,${.34*pk})`);c.fillStyle=gg;c.fillRect(a[0],a[1],b[0]-a[0],AGUA-a[1]);
  c.save();c.globalCompositeOperation='lighter';
  VENT.forEach(([x0,y0],i)=>{const k=pr(t,11.3+i*.04,11.8+i*.04);if(k<=0)return;const p0=BASE([x0+4,y0+4]),p1=BASE([x0+52,y0+88]);c.fillStyle=`rgba(255,196,110,${k*(.25+.06*Math.sin(t*2+i))})`;c.fillRect(p0[0],p0[1],p1[0]-p0[0],p1[1]-p0[1])});
  const[hx,hy]=BASE([540,820]);const gh=c.createRadialGradient(hx,hy,10,hx,hy,240);gh.addColorStop(0,`rgba(255,232,185,${.4*pk})`);gh.addColorStop(1,'rgba(255,200,120,0)');c.fillStyle=gh;c.fillRect(hx-260,hy-260,520,520);c.restore()}
 const mk=pr(t,10.7,11.9);
 if(mk>0){c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';c.lineCap='round';for(const s of FA){c.beginPath();s.pts.map(BASE).forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=`rgba(255,236,205,${.12*mk})`;c.lineWidth=7;c.stroke();c.strokeStyle=`rgba(255,240,215,${.75*mk*(s.a||.9)})`;c.lineWidth=s.w||1.8;c.stroke()}c.restore()}
 const ik=pr(t,11.2,12);if(ik>0){c.save();c.globalAlpha=ik;c.fillStyle='rgba(255,236,200,.95)';c.textAlign='center';c.font="600 27px Georgia,serif";const[p0,p1]=BASE([540,432]);c.fillText('CLEMENS · XII · PONT · MAX',p0,p1);c.font="600 20px Georgia,serif";const[q0,q1]=BASE([540,470]);c.fillText('AQVAM · VIRGINEM',q0,q1);c.restore()}
 // el agua sube en chorros y cada gota se queda en su sitio
 c.save();c.globalCompositeOperation='lighter';const mar=pr(t,10.9,12.2);
 for(const p of GOT){const k=(t-p.t0)/p.d;if(k<=0)continue;
  if(k<1){const u=eo(k),a=1-u;c.globalAlpha=.9;c.drawImage(SP_AGU,a*a*p.sx+2*a*u*p.qx+u*u*p.tx-7,a*a*p.sy+2*a*u*p.qy+u*u*p.ty-7,14,14);
   const u2=eo(Math.max(0,k-.1)),a2=1-u2;c.globalAlpha=.35;c.drawImage(SP_AGU,a2*a2*p.sx+2*a2*u2*p.qx+u2*u2*p.tx-5,a2*a2*p.sy+2*a2*u2*p.qy+u2*u2*p.ty-5,10,10)}
  else{const sh=.45+.3*Math.sin(t*4+p.ph);c.globalAlpha=sh*(1-mar*.55);c.drawImage(SP_AGU,p.tx-5,p.ty-5,10,10);if(mar>0){c.globalAlpha=sh*mar*.5;c.drawImage(SP_PAL,p.tx-4,p.ty-4,8,8)}}}
 const ck=pr(t,10.4,11.4);if(ck>0)for(const[x,y]of CAS)for(let i=0;i<26;i++){const v=((t*.9+i/26)%1);c.globalAlpha=ck*.7*(1-v*.3);c.drawImage(SP_AGU,x+(i%7-3)*(7+v*6)-5,mix(y,AGUA,v*v)-5,10,10)}
 c.restore();
}
// 3) bajo el agua: rayos de luz, el fondo lleno de monedas y la moneda de la leyenda
function bajo(t,cam){
 const g=c.createLinearGradient(0,AGUA,0,FONDO+470);g.addColorStop(0,'#0F6A76');g.addColorStop(.25,'#09465A');g.addColorStop(.7,'#062C3A');g.addColorStop(1,'#041C26');c.fillStyle=g;c.fillRect(0,AGUA-12,W,FONDO+490-AGUA);
 const oro=pr(t,20,22.3);
 c.save();c.globalCompositeOperation='lighter';
 const col=`${mix(150,255,oro)|0},${mix(235,222,oro)|0},${mix(240,165,oro)|0}`;
 for(const r of RAYOS){const x0=r.x+Math.sin(t*.5+r.ph)*40,len=1500,gr=c.createLinearGradient(0,AGUA,0,AGUA+len);gr.addColorStop(0,`rgba(${col},${r.a*(1+1.2*oro)})`);gr.addColorStop(1,`rgba(${col},0)`);c.fillStyle=gr;c.beginPath();c.moveTo(x0,AGUA);c.lineTo(x0+r.w,AGUA);c.lineTo(x0+r.w+280,AGUA+len);c.lineTo(x0+180,AGUA+len);c.closePath();c.fill()}
 for(const m of MOTAS){const y=AGUA+((m.y-AGUA-t*m.v)%1500+1500)%1500;c.globalAlpha=.25+.2*Math.sin(t*2+m.ph);c.drawImage(SP_AGU,m.x+Math.sin(t*.7+m.ph)*10-m.s*3,y-m.s*3,m.s*6,m.s*6)}
 c.restore();
 const ck=pr(t,10.4,11.4);if(ck>0){c.strokeStyle='rgba(220,250,255,.7)';c.lineWidth=1.3;for(const[x]of CAS)for(let i=0;i<12;i++){const v=((t*.55+i/12)%1);c.globalAlpha=ck*(1-v)*.6;c.beginPath();c.arc(x+(i%5-2)*14+Math.sin(t*3+i)*5,AGUA+14+(1-v)*(120+(i%3)*50),2+(i%4)*1.5,0,TAU);c.stroke()}c.globalAlpha=1}
 if(cam>80){
  const fg=c.createLinearGradient(0,FONDO-40,0,FONDO+470);fg.addColorStop(0,'rgba(12,58,64,0)');fg.addColorStop(.15,'#0D3B42');fg.addColorStop(1,'#0B2A2E');c.fillStyle=fg;c.fillRect(0,FONDO-40,W,520);
  c.strokeStyle='rgba(120,200,190,.08)';c.lineWidth=2;for(let k=0;k<12;k++){const y0=FONDO+20+k*k*3.4;c.beginPath();for(let x=0;x<=W;x+=24){const y=y0+Math.sin(x*.01+k)*4;x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}
  const rev=pr(t,12.6,14.8),onda=(t-19.6)*650;
  for(const m of MONS){c.globalAlpha=(.35+.65*cl(rev*1.6-(m.x/W)*.6))*(.45+.55*m.d);c.drawImage(m.sp,m.x-m.s,m.y-m.s*m.q,2*m.s,2*m.s*m.q)}
  c.save();c.globalCompositeOperation='lighter';
  for(let k=0;k<18;k++){const y0=FONDO+10+k*k*1.5+k*6;c.beginPath();for(let x=0;x<=W;x+=18){const y=y0+Math.sin(x*.018+t*1.3+k*1.7)*(6+k*.6)+Math.sin(x*.041-t*1.8+k)*4;x?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=`rgba(170,250,240,${.07+.03*Math.sin(t+k)})`;c.lineWidth=2+k*.15;c.stroke()}
  for(const m of MONS){let w=Math.pow(Math.max(0,Math.sin(t*2.1+m.x*.013+m.y*.02+m.ph)),10)*rev;
   if(onda>0){const dd=Math.hypot(m.x-LANDX,(m.y-LANDY)*1.8);w=Math.max(w,cl(1-Math.abs(dd-onda)/130)*.9,dd<onda?.35*pr(t,19.8,21):0)}
   if(w<.04)continue;c.globalAlpha=w;const s=m.s*1.4;c.drawImage(SP_ORO,m.x-s,m.y-s,2*s,2*s)}
  c.restore()}
 for(const k of CAEN){const u=(t-k.t0)/3.6;if(u<=0||u>1)continue;const y=mix(AGUA,FONDO+60+k.ph*40,u),x=k.x+Math.sin(u*7+k.ph)*30,sq=Math.abs(Math.cos(t*3*k.v+k.ph))*.8+.1;c.globalAlpha=.85*(1-pr(u,.9,1));c.drawImage(k.sp,x-14,y-14*sq,28,28*sq)}
 c.globalAlpha=1;heroe(t);
}
const E0=16.55,E1=19.4,EX=640;
const ruta=u=>[mix(EX,LANDX,u)+Math.sin(u*8)*46*(1-u),mix(AGUA+10,LANDY,1-Math.pow(1-u,1.7))];
function heroe(t){
 if(t<E0)return;const u=pr(t,E0,E1);const[x,y]=ruta(u);
 c.strokeStyle='rgba(225,250,255,.9)';c.lineWidth=1.6;
 for(const b of BUR){if(b.u>u)continue;const a=t-(E0+b.u*(E1-E0));if(a>2.2)continue;const[bx0,by0]=ruta(b.u);const bx=bx0+b.ox+Math.sin(a*6+b.ph)*6,by=by0-a*b.v;if(by<AGUA+10)continue;
  c.globalAlpha=(1-a/2.2)*.8;c.beginPath();c.arc(bx,by,b.r,0,TAU);c.stroke();c.fillStyle='rgba(255,255,255,.8)';c.beginPath();c.arc(bx-b.r*.35,by-b.r*.35,b.r*.25,0,TAU);c.fill()}
 const s=t-E0;if(s<1.6)for(const p of SALP){const r=s*p.v*(1-s/3);c.globalAlpha=(1-s/1.6)*.85;c.beginPath();c.arc(EX+Math.cos(p.a)*r*.8,AGUA+14+Math.sin(p.a)*r*.9-s*s*60,p.r,0,TAU);c.stroke()}
 const a2=t-E1;if(a2>0&&a2<1.4){c.fillStyle='rgba(200,225,205,.8)';for(const p of ARENA){const r=a2*p.v*(1-a2/2.4);c.globalAlpha=(1-a2/1.4)*.45;c.beginPath();c.arc(LANDX+Math.cos(p.a)*r,LANDY+Math.sin(p.a)*r*.3-a2*30,p.r*(1+a2*2),0,TAU);c.fill()}}
 const sq=mix(Math.max(.07,Math.abs(Math.cos(u*16))),.42,pr(u,.85,1)),R=66;
 c.globalAlpha=1;c.save();c.translate(x,y);c.rotate(Math.sin(u*5)*.5*(1-u));c.drawImage(M_ORO,-R,-R*sq,2*R,2*R*sq);c.restore();
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.45+.35*Math.max(0,Math.sin(t*5));c.drawImage(SP_PAL,x-50,y-50,100,100);
 const br=pr(t,19.7,22.3);if(br>0){const R2=60+br*260+Math.sin(t*6)*10*br;c.globalAlpha=.4+.6*br;c.drawImage(SP_ORO,x-R2,y-R2,2*R2,2*R2)}
 c.restore();
}
// la superficie vista desde dentro, y la moneda que llega por el aire
function superficie(t,cam){
 const sY=AGUA-cam;if(sY>H+20)return;
 const va=pr(t,12.4,13.7);if(va>0&&sY>0){c.fillStyle=`rgba(8,40,52,${.55*va})`;c.fillRect(0,0,W,sY)}
 c.save();c.globalCompositeOperation='lighter';
 const g=c.createLinearGradient(0,sY,0,sY+150);g.addColorStop(0,`rgba(140,240,245,${.2+.12*va})`);g.addColorStop(1,'rgba(140,240,245,0)');c.fillStyle=g;c.fillRect(0,sY,W,150);
 c.beginPath();for(let x=0;x<=W;x+=12){const y=ola(x,t)-cam;x?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle='rgba(210,252,255,.85)';c.lineWidth=2.5;c.stroke();
 const v=pr(t,16.05,16.55);if(v>0&&v<1){for(let i=1;i<9;i++){const w=Math.max(0,v-i*.03);c.globalAlpha=(1-i/9)*.6;c.drawImage(SP_ORO,mix(720,EX,w)-10,mix(-40,sY,w*w)-10,20,20)}c.globalAlpha=1;c.drawImage(SP_PAL,mix(720,EX,v)-22,mix(-40,sY,v*v)-22,44,44)}
 const r=pr(t,16.55,18.3);if(r>0&&r<1)for(let k=0;k<3;k++){const q=cl(r*1.4-k*.2);if(q<=0)continue;c.globalAlpha=1-q;c.strokeStyle='rgba(230,252,255,.9)';c.lineWidth=2.5;c.beginPath();c.ellipse(EX,sY+3,20+q*300,4+q*16,0,0,TAU);c.stroke()}
 c.restore();
}
const ZAMB=Array.from({length:80},()=>({x:rnd()*W,o:rnd()*500,v:.9+rnd()*.9,r:3+rnd()*20}));
function perlas(t){
 if(t>=8.45){
  const cam=CAM_FIN*eio(pr(t,11.9,13.7)),sY=AGUA-cam;
  if(sY>0){c.save();c.beginPath();c.rect(0,0,W,sY+12);c.clip();c.translate(0,-cam);plaza(t);c.restore()}
  if(sY<H){c.save();c.beginPath();c.moveTo(0,H+10);for(let x=0;x<=W;x+=20)c.lineTo(x,ola(x,t)-cam);c.lineTo(W,H+10);c.closePath();c.clip();c.translate(0,-cam);bajo(t,cam);c.restore()}
  superficie(t,cam);
  // al zambullirnos: una nube de burbujas
  const db=pr(t,12.4,13.8);if(db>0&&db<1){c.save();c.strokeStyle='rgba(230,252,255,.85)';c.lineWidth=2;for(const b of ZAMB){const y=H+80+b.o-db*b.v*(H+700);c.globalAlpha=(1-db)*.75;c.beginPath();c.arc(b.x+Math.sin(db*12+b.o)*12,y,b.r,0,TAU);c.stroke()}c.restore()}
 }
 const fl=Math.max(0,1-Math.abs(t-8.5)/.32);if(fl>0){c.fillStyle=`rgba(215,250,255,${(fl*.95).toFixed(3)})`;c.fillRect(0,0,W,H)}
 finLuz=t>=K.nace-.2;
}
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
 t_actual=t;ZC=mix(1,1.06,eio(pr(t,8,16)))*mix(1,1.1,eio(pr(t,16,20)));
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
