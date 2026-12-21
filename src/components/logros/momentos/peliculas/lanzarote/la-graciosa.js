// ============================================================================
//  JUTRIP · Película del emblema oculto · LA GRACIOSA
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: la-graciosa.mp3
//
//  Uso:
//    import { crearPelicula } from './la-graciosa.js';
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
 {a:4.4,b:7.4,sup:'Las Islas Canarias',txt:'Siempre se contaron<br><i>siete islas</i>.'},
 {a:8.0,b:11.4,sup:'Al norte de Lanzarote',txt:'Hay una isla pequeñita<br>que <i>nadie contaba</i>.'},
 {a:12.0,b:15.4,sup:'Caleta del Sebo',txt:'Calles de arena, sin asfalto,<br>y <i>poco más de 700</i> vecinos.'},
 {a:16.0,b:19.3,sup:'2018',txt:'La reforma del Estatuto la reconoce:<br>es <i>la octava isla</i>.'},
 {a:19.9,b:22.5,sup:'Archipiélago Chinijo',txt:'Sus aguas son <i>la mayor<br>reserva marina de Europa</i>.'}];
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
export const EMBLEMA = 'la_graciosa';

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
// ---------- La Graciosa: el mapa de Canarias con sus siete islas, la pequeñita del norte, Caleta del Sebo con calles de arena, 2018 la octava isla, y la reserva marina ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false;
const MC=[540,1150];                      // dónde queda La Graciosa en pantalla al acercarnos
const CEN=()=>finLuz?MC:[CX,960];
function hs(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return mix(mix(hs(xi,yi),hs(xi+1,yi),u),mix(hs(xi,yi+1),hs(xi+1,yi+1),u),v)}
function fbm(x,y){return .55*vn(x,y)+.28*vn(x*2.1,y*2.1)+.17*vn(x*4.3,y*4.3)}
// el mapa: longitud y latitud a píxeles
const P=(lon,lat)=>[40+(lon+18.2)*204,1150-(lat-28.45)*232];
// islas: centro, medio ancho y medio alto (en grados), giro, nombre
const ISLAS=[
 ['El Hierro',-18.0,27.74,.14,.1,.3],['La Palma',-17.86,28.66,.13,.28,.1],['La Gomera',-17.22,28.11,.13,.1,0],['Tenerife',-16.6,28.28,.4,.2,.45],
 ['Gran Canaria',-15.6,27.96,.24,.2,0],['Fuerteventura',-14.12,28.42,.42,.1,.62],['Lanzarote',-13.65,29.02,.28,.09,.72],['La Graciosa',-13.5,29.25,.045,.025,.5]];
