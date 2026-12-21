// ============================================================================
//  JUTRIP · Película del emblema oculto · MUSEOS VATICANOS
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: museos-vaticanos.mp3
//
//  Uso:
//    import { crearPelicula } from './museos-vaticanos.js';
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
 {a:4.4,b:7.4,sup:'Roma · 1508',txt:'El papa le pidió<br>algo <i>imposible</i>.'},
 {a:8.0,b:11.4,sup:'A 20 metros del suelo',txt:'Pintó <i>mirando al techo</i>,<br>durante cuatro años.'},
 {a:12.0,b:15.4,sup:'Más de 300 figuras',txt:'Profetas, sibilas…<br>y <i>el Génesis</i>.'},
 {a:16.0,b:19.3,sup:'La escena más famosa',txt:'Dos dedos<br><i>que casi se tocan</i>.'},
 {a:19.9,b:22.5,sup:'Hoy',txt:'Tú estás debajo.<br><i>Mira arriba.</i>'}];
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
export const EMBLEMA = 'museos_vaticanos';

// ============================================================================
export function crearPelicula(canvas, opciones = {}) {
 const AJ = { ...AJUSTES, ...(opciones.ajustes || {}) };
 const LETRA_TITULO = AJ.letraTitulo, LETRA_PEQUENA = AJ.letraPequena, __TAM = AJ.tamTexto, __TAM_EMB = 920;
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
const emb={};const _src='emblema_vaticanos.png';
// ---------- cielo ----------
const EST=Array.from({length:240},()=>[rnd()*W,rnd()*H*.7,rnd()*1.8+.3,rnd()*6.28]);
// ---------- la bóveda de la Sixtina, vista desde abajo ----------
const CX=540,CY=960,A=420,B=230,ZM=1;
const Y0=-835,F=2635,WN=530;
const zU=u=>mix(2.1,1,u);
function pv(u,v){const z=zU(u);return[CX+v*WN/z,Y0+F/z]}           // punto del techo (u: 0 lejos → 1 cerca; v: -1 izq → 1 der)
// las 9 escenas del centro (grandes y pequeñas alternadas)
const ANCH=[1.3,.9,1.3,.9,1.3,.9,1.3,.9,1.3],SUM=ANCH.reduce((a,b)=>a+b),UB=[.04];ANCH.forEach(w=>UB.push(UB[UB.length-1]+w/SUM*.92));
const VC=.42;
const PAL=['#5B6F8A','#C99A5A','#C98A7A','#6F8A6A','#E2CFA8','#8E7AA0','#B7764E','#7F94A8'];
const PANEL=[];for(let i=0;i<9;i++)PANEL.push({u0:UB[i],u1:UB[i+1],v0:-VC,v1:VC,col:PAL[i%PAL.length],col2:PAL[(i+3)%PAL.length],t:8.0+[4,2,6,0,8,1,5,3,7][i]*.33,ox:rnd()*.6+.2,oy:rnd()*.6+.2});
// tronos de profetas y sibilas (a los lados) y los triángulos entre ellos
const TRONO=[],TRI=[];for(let s of[-1,1])for(let k=0;k<6;k++){const u0=.06+k*.155,u1=u0+.11;TRONO.push({u0,u1,v0:s<0?-.95:.5,v1:s<0?-.5:.95,s,col:PAL[(k*3+(s>0?1:0))%PAL.length],t:8.6+k*.3+(s>0?.15:0),fig:12.0+k*.35+(s>0?.17:0)});
 if(k<5)TRI.push({u:u1+.0225,s,t:9.0+k*.3,fig:12.4+k*.35+(s>0?.1:0)})}
// trazos dorados de la arquitectura pintada
const S=[];function linea(u0,v0,u1,v1,t,tipo='muro'){S.push({u0,v0,u1,v1,t:t+rnd()*.1,d:.5,tipo,sal:rnd()})}
linea(0,-1,0,1,3.9);linea(1,-1,1,1,4.0);linea(0,-1,1,-1,4.1);linea(0,1,1,1,4.1);
for(const v of[-VC,VC,-VC-.05,VC+.05])linea(0,v,1,v,4.6+Math.abs(v)*.3);
UB.forEach((u,i)=>linea(u,-VC-.05,u,VC+.05,5.2+i*.12,'arco'));
for(const tr of TRONO){linea(tr.u0,tr.v0,tr.u1,tr.v0,5.8+tr.u0,'arco');linea(tr.u0,tr.v1,tr.u1,tr.v1,5.85+tr.u0,'arco');linea(tr.u0,tr.v0,tr.u0,tr.v1,5.9+tr.u0,'arco');linea(tr.u1,tr.v0,tr.u1,tr.v1,5.95+tr.u0,'arco')}
for(const ti of TRI){const v0=ti.s*(VC+.05),v1=ti.s*.98;linea(ti.u-.0225,v0,ti.u,v1,6.4+ti.u,'fino');linea(ti.u+.0225,v0,ti.u,v1,6.45+ti.u,'fino')}
// el cuadro de las manos (la Creación de Adán): escena del centro
const PM=PANEL[4];
// contornos de las dos manos, en unidades locales (±300 a lo ancho); la chispa entre los dedos está en (0,0)
// las manos (unidades locales; la chispa entre los dedos está en 0,0): contorno de cada mano y del pulgar
const DIOS={c:[[380,-62],[250,-48],[175,-38],[150,-34],[120,-30],[92,-24],[78,-20],[60,-14],[40,-9],[22,-5],[12,-3],[6,0],[8,3],[22,4],[42,5],[60,6],[66,8],[52,11],[38,14],[32,18],[36,23],[52,22],[68,20],[72,24],[56,28],[50,33],[55,37],[72,36],[84,34],[86,38],[72,42],[68,46],[73,49],[88,48],[102,46],[120,44],[150,40],[165,38],[250,40],[380,54]],
 p:[[118,-4],[96,-2],[80,0],[70,3],[68,7],[76,9],[94,9],[116,10]],
 n:[[[60,6],[64,-2]],[[68,20],[74,14]],[[84,34],[90,28]],[[150,-34],[160,38]]]};
const ADAN={c:[[-380,10],[-250,-2],[-165,-8],[-140,-10],[-115,-12],[-90,-12],[-76,-10],[-58,-7],[-40,-4],[-24,-1],[-14,1],[-9,4],[-11,8],[-24,8],[-42,8],[-60,9],[-64,12],[-48,16],[-38,22],[-36,28],[-41,31],[-52,27],[-68,20],[-72,24],[-58,30],[-52,36],[-52,41],[-57,42],[-66,36],[-80,30],[-84,32],[-74,38],[-72,43],[-77,44],[-88,38],[-110,34],[-140,28],[-160,26],[-250,40],[-380,62]],
 p:[[-104,-12],[-88,-20],[-74,-27],[-65,-28],[-62,-23],[-70,-17],[-84,-11]],
 n:[[[-60,9],[-64,1]],[[-68,20],[-74,14]],[[-80,30],[-86,24]],[[-140,-10],[-160,26]]]};
function curva(g,pts,cerrar){ // curva suave que pasa por todos los puntos
 const n=pts.length,P=i=>pts[cerrar?(i+n)%n:Math.max(0,Math.min(n-1,i))];
 g.moveTo(...pts[0]);const last=cerrar?n:n-1;
 for(let i=0;i<last;i++){const p0=P(i-1),p1=P(i),p2=P(i+1),p3=P(i+2);g.bezierCurveTo(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6,p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6,p2[0],p2[1])}
 if(cerrar)g.closePath()}
const capa=document.createElement('canvas');capa.width=W;capa.height=H;const cc=capa.getContext('2d');
const BRI=Array.from({length:140},()=>({u:rnd(),v:(rnd()-.5)*1.9,ph:rnd()*TAU,t:12+rnd()*3}));
const CEN=()=>CEN_;let CEN_=[CX,1100];
// ---------- cielo ----------
function cielo(t){
 const am=pr(t,19.8,21.2)*(1-pr(t,22.6,23.4));
 const g=c.createLinearGradient(0,0,0,H);
 g.addColorStop(0,`rgb(${mix(10,36,am)},${mix(6,22,am)},${mix(20,48,am)})`);
 g.addColorStop(.6,`rgb(${mix(22,80,am)},${mix(12,50,am)},${mix(36,70,am)})`);
 g.addColorStop(1,'#07040A');c.fillStyle=g;c.fillRect(0,0,W,H);
}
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
 const y=960,gap=mix(380,10,Math.min(1,(n+lat*.5)/8)+pr(t,3.3,3.58)*.02),xl=540-gap/2,xr=540+gap/2;
 c.lineWidth=16;c.strokeStyle=O(.35+.4*lat);
 c.beginPath();c.moveTo(-40,y+70);c.quadraticCurveTo(xl-220,y+40,xl,y);c.stroke();c.beginPath();c.moveTo(1120,y-70);c.quadraticCurveTo(xr+220,y-40,xr,y);c.stroke();
 c.lineWidth=5;c.strokeStyle=OB(.9);c.beginPath();c.moveTo(-40,y+70);c.quadraticCurveTo(xl-220,y+40,xl,y);c.stroke();c.beginPath();c.moveTo(1120,y-70);c.quadraticCurveTo(xr+220,y-40,xr,y);c.stroke();
 for(const xx of[xl,xr])brillo(xx,y,40+lat*50,.5+.4*lat);
 if(lat>.3){c.strokeStyle=OB(.8*lat);c.lineWidth=2;c.beginPath();let px=xl;c.moveTo(xl,y);for(let k=1;k<=8;k++){px=mix(xl,xr,k/8);c.lineTo(px,y+Math.sin(k*7+tr*40)*10)}c.stroke()}
 estalla(540,y);
 c.restore();
}

