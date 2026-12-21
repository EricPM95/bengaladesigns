// ============================================================================
//  JUTRIP · Película del emblema oculto · EL FORO ROMANO
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: foro-romano.mp3
//
//  Uso:
//    import { crearPelicula } from './foro-romano.js';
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
 {a:4.4,b:7.4,sup:'Roma · hace 2.700 años',txt:'Aquí solo había<br>un <i>pantano</i>.'},
 {a:8.0,b:11.4,sup:'Siglo VI a. C.',txt:'Lo secaron…<br>y nació <i>la plaza</i>.'},
 {a:12.0,b:15.4,sup:'El corazón del imperio',txt:'Templos, arcos<br>y <i>tribunas</i>.'},
 {a:16.0,b:19.3,sup:'Año 44 a. C.',txt:'Aquí ardió la pira<br>de <i>Julio César</i>.'},
 {a:19.9,b:22.5,sup:'Hoy',txt:'Caminas por<br><i>la Vía Sacra</i>.'}];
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
export const EMBLEMA = 'foro_romano';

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
// ---------- el Foro dibujado con trazos de luz (x a lo ancho, z al fondo, h de alto) ----------
const CX=540,CY=1230,A=420,B=230;
const S=[]; // cada trazo: dos puntos 3D, cuándo se dibuja, grupo (edificio), si se pierde con los siglos
let GRUPO=0;
function linea(x0,z0,h0,x1,z1,h1,_p,t,tipo,ruina){S.push({x0,z0,h0,x1,z1,h1,t:t+rnd()*.12,d:.35+Math.hypot(x1-x0,z1-z0,h1-h0)/500,tipo,rt:!!ruina,g:GRUPO,sal:rnd(),ph:rnd()*TAU})}
function columna(x,z,h0,h1,t,ruina){linea(x-6,z,h0,x-6,z,h1,0,t,'muro',ruina);linea(x+6,z,h0,x+6,z,h1,0,t+.05,'muro',ruina);linea(x,z,h0+4,x,z,h1-6,0,t+.1,'fino',ruina);linea(x-10,z,h1,x+10,z,h1,0,t+.35,'arco',ruina);linea(x-9,z,h0,x+9,z,h0,0,t,'arco',ruina)}
function caja(x0,z0,x1,z1,h0,h1,t,tipo,ruina){for(const[a,b,cc,d]of[[x0,z0,x1,z0],[x1,z0,x1,z1],[x1,z1,x0,z1],[x0,z1,x0,z0]]){linea(a,b,h0,cc,d,h0,0,t,tipo,ruina);linea(a,b,h1,cc,d,h1,0,t+.2,tipo,ruina)}
 for(const[a,b]of[[x0,z0],[x1,z0],[x1,z1],[x0,z1]])linea(a,b,h0,a,b,h1,0,t+.1,tipo,ruina)}
