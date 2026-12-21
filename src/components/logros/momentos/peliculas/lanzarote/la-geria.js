// ============================================================================
//  JUTRIP · Película del emblema oculto · LA GERIA
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: la-geria.mp3
//
//  Uso:
//    import { crearPelicula } from './la-geria.js';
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
 {a:4.4,b:7.4,sup:'Antes de 1730',txt:'Aquí había <i>campos de cereal</i>,<br>dorados con el viento.'},
 {a:8.0,b:11.4,sup:'Lluvia de ceniza',txt:'El volcán los entierra<br>bajo <i>2,5 metros de picón</i>.'},
 {a:12.0,b:15.4,sup:'La idea',txt:'Cavan un hoyo hasta <i>la tierra de abajo</i><br>y plantan una vid.'},
 {a:16.0,b:19.3,sup:'El truco',txt:'Un muro frena <i>el viento</i><br>y el picón guarda <i>el rocío</i>.'},
 {a:19.9,b:22.5,sup:'La Geria',txt:'Miles de hoyos así<br>dan la <i>malvasía volcánica</i>.'}];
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
export const EMBLEMA = 'la_geria';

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
// ---------- La Geria: campos de cereal, la lluvia de ceniza los entierra, cavan un hoyo hasta la tierra, el muro frena el viento, el picón guarda el rocío, y miles de hoyos ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false;
const VIEJO=1560,PICON=1100,HX=540;          // suelo de antes, suelo de picón, centro del hoyo
const HOYO=[540,1420];
const CEN=()=>finLuz?HOYO:[CX,960];
function hs(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return mix(mix(hs(xi,yi),hs(xi+1,yi),u),mix(hs(xi,yi+1),hs(xi+1,yi+1),u),v)}
function fbm(x,y){return .55*vn(x,y)+.28*vn(x*2.1,y*2.1)+.17*vn(x*4.3,y*4.3)}
function lienzo(){const k=document.createElement('canvas');k.width=1080;k.height=1920;return k}
// la forma del hoyo: un embudo desde el picón hasta la tierra de abajo
const BORDE=x=>{const d=Math.abs(x-HX);return d<440?PICON+(VIEJO-PICON)*Math.pow(cl(1-(d-80)/360),1.15):PICON};
const TIERRA=lienzo(),PIC=lienzo();
(function(){const a=TIERRA.getContext('2d'),A=a.createImageData(1080,1920),b=PIC.getContext('2d'),B=b.createImageData(1080,1920);
 for(let y=900;y<1920;y++)for(let x=0;x<1080;x++){const i=(y*1080+x)*4,n=fbm(x*.02,y*.03),m=.7+.45*fbm(x*.1,y*.1);
  A.data[i]=(120+40*n)*m;A.data[i+1]=(82+26*n)*m;A.data[i+2]=(52+14*n)*m;A.data[i+3]=255;
  // picón: granitos negros con brillo, algunos rojizos
  const gr=hs(Math.floor(x/3),Math.floor(y/3)),p=.45+.7*gr*gr+.25*fbm(x*.05,y*.05);const ro=hs(Math.floor(x/3)+7,Math.floor(y/3))>.93;
  B.data[i]=(ro?70:34)*p;B.data[i+1]=(ro?36:32)*p;B.data[i+2]=(ro?28:32)*p;B.data[i+3]=255}
 a.putImageData(A,0,0);b.putImageData(B,0,0)})();