const bk2=x=>{const c1=1.9,c3=c1+1;return x<=0?0:1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
// ---------- el techo: oro, color, figuras ----------
function poli(pts){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath()}
function quad(u0,v0,u1,v1){return[pv(u0,v0),pv(u0,v1),pv(u1,v1),pv(u1,v0)]}
function mancha(pts,col,col2,k,ox,oy,ph){ // el fresco se extiende como pintura húmeda
 if(k<=0)return;const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 c.save();poli(pts);c.clip();const cx=mix(x0,x1,ox),cy=mix(y0,y1,oy),R=Math.hypot(x1-x0,y1-y0)*eo(k);
 const g=c.createRadialGradient(cx,cy,0,cx,cy,Math.max(1,R));g.addColorStop(0,col);g.addColorStop(.75,col2);g.addColorStop(.98,col2);g.addColorStop(1,'rgba(0,0,0,0)');
 c.globalAlpha=.85;c.fillStyle=g;c.fillRect(x0,y0,x1-x0,y1-y0);
 // textura del yeso
 c.globalAlpha=.18*k;for(let i=0;i<14;i++){const px=mix(x0,x1,(Math.sin(ph+i*7.1)+1)/2),py=mix(y0,y1,(Math.sin(ph*1.7+i*3.3)+1)/2);const r=(x1-x0)*.25;const gg=c.createRadialGradient(px,py,0,px,py,r);gg.addColorStop(0,i%2?'rgba(255,240,210,.9)':'rgba(40,20,20,.7)');gg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gg;c.fillRect(px-r,py-r,2*r,2*r)}
 c.restore();
 if(k<1){const tx=mix(x0,x1,ox)+Math.cos(k*9+ph)*R*.5,ty=mix(y0,y1,oy)+Math.sin(k*9+ph)*R*.35;c.save();c.globalCompositeOperation='lighter';c.drawImage(SP_PAL,tx-16,ty-16,32,32);c.restore()} // el pincel
}
function arabesco(x,y,s,al,ph,t){ // trazos dorados abstractos que se dibujan solos
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.globalAlpha=al;
 for(let r=0;r<3;r++){c.strokeStyle=r===0?'rgba(255,226,160,.9)':'rgba(255,200,120,.45)';c.lineWidth=(r===0?2.4:1.4);c.beginPath();
  const n=40,fin=Math.floor(n*Math.min(1,al*1.2));for(let i=0;i<=fin;i++){const u=i/n,a=u*TAU*1.25+ph+r*2.1;const rr=s*(.15+.33*u);const px=x+Math.cos(a)*rr*.8,py=y+Math.sin(a)*rr*.55-u*s*.25+r*6;i?c.lineTo(px,py):c.moveTo(px,py)}c.stroke()}
 c.restore()}
function rayos(x,y,s,al,s2){c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(255,220,150,.7)';c.lineWidth=1.4;c.globalAlpha=al;
 for(let i=0;i<7;i++){const a=-Math.PI/2+(i-3)*.22;c.beginPath();c.moveTo(x,y+s2*s*.3);c.lineTo(x+Math.cos(a)*s*al*s2,y-Math.abs(Math.sin(a))*s*al*s2*-1);c.stroke()}c.restore()}
function mano(M,dx,ox,oy,sc,k,lado){ // una mano de verdad: contorno suave, luz de fresco y nudillos
 if(k<=0)return;
 cc.setTransform(1,0,0,1,0,0);cc.clearRect(0,0,W,H);
 const m=c.getTransform();cc.setTransform(m);cc.translate(ox+dx*sc,oy);cc.scale(sc,sc);
 // pulgar (detrás, un poco más oscuro)
 cc.beginPath();curva(cc,M.p,true);cc.fillStyle='#C99A6C';cc.fill();
 // la mano
 cc.beginPath();curva(cc,M.c,true);
 const g=cc.createLinearGradient(0,-60,0,60);g.addColorStop(0,'#F6E2C2');g.addColorStop(.45,'#E7C49A');g.addColorStop(1,'#A9784E');cc.fillStyle=g;cc.fill();
 cc.lineJoin='round';cc.strokeStyle='rgba(110,66,36,.55)';cc.lineWidth=1.6;cc.stroke();
 // pliegues de los dedos y la muñeca
 cc.strokeStyle='rgba(120,72,40,.45)';cc.lineWidth=1.3;for(const[p,q]of M.n){cc.beginPath();cc.moveTo(...p);cc.quadraticCurveTo((p[0]+q[0])/2+3,(p[1]+q[1])/2,q[0],q[1]);cc.stroke()}
 // brillo suave en el dorso
 const br=cc.createRadialGradient(lado*90,-22,2,lado*90,-22,70);br.addColorStop(0,'rgba(255,250,235,.55)');br.addColorStop(1,'rgba(255,250,235,0)');cc.globalCompositeOperation='source-atop';cc.fillStyle=br;cc.fillRect(-400,-120,800,240);
 // se revela del brazo hacia la punta del dedo
 cc.globalCompositeOperation='destination-in';const xa=lado*400,xb=lado*(400-k*420);const gr=cc.createLinearGradient(xa,0,xb,0);gr.addColorStop(0,'#000');gr.addColorStop(.9,'#000');gr.addColorStop(1,'rgba(0,0,0,0)');cc.fillStyle=gr;cc.fillRect(Math.min(xa,xb)-2,-200,Math.abs(xb-xa)+4,400);
 cc.globalCompositeOperation='source-over';cc.setTransform(1,0,0,1,0,0);
 c.save();c.setTransform(1,0,0,1,0,0);c.shadowColor='rgba(255,205,130,.85)';c.shadowBlur=24;c.drawImage(capa,0,0);c.restore();
}
let ZC=1,FX=CX,FY=1100,RT=0;
function perlas(t){
 if(t<3.6)return;
 const pc=pv((PM.u0+PM.u1)/2,0);FX=pc[0];FY=pc[1];
 // cámara: acercarse a las manos (16–19,3), volver (19,6–20,8) y volver a entrar al final
 const zin=eio(pr(t,15.6,16.9))*(1-eio(pr(t,19.4,20.6)))+eio(pr(t,22.0,23.2));
 ZC=mix(1,3.4,zin);RT=Math.sin(t*.13)*.035*(1-zin);
 c.save();c.translate(CX,960);c.rotate(RT);c.translate(-CX,-960);
 c.translate(mix(0,CX-FX,zin),mix(0,960-FY,zin));c.translate(FX,FY);c.scale(ZC,ZC);c.translate(-FX,-FY);
 // fondo de yeso del techo
 const yeso=pr(t,3.7,5.0);if(yeso>0){c.globalAlpha=yeso;poli([pv(0,-1),pv(0,1),pv(1,1),pv(1,-1)]);const g=c.createLinearGradient(0,250,0,1750);g.addColorStop(0,'#2A1C2C');g.addColorStop(1,'#3A2632');c.fillStyle=g;c.fill();c.globalAlpha=1}
 // los frescos se pintan
 for(const p of PANEL)mancha(quad(p.u0+.004,p.v0+.01,p.u1-.004,p.v1-.01),p.col,p.col2,pr(t,p.t,p.t+1.6),p.ox,p.oy,p.ox*9);
 for(const tr of TRONO)mancha(quad(tr.u0+.004,tr.v0+.01,tr.u1-.004,tr.v1-.01),tr.col,'#4A3A44',pr(t,tr.t,tr.t+1.4),.5,.6,tr.u0*20);
 for(const ti of TRI){const v0=ti.s*(VC+.05),v1=ti.s*.98;mancha([pv(ti.u-.0225,v0),pv(ti.u,v1),pv(ti.u+.0225,v0)],'#6B5470','#3A2A40',pr(t,ti.t,ti.t+1.2),.5,.4,ti.u*30)}
 // trazos dorados de la arquitectura pintada
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
 for(const s of S){const k=pr(t,s.t,s.t+s.d);if(k<=0)continue;const a=pv(s.u0,s.v0),b0=pv(s.u1,s.v1),e=eo(k),b=[mix(a[0],b0[0],e),mix(a[1],b0[1],e)];
  c.strokeStyle='rgba(255,190,100,.14)';c.lineWidth=(s.tipo==='fino'?5:9)/ZC;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
  c.strokeStyle=s.tipo==='arco'?'rgba(255,240,200,.9)':'rgba(255,214,140,.85)';c.lineWidth=(s.tipo==='fino'?1.2:2.4)/ZC;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
  if(k<1)c.drawImage(SP_PAL,b[0]-14,b[1]-14,28,28)}
 c.restore();
 // más de 300 figuras: aparecen en los tronos y en los triángulos
 for(const tr of TRONO){const k=pr(t,tr.fig,tr.fig+1.0);if(k<=0)continue;const[x,y]=pv((tr.u0+tr.u1)/2,(tr.v0+tr.v1)/2);arabesco(x,y,190/zU((tr.u0+tr.u1)/2),k*(.8+.2*Math.sin(t*2+tr.u0*9)),tr.u0*17,t)}
 for(const ti of TRI){const k=pr(t,ti.fig,ti.fig+.8);if(k<=0)continue;const[x,y]=pv(ti.u,ti.s*.72);arabesco(x,y,100/zU(ti.u),k*.8,ti.u*23+ti.s,t)}
 const bri=pr(t,12,12.5)*(1-pr(t,15.6,16.2));if(bri>0){c.save();c.globalCompositeOperation='lighter';for(const b of BRI){if(t<b.t)continue;const[x,y]=pv(b.u,b.v);c.globalAlpha=bri*Math.max(0,Math.sin(t*4+b.ph));c.drawImage(SP_PAL,x-9,y-9,18,18)}c.restore()}
 // las manos: aparecen al acercarnos y los dedos se buscan
 const sc=.62,ox=FX,oy=FY;
 const km=pr(t,16.2,17.6),acerca=eio(pr(t,17.0,19.0));
 if(km>0){mano(ADAN,-14*(1-acerca),ox,oy,sc,km,-1);mano(DIOS,46*(1-acerca),ox,oy,sc,pr(t,16.5,17.9),1)}
 // la chispa entre los dedos
 const ch=pr(t,18.3,19.0);if(ch>0){c.save();c.globalCompositeOperation='lighter';const s=(10+8*Math.sin(t*14))*ch/ZC*2.4;c.globalAlpha=ch;c.drawImage(SP_PAL,ox-s,oy-s,2*s,2*s);c.restore()}
 c.restore();
 // la luz final nace exactamente entre los dedos
 CEN_=[mix(FX,CX,eio(pr(t,22.0,23.2))),mix(FY,960,eio(pr(t,22.0,23.2)))];
 // «Mira arriba»: haces de luz de las ventanas cruzan el techo
 const ve=pr(t,19.9,20.6)*(1-pr(t,22.4,23));if(ve>0){c.save();c.globalCompositeOperation='lighter';for(let i=0;i<5;i++){const x=mix(-200,900,(i/5+t*.04)%1);const g=c.createLinearGradient(x,0,x+260,H);g.addColorStop(0,'rgba(255,230,180,0)');g.addColorStop(.5,`rgba(255,230,180,${.10*ve})`);g.addColorStop(1,'rgba(255,230,180,0)');c.fillStyle=g;c.beginPath();c.moveTo(x,0);c.lineTo(x+120,0);c.lineTo(x+420,H);c.lineTo(x+300,H);c.fill()}c.restore()}
}
function suelo(t){}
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
 const ex=W/2,ey=820;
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
 if(t<K.emblema){
  emblemaReal(t,0,0);cielo(t);
  suelo(t);intro(t,tr);perlas(t);arena(t);luz(t);
  const v=c.createRadialGradient(W/2,H*.5,H*.25,W/2,H*.5,H*.78);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=v;c.fillRect(0,0,W,H);
  const tp=c.createLinearGradient(0,0,0,560);tp.addColorStop(0,'rgba(8,4,14,.85)');tp.addColorStop(.7,'rgba(8,4,14,.5)');tp.addColorStop(1,'rgba(8,4,14,0)');c.fillStyle=tp;c.fillRect(0,0,W,560);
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