function arcoMedio(cx0,z,w,h,t){linea(cx0-w,z,0,cx0-w,z,h,0,t,'arco');linea(cx0+w,z,0,cx0+w,z,h,0,t,'arco');let pa=null;for(let a=0;a<=Math.PI+1e-6;a+=Math.PI/10){const p=[cx0-w*Math.cos(a),z,h+Math.sin(a)*w];if(pa)linea(...pa,...p,0,t+.2+a*.05,'arco');pa=p}}
// suelo: las losas de la plaza (se dibujan cuando secan el pantano)
GRUPO=9;for(let x=-420;x<=420;x+=70)linea(x,-240,0,x,240,0,0,8.0+(x+420)/840*.7,'suelo');for(let z=-240;z<=240;z+=60)linea(-420,z,0,420,z,0,0,8.2+(z+240)/480*.6,'suelo');
// la Vía Sacra
GRUPO=8;{let pa=null;for(let x=-440;x<=440;x+=40){const p=[x,160+Math.sin(x/120)*16,1];if(pa)linea(...pa,...p,0,8.9+(x+440)/880*.6,'via');pa=p}pa=null;for(let x=-440;x<=440;x+=40){const p=[x,188+Math.sin(x/120)*16,1];if(pa)linea(...pa,...p,0,9.0+(x+440)/880*.6,'via');pa=p}}
// columnas con detalle: base, fuste con estrías, capitel jónico (j) o corintio (c)
function colDet(x,z,h0,h1,t,ruina,orden){
 const rb=9,rt=7.6,hc=orden==='c'?24:8;
 linea(x-rb,z,h0+6,x-rt,z,h1-hc,0,t,'muro',ruina);linea(x+rb,z,h0+6,x+rt,z,h1-hc,0,t+.04,'muro',ruina);
 linea(x-3.2,z,h0+9,x-2.6,z,h1-hc-3,0,t+.1,'fino',ruina);linea(x+3.2,z,h0+9,x+2.6,z,h1-hc-3,0,t+.12,'fino',ruina);
 linea(x-14,z,h0,x+14,z,h0,0,t,'arco',ruina);linea(x-11,z,h0+6,x+11,z,h0+6,0,t+.02,'arco',ruina);
 if(orden==='j'){linea(x-15,z,h1,x+15,z,h1,0,t+.3,'arco',ruina);linea(x-12,z,h1-6,x+12,z,h1-6,0,t+.3,'arco',ruina);
  for(const s of[-1,1]){let pa=null;for(let i=0;i<=10;i++){const a=i/10*TAU*1.4,r=5*(1-i/14);const p=[x+s*12+Math.cos(a)*r,z,h1-7+Math.sin(a)*r];if(pa)linea(...pa,...p,0,t+.35,'arco',ruina);pa=p}}}
 else{linea(x-rt,z,h1-hc,x-14,z,h1-2,0,t+.3,'arco',ruina);linea(x+rt,z,h1-hc,x+14,z,h1-2,0,t+.3,'arco',ruina);
  linea(x-10,z,h1-16,x+10,z,h1-16,0,t+.33,'fino',ruina);linea(x-12,z,h1-8,x+12,z,h1-8,0,t+.35,'fino',ruina);linea(x-17,z,h1,x+17,z,h1,0,t+.38,'arco',ruina)}
}
function entab(x0,x1,z,h,t,ruina){ // arquitrabe, friso y cornisa con dentículos
 linea(x0,z,h,x1,z,h,0,t,'arco',ruina);linea(x0,z,h+16,x1,z,h+16,0,t+.05,'muro',ruina);linea(x0,z,h+32,x1,z,h+32,0,t+.1,'muro',ruina);
 linea(x0-8,z,h+40,x1+8,z,h+40,0,t+.15,'arco',ruina);linea(x0,z,h,x0,z,h+32,0,t,'muro',ruina);linea(x1,z,h,x1,z,h+32,0,t,'muro',ruina);
 for(let x=x0+4;x<x1;x+=9)linea(x,z,h+32,x,z,h+37,0,t+.2,'fino',ruina)}
