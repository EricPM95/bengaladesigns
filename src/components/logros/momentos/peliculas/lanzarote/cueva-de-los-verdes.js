// ============================================================================
//  JUTRIP · Película del emblema oculto · CUEVA DE LOS VERDES
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: cueva-de-los-verdes.mp3
//
//  Uso:
//    import { crearPelicula } from './cueva-de-los-verdes.js';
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
 {a:4.4,b:7.4,sup:'El mismo volcán',txt:'Kilómetros de cueva<br>bajo la <i>lava</i>.'},
 {a:8.0,b:11.4,sup:'Siglo XVII',txt:'Los vecinos se esconden aquí<br>de los <i>piratas</i>.'},
 {a:12.0,b:15.4,sup:'Su nombre',txt:'No es por el color:<br>era de <i>la familia Verde</i>.'},
 {a:16.0,b:19.3,sup:'Jesús Soto · 1964',txt:'Un artista la ilumina<br><i>como un sueño</i>.'},
 {a:19.9,b:22.5,sup:'Al final del camino…',txt:'hay un <i>secreto</i>.<br>Y no se cuenta.'}];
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
export const EMBLEMA = 'cueva_de_los_verdes';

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
// ---------- Cueva de los Verdes: el volcán cortado de lado; el tubo de lava se forma, los vecinos se esconden, Soto lo ilumina y al final, el secreto ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false,SIMA=[540,1560];
const CEN=()=>finLuz?SIMA:[CX,960];
const MAR=720;
// la superficie: el volcán de La Corona a la izquierda y el mar a la derecha
function surf(x){let y=700-300*Math.exp(-(((x-230)/165)**2))+46*Math.exp(-(((x-230)/38)**2));if(x>770)y=mix(y,812,cl((x-770)/60));return y}
const CRATER=[230,surf(230)];
// ruido para la roca
function hs(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return mix(mix(hs(xi,yi),hs(xi+1,yi),u),mix(hs(xi,yi+1),hs(xi+1,yi+1),u),v)}
function fbm(x,y){return .55*vn(x,y)+.28*vn(x*2.1,y*2.1)+.17*vn(x*4.3,y*4.3)}
// la tierra cortada: capas de basalto y ceniza, con poros (se dibuja una vez)
const TIERRA=document.createElement('canvas');TIERRA.width=1080;TIERRA.height=1920;
(function(){const g=TIERRA.getContext('2d'),im=g.createImageData(1080,1920),d=im.data;
 const PAL=[[62,36,27],[38,24,21],[78,44,30],[30,21,19],[92,52,33],[48,30,24],[70,30,22]];
 for(let y=380;y<1920;y++)for(let x=0;x<1080;x++){const s=surf(x);if(y<s)continue;const i=(y*1080+x)*4;
  const n=fbm(x*.008,y*.02),cap=Math.floor((y+22*Math.sin(x*.004+1.3)+10*Math.sin(x*.017)+140*n)/58),P=PAL[((cap%7)+7)%7];
  let k=.62+.5*fbm(x*.06,y*.09);const poro=hs(Math.floor(x/5),Math.floor(y/5));if(poro>.985)k*=.45;
  const prof=1-.35*cl((y-s)/1300),borde=y-s<10?1.5:(y-s<26?.55:1);
  d[i]=P[0]*k*prof*borde;d[i+1]=P[1]*k*prof*borde;d[i+2]=P[2]*k*prof*borde;d[i+3]=255}
 g.putImageData(im,0,0);
 // grietas finas
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.5;for(let k=0;k<70;k++){let x=hs(k,1)*1080,y=surf(x)+40+hs(k,2)*1300;g.beginPath();g.moveTo(x,y);for(let j=0;j<6;j++){x+=(hs(k,j+3)-.5)*60;y+=8+hs(k,j+9)*30;g.lineTo(x,y)}g.stroke()}
})();
// el tubo de lava: baja desde el volcán, pasa bajo el mar y vuelve en otra galería más honda
const CTRL=[[285,790],[420,830],[600,866],[770,890],[935,950],[985,1050],[880,1120],[650,1160],[430,1205],[265,1290],[255,1395],[390,1465],[540,1500]];
const PT=[];(function(){for(let i=0;i<CTRL.length-1;i++){const p0=CTRL[Math.max(0,i-1)],p1=CTRL[i],p2=CTRL[i+1],p3=CTRL[Math.min(CTRL.length-1,i+2)];
 for(let s=0;s<1;s+=.02){const s2=s*s,s3=s2*s;const f=(a,b,c2,d2)=>.5*(2*b+(-a+c2)*s+(2*a-5*b+4*c2-d2)*s2+(-a+3*b-3*c2+d2)*s3);PT.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])])}}PT.push(CTRL[CTRL.length-1])})();
