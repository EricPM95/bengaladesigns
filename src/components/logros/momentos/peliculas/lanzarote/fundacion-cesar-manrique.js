// ============================================================================
//  JUTRIP · Película del emblema oculto · FUNDACIÓN CÉSAR MANRIQUE
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: fundacion-cesar-manrique.mp3
//
//  Uso:
//    import { crearPelicula } from './fundacion-cesar-manrique.js';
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
 {a:4.4,b:7.4,sup:'1730 – 1736',txt:'Seis años de volcanes<br>cubren la tierra de <i>lava</i>.'},
 {a:8.0,b:11.4,sup:'Gas atrapado',txt:'Dentro de la lava quedan<br><i>cinco burbujas</i> huecas.'},
 {a:12.0,b:15.4,sup:'Nueva York · 1968',txt:'César Manrique vuelve a su isla<br>y baja a <i>las burbujas</i>.'},
 {a:16.0,b:19.3,sup:'Su casa',txt:'Las une con túneles y las llena<br>de <i>blanco, agua y plantas</i>.'},
 {a:19.9,b:22.5,sup:'Hoy',txt:'Es su <i>Fundación</i>:<br>una casa dentro del volcán.'}];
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
export const EMBLEMA = 'fundacion_manrique';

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
// ---------- Fundación César Manrique: la tierra cortada de lado; la lava llega, atrapa gas y deja cinco burbujas; Manrique baja a ellas y las convierte en su casa ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false;
const BUR=[[540,1200,170],[240,1090,112],[840,1070,118],[320,1500,128],[770,1520,136]];
const CENTRO=[540,1200];
const CEN=()=>finLuz?CENTRO:[CX,960];
function hs(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return mix(mix(hs(xi,yi),hs(xi+1,yi),u),mix(hs(xi,yi+1),hs(xi+1,yi+1),u),v)}
function fbm(x,y){return .55*vn(x,y)+.28*vn(x*2.1,y*2.1)+.17*vn(x*4.3,y*4.3)}
function lienzo(){const k=document.createElement('canvas');k.width=1080;k.height=1920;return k}
const SUP=x=>830+14*Math.sin(x*.013+1)+16*(fbm(x*.02,4)-.5)+10*(fbm(x*.09,5)-.5);   // el suelo de lava, rugoso
const VIEJO=1010,FONDO_LAVA=1760;
// tres capas pintadas una vez: la tierra de antes, la roca de lava fría y la lava al rojo
const TIERRA=lienzo(),ROCA=lienzo(),ROJA=lienzo();
(function(){const a=TIERRA.getContext('2d'),A=a.createImageData(1080,1920),b=ROCA.getContext('2d'),B=b.createImageData(1080,1920),r=ROJA.getContext('2d'),R=r.createImageData(1080,1920);
 for(let y=760;y<1920;y++)for(let x=0;x<1080;x++){const i=(y*1080+x)*4;
  const n=fbm(x*.015,y*.04),d=fbm(x*.12,y*.12);
  let k=.7+.45*d;const capa=Math.sin(y*.05+n*6)*.08;A.data[i]=(150+capa*200)*k;A.data[i+1]=(108+capa*150)*k;A.data[i+2]=(72+capa*100)*k;A.data[i+3]=255;
  // la roca: casi negra, con capas, brillos y poros
  const rid=Math.pow(1-Math.abs(2*fbm(x*.02+3,y*.035)-1),3);let m=.55+.9*rid+.45*fbm(x*.2,y*.2);if(hs(Math.floor(x/4),Math.floor(y/4))>.985)m*=.4;
  const ox=cl((fbm(x*.008+9,y*.01)-.55)*3);B.data[i]=mix(40,72,ox)*m;B.data[i+1]=mix(38,46,ox)*m;B.data[i+2]=mix(38,40,ox)*m;B.data[i+3]=255;
  // al rojo: costra oscura y grietas encendidas
  const gr=Math.pow(1-Math.abs(2*fbm(x*.018,y*.018)-1),14),h=cl(gr*1.7+.12*fbm(x*.15,y*.15));
  R.data[i]=mix(70,255,h);R.data[i+1]=mix(24,mix(90,225,h*h),h);R.data[i+2]=mix(10,mix(20,120,h*h*h),h);R.data[i+3]=255}
 a.putImageData(A,0,0);b.putImageData(B,0,0);r.putImageData(R,0,0)})();