// Templo de Saturno (delante, a la izquierda): podio alto, escalinata, 6 columnas jónicas + 2 de lado, y su inscripción
GRUPO=0;caja(-375,-90,-165,-20,0,60,9.2,'muro');
for(let k=1;k<=5;k++){const z=-20+k*7,h=60-k*12;linea(-300,z,h,-240,z,h,0,9.3+k*.04,'fino')}
for(let i=0;i<6;i++)colDet(-355+i*34,-20,60,250,9.5+i*.1,false,'j');
for(const x of[-355,-185])colDet(x,-55,60,250,9.6,false,'j');
entab(-372,-168,-20,250,10.1,false);
linea(-380,-20,290,-270,-20,340,0,10.4,'arco',true);linea(-270,-20,340,-160,-20,290,0,10.4,'arco',true);linea(-380,-20,290,-160,-20,290,0,10.35,'arco',true);
const INSCR={x0:-366,x1:-174,z:-20,h:250};
// Templo de Cástor y Pólux (a la derecha): podio muy alto y columnas corintias altísimas; con los siglos quedan 3
GRUPO=1;caja(140,-170,340,-110,0,80,9.6,'muro');
for(let i=0;i<6;i++)colDet(160+i*34,-110,80,320,9.9+i*.1,i>=3,'c');
entab(143,245,-110,320,10.5,false);entab(245,337,-110,320,10.55,true);
// Columna de Focas: la última que se levantó en el Foro (en el centro)
GRUPO=4;caja(10,0,70,60,0,20,10.4,'muro');caja(20,10,60,50,20,40,10.5,'muro');colDet(40,30,40,290,10.6,false,'c');
// Arco de Septimio Severo (al fondo)
GRUPO=2;caja(-190,-270,-20,-235,0,180,10.2,'muro');linea(-190,-235,150,-20,-235,150,0,10.6,'arco');linea(-190,-235,165,-20,-235,165,0,10.6,'fino');
arcoMedio(-105,-235,28,74,10.6);arcoMedio(-160,-235,13,46,10.7);arcoMedio(-50,-235,13,46,10.7);
for(const x of[-178,-133,-77,-32])linea(x,-232,12,x,-232,140,0,10.8,'fino');
// la Curia (al fondo a la izquierda)
GRUPO=3;caja(-440,-300,-330,-240,0,150,10.6,'muro');linea(-440,-240,150,-385,-240,195,0,11.0,'muro');linea(-385,-240,195,-330,-240,150,0,11.0,'muro');linea(-400,-240,0,-400,-240,80,0,11.1,'arco');linea(-370,-240,0,-370,-240,80,0,11.1,'arco');linea(-400,-240,80,-370,-240,80,0,11.2,'arco');
// ondas del pantano y huellas de la Vía Sacra
const OND=Array.from({length:26},()=>({x:(rnd()-.5)*760,z:(rnd()-.5)*420,t:4.3+rnd()*3.4}));
const HUE=Array.from({length:22},(_,i)=>({x:-420+i*40,z:174+Math.sin((-420+i*40)/120)*16+(i%2?9:-9),t:20.1+i*.1}));
let ROT=0,ZM=1,OY=0;
function proy3(x,z,h){const cs=Math.cos(ROT),sn=Math.sin(ROT);const X=x*cs-z*sn,Z=x*sn+z*cs;return[CX+X*ZM*.98,CY+(Z*.55-h*1.4)*ZM*1.05+OY,Z/240]}
const CEN=()=>[CX,CY+OY-10*ZM];
// ---------- cielo ----------
function cielo(t){
 const am=pr(t,19.8,22.0)*(1-pr(t,22.6,23.4));
 const g=c.createLinearGradient(0,0,0,H);
 g.addColorStop(0,`rgb(${mix(12,40,am)},${mix(8,24,am)},${mix(14,52,am)})`);
 g.addColorStop(.6,`rgb(${mix(28,190,am)},${mix(17,110,am)},${mix(16,70,am)})`);
 g.addColorStop(1,'#050407');c.fillStyle=g;c.fillRect(0,0,W,H);
 const e=pr(t,3.6,5.2)*(1-am*.8);
 for(const[x,y,r,f]of EST){c.fillStyle=`rgba(255,250,235,${e*(.25+.6*Math.abs(Math.sin(t*1.1+f)))})`;c.fillRect(x,y,r,r)}
 const so=pr(t,19.8,22.6);if(so>0&&so<1){const x=mix(120,960,so),y=880-Math.sin(so*Math.PI)*480;const sg=c.createRadialGradient(x,y,4,x,y,170);sg.addColorStop(0,'rgba(255,240,200,.9)');sg.addColorStop(.2,'rgba(255,200,120,.55)');sg.addColorStop(1,'rgba(255,180,90,0)');c.fillStyle=sg;c.fillRect(x-170,y-170,340,340)}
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
 const x=540,base=1300,h=66,w=120;
 for(let i=0;i<8;i++){const k=pr(tr,LATS[i]-.05,LATS[i]+.25);if(k<=0)continue;const y=base-(i+1)*h,s=bk2(k);
  c.strokeStyle=O(.55+.45*(i===n-1?lat:0));c.lineWidth=3;c.strokeRect(x-w/2,y+h*(1-s),w,h*s-4);
  c.lineWidth=1.5;c.strokeStyle=O(.3);for(let q=1;q<6;q++){c.beginPath();c.moveTo(x-w/2+q*w/6,y+h*(1-s)+6);c.lineTo(x-w/2+q*w/6,y+h-8);c.stroke()}}
 const cap=eo(pr(t,3.2,3.55));if(cap>0){const y=base-8*h-26;c.strokeStyle=O(.9);c.lineWidth=4;c.strokeRect(x-w*.8,y-60*(1-cap),w*1.6,24);c.beginPath();c.moveTo(x-w*.6,y+24);c.quadraticCurveTo(x,y+44,x+w*.6,y+24);c.stroke()}
 brillo(x,base-n*h,140+lat*120,.25+.35*lat);
 c.strokeStyle=O(.4);c.lineWidth=2;c.beginPath();c.moveTo(x-200,base+4);c.lineTo(x+200,base+4);c.stroke();
 estalla(x,base-4*h);
 c.restore();
}