// repartir los puntos a paso igual
const TB=[];(function(){const L=[0];for(let i=1;i<PT.length;i++)L.push(L[i-1]+Math.hypot(PT[i][0]-PT[i-1][0],PT[i][1]-PT[i-1][1]));let j=1;for(let d=0;d<=L[L.length-1];d+=5){while(L[j]<d)j++;const f=(d-L[j-1])/(L[j]-L[j-1]||1);TB.push([mix(PT[j-1][0],PT[j][0],f),mix(PT[j-1][1],PT[j][1],f)])}})();
const NT=TB.length,RT=TB.map((p,i)=>30+9*Math.sin(i*.07)+6*Math.sin(i*.19+1)+4*(fbm(i*.08,3)-.5)*2);
const TUBO=new Path2D();TB.forEach(([x,y],i)=>{TUBO.moveTo(x+RT[i],y);TUBO.arc(x,y,RT[i],0,TAU)});
// el tubo ya frío: pared de roca y hueco oscuro (se dibuja una vez)
const TUBOC=document.createElement('canvas');TUBOC.width=1080;TUBOC.height=1920;
(function(){const g=TUBOC.getContext('2d');g.fillStyle='#4a2a1e';TB.forEach(([x,y],i)=>{g.beginPath();g.arc(x,y,RT[i]+7,0,TAU);g.fill()});
 g.fillStyle='#1a0e0a';TB.forEach(([x,y],i)=>{g.beginPath();g.arc(x,y,RT[i]+2,0,TAU);g.fill()});
 g.fillStyle='#0c0706';TB.forEach(([x,y],i)=>{g.beginPath();g.arc(x,y+3,RT[i]-3,0,TAU);g.fill()});
 g.save();g.clip(TUBO);for(let k=0;k<2500;k++){const p=TB[Math.floor(hs(k,7)*NT)];g.fillStyle=`rgba(${hs(k,8)>.5?90:30},40,28,${.25*hs(k,9)})`;g.fillRect(p[0]+(hs(k,10)-.5)*70,p[1]+(hs(k,11)-.5)*70,2+hs(k,12)*4,2+hs(k,12)*3)}g.restore()})();