const GRAC=P(-13.5,29.25);
function forma(i){const[n,lon,lat,w,h,rot]=ISLAS[i],[cx,cy]=P(lon,lat),pts=[];for(let k=0;k<60;k++){const a=k/60*TAU,r=1+.22*(fbm(Math.cos(a)*1.5+i*3,Math.sin(a)*1.5)-.5)*2;const x=Math.cos(a)*w*204*r,y=Math.sin(a)*h*232*r;pts.push([cx+x*Math.cos(rot)-y*Math.sin(rot),cy-(x*Math.sin(rot)+y*Math.cos(rot))])}return pts}
const FORMAS=ISLAS.map((_,i)=>forma(i));
// Caleta del Sebo vista desde arriba
const CASAS=[];for(let f=0;f<6;f++)for(let k=0;k<7;k++){if(hs(f,k)<.18)continue;CASAS.push({x:150+k*120+(f%2)*40+(hs(k,f+9)-.5)*20,y:560+f*150+(hs(f,k+3)-.5)*20,w:70+hs(f,k+1)*40,h:60+hs(f,k+2)*30,p:['#2f6aa0','#3a7a4a','#a0502e'][Math.floor(hs(f,k+4)*3)]})}
const BARCAS=Array.from({length:7},(_,i)=>({x:160+i*120+(hs(i,1)-.5)*40,y:1560+(hs(i,2)-.5)*60,c:['#e9edf0','#2a6fb0','#e9edf0','#c8402a','#e9edf0','#2a8a6a','#e9edf0'][i]}));
const PECES=Array.from({length:60},()=>({a:rnd()*TAU,r:60+rnd()*360,v:(rnd()>.5?1:-1)*(.2+rnd()*.3),o:rnd()}));
function brillo(x,y,r,col,a){if(a<=0||r<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col[0]},${col[1]},${col[2]},${a})`);g.addColorStop(1,`rgba(${col[0]},${col[1]},${col[2]},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function cielo(t){c.fillStyle='#02060c';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
function suelo(t){}
function isla(i,a,z,res){if(a<=0)return;const pts=FORMAS[i];c.save();c.globalAlpha*=a;
 c.beginPath();pts.forEach(([x,y],k)=>k?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 c.shadowColor='rgba(120,220,230,.6)';c.shadowBlur=18/z;c.strokeStyle='rgba(140,230,230,.7)';c.lineWidth=6/z;c.stroke();c.shadowBlur=0;
 const[n,lon,lat]=ISLAS[i],[cx,cy]=P(lon,lat);const g=c.createRadialGradient(cx-10,cy-10,2,cx,cy,120);g.addColorStop(0,'#d8b47a');g.addColorStop(1,'#9a6e44');c.fillStyle=g;c.fill();
 if(res){c.strokeStyle=`rgba(255,215,120,${res})`;c.lineWidth=3/z;c.stroke()}
 c.restore()}
function nombre(i,a,z,dy=0,col='#fff3dc',sz=26){if(a<=0)return;const[n,lon,lat,w,h]=ISLAS[i],[cx,cy]=P(lon,lat);c.save();c.globalAlpha*=a;c.font=`600 ${sz/z}px 'Geist Mono',monospace`;c.textAlign='center';c.fillStyle=col;c.shadowColor='rgba(0,0,0,.8)';c.shadowBlur=8/z;c.fillText(n,cx,cy+(h*232+30+dy)/1*(1)/1+(dy?0:0));c.restore()}
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const ap=pr(t,3.6,4.4);
 // la cámara: todo el mapa → La Graciosa → (pueblo) → mapa del norte → La Graciosa muy cerca
 const z1=eio(pr(t,8.0,10.6)),z2=eio(pr(t,15.6,16.6)),z3=eio(pr(t,19.6,21.6));
 let Z=mix(1,5.5,z1);Z=mix(Z,2.6,z2);Z=mix(Z,9,z3);
 const tg=[mix(540,GRAC[0],Math.max(z1,0)),mix(1150,GRAC[1],z1)];const pv=[mix(540,MC[0],z1),mix(1150,MC[1],z1)];
 const pueblo=pr(t,11.6,12.4)*(1-pr(t,15.4,16.0));
 c.save();c.globalAlpha=ap;
 // el mar
 const gm=c.createRadialGradient(540,1150,100,540,1150,1300);gm.addColorStop(0,'#0f4a7a');gm.addColorStop(1,'#04182e');c.fillStyle=gm;c.fillRect(0,0,1080,1920);
 c.save();c.translate(pv[0],pv[1]);c.scale(Z,Z);c.translate(-tg[0],-tg[1]);
 // olitas del mar y una rejilla de mapa
 c.strokeStyle=`rgba(255,255,255,${.06})`;c.lineWidth=1/Z;for(let x=-400;x<1500;x+=80){c.beginPath();c.moveTo(x,0);c.lineTo(x,2400);c.stroke()}for(let y=0;y<2400;y+=80){c.beginPath();c.moveTo(-400,y);c.lineTo(1500,y);c.stroke()}
 // las siete islas, una a una; La Graciosa espera
 for(let i=0;i<7;i++){const a=eo(pr(t,3.9+i*.5,4.5+i*.5));isla(i,a,Z,0);nombre(i,a*(1-z1*.8)*(1-z3),Z)}
 // la reserva marina: aguas turquesa alrededor de las islas del norte
 const res=pr(t,19.6,20.6);if(res>0){c.save();c.globalAlpha*=res;const[gx,gy]=GRAC;const gr=c.createRadialGradient(gx,gy,4,gx,gy,70);gr.addColorStop(0,'rgba(60,220,210,.55)');gr.addColorStop(1,'rgba(60,220,210,0)');c.fillStyle=gr;c.beginPath();c.arc(gx,gy,70,0,TAU);c.fill();
  c.setLineDash([6/Z,6/Z]);c.strokeStyle='rgba(180,255,250,.85)';c.lineWidth=2/Z;c.beginPath();c.ellipse(gx+4,gy-8,52,40,.4,0,TAU);c.stroke();c.setLineDash([]);
  // peces que nadan en la reserva
  for(const p of PECES){const a=p.a+t*p.v,x=gx+Math.cos(a)*p.r/10,y=gy-8+Math.sin(a)*p.r/14;c.save();c.translate(x,y);c.rotate(a+(p.v>0?Math.PI/2:-Math.PI/2));c.fillStyle='rgba(230,250,255,.85)';c.beginPath();c.ellipse(0,0,1.4,.6,0,0,TAU);c.fill();c.beginPath();c.moveTo(-1.2,0);c.lineTo(-2,.6);c.lineTo(-2,-.6);c.fill();c.restore()}
  c.restore()}
 // La Graciosa: aparece pequeñita, luego con su anillo de oro
 const ga=pr(t,8.4,9.4),oro=pr(t,16.4,17.2);isla(7,ga,Z,oro);
 // Alegranza y Montaña Clara, más al norte
 if(ga>0){c.save();c.globalAlpha*=ga*.8;c.fillStyle='#9a7a56';for(const[lon,lat,r]of[[-13.5,29.4,.03],[-13.54,29.33,.012]]){const[x,y]=P(lon,lat);c.beginPath();c.ellipse(x,y,r*204,r*150,0,0,TAU);c.fill()}c.restore()}
 const[gx,gy]=GRAC;
 // la etiqueta: primero «islote», luego «la octava isla»
 const e1=pr(t,9.6,10.2)*(1-pr(t,11.4,11.8));if(e1>0){c.save();c.globalAlpha*=e1;c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=1.5/Z;c.beginPath();c.moveTo(gx-6,gy-6);c.lineTo(gx-30,gy-30);c.stroke();c.font=`italic 400 ${50/Z}px 'Instrument Serif',serif`;c.fillStyle='#fff';c.textAlign='right';c.fillText('¿un islote?',gx-34,gy-32);c.restore()}
 if(oro>0){c.save();c.globalCompositeOperation='lighter';brillo(gx,gy,50*oro+Math.sin(t*3)*3,[255,210,120],.6*oro*(1-z3*.6));c.restore();
  // el número: 7 → 8
  const n8=pr(t,16.8,17.4)*(1-pr(t,19.4,19.9));if(n8>0){c.save();c.globalAlpha*=n8;c.font=`600 ${28/Z}px 'Geist Mono',monospace`;c.textAlign='center';c.fillStyle='#F3D88F';c.fillText('La Graciosa',gx,gy+26/Z*1.6);c.restore()}}
 c.restore();
 // el contador de islas, abajo
 const cnt=pr(t,4.0,4.6)*(1-pr(t,7.8,8.4))+pr(t,16.6,17.2)*(1-pr(t,19.4,19.9));if(cnt>0){const n=t<12?Math.min(7,Math.floor((t-3.9)/.5)+1):(t>17.0?8:7);c.save();c.globalAlpha*=cnt;c.textAlign='center';
  const pop=t>17.0&&t<17.6?1+.4*Math.sin((t-17.0)/.6*Math.PI):1;c.font=`400 ${180*pop}px 'Instrument Serif',serif`;c.fillStyle=n===8?'#F3D88F':'#fff3dc';c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=20;c.fillText(String(n),540,1720);c.font="600 30px 'Geist Mono',monospace";c.fillStyle='rgba(255,243,220,.85)';c.fillText(n===8?'ISLAS':'ISLAS',540,1780);c.restore()}
 // el pueblo: Caleta del Sebo desde el cielo, calles de arena y casas blancas
 if(pueblo>0){c.save();c.globalAlpha*=pueblo;const zp=mix(1.15,1,eio(pr(t,11.6,15.4)));c.translate(540,1000);c.scale(zp,zp);c.translate(-540,-1000);
  // arena
  const ga2=c.createLinearGradient(0,300,0,1500);ga2.addColorStop(0,'#e6cf9e');ga2.addColorStop(1,'#d9bd86');c.fillStyle=ga2;c.fillRect(-100,-100,1280,1600);
  for(let k=0;k<900;k++){c.fillStyle=`rgba(${hs(k,1)>.5?255:150},${hs(k,1)>.5?240:120},${hs(k,1)>.5?210:80},.25)`;c.fillRect(hs(k,2)*1100-10,hs(k,3)*1500,3,2)}
  // huellas de pasos en las calles de arena
  c.fillStyle='rgba(150,120,80,.35)';for(let k=0;k<40;k++){const x=100+k*22,y=1385+Math.sin(k*.6)*20;c.beginPath();c.ellipse(x,y+(k%2)*14,5,8,.3,0,TAU);c.fill()}
  for(const h of CASAS){c.save();c.translate(h.x,h.y);c.rotate((hs(h.x,h.y)-.5)*.12);c.translate(-h.x,-h.y);c.fillStyle='rgba(0,0,0,.18)';c.fillRect(h.x-h.w/2+10,h.y-h.h/2+12,h.w,h.h);const gh=c.createLinearGradient(h.x-h.w/2,0,h.x+h.w/2,0);gh.addColorStop(0,'#ffffff');gh.addColorStop(1,'#e8e6e0');c.fillStyle=gh;c.fillRect(h.x-h.w/2,h.y-h.h/2,h.w,h.h);c.strokeStyle='rgba(0,0,0,.08)';c.lineWidth=2;c.strokeRect(h.x-h.w/2+5,h.y-h.h/2+5,h.w-10,h.h-10);c.fillStyle=h.p;c.fillRect(h.x-8,h.y+h.h/2-4,16,6);c.restore()}
  // el puerto: agua turquesa, muelle y barcas
  const gw=c.createLinearGradient(0,1480,0,1920);gw.addColorStop(0,'#5fd0c8');gw.addColorStop(1,'#1f7fa0');c.fillStyle=gw;c.beginPath();c.moveTo(-100,1490);for(let x=-100;x<=1180;x+=20)c.lineTo(x,1490+8*Math.sin(x*.02+t));c.lineTo(1180,2000);c.lineTo(-100,2000);c.fill();
  c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=3;c.beginPath();for(let x=-100;x<=1180;x+=20)c.lineTo(x,1492+8*Math.sin(x*.02+t));c.stroke();
  c.fillStyle='#bfb8a8';c.fillRect(860,1440,60,360);
  for(const b of BARCAS){const y=b.y+3*Math.sin(t*1.5+b.x);c.save();c.translate(b.x,y);c.rotate(Math.sin(t+b.x)*.05);c.fillStyle='rgba(0,0,0,.2)';c.beginPath();c.ellipse(6,8,22,48,0,0,TAU);c.fill();c.fillStyle=b.c;c.beginPath();c.moveTo(0,-50);c.quadraticCurveTo(22,-10,18,40);c.lineTo(-18,40);c.quadraticCurveTo(-22,-10,0,-50);c.fill();c.fillStyle='#8a5a34';c.fillRect(-12,-6,24,30);c.restore()}
  // el ferry que llega
  const fx=mix(1300,980,eio(pr(t,12.4,15.0)));c.save();c.translate(fx,1700);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(-90,-28,200,70);c.fillStyle='#f4f4f4';c.beginPath();c.moveTo(-100,-30);c.lineTo(80,-30);c.quadraticCurveTo(120,0,80,30);c.lineTo(-100,30);c.fill();c.fillStyle='#2a6fb0';c.fillRect(-60,-18,90,36);c.restore();
  
  c.restore()}
 // al final: la luz nace en La Graciosa
 const fin=pr(t,20.6,22.3);if(fin>0){c.save();c.globalCompositeOperation='lighter';brillo(MC[0],MC[1],60+320*fin,[230,255,240],fin);c.restore()}
 c.restore();
 c.save();const gt=c.createLinearGradient(0,0,0,520);gt.addColorStop(0,`rgba(0,0,0,${.45*ap})`);gt.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gt;c.fillRect(0,0,W,520);c.restore();
 finLuz=t>=K.nace-.2;
}
// ---------- intro propia: las islas se encienden en la oscuridad, una por latido; la octava es la última ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
const CHISPAS=Array.from({length:60},()=>({a:rnd()*TAU,v:200+rnd()*700}));
function intro(t,tr){
 if(t>=4.4)return;
 const f=1-pr(t,3.6,4.4);
 c.save();c.globalCompositeOperation='lighter';
 ISLAS.forEach(([n,lon,lat],i)=>{const[x,y]=P(lon,lat);const b=LATS[i],k=pr(tr,b-.03,b+.15);c.fillStyle=`rgba(120,200,220,${.12*f})`;c.beginPath();c.arc(x,y,5,0,TAU);c.fill();if(k<=0)return;const lt=Math.exp(-((tr-b)**2)*40);
  brillo(x,y,(i===7?70:40)+60*lt,i===7?[255,210,120]:[140,220,230],(.35+.6*lt)*f*k);c.fillStyle=`rgba(255,255,255,${f*k})`;c.beginPath();c.arc(x,y,4,0,TAU);c.fill()});
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const RR=60+bum*900;const g2=c.createRadialGradient(GRAC[0],GRAC[1],0,GRAC[0],GRAC[1],RR);g2.addColorStop(0,`rgba(255,250,225,${bum})`);g2.addColorStop(.3,`rgba(255,210,120,${.6*bum})`);g2.addColorStop(1,'rgba(200,150,60,0)');c.fillStyle=g2;c.fillRect(GRAC[0]-RR,GRAC[1]-RR,2*RR,2*RR);
  for(const s of CHISPAS){const q=pr(t,3.6,4.4);c.globalAlpha=(1-q);c.drawImage(SP_CAL,GRAC[0]+Math.cos(s.a)*s.v*q-6,GRAC[1]+Math.sin(s.a)*s.v*q-6,12,12)}}
 c.restore();
}

// ---------- el final: nace una luz en el centro y aparece el emblema ----------
function luz(t){
 const k=pr(t,K.nace,K.blanco);if(k<=0||t>=K.emblema+.6)return;
 const [cx,cy]=CEN();const e=ei(k);
 c.save();c.globalCompositeOperation='lighter';
 const R=40+e*1500+Math.sin(t*40)*6*k;
 const g=c.createRadialGradient(cx,cy,0,cx,cy,R);g.addColorStop(0,`rgba(255,250,230,${.5+.5*k})`);g.addColorStop(.15,`rgba(255,215,140,${.25+.6*e})`);g.addColorStop(1,'rgba(255,160,60,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
 // columna de luz que sube desde la sima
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