const ESPIGAS=Array.from({length:170},()=>({x:rnd()*1080,h:110+rnd()*90,ph:rnd()*TAU}));
const CENIZA=Array.from({length:260},()=>({x:rnd()*1200-60,v:.5+rnd()*.8,o:rnd(),s:2+rnd()*4}));
const PIEDRAS=Array.from({length:14},(_,i)=>{const fila=i<5?0:i<9?1:i<12?2:3,enf=[5,4,3,2][fila],k=i-[0,5,9,12][fila];return{x:790+k*(200/enf)+fila*24+(hs(i,1)-.5)*10,y:PICON-34-fila*56,w:200/enf*1.05,h:60}}).map((p,i)=>({...p,t0:15.7+i*.12}));
const ROCIO=Array.from({length:30},()=>({x:200+rnd()*700,o:rnd()}));
const VIENTO=Array.from({length:14},(_,i)=>({y:860+i*14,o:rnd()}));
function brillo(x,y,r,col,a){if(a<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col[0]},${col[1]},${col[2]},${a})`);g.addColorStop(1,`rgba(${col[0]},${col[1]},${col[2]},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function cielo(t){c.fillStyle='#050403';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
function suelo(t){}
// la vid: tronco retorcido, hojas y racimos
function vid(x,y,cr,t){if(cr<=0)return;c.save();c.strokeStyle='#5a3c22';c.lineCap='round';c.lineWidth=10*cr+2;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-20,y-60*cr,x+24,y-100*cr,x,y-150*cr);c.stroke();
 for(let k=0;k<5;k++){const a=-Math.PI/2+(k-2)*.6,L=(80+30*hs(k,9))*cr;c.lineWidth=4*cr+1;c.beginPath();c.moveTo(x,y-140*cr);c.quadraticCurveTo(x+Math.cos(a)*L*.5,y-140*cr+Math.sin(a)*L*.3,x+Math.cos(a)*L,y-140*cr+Math.sin(a)*L*.6);c.stroke()}
 for(let k=0;k<18;k++){const a=-Math.PI/2+(hs(k,11)-.5)*2.6,d=(40+70*hs(k,12))*cr,px=x+Math.cos(a)*d*1.3,py=y-140*cr+Math.sin(a)*d*.7+Math.sin(t*1.3+k)*2,s=(14+10*hs(k,13))*cr;
  const g=c.createRadialGradient(px-s*.3,py-s*.3,1,px,py,s);g.addColorStop(0,'#9cc85a');g.addColorStop(1,'#3e6a26');c.fillStyle=g;c.beginPath();for(let j=0;j<5;j++){const q=j/5*TAU-Math.PI/2,r=j%2?s*.7:s;c.lineTo(px+Math.cos(q)*r,py+Math.sin(q)*r)}c.closePath();c.fill()}
 if(cr>.85){const u=(cr-.85)/.15;for(const[gx,gy]of[[x-40,y-110],[x+46,y-104]]){for(let j=0;j<12;j++){const px=gx+(j%3-1)*8+(Math.floor(j/3)%2)*4,py=gy+Math.floor(j/3)*9;c.fillStyle=`rgba(${200},${210},${120},${u})`;c.beginPath();c.arc(px,py,5,0,TAU);c.fill()}}}
 c.restore()}
// el paisaje de La Geria: miles de hoyos con su muro, en perspectiva
function paisaje(t,a){if(a<=0)return;c.save();c.globalAlpha*=a;const HZ=820;
 const g=c.createLinearGradient(0,0,0,HZ);g.addColorStop(0,'#3d5e90');g.addColorStop(1,'#f4c890');c.fillStyle=g;c.fillRect(-200,-200,1480,HZ+200);
 c.fillStyle='#6a3a2c';c.beginPath();c.moveTo(-200,HZ);for(let x=-200;x<=1280;x+=20)c.lineTo(x,HZ-30-60*fbm(x*.006,5)-90*Math.exp(-(((x-260)/110)**2))-70*Math.exp(-(((x-820)/90)**2)));c.lineTo(1280,HZ);c.fill();
 const gp=c.createLinearGradient(0,HZ,0,1920);gp.addColorStop(0,'#2c2624');gp.addColorStop(1,'#141212');c.fillStyle=gp;c.fillRect(-200,HZ,1480,1300);
 for(let fila=14;fila>=0;fila--){const q=fila/14,y=mix(1760,HZ+8,Math.pow(q,1.5)),s=mix(1.25,.05,Math.pow(q,.75));const sp=380*s,n=Math.ceil(1500/sp)+2;
  for(let i=-1;i<n;i++){const x=-200+i*sp+(fila%2)*sp/2+(hs(i,fila)-.5)*40*s;const rx=125*s,ry=50*s;
   const gh=c.createRadialGradient(x,y+6*s,1,x,y,rx);gh.addColorStop(0,'#0a0808');gh.addColorStop(.7,'#1c1818');gh.addColorStop(1,'#34302e');c.fillStyle=gh;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();
   for(let j=0;j<7;j++){const lx=x+(hs(j,i+fila)-.5)*50*s,ly=y-6*s+(hs(j+3,i)-.5)*14*s,r=(10+8*hs(j,7))*s;c.fillStyle=j%2?'#5d8a36':'#7aa848';c.beginPath();c.arc(lx,ly,r,0,TAU);c.fill()}
   for(let j=0;j<9;j++){const a=Math.PI*(1.08+.84*j/8),px=x+Math.cos(a)*rx*1.08,py=y-8*s+Math.sin(a)*ry*1.2;c.fillStyle=j%2?'#625a56':'#4c4644';c.beginPath();c.ellipse(px,py-6*s,13*s,9*s,0,0,TAU);c.fill()}}}
 c.restore()}
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const ap=pr(t,3.6,4.4),ceniza=pr(t,7.8,8.4)*(1-pr(t,11.2,11.8)),capa=eio(pr(t,8.0,11.4)),cav=eio(pr(t,12.0,14.6)),cr=eio(pr(t,13.8,15.6)),noche=pr(t,17.4,17.9)*(1-pr(t,19.2,19.7)),pais=eio(pr(t,19.4,20.6));
 c.save();c.globalAlpha=ap;
 if(pais<1){
 // el cielo: dorado de cereal, gris de ceniza, azul con viento, noche de rocío
 const gr=pr(t,7.8,8.6)*(1-pr(t,11.4,12.4));
 const top=[mix(mix(70,60,gr),10,noche),mix(mix(120,58,gr),14,noche),mix(mix(190,58,gr),40,noche)],bot=[mix(mix(250,120,gr),30,noche),mix(mix(220,112,gr),40,noche),mix(mix(170,104,gr),80,noche)];
 const yS=mix(VIEJO,PICON,capa);const g=c.createLinearGradient(0,0,0,yS);g.addColorStop(0,`rgb(${top.map(v=>v|0)})`);g.addColorStop(1,`rgb(${bot.map(v=>v|0)})`);c.fillStyle=g;c.fillRect(0,0,1080,1620);
 if(noche>0){for(let k=0;k<90;k++){c.fillStyle=`rgba(240,240,255,${noche*(.3+.6*hs(k,61))})`;c.fillRect(hs(k,62)*1080,hs(k,63)*800,2,2)}}
 // volcanes al fondo
 c.fillStyle=`rgb(${mix(110,30,noche)|0},${mix(70,26,noche)|0},${mix(60,36,noche)|0})`;c.beginPath();c.moveTo(0,PICON-60);for(let x=0;x<=1080;x+=20)c.lineTo(x,PICON-70-50*fbm(x*.006,4)-140*Math.exp(-(((x-830)/150)**2))-90*Math.exp(-(((x-180)/120)**2)));c.lineTo(1080,PICON-40);c.lineTo(0,PICON-40);c.fill();
 const gL=c.createLinearGradient(0,PICON-40,0,VIEJO);gL.addColorStop(0,`rgb(${mix(mix(196,90,gr),20,noche)|0},${mix(mix(160,80,gr),18,noche)|0},${mix(mix(96,66,gr),30,noche)|0})`);gL.addColorStop(1,`rgb(${mix(150,40,gr)|0},${mix(120,34,gr)|0},${mix(70,30,gr)|0})`);c.fillStyle=gL;c.fillRect(0,PICON-41,1080,VIEJO-PICON+41);
 if(capa>0){c.fillStyle=`rgba(28,26,26,${capa})`;c.fillRect(0,PICON-41,1080,VIEJO-PICON+41)}
 // la tierra de antes
 c.drawImage(TIERRA,0,VIEJO,1080,1920-VIEJO,0,VIEJO,1080,1920-VIEJO);
 // el cereal sobre la tierra de antes
 const ce=1-capa;if(ce>0){c.save();c.beginPath();c.rect(0,0,1080,mix(VIEJO,PICON,capa)+2);c.clip();for(const e of ESPIGAS){const sw=Math.sin(t*1.6+e.ph)*8;c.strokeStyle=`rgba(${mix(200,90,gr)|0},${mix(170,80,gr)|0},${mix(80,60,gr)|0},1)`;c.lineWidth=3;c.beginPath();c.moveTo(e.x,VIEJO);c.quadraticCurveTo(e.x+sw*.4,VIEJO-e.h*.5,e.x+sw,VIEJO-e.h);c.stroke();c.fillStyle=`rgb(${mix(220,100,gr)|0},${mix(180,86,gr)|0},${mix(90,60,gr)|0})`;c.beginPath();c.ellipse(e.x+sw,VIEJO-e.h-8,4,12,sw*.03,0,TAU);c.fill()}c.restore()}
 // el picón: la capa negra crece; después, el hoyo en embudo
 const yP=mix(VIEJO,PICON,capa);if(capa>0){c.save();c.beginPath();c.moveTo(0,1920);for(let x=0;x<=1080;x+=8){const yb=mix(yP,BORDE(x),cav*(Math.abs(x-HX)<440?1:0));c.lineTo(x,Math.min(VIEJO,Math.max(yP,yb)))}c.lineTo(1080,1920);c.closePath();
  c.clip();c.drawImage(PIC,0,0);c.restore();
  if(cav>0){c.save();c.beginPath();c.moveTo(HX-440,PICON);for(let x=HX-440;x<=HX+440;x+=8)c.lineTo(x,mix(PICON,BORDE(x),cav));c.closePath();c.clip();c.drawImage(PIC,0,-40);const gw=c.createLinearGradient(0,PICON,0,VIEJO);gw.addColorStop(0,'rgba(0,0,0,.25)');gw.addColorStop(1,'rgba(0,0,0,.6)');c.fillStyle=gw;c.fillRect(0,PICON,1080,VIEJO-PICON);c.restore()}
  // la tierra de antes, debajo del picón, sigue ahí
  c.drawImage(TIERRA,0,VIEJO,1080,1920-VIEJO,0,VIEJO,1080,1920-VIEJO);
  c.strokeStyle='rgba(255,220,180,.35)';c.lineWidth=2;c.beginPath();c.moveTo(0,VIEJO);c.lineTo(1080,VIEJO);c.stroke()}
 // la regla: 2,5 metros de picón
 const rg=pr(t,9.6,10.4)*(1-pr(t,12.4,13));if(rg>0){c.save();c.globalAlpha*=rg;c.strokeStyle='#fff2dc';c.lineWidth=3;c.beginPath();c.moveTo(80,VIEJO);c.lineTo(80,yP);c.moveTo(66,VIEJO);c.lineTo(94,VIEJO);c.moveTo(66,yP);c.lineTo(94,yP);c.stroke();c.font="600 40px 'Geist Mono',monospace";c.fillStyle='#fff2dc';c.shadowColor='#000';c.shadowBlur=10;c.fillText('2,5 m',108,(VIEJO+yP)/2+14);c.restore()}
 // la ceniza cayendo
 if(ceniza>0){c.save();for(const p of CENIZA){const q=((t*.6*p.v+p.o)%1),y=mix(-40,yP,q);c.fillStyle=`rgba(30,26,26,${.8*ceniza})`;c.fillRect(p.x+Math.sin(q*8)*10,y,p.s,p.s*1.4)}c.restore()}
 // cavan: el picón sale volando del hoyo
 if(cav>0&&cav<1){c.save();for(let k=0;k<30;k++){const q=((t*1.4+hs(k,71))%1),side=hs(k,72)>.5?1:-1;const x=HX+side*(60+q*300),y=mix(BORDE(HX)-20,PICON-80,Math.sin(q*Math.PI))+q*60;c.fillStyle='rgba(30,28,28,.9)';c.fillRect(x,y,5,5)}c.restore()}
 // la vid crece desde la tierra de abajo; sus raíces bajan
 if(cr>0){c.save();c.strokeStyle='rgba(120,80,40,.9)';c.lineWidth=3;for(let k=0;k<7;k++){c.beginPath();c.moveTo(HX,VIEJO);let x=HX,y=VIEJO;for(let s=0;s<8*cr;s++){x+=(hs(k,s)-.5)*30+(k-3)*3;y+=24;c.lineTo(x,y)}c.stroke()}c.restore();c.save();c.translate(HX,VIEJO);c.scale(1.7,1.7);c.translate(-HX,-VIEJO);vid(HX,VIEJO,cr,t);c.restore()}
 // el zoco: el muro de piedra en media luna, piedra a piedra
 for(const p of PIEDRAS){const a=eo(pr(t,p.t0,p.t0+.3));if(a<=0)continue;const y=mix(p.y-120,p.y,a);c.save();c.globalAlpha*=Math.min(1,a*2);const gS=c.createLinearGradient(0,y-p.h/2,0,y+p.h/2);gS.addColorStop(0,'#6a6260');gS.addColorStop(1,'#2a2422');c.fillStyle=gS;c.beginPath();c.ellipse(p.x,y,p.w/2,p.h/2,0,0,TAU);c.fill();c.fillStyle='rgba(255,240,220,.12)';c.beginPath();c.ellipse(p.x-p.w*.15,y-p.h*.2,p.w*.2,p.h*.12,0,0,TAU);c.fill();c.restore()}
 // el viento: líneas que llegan por la derecha y saltan por encima del muro
 const vi=pr(t,16.6,17.0)*(1-pr(t,17.6,18.0));if(vi>0){c.save();c.strokeStyle=`rgba(255,255,255,${.7*vi})`;c.lineWidth=3;c.lineCap='round';for(const w of VIENTO){const q=((t*.9+w.o)%1);const x0=1120-q*700;c.beginPath();for(let x=x0;x>x0-180;x-=10){const over=Math.exp(-(((x-880)/140)**2))*230;c.lineTo(x,w.y+80-over-(x<880?Math.max(0,(880-x))*.25:0))}c.stroke()}c.restore()}
 // la noche: el rocío cae, el picón lo guarda y baja hasta las raíces
 if(noche>0){c.save();for(const d of ROCIO){const q=((t*.7+d.o)%1);if(q<.5){const y=mix(600,BORDE(d.x)-4,q*2);c.fillStyle=`rgba(150,210,255,${noche})`;c.beginPath();c.ellipse(d.x,y,4,6,0,0,TAU);c.fill()}else{const u=(q-.5)*2,y=mix(BORDE(d.x),VIEJO,u),x=mix(d.x,HX,u*u*.6);c.fillStyle=`rgba(110,190,255,${noche*(1-u*.4)})`;c.beginPath();c.arc(x,y,4,0,TAU);c.fill()}}
  c.font="600 30px 'Geist Mono',monospace";c.fillStyle=`rgba(210,235,255,${noche})`;c.textAlign='center';c.fillText('el picón guarda el rocío',540,1560);c.restore()}
 }
 // el paisaje: miles de hoyos al atardecer
 paisaje(t,pais);
 const fin=pr(t,20.6,22.3);if(fin>0){c.save();c.globalCompositeOperation='lighter';brillo(HOYO[0],HOYO[1],60+320*fin,[255,236,180],fin);c.restore()}
 c.restore();
 c.save();const gt=c.createLinearGradient(0,0,0,520);gt.addColorStop(0,`rgba(0,0,0,${.45*ap})`);gt.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gt;c.fillRect(0,0,W,520);c.restore();
 finLuz=t>=K.nace-.2;
}
// ---------- intro propia: un muro en media luna se levanta piedra a piedra, una por latido ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
const CHISPAS=Array.from({length:60},()=>({a:rnd()*TAU,v:200+rnd()*700}));
function intro(t,tr){
 if(t>=4.4)return;
 const f=1-pr(t,3.6,4.4);
 c.save();c.globalCompositeOperation='lighter';
 LATS.forEach((b,i)=>{const k=pr(tr,b-.04,b+.15);if(k<=0)return;const a=Math.PI*(1.05+.9*i/7),x=540+Math.cos(a)*260,y=1300+Math.sin(a)*120;const lt=Math.exp(-((tr-b)**2)*40);
  c.fillStyle=`rgba(255,${200+40*lt|0},${150+60*lt|0},${(.35+.6*lt)*f*k})`;c.beginPath();c.ellipse(x,y,44,26,0,0,TAU);c.fill();brillo(x,y,90,[255,170,90],.3*lt*f)});
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const RR=60+bum*900;const g2=c.createRadialGradient(540,1300,0,540,1300,RR);g2.addColorStop(0,`rgba(255,245,210,${bum})`);g2.addColorStop(.3,`rgba(200,230,120,${.6*bum})`);g2.addColorStop(1,'rgba(80,130,40,0)');c.fillStyle=g2;c.fillRect(540-RR,1300-RR,2*RR,2*RR);
  for(const s of CHISPAS){const q=pr(t,3.6,4.4);c.globalAlpha=(1-q);c.drawImage(SP_CAL,540+Math.cos(s.a)*s.v*q-6,1300+Math.sin(s.a)*s.v*q-6,12,12)}}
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