// la entrada (un jameo) en la ladera, cerca del pueblo
let IJ=0;{let best=1e9;TB.forEach(([x,y],i)=>{const d=Math.abs(x-600)+Math.abs(y-866);if(d<best){best=d;IJ=i}})}
const JAMEO=[600,surf(600)];
const CASAS=[[500,1],[548,.85],[655,1.1],[706,.9],[740,.8]];
const BARCOS=[[1180,1],[1320,.8],[1440,.9]];
const ESTR=Array.from({length:90},()=>[rnd()*1080,rnd()*560,rnd()]);
const COLS=[[255,150,60],[235,70,45],[255,205,120],[220,110,60]];
const LAMP=[];for(let i=IJ%40;i<NT;i+=38)LAMP.push(i);
const PIES=Array.from({length:8},(_,i)=>({x:540+(i%2?28:-28),y:1560-i*92,s:1-i*.07}));
function cielo(t){c.fillStyle='#030204';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
function suelo(t){}
function brillo(x,y,r,col,a){if(a<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col[0]},${col[1]},${col[2]},${a})`);g.addColorStop(1,`rgba(${col[0]},${col[1]},${col[2]},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const ap=pr(t,3.6,4.4),pir=pr(t,7.8,8.6)*(1-pr(t,11.6,12.4)),soto=pr(t,15.6,16.2),fin=pr(t,19.8,21.0);
 const parp=x=>.88+.12*Math.sin(x*17)*Math.sin(x*5.3);
 c.save();c.globalAlpha=ap;
 // al final nos acercamos despacio a la sima
 const zz=1+.22*eio(pr(t,19.4,22.3));c.translate(SIMA[0],SIMA[1]);c.scale(zz,zz);c.translate(-SIMA[0],-SIMA[1]);
 // el cielo de noche; rojo mientras el volcán está vivo
 const erup=pr(t,3.7,4.3)*(1-pr(t,6.4,7.6));
 const g=c.createLinearGradient(0,0,0,MAR);g.addColorStop(0,'#050812');g.addColorStop(.7,'#0E1430');g.addColorStop(1,'#1B1F3E');c.fillStyle=g;c.fillRect(-200,-200,1480,MAR+200);
 for(const[x,y,b]of ESTR){c.fillStyle=`rgba(235,230,255,${(.25+.6*b)*(.7+.3*Math.sin(t*2+b*20))*(1-erup*.8)})`;c.fillRect(x,y,b>.8?3:2,b>.8?3:2)}
 if(erup>0){c.save();c.globalCompositeOperation='lighter';brillo(CRATER[0],CRATER[1],700,[255,80,30],.55*erup*parp(t));c.restore()}
 // el mar
 const gm=c.createLinearGradient(0,MAR,0,812);gm.addColorStop(0,'#1F3355');gm.addColorStop(1,'#08121F');c.fillStyle=gm;c.fillRect(760,MAR,520,100);
 c.strokeStyle='rgba(170,190,230,.35)';c.lineWidth=2;for(let k=0;k<5;k++){const x=800+k*60+((t*14+k*30)%60);c.beginPath();c.moveTo(x,MAR+3);c.lineTo(x+22,MAR+3);c.stroke()}
 // la tierra cortada
 c.drawImage(TIERRA,0,0);
 // el pueblo: casitas blancas; apagan la luz cuando llegan los piratas
 const apag=pr(t,8.6,9.4);
 for(const[x,s]of CASAS){const y=surf(x);c.fillStyle='#d9d2c4';c.fillRect(x-14*s,y-20*s,28*s,22*s);c.fillStyle='#8a5a3a';c.fillRect(x-16*s,y-23*s,32*s,4*s);
  const lw=pr(t,4.6,5.4)*(1-apag);if(lw>0){c.fillStyle=`rgba(255,200,110,${lw})`;c.fillRect(x-4*s,y-13*s,7*s,8*s)}}
 // la lava: primero corre por fuera, luego se cubre de costra y sigue corriendo por dentro (así nace el tubo)
 const fl=pr(t,4.0,5.2),frio=pr(t,6.4,7.8);
 if(fl>0&&frio<1){c.save();c.lineCap='round';c.beginPath();for(let x=CRATER[0];x<=mix(CRATER[0],780,fl);x+=6){const y=surf(x)-3;x===CRATER[0]?c.moveTo(x,y):c.lineTo(x,y)}
  c.strokeStyle=`rgba(255,${mix(120,40,frio)|0},30,${(1-frio)})`;c.lineWidth=9;c.shadowColor='#ff5020';c.shadowBlur=24*(1-frio);c.stroke();c.restore()}
 const nT=Math.floor(NT*eio(pr(t,4.4,7.0)));
 if(t<7.6){c.save();c.globalCompositeOperation='source-over';
  for(let i=0;i<nT;i++){const[x,y]=TB[i];c.fillStyle='#4a2a1e';c.beginPath();c.arc(x,y,RT[i]+7,0,TAU);c.fill()}
  for(let i=0;i<nT;i++){const[x,y]=TB[i],tc=mix(4.4,7.0,i/NT),h=1-cl((t-tc)/1.4);c.fillStyle=`rgb(${mix(12,255,h)|0},${mix(7,mix(60,170,h),h)|0},${mix(6,30,h)|0})`;c.beginPath();c.arc(x,y,RT[i],0,TAU);c.fill()}
  c.globalCompositeOperation='lighter';for(let i=0;i<nT;i+=6){const tc=mix(4.4,7.0,i/NT),h=1-cl((t-tc)/1.4);if(h>.05)brillo(TB[i][0],TB[i][1],90,[255,90,30],.35*h*parp(t+i))}
  c.restore();if(t>7.0)c.drawImage(TUBOC,0,0),c.globalAlpha=ap*(1-pr(t,7.0,7.6))}
 else c.drawImage(TUBOC,0,0);
 c.globalAlpha=ap;
 // el jameo: el techo hundido por donde se entra
 if(t>7.0){const a=pr(t,7.0,7.8);c.fillStyle=`rgba(12,7,6,${a})`;c.beginPath();c.moveTo(JAMEO[0]-26,JAMEO[1]+2);c.quadraticCurveTo(JAMEO[0]-34,JAMEO[1]+90,TB[IJ][0]-24,TB[IJ][1]);c.lineTo(TB[IJ][0]+24,TB[IJ][1]);c.quadraticCurveTo(JAMEO[0]+30,JAMEO[1]+90,JAMEO[0]+26,JAMEO[1]+2);c.fill()}
 // los piratas: barcos con antorchas que llegan por el mar
 if(pir>0){c.save();c.globalAlpha=ap*pir;for(const[x0,s]of BARCOS){const x=mix(x0,x0-330,eio(pr(t,7.8,10.6))),y=MAR+2+Math.sin(t*1.6+x0)*2;
   c.fillStyle='#03050B';c.beginPath();c.moveTo(x-40*s,y);c.lineTo(x+40*s,y);c.lineTo(x+30*s,y+12*s);c.lineTo(x-30*s,y+12*s);c.fill();c.fillRect(x-1.5,y-60*s,3,60*s);
   c.beginPath();c.moveTo(x+2,y-58*s);c.quadraticCurveTo(x+34*s,y-34*s,x+2,y-10*s);c.fill();c.beginPath();c.moveTo(x-2,y-52*s);c.quadraticCurveTo(x-26*s,y-32*s,x-2,y-12*s);c.fill();
   c.globalCompositeOperation='lighter';brillo(x-30*s,y-6,26,[255,150,50],.9*parp(t+x0));brillo(x+28*s,y-6,20,[255,150,50],.8*parp(t+x0+3));c.globalCompositeOperation='source-over'}c.restore()}
 // los vecinos bajan con sus faroles por el jameo y se esconden al fondo del tubo
 if(pir>0){c.save();c.globalCompositeOperation='lighter';
  for(let k=0;k<6;k++){const t0=8.7+k*.3,casa=CASAS[k%5];let p;
   const a=pr(t,t0,t0+.7),b=pr(t,t0+.7,t0+1.2),d=eio(pr(t,t0+1.2,t0+2.6));if(a<=0)continue;
   if(a<1)p=[mix(casa[0],JAMEO[0],a),surf(mix(casa[0],JAMEO[0],a))-8];
   else if(b<1)p=[JAMEO[0],mix(JAMEO[1],TB[IJ][1],b)];
   else{const ii=Math.min(NT-1,Math.floor(mix(IJ,IJ+90+k*55,d)));p=[TB[ii][0],TB[ii][1]+6]}
   brillo(p[0],p[1],34,[255,190,110],.95*pir);brillo(p[0],p[1],8,[255,240,210],pir)}
  c.restore()}
 // el nombre
 const nm=pr(t,12.2,12.8)*(1-pr(t,15.0,15.6));if(nm>0){c.save();c.globalAlpha*=nm;c.font="400 italic 66px 'Instrument Serif',serif";c.textAlign='center';c.fillStyle='rgba(255,236,200,.95)';c.shadowColor='#000';c.shadowBlur=18;c.fillText('«de los Verdes»',540,1720);c.font="600 30px 'Geist Mono',monospace";c.fillStyle='rgba(255,220,170,.85)';c.fillText('una familia de pastores',540,1780);c.restore()}
 // Jesús Soto: las luces se encienden una a una por todo el tubo
 if(soto>0){c.save();c.clip(TUBO);c.globalCompositeOperation='lighter';
  LAMP.forEach((ii,k)=>{const on=pr(t,15.7+k*2.6/LAMP.length,16.1+k*2.6/LAMP.length);if(on<=0)return;const cs=COLS[k%4],[x,y]=TB[ii];brillo(x,y,150,cs,.75*on*parp(t+k));brillo(x,y-RT[ii]+6,40,[255,235,190],.8*on)});
  c.restore();c.save();c.globalCompositeOperation='lighter';LAMP.forEach((ii,k)=>{const on=pr(t,15.7+k*2.6/LAMP.length,16.1+k*2.6/LAMP.length);if(on>0)brillo(TB[ii][0],TB[ii][1],120,COLS[k%4],.16*on)});c.restore()}
 // el viajero: una lucecita que entra por el jameo y recorre toda la cueva hasta el final
 const via=pr(t,19.0,21.0);if(via>0&&via<1||t>=21.0){c.save();c.globalCompositeOperation='lighter';const ii=Math.floor(mix(IJ,NT-1,eio(via)));
  for(let j=Math.max(IJ,ii-60);j<=ii;j+=4)brillo(TB[j][0],TB[j][1],18,[255,220,160],.25*(1-(ii-j)/60)*(1-pr(t,21.2,21.8)));
  brillo(TB[ii][0],TB[ii][1],46,[255,225,170],1-pr(t,21.2,21.8));c.restore()}
 // el secreto: al final del camino se abre una sima sin fondo
 if(fin>0){c.save();const[sx,sy]=TB[NT-1];const pts=[];for(let k=0;k<24;k++){const a=k/24*TAU;pts.push([sx+Math.cos(a)*70*fin*(1+.1*Math.sin(a*5)),sy+30+Math.sin(a)*24*fin+Math.max(0,Math.sin(a))*120*fin])}
  c.beginPath();pts.forEach(([x,y],k)=>k?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle='#000';c.fill();c.clip();
  for(let k=0;k<8;k++){const q=(k+t*.6%1)/8,r=1-q;c.strokeStyle=`rgba(255,${mix(150,210,q)|0},${mix(70,130,q)|0},${.5*r*fin})`;c.lineWidth=2;c.beginPath();c.ellipse(sx,sy+30+q*130,70*r*fin,22*r*fin,0,0,TAU);c.stroke()}
  c.restore();
  const lz=pr(t,20.6,22.3);if(lz>0){c.save();c.globalCompositeOperation='lighter';brillo(SIMA[0],SIMA[1],60+lz*300,[255,220,160],lz);c.restore()}
  const sh=pr(t,21.0,21.5)*(1-pr(t,22.2,22.6));if(sh>0){c.save();c.globalAlpha*=sh;c.font="400 italic 70px 'Instrument Serif',serif";c.textAlign='center';c.fillStyle='#F3D88F';c.shadowColor='#000';c.shadowBlur=20;c.fillText('Shhh…',780,1420);c.restore()}}
 c.restore();
 finLuz=t>=K.nace-.2;
}
// ---------- intro propia: pasos de luz que entran en la oscuridad, uno por latido ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
const CHISPAS=Array.from({length:60},()=>({a:rnd()*TAU,v:200+rnd()*700}));
function intro(t,tr){
 if(t>=4.4)return;
 const f=1-pr(t,3.6,4.4);
 c.save();c.globalCompositeOperation='lighter';
 LATS.forEach((b,i)=>{const k=pr(tr,b-.03,b+.2);if(k<=0)return;const p=PIES[i],y=mix(1600,980,i/7),x=540+(i%2?1:-1)*mix(70,20,i/7),s=mix(1,.45,i/7);
  const lt=Math.exp(-((tr-b)**2)*30);c.fillStyle=`rgba(255,${mix(200,230,lt)|0},${mix(140,190,lt)|0},${(.35+.6*lt)*k*f})`;
  c.save();c.translate(x,y);c.scale(s*2,s*2);c.rotate(i%2?.12:-.12);c.beginPath();c.ellipse(0,0,16,30,0,0,TAU);c.fill();for(let d=0;d<5;d++){c.beginPath();c.arc(-12+d*6,-36-Math.abs(d-1.5)*2,4,0,TAU);c.fill()}c.restore()});
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const RR=60+bum*900;const g2=c.createRadialGradient(540,880,0,540,880,RR);g2.addColorStop(0,`rgba(255,240,210,${bum})`);g2.addColorStop(.3,`rgba(255,160,80,${.6*bum})`);g2.addColorStop(1,'rgba(200,90,30,0)');c.fillStyle=g2;c.fillRect(540-RR,880-RR,2*RR,2*RR);
  for(const s of CHISPAS){const q=pr(t,3.6,4.4);c.globalAlpha=(1-q);c.drawImage(SP_CAL,540+Math.cos(s.a)*s.v*q-6,880+Math.sin(s.a)*s.v*q-6,12,12)}}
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