const TUNEL=[[0,1],[0,2],[0,3],[0,4]];
function brillo(x,y,r,col,a){if(a<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col[0]},${col[1]},${col[2]},${a})`);g.addColorStop(1,`rgba(${col[0]},${col[1]},${col[2]},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function cielo(t){c.fillStyle='#050302';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
function suelo(t){}
function palmera(x,y,h,t){c.save();c.strokeStyle='#5a4630';c.lineWidth=9;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+12,y-h*.5,x+6,y-h);c.stroke();c.translate(x+6,y-h);
 for(let k=0;k<9;k++){const a=-Math.PI/2+(k-4)*.42+Math.sin(t*1.1+k)*.04;c.save();c.rotate(a+Math.PI/2);const g=c.createLinearGradient(0,0,0,-80);g.addColorStop(0,'#2f5a22');g.addColorStop(1,'#78a44a');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(22,-40,6,-86);c.quadraticCurveTo(-6,-40,0,0);c.fill();c.restore()}c.restore()}
// la higuera que sube desde una burbuja y saca la copa por el agujero
function higuera(x,y0,y1,a,t){c.save();c.globalAlpha*=a;c.strokeStyle='#6a5640';c.lineCap='round';c.lineWidth=16;c.beginPath();c.moveTo(x,y0);c.quadraticCurveTo(x-14,(y0+y1)/2,x+4,y1);c.stroke();c.lineWidth=7;c.beginPath();c.moveTo(x+4,y1+20);c.lineTo(x-40,y1-30);c.moveTo(x+4,y1+10);c.lineTo(x+46,y1-36);c.stroke();
 for(let k=0;k<26;k++){const q=hs(k,71)*TAU,d=hs(k,72)*70,px=x+Math.cos(q)*d*1.2,py=y1-40+Math.sin(q)*d*.6;const g=c.createRadialGradient(px-6,py-6,2,px,py,34);g.addColorStop(0,'#8cb85a');g.addColorStop(1,'rgba(44,80,30,0)');c.fillStyle=g;c.fillRect(px-34,py-34,68,68)}c.restore()}
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const ap=pr(t,3.6,4.4),man=pr(t,12.0,12.6),casa=pr(t,15.6,16.2),hoy=pr(t,19.8,21.0);
 c.save();c.globalAlpha=ap;
 const zz=mix(1,1.05,eio(pr(t,7.8,15)))*(1+.12*eio(pr(t,19.4,22.3)));c.translate(CENTRO[0],CENTRO[1]);c.scale(zz,zz);c.translate(-CENTRO[0],-CENTRO[1]);
 // el cielo: rojo de volcán, azul de día y dorado al final
 const er=pr(t,3.6,4.4)*(1-pr(t,8.5,11)),dor=pr(t,19.4,21.5);
 const g=c.createLinearGradient(0,0,0,900);g.addColorStop(0,`rgb(${mix(mix(40,30,er),70,dor)|0},${mix(mix(90,14,er),60,dor)|0},${mix(mix(170,20,er),90,dor)|0})`);g.addColorStop(1,`rgb(${mix(mix(170,200,er),250,dor)|0},${mix(mix(205,70,er),170,dor)|0},${mix(mix(235,30,er),110,dor)|0})`);c.fillStyle=g;c.fillRect(-200,-200,1480,1150);
 if(er>0){c.save();c.globalCompositeOperation='lighter';brillo(-100,800,900,[255,80,20],.4*er);c.restore()}
 // la tierra de antes
 c.save();c.beginPath();c.moveTo(-200,VIEJO);for(let x=-200;x<=1280;x+=20)c.lineTo(x,VIEJO+8*Math.sin(x*.01));c.lineTo(1280,2200);c.lineTo(-200,2200);c.closePath();c.clip();c.drawImage(TIERRA,0,0);c.fillStyle='#2a1e16';c.fillRect(-200,1960,1480,300);c.restore();
 // 1730: la lava llega por la izquierda y lo cubre todo
 const xf=mix(-260,1400,eio(pr(t,3.8,6.8)));
 const borde=y=>xf-170*((y-1290)/520)**2;
 const calor=x=>Math.exp(-Math.max(0,xf-x)/900)*(1-pr(t,9.6,11.4));
 if(xf>-260){c.save();c.beginPath();c.moveTo(-200,SUP(-200));for(let x=-200;x<=Math.min(1280,borde(830));x+=10)c.lineTo(x,SUP(x));for(let y=830;y<=FONDO_LAVA;y+=20)c.lineTo(Math.min(1280,borde(y)),y);c.lineTo(-200,FONDO_LAVA);c.closePath();c.clip();
  c.drawImage(ROCA,0,0);
  for(let x=0;x<1080;x+=30){const h=calor(x);if(h<.02)continue;c.globalAlpha=ap*h;c.drawImage(ROJA,x,760,30,1160,x,760,30,1160)}c.globalAlpha=ap;c.restore();
  if(t<11.4){c.save();c.globalCompositeOperation='lighter';for(let y=840;y<FONDO_LAVA;y+=80)brillo(borde(y),y,120,[255,110,30],.4*(1-pr(t,6.8,8)));for(let x=0;x<Math.min(1080,xf);x+=60)brillo(x,SUP(x),60,[255,120,40],.25*calor(x));c.restore()}}
 // el gas atrapado hincha cinco burbujas dentro de la lava; al enfriarse quedan huecas
 BUR.forEach(([x,y,r],k)=>{const cr=eo(pr(t,7.9+k*.35,9.2+k*.35));if(cr<=0)return;const rr=r*cr,h=calor(x);
  c.save();c.beginPath();c.arc(x,y,rr,0,TAU);c.clip();
  // el hueco: oscuro, con la pared de roca que se ve dentro
  const gi=c.createRadialGradient(x,y-rr*.3,rr*.1,x,y,rr);gi.addColorStop(0,'#1c1714');gi.addColorStop(.8,'#0e0b0a');gi.addColorStop(1,'#050404');c.fillStyle=gi;c.fillRect(x-rr,y-rr,2*rr,2*rr);
  if(h>0){c.globalCompositeOperation='lighter';brillo(x,y,rr,[255,90,30],.35*h);c.globalCompositeOperation='source-over'}
  c.restore();
  c.save();c.strokeStyle=`rgba(${mix(120,255,h)|0},${mix(100,150,h)|0},${mix(90,60,h)|0},${.5+.4*h})`;c.lineWidth=3;c.beginPath();c.arc(x,y,rr,0,TAU);c.stroke();c.restore()});
 // las burbujas se marcan una a una cuando ya están frías
 if(t>10.2&&t<12.6){BUR.forEach(([x,y,r],k)=>{const p=Math.exp(-((t-(10.4+k*.3))**2)*18);if(p<.01)return;c.save();c.globalCompositeOperation='lighter';brillo(x,y,r*1.2,[150,200,255],.35*p);c.strokeStyle=`rgba(200,230,255,${.8*p})`;c.lineWidth=4;c.beginPath();c.arc(x,y,r+4,0,TAU);c.stroke();c.restore()})}
 // 1968: Manrique abre un agujero en el techo y la luz del día entra en la burbuja grande
 const ag=eio(pr(t,12.1,12.9)),[bx,by,br]=BUR[0];
 if(man>0){
  // el pozo de luz desde la superficie
  const top=SUP(bx);c.save();c.beginPath();c.moveTo(bx-46*ag,top);c.lineTo(bx+46*ag,top);c.lineTo(bx+40*ag,by-br+12);c.lineTo(bx-40*ag,by-br+12);c.closePath();const gp=c.createLinearGradient(0,top,0,by-br);gp.addColorStop(0,'#cfe2f2');gp.addColorStop(1,'#7a8a98');c.fillStyle=gp;c.fill();c.restore();
  // piedras que caen al abrirlo
  for(let k=0;k<8;k++){const q=pr(t,12.1+k*.05,12.9+k*.05);if(q<=0||q>=1)continue;c.fillStyle='#2a2420';c.fillRect(bx-36+k*10,mix(top+10,by+br*.6,q*q),10,8)}
  // el haz y la burbuja que se ilumina por dentro
  const hz=pr(t,12.8,13.8)*(1-casa*.6);if(hz>0){c.save();c.beginPath();c.arc(bx,by,br,0,TAU);c.rect(bx-40,top,80,by-br-top+14);c.clip();c.globalCompositeOperation='lighter';
   const gh=c.createLinearGradient(0,top,0,by+br);gh.addColorStop(0,`rgba(255,250,230,${.7*hz})`);gh.addColorStop(1,`rgba(255,230,180,${.15*hz})`);c.fillStyle=gh;c.beginPath();c.moveTo(bx-40,top);c.lineTo(bx+40,top);c.lineTo(bx+110,by+br);c.lineTo(bx-110,by+br);c.closePath();c.fill();
   brillo(bx,by+br*.6,br*1.1,[255,220,170],.55*hz);c.restore()}}
 // los túneles que unen las burbujas, abiertos desde la grande
 if(t>13.6){c.save();c.lineCap='round';TUNEL.forEach(([a,b],k)=>{const q=eio(pr(t,13.7+k*.35,14.6+k*.35));if(q<=0)return;const A=BUR[a],B=BUR[b];const dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;const sx=A[0]+ux*(A[2]-6),sy=A[1]+uy*(A[2]-6)+20,tx=B[0]-ux*(B[2]-6),ty=B[1]-uy*(B[2]-6)+20;const ex=mix(sx,tx,q),ey=mix(sy,ty,q);
  c.strokeStyle='#0c0a09';c.lineWidth=40;c.beginPath();c.moveTo(sx,sy);c.lineTo(ex,ey);c.stroke();
  c.strokeStyle=`rgba(${mix(255,240,casa)|0},${mix(220,236,casa)|0},${mix(170,226,casa)|0},${mix(.35,.95,casa)})`;c.lineWidth=mix(6,12,casa);c.beginPath();c.moveTo(sx,sy+14);c.lineTo(ex,ey+14);c.stroke()});c.restore();
  // la luz corre por los túneles y enciende las demás
  BUR.forEach(([x,y,r],k)=>{if(!k)return;const q=pr(t,14.4+(k-1)*.35,15.2+(k-1)*.35)*(1-casa*.6);if(q<=0)return;c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();c.globalCompositeOperation='lighter';brillo(x,y+r*.4,r*1.2,[255,210,150],.4*q);c.restore()})}
 // su casa: suelos blancos, bancos blancos, agua, plantas y una higuera; la casa blanca crece arriba
 if(casa>0){BUR.forEach(([x,y,r],k)=>{const a=eio(pr(t,15.7+k*.4,16.5+k*.4));if(a<=0)return;
  c.save();c.beginPath();c.arc(x,y,r-1,0,TAU);c.clip();c.globalAlpha*=a;
  // la luz cálida de dentro sobre la pared de lava
  c.globalCompositeOperation='lighter';brillo(x,y+r*.2,r*1.1,[255,200,140],.35);c.globalCompositeOperation='source-over';
  const fy=y+r*.45;
  if(k===4){// la piscina
   const w=c.createLinearGradient(0,fy-30,0,y+r);w.addColorStop(0,'#7fe2e4');w.addColorStop(1,'#1d8fa4');c.fillStyle=w;c.fillRect(x-r,fy-24,2*r,r);c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=2;for(let j=0;j<5;j++){c.beginPath();for(let xx=x-r;xx<=x+r;xx+=8)c.lineTo(xx,fy-20+j*12+3*Math.sin(xx*.06+t*2.5+j));c.stroke()}
   c.fillStyle='#f4f0e8';c.fillRect(x-r,fy-30,2*r,8)}
  else{// suelo blanco y un banco blanco curvo pegado a la pared
   c.fillStyle='#f2ede4';c.fillRect(x-r,fy,2*r,r);c.fillStyle='rgba(0,0,0,.12)';c.fillRect(x-r,fy,2*r,5);
   c.fillStyle='#fbf8f2';c.beginPath();c.moveTo(x-r*.85,fy);c.quadraticCurveTo(x-r*.9,fy-r*.35,x-r*.6,fy-r*.32);c.lineTo(x-r*.55,fy);c.fill();c.beginPath();c.moveTo(x+r*.85,fy);c.quadraticCurveTo(x+r*.9,fy-r*.35,x+r*.6,fy-r*.32);c.lineTo(x+r*.55,fy);c.fill();
   if(k===3){c.fillStyle='#c8322a';c.beginPath();c.ellipse(x-r*.68,fy-r*.3,r*.16,r*.07,-.3,0,TAU);c.fill();c.beginPath();c.ellipse(x+r*.68,fy-r*.3,r*.16,r*.07,.3,0,TAU);c.fill();c.fillRect(x-r*.3,fy-10,r*.6,10)}
   if(k===2){for(let j=0;j<7;j++){const px=x-r*.5+j*r*.17,h=30+hs(j,81)*50;c.fillStyle='#4e7a3a';c.beginPath();c.moveTo(px-8,fy);c.quadraticCurveTo(px-10,fy-h,px,fy-h-8);c.quadraticCurveTo(px+10,fy-h,px+8,fy);c.fill()}}
   if(k===0){c.fillStyle='#e8e2d6';c.beginPath();c.ellipse(x,fy-14,40,10,0,0,TAU);c.fill();c.fillRect(x-6,fy-14,12,14);c.save();c.globalCompositeOperation='lighter';brillo(x,y-r*.45,70,[255,220,160],.6);c.restore();c.strokeStyle='#2a2420';c.lineWidth=2;c.beginPath();c.moveTo(x,y-r);c.lineTo(x,y-r*.55);c.stroke();c.fillStyle='#f4e8c8';c.beginPath();c.arc(x,y-r*.5,9,0,TAU);c.fill()}}
  c.restore()});
  // la higuera sale de la burbuja pequeña de la izquierda por su propio agujero
  const hg=eio(pr(t,16.4,18.2));if(hg>0){const[x,y,r]=BUR[1],top=SUP(x);c.save();c.fillStyle='#8aa0b0';c.fillRect(x-30,top,60,y-r-top+8);c.restore();higuera(x,y+r*.45,mix(y+r*.3,top-60,hg),1,t)}
  // la casa blanca: crece desde el suelo, con su chimenea y la madera de las ventanas
  const cs=eio(pr(t,17.2,18.6));if(cs>0){const base=SUP(540)+4;c.save();c.beginPath();c.rect(-200,-200,1480,base+200);c.clip();
   const blo=[[380,700,150],[700,860,100],[300,380,90]];blo.forEach(([x1,x2,h])=>{const hh=h*cs;c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x1+10,base-hh+10,x2-x1,hh);const gw=c.createLinearGradient(x1,0,x2,0);gw.addColorStop(0,'#fdfcf8');gw.addColorStop(1,'#e2dccf');c.fillStyle=gw;c.fillRect(x1,base-hh,x2-x1,hh)});
   if(cs>.8){c.fillStyle='#3e5a34';[[420,base-110],[500,base-110],[600,base-110],[740,base-70],[800,base-70]].forEach(([x,y])=>c.fillRect(x,y,34,44));c.fillStyle='#5a3e26';c.fillRect(640,base-60,36,60);
    c.fillStyle='#fdfcf8';c.fillRect(660,base-190,30,44);c.beginPath();c.moveTo(652,base-190);c.lineTo(698,base-190);c.lineTo(675,base-214);c.fill()}
   c.restore();palmera(940,SUP(940),130*cs,t);
   // el juguete del viento de Manrique
   if(cs>.6){const wx=1000,wy=SUP(1000);c.strokeStyle='#2a2a2a';c.lineWidth=4;c.beginPath();c.moveTo(wx,wy);c.lineTo(wx,wy-120);c.stroke();c.save();c.translate(wx,wy-120);c.rotate(t*1.8);['#d23a2a','#e8b43a','#2a5aa8','#f2f2f2'].forEach(cc=>{c.rotate(TAU/4);c.fillStyle=cc;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(22,-16,44,-4);c.lineTo(0,5);c.fill()});c.restore()}}}
 // hoy: todo se dora y la luz nace en la burbuja grande
 if(hoy>0){c.save();c.globalCompositeOperation='lighter';brillo(CENTRO[0],CENTRO[1],60+320*pr(t,20.6,22.3),[255,236,190],pr(t,20.6,22.3));c.restore()}
 c.restore();
 // un poco de sombra arriba para leer las frases
 c.save();const gt=c.createLinearGradient(0,0,0,560);gt.addColorStop(0,`rgba(0,0,0,${.45*ap})`);gt.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gt;c.fillRect(0,0,W,560);c.restore();
 finLuz=t>=K.nace-.2;
}
// ---------- intro propia: burbujas de lava que estallan en la oscuridad, una por latido ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
const CHISPAS=Array.from({length:60},()=>({a:rnd()*TAU,v:200+rnd()*700}));
const POS=[[540,1200],[380,1020],[720,1040],[400,1400],[700,1390],[540,900],[300,1200],[780,1210]];
function intro(t,tr){
 if(t>=4.4)return;
 const f=1-pr(t,3.6,4.4);
 c.save();c.globalCompositeOperation='lighter';
 LATS.forEach((b,i)=>{const k=pr(tr,b-.02,b+.5);if(k<=0)return;const[x,y]=POS[i],r=20+90*eo(k),a=(1-k)*f;
  c.strokeStyle=`rgba(255,${150+60*(1-k)|0},70,${a})`;c.lineWidth=4*(1-k)+1;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
  brillo(x,y,r*.9,[255,120,40],.6*a);brillo(x,y,40,[255,220,150],Math.exp(-((tr-b)**2)*60)*f);brillo(x,y,26,[200,60,20],.35*k*f)});
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const RR=60+bum*900;const g2=c.createRadialGradient(540,1200,0,540,1200,RR);g2.addColorStop(0,`rgba(255,240,210,${bum})`);g2.addColorStop(.3,`rgba(255,140,60,${.6*bum})`);g2.addColorStop(1,'rgba(200,70,20,0)');c.fillStyle=g2;c.fillRect(540-RR,1200-RR,2*RR,2*RR);
  for(const s of CHISPAS){const q=pr(t,3.6,4.4);c.globalAlpha=(1-q);c.drawImage(SP_CAL,540+Math.cos(s.a)*s.v*q-6,1200+Math.sin(s.a)*s.v*q-6,12,12)}}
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