const bk2=x=>{const c1=1.9,c3=c1+1;return x<=0?0:1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
// ---------- las perlas ----------
function suelo(t){ // el pantano: ondas de agua; luego la onda dorada del estallido
 c.save();c.globalCompositeOperation='lighter';
 const imp=pr(t,K.implota,K.implota+.4);
 const ag=pr(t,4.0,4.8)*(1-pr(t,7.6,8.6))*(1-imp);
 if(ag>0){for(const o of OND){const v=t-o.t;if(v<0||v>2.4)continue;const r=v*70;const al=ag*(1-v/2.4)*.8;
  c.strokeStyle=`rgba(120,210,220,${al})`;c.lineWidth=2;c.beginPath();for(let a=0;a<=TAU+.01;a+=.2){const[x,y]=proy3(o.x+Math.cos(a)*r,o.z+Math.sin(a)*r,0);a?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}
  const[mx,my]=proy3(0,0,0);const g=c.createRadialGradient(mx,my,10,mx,my,520*ZM);g.addColorStop(0,`rgba(60,140,150,${.18*ag})`);g.addColorStop(1,'rgba(40,90,100,0)');c.fillStyle=g;c.fillRect(0,0,W,H)}
 const ow=pr(t,3.6,4.6);if(ow>0&&ow<1){c.strokeStyle=`rgba(255,220,150,${(1-ow)*.9})`;c.lineWidth=4*(1-ow)+1;c.beginPath();for(let a=0;a<=TAU+.01;a+=.1){const[x,y]=proy3(Math.cos(a)*ow*700,Math.sin(a)*ow*420,0);a?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}
 // huellas de luz por la Vía Sacra (hoy, tú)
 const hu=1-pr(t,22.6,23.0);if(hu>0)for(const h of HUE){const v=t-h.t;if(v<0)continue;const al=hu*Math.max(.35,Math.exp(-v*1.2));const[x,y]=proy3(h.x,h.z,1);c.globalAlpha=al;c.drawImage(SP_PAL,x-11,y-6,22,12)}
 c.restore();
}
function brilloG(g,t){let b=1;
 const e=pr(t,12,12.6)*(1-pr(t,15.4,16));if(e>0&&g<5)b+=e*1.5*Math.max(0,Math.sin((t-12)*2.4-g*.9));
 if(g===8){const v=pr(t,19.9,20.5)*(1-pr(t,22.6,23));b+=v*.8}
 return b}
function inscripcion(t){
 const k=pr(t,10.6,11.6)*(1-pr(t,K.implota,K.implota+.4));if(k<=0)return;
 const p0=proy3(INSCR.x0,INSCR.z,INSCR.h+8),p1=proy3(INSCR.x1,INSCR.z,INSCR.h+8),q0=proy3(INSCR.x0,INSCR.z,INSCR.h+24),q1=proy3(INSCR.x1,INSCR.z,INSCR.h+24);
 c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,226,160,.9)';c.globalAlpha=k;c.textAlign='center';c.textBaseline='middle';
 const ang=Math.atan2(p1[1]-p0[1],p1[0]-p0[0]),wd=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),hp=Math.abs(p0[1]-q0[1]);
 for(const[txt,a,b]of[['SENATVS POPVLVSQVE ROMANVS',q0,q1],['INCENDIO CONSVMPTVM RESTITVIT',p0,p1]]){c.save();c.translate((a[0]+b[0])/2,(a[1]+b[1])/2);c.rotate(ang);c.font=`600 ${Math.max(6,hp*.62)}px Georgia,serif`;const w=c.measureText(txt).width;c.scale(Math.min(1,wd*.94/w),1);c.fillText(txt,0,0);c.restore()}
 c.restore();
}
function perlas(t){
 if(t<7.9)return;inscripcion(t);
 const [cx,cy]=CEN();const imp=eio(pr(t,K.implota,K.blanco-.05));
 const L=[];
 for(const s of S){
  const k=pr(t,s.t,s.t+s.d);if(k<=0)continue;
  let[x0,y0,z0]=proy3(s.x0,s.z0,s.h0),[x1,y1,z1]=proy3(s.x1,s.z1,s.h1);
  const e=eo(k);x1=mix(x0,x1,e);y1=mix(y0,y1,e);
  let al=1;
  if(s.rt){const d=pr(t,20.2+s.sal*.9,21.6+s.sal*.9);if(d>0){y0-=d*d*220;y1-=d*d*240;al*=1-d}}
  if(imp>0){const q=cl(imp*1.15-s.sal*.15),f=ei(q);x0=mix(x0,cx,f);y0=mix(y0,cy,f);x1=mix(x1,cx,f);y1=mix(y1,cy,f);al*=1-pr(q,.8,1)}
  if(al<=.01)continue;
  const prof=cl(((z0+z1)/2+1)/2);
  L.push([prof,x0,y0,x1,y1,al*mix(.55,1,prof)*brilloG(s.g,t),s.tipo,k<1]);
 }
 L.sort((a,b)=>a[0]-b[0]);
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
 for(const[pf,x0,y0,x1,y1,al,tp,dib]of L){
  const fino=tp==='fino',su=tp==='suelo';
  c.strokeStyle=`rgba(255,190,100,${Math.min(1,al*(su?.06:.13))})`;c.lineWidth=su?6:fino?5:9;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
  c.strokeStyle=tp==='arco'?`rgba(255,242,205,${Math.min(1,al*.95)})`:su?`rgba(230,170,90,${Math.min(1,al*.35)})`:`rgba(255,214,140,${Math.min(1,al*(fino?.45:.85))})`;c.lineWidth=su?1.2:fino?1:2.2;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
  if(dib){c.globalAlpha=Math.min(1,al);c.drawImage(SP_PAL,x1-14,y1-14,28,28);c.globalAlpha=1} // la punta del pincel de luz
 }
 c.restore();
}
// ---------- la pira de Julio César (16–19,3): fuego de chispas delante del arco ----------
function arena(t){
 const k=pr(t,16,16.7)*(1-pr(t,19,19.7));if(k<=0)return;
 const [x0,y0]=proy3(-20,10,0);
 c.save();c.globalCompositeOperation='lighter';
 const g=c.createRadialGradient(x0,y0-40,5,x0,y0-40,260*ZM);g.addColorStop(0,`rgba(255,150,60,${.45*k})`);g.addColorStop(1,'rgba(255,100,30,0)');c.fillStyle=g;c.fillRect(x0-300,y0-340,600,600);
 for(let i=0;i<120;i++){const f=(i*.618)%1,vida=((t*.9+f*3)%1.4)/1.4,x=x0+Math.sin(i*12.9+t*3)*40*(1-vida)+Math.sin(i)*20,y=y0-vida*300*ZM;c.globalAlpha=k*(1-vida)*.9;const s=(10+18*(1-vida));c.drawImage(i%3?SP_CAL:SP_ORO,x-s,y-s,2*s,2*s)}
 c.restore();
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
 const cam=eio(pr(t,4,19.6)),foto=eio(pr(t,19.6,22.4));ROT=mix(-.35+cam*.75,.32,foto);
 ZM=mix(1.12,1.0,eio(pr(t,4,11)))*mix(1,1.06,eio(pr(t,11,19.6)))*mix(1,1.22,foto);OY=mix(0,-20,cam)+mix(0,120,foto);
 if(t<K.emblema){
  emblemaReal(t,0,0);cielo(t);
  const sg=c.createRadialGradient(CX,CY+30,20,CX,CY+30,A*1.6);sg.addColorStop(0,`rgba(255,170,80,${.16*pr(t,3.6,6)})`);sg.addColorStop(1,'rgba(255,170,80,0)');c.fillStyle=sg;c.fillRect(0,0,W,H);
  suelo(t);intro(t,tr);perlas(t);arena(t);luz(t);
  const v=c.createRadialGradient(W/2,H*.5,H*.25,W/2,H*.5,H*.78);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=v;c.fillRect(0,0,W,H);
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
