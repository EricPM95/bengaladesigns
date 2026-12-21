// ============================================================================
//  JUTRIP · Película del emblema oculto · PLAYAS DE PAPAGAYO
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: papagayo.mp3
//
//  Uso:
//    import { crearPelicula } from './papagayo.js';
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
 {a:4.4,b:7.4,sup:'Hace 14 millones de años',txt:'Nace Los Ajaches, la parte<br><i>más antigua</i> de Lanzarote.'},
 {a:8.0,b:11.4,sup:'La lluvia',txt:'Millones de años de lluvia<br><i>gastan sus montañas</i>.'},
 {a:12.0,b:15.4,sup:'El mar',txt:'Las olas se comen la roca blanda:<br><i>nacen las calas</i>.'},
 {a:16.0,b:19.3,sup:'Arena dorada',txt:'El mar trae arena<br>y llena <i>cada cala</i>.'},
 {a:19.9,b:22.5,sup:'Enfrente',txt:'<i>Fuerteventura</i> y Lobos,<br>al otro lado de La Bocaina.'}];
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
export const EMBLEMA = 'papagayo';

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
// ---------- Papagayo: nace el macizo de Los Ajaches, la lluvia lo desgasta, el mar abre calas entre los acantilados, las olas traen arena dorada, y enfrente Fuerteventura ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false;
const SOL=[540,1180];
const CEN=()=>finLuz?SOL:[CX,960];
function hs(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return mix(mix(hs(xi,yi),hs(xi+1,yi),u),mix(hs(xi,yi+1),hs(xi+1,yi+1),u),v)}
function fbm(x,y){return .55*vn(x,y)+.28*vn(x*2.1,y*2.1)+.17*vn(x*4.3,y*4.3)}
const HOR=640;
const CALAS=[[230,120],[560,140],[890,120]];   // centro y medio ancho de cada cala
const cala=x=>CALAS.reduce((s,[cx,w])=>s+Math.pow(Math.max(0,1-((x-cx)/w)**2),.6),0);
function brillo(x,y,r,col,a){if(a<=0||r<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col[0]},${col[1]},${col[2]},${a})`);g.addColorStop(1,`rgba(${col[0]},${col[1]},${col[2]},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function cielo(t){c.fillStyle='#04070c';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
function suelo(t){}
// la costa vista desde el mar: agua delante, acantilados, la meseta y las montañas detrás
function costa(t,sube,eros,mor,are){
 const yW=x=>1330-45*mor*Math.min(1,cala(x))+8*(fbm(x*.02,7)-.5);           // línea del agua
 const playa=x=>75*are*Math.pow(Math.min(1,cala(x)),.5)*mor;                               // ancho de la arena
 const alto=x=>(150+40*fbm(x*.01,2))*(1-.25*Math.min(1,cala(x))*mor);        // altura del acantilado
 const yPie=x=>yW(x)-playa(x),yTop=x=>1170-30*(fbm(x*.01,2)-.5)-20*mor*Math.min(1,cala(x));
 const dz=mix(700,0,sube);c.save();c.translate(0,dz);
 // montañas de Los Ajaches: picudas al nacer, redondas y gastadas después
 const pk=x=>{let h=0;for(const[cx,hh,w]of[[120,220,150],[360,280,170],[640,250,160],[900,230,150]]){const d=(x-cx)/(w*mix(.7,1.3,eros));h+=hh*Math.exp(-d*d*2)*mix(1.15,.6,eros)}return h+40*(fbm(x*.02,3)-.5)*mix(1,.4,eros)};
 const yM=x=>Math.min(1150-pk(x)-30*fbm(x*.01,8),yTop(x)-25);
 c.fillStyle='#7a5a40';c.beginPath();for(let x=-10;x<=1090;x+=10)c.lineTo(x,yM(x));for(let x=1090;x>=-10;x-=10)c.lineTo(x,yTop(x)+2);c.closePath();
 const gm=c.createLinearGradient(0,500,0,1200);gm.addColorStop(0,`rgb(${mix(60,168,eros)|0},${mix(44,112,eros)|0},${mix(40,72,eros)|0})`);gm.addColorStop(1,`rgb(${mix(40,120,eros)|0},${mix(30,80,eros)|0},${mix(28,56,eros)|0})`);c.fillStyle=gm;c.fill();
 // sombra de las laderas
 c.save();c.clip();for(let k=0;k<1400;k++){const x=hs(k,61)*1080,y=yM(x)+hs(k,62)*(yTop(x)-yM(x));c.fillStyle=hs(k,63)>.5?'rgba(255,230,190,.12)':'rgba(40,24,16,.18)';c.beginPath();c.arc(x,y,2+hs(k,64)*5,0,TAU);c.fill()}
 const gL=c.createLinearGradient(0,0,1080,0);gL.addColorStop(0,'rgba(255,220,170,.12)');gL.addColorStop(1,'rgba(0,0,0,.18)');c.fillStyle=gL;c.fillRect(0,0,1080,1500);
 // barrancos: la lluvia los abre y bajan hacia las calas
 if(eros>0){c.strokeStyle=`rgba(40,26,18,${.55*eros})`;c.lineCap='round';for(const[cx]of CALAS)for(let k=-1;k<=1;k++){c.lineWidth=(k?3:6)*eros;c.beginPath();let x=cx+k*40,y=yTop(cx)+4;c.moveTo(x,y);for(let s=0;s<10;s++){x+=k*14+Math.sin(s*1.3+cx)*12;y-=40*eros;c.lineTo(x,y)}c.stroke()}}
 c.restore();
 // fuego de los volcanes al nacer
 const fu=1-pr(t,6.4,7.6);if(fu>0){c.save();c.globalCompositeOperation='lighter';for(const cx of[150,420,700,950]){const y=yM(cx);brillo(cx,y,120,[255,110,40],.7*fu*(.8+.2*Math.sin(t*8+cx)));for(let k=0;k<10;k++){const q=((t*1.3+hs(k,cx))%1);c.fillStyle=`rgba(255,${170-80*q|0},60,${fu*(1-q)})`;c.beginPath();c.arc(cx+(hs(k,cx+1)-.5)*120*q,y-160*q+200*q*q,5*(1-q*.5),0,TAU);c.fill()}}c.restore()}
 // la meseta entre montañas y acantilado
 // la cara del acantilado: capas ocres, rojas y marrones
 c.save();c.beginPath();for(let x=-10;x<=1090;x+=6)c.lineTo(x,yTop(x));for(let x=1090;x>=-10;x-=6)c.lineTo(x,yPie(x));c.closePath();c.clip();
 const COL=['#a8643c','#c9925a','#8a4a30','#b87a48','#6a4030','#d0a066','#9a5a38','#7a4a34','#b4824e'];for(let k=0;k<20;k++){const y0=960+k*22;c.beginPath();for(let x=-10;x<=1090;x+=8)c.lineTo(x,y0+5*Math.sin(x*.01+k)+4*(fbm(x*.02,k)-.5));c.strokeStyle=COL[k%9];c.lineWidth=24;c.stroke()}
 for(let x=0;x<1080;x+=4){const d=Math.min(1,cala(x))*mor;if(d>.02){c.fillStyle=`rgba(20,10,5,${.35*d})`;c.fillRect(x,yTop(x),4,yPie(x)-yTop(x))}}
 const sh=c.createLinearGradient(0,1000,0,1340);sh.addColorStop(0,'rgba(255,230,190,.08)');sh.addColorStop(1,'rgba(0,0,0,.25)');c.fillStyle=sh;c.fillRect(0,900,1080,500);
 for(let x=0;x<1080;x+=5){const s=yW(x+5)-yW(x);if(Math.abs(s)>.6){c.fillStyle=s>0?'rgba(0,0,0,.28)':'rgba(255,240,210,.1)';c.fillRect(x,yTop(x),5,alto(x)+10)}}
 for(let k=0;k<60;k++){const x=hs(k,31)*1080,w=hs(k,32);c.strokeStyle=`rgba(40,20,10,${.12+.15*w})`;c.lineWidth=1+2*w;c.beginPath();c.moveTo(x,yTop(x));c.lineTo(x+(w-.5)*10,yPie(x));c.stroke()}
 c.restore();
 // el borde de arriba, con luz
 c.strokeStyle='rgba(255,236,200,.5)';c.lineWidth=3;c.beginPath();for(let x=-10;x<=1090;x+=6)c.lineTo(x,yTop(x));c.stroke();
 // la arena dorada en el fondo de cada cala
 if(are>0){c.save();c.beginPath();for(let x=-10;x<=1090;x+=6)c.lineTo(x,yPie(x));for(let x=1090;x>=-10;x-=6)c.lineTo(x,yW(x)+2);c.closePath();const ga=c.createLinearGradient(0,1100,0,1340);ga.addColorStop(0,'#f2d48e');ga.addColorStop(1,'#e0b868');c.fillStyle=ga;c.fill();c.clip();for(let k=0;k<300;k++){c.fillStyle=`rgba(255,250,230,${.3*hs(k,41)})`;c.fillRect(hs(k,42)*1080,1080+hs(k,43)*280,2,2)}c.restore()}
 c.restore();
 return{yW:x=>yW(x)+dz}}
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const ap=pr(t,3.6,4.4),sube=eio(pr(t,3.8,7.0)),eros=eio(pr(t,7.8,11.4)),mor=eio(pr(t,12.0,15.2)),are=eio(pr(t,15.8,18.6)),vista=eio(pr(t,19.2,20.4)),lluv=pr(t,8.0,8.6)*(1-pr(t,10.8,11.6));
 c.save();c.globalAlpha=ap;
 if(vista<1){
 const mapa=eio(pr(t,11.6,12.6));
 // ---- de lado: el macizo nace del mar y la lluvia lo gasta (la silueta de antes queda marcada) ----
 if(mapa<1){c.save();c.globalAlpha*=1-mapa;
  const g=c.createLinearGradient(0,0,0,1300);const gr=lluv;g.addColorStop(0,`rgb(${mix(70,74,gr)|0},${mix(130,84,gr)|0},${mix(200,98,gr)|0})`);g.addColorStop(1,`rgb(${mix(232,150,gr)|0},${mix(232,150,gr)|0},${mix(236,156,gr)|0})`);c.fillStyle=g;c.fillRect(0,0,1080,1400);
  const MAR=1320,dz=mix(620,0,sube);
  const P0=x=>{let h=0;for(const[cx,hh,w]of[[160,520,110],[330,420,90],[520,640,120],[720,470,100],[900,560,110]]){const d=(x-cx)/w;h=Math.max(h,hh*Math.pow(Math.max(0,1-Math.abs(d)),1.4)*(.85+.3*fbm(x*.03,cx)))}return h+60*(fbm(x*.04,1)-.5)+30*(fbm(x*.15,2)-.5)};
  const P1=x=>{let h=0;for(const[cx,hh,w]of[[250,230,260],[560,290,300],[880,240,260]]){const d=(x-cx)/w;h+=hh*Math.exp(-d*d*2.2)}return h+12*(fbm(x*.02,2)-.5)};
  const P=x=>mix(P0(x),P1(x),eros);
  const yP=x=>MAR-P(x)+dz;
  // el mar
  const gm=c.createLinearGradient(0,MAR,0,1920);gm.addColorStop(0,'#2f78a8');gm.addColorStop(1,'#0e4470');c.fillStyle=gm;c.fillRect(0,MAR,1080,700);
  // la montaña
  c.beginPath();c.moveTo(-10,MAR+40);for(let x=-10;x<=1090;x+=6)c.lineTo(x,Math.min(MAR+40,yP(x)));c.lineTo(1090,MAR+40);c.closePath();
  const gM=c.createLinearGradient(0,600,0,MAR);gM.addColorStop(0,`rgb(${mix(70,176,eros)|0},${mix(46,120,eros)|0},${mix(40,76,eros)|0})`);gM.addColorStop(1,`rgb(${mix(40,128,eros)|0},${mix(28,84,eros)|0},${mix(26,56,eros)|0})`);c.fillStyle=gM;c.fill();
  c.save();c.clip();for(let k=0;k<1600;k++){const x=hs(k,61)*1080,y=MAR+40-hs(k,62)*700;c.fillStyle=hs(k,63)>.5?'rgba(255,230,190,.12)':'rgba(30,18,12,.2)';c.beginPath();c.arc(x,y,2+hs(k,64)*5,0,TAU);c.fill()}
  // capas de la roca
  for(let k=0;k<12;k++){c.strokeStyle=`rgba(${k%2?255:30},${k%2?220:16},${k%2?170:10},.12)`;c.lineWidth=14;c.beginPath();const y0=MAR-40-k*48+dz;c.moveTo(0,y0);for(let x=0;x<=1080;x+=20)c.lineTo(x,y0+6*Math.sin(x*.01+k));c.stroke()}
  c.restore();
  // fuego al nacer
  const fu=1-pr(t,6.4,7.6);if(fu>0){c.save();c.globalCompositeOperation='lighter';for(const cx of[160,520,900]){const y=yP(cx);brillo(cx,y,140,[255,110,40],.7*fu*(.8+.2*Math.sin(t*8+cx)));for(let k=0;k<12;k++){const q=((t*1.3+hs(k,cx))%1);c.fillStyle=`rgba(255,${170-80*q|0},60,${fu*(1-q)})`;c.beginPath();c.arc(cx+(hs(k,cx+1)-.5)*140*q,y-180*q+220*q*q,5*(1-q*.5),0,TAU);c.fill()}}c.restore()}
  // la silueta de antes, punteada: así se ve cuánto se ha gastado
  const fan=pr(t,8.2,8.8)*(1-mapa);if(fan>0){c.save();c.globalAlpha*=fan;c.setLineDash([14,12]);c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=3;c.beginPath();for(let x=-10;x<=1090;x+=6){const y=MAR-P0(x);x<-5?c.moveTo(x,y):c.lineTo(x,y)}c.stroke();c.setLineDash([]);
   c.font="italic 400 46px 'Instrument Serif',serif";c.fillStyle='#fff';c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=8;c.textAlign='center';c.fillText('antes',520,MAR-P0(520)-26);c.restore()}
  // piedras que ruedan y barro que baja al mar
  if(eros>0&&eros<1){c.save();for(let k=0;k<40;k++){const q=((t*.5+hs(k,71))%1),x0=[160,520,900][k%3]+(hs(k,72)-.5)*120,dir=hs(k,73)>.5?1:-1,x=x0+dir*q*220,y=mix(yP(x0),MAR,q)-4;c.fillStyle='rgba(70,46,30,.9)';c.beginPath();c.arc(x,Math.min(y,yP(x)-3),4,0,TAU);c.fill()}
   c.fillStyle=`rgba(150,110,70,${.35*eros})`;for(let k=0;k<6;k++){c.beginPath();c.ellipse(100+k*180,MAR+30,120*eros,26*eros,0,0,TAU);c.fill()}c.restore()}
  // la lluvia
  if(lluv>0){c.strokeStyle=`rgba(220,230,240,${.35*lluv})`;c.lineWidth=2;for(let k=0;k<140;k++){const x=(hs(k,51)*1200+t*120)%1200-60,y=((hs(k,52)+t*1.4)%1)*1300;c.beginPath();c.moveTo(x,y);c.lineTo(x-10,y+40);c.stroke()}}
  const er=1-pr(t,6.4,7.6);if(er>0){c.globalCompositeOperation='multiply';c.fillStyle=`rgba(255,${mix(255,150,er)|0},${mix(255,120,er)|0},1)`;c.fillRect(0,0,1080,1920);c.globalCompositeOperation='source-over'}
  c.restore()}
 // ---- desde el cielo: la costa; el mar se come la roca blanda y deja la dura: así nacen las calas ----
 if(mapa>0){c.save();c.globalAlpha*=mapa;
  const Y0=1120,DURA=[[0,150],[400,540],[820,960]];
  const dura=x=>DURA.reduce((m,[a,b])=>Math.max(m,cl(1-Math.max(a-x,x-b,0)/40)),0);
  const blanda=x=>1-dura(x);
  const prof=x=>250*mor*Math.pow(blanda(x),1.1)*(.9+.2*fbm(x*.01,4))*Math.pow(Math.sin(cl((x-((x<400)?110:(x<820?500:920)))/((x<400)?330:(x<820?360:200)))*Math.PI),.85);
  const yC=x=>Y0-prof(x)+6*(fbm(x*.04,5)-.5);
  // el mar
  const gm=c.createLinearGradient(0,800,0,1920);gm.addColorStop(0,'#2a86b0');gm.addColorStop(1,'#0d4a78');c.fillStyle=gm;c.fillRect(0,0,1080,1920);
  // la tierra: arriba; la roca dura más oscura
  c.save();c.beginPath();c.moveTo(-10,-10);c.lineTo(1090,-10);for(let x=1090;x>=-10;x-=4)c.lineTo(x,yC(x));c.closePath();c.clip();
  c.fillStyle='#b88a5a';c.fillRect(0,0,1080,1300);
  for(const[a,b]of DURA){const gd=c.createLinearGradient(a,0,b,0);gd.addColorStop(0,'rgba(60,40,32,0)');gd.addColorStop(.15,'rgba(60,40,32,.75)');gd.addColorStop(.85,'rgba(60,40,32,.75)');gd.addColorStop(1,'rgba(60,40,32,0)');c.fillStyle=gd;c.fillRect(a-40,0,b-a+80,1300)}
  for(let k=0;k<2600;k++){const x=hs(k,81)*1080,y=hs(k,82)*1250;c.fillStyle=hs(k,83)>.5?'rgba(255,235,200,.15)':'rgba(40,24,14,.2)';c.fillRect(x,y,3,3)}
  // barrancos que bajan hacia las calas
  c.strokeStyle='rgba(70,44,28,.55)';c.lineCap='round';for(const cx of[275,680,890]){for(let k=-1;k<=1;k++){c.lineWidth=k?3:6;c.beginPath();let x=cx+k*60,y=560;c.moveTo(x,y);for(let s=0;s<12;s++){x+=Math.sin(s*1.1+cx+k)*14-k*4;y+=46;c.lineTo(x,Math.min(y,yC(x)-10))}c.stroke()}}
  // sombra del acantilado a lo largo de la costa
  c.strokeStyle='rgba(30,18,10,.55)';c.lineWidth=26;c.beginPath();for(let x=-10;x<=1090;x+=4){const y=yC(x)-12;x<-5?c.moveTo(x,y):c.lineTo(x,y)}c.stroke();
  c.restore();
  // la arena dorada al fondo de cada cala, y el agua turquesa delante
  if(are>0){c.save();for(let x=0;x<1080;x+=3){const d=Math.pow(blanda(x),1.5)*prof(x)/250;if(d<.08)continue;const y=yC(x),w=70*are*d;const gs=c.createLinearGradient(0,y,0,y+w+120*d*are);gs.addColorStop(0,'#f4d690');gs.addColorStop(w/(w+120*d*are+1),'#e8c070');gs.addColorStop(Math.min(.99,w/(w+120*d*are+1)+.02),'rgba(90,225,210,.85)');gs.addColorStop(1,'rgba(90,225,210,0)');c.fillStyle=gs;c.fillRect(x,y,3,w+120*d*are)}c.restore()}
  // la línea de costa de antes, punteada
  const ant=pr(t,12.4,13.0)*(1-pr(t,18.6,19.2));if(ant>0){c.save();c.globalAlpha*=ant;c.setLineDash([16,12]);c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=3;c.beginPath();c.moveTo(0,Y0);c.lineTo(1080,Y0);c.stroke();c.setLineDash([]);c.font="italic 400 40px 'Instrument Serif',serif";c.fillStyle='#fff';c.textAlign='right';c.fillText('la costa de antes',990,Y0+50);c.restore()}
  // etiquetas: roca dura y roca blanda
  const et=pr(t,12.8,13.4)*(1-pr(t,15.4,16.0));if(et>0){c.save();c.globalAlpha*=et;c.font="600 30px 'Geist Mono',monospace";c.textAlign='center';c.fillStyle='#fff6e6';c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=10;c.fillText('ROCA DURA',470,Y0-40);c.fillText('ROCA BLANDA',700,Y0-250*mor-50);c.restore()}
  // las olas: llegan desde abajo y se doblan hacia dentro de las calas
  c.save();c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=3;for(let k=0;k<6;k++){const q=((t*.22+k/6)%1);c.globalAlpha=ap*mapa*Math.sin(q*Math.PI)*.8;c.beginPath();for(let x=0;x<=1080;x+=10){const y=mix(1900,yC(x)+16,q);x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}c.restore();
  c.save();c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=5;c.beginPath();for(let x=0;x<=1080;x+=4){const y=yC(x)+4+2*Math.sin(t*3+x*.08);x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();c.restore();
  c.restore()}
 }
 // enfrente: desde la arena, Fuerteventura y Lobos al otro lado de La Bocaina
 if(vista>0){c.save();c.globalAlpha*=vista;const HZ=1000;
  const g=c.createLinearGradient(0,0,0,HZ);g.addColorStop(0,'#3a5a8e');g.addColorStop(.7,'#f0b884');g.addColorStop(1,'#ffd9a0');c.fillStyle=g;c.fillRect(0,0,1080,HZ+2);
  brillo(560,HZ-90,260,[255,230,170],.6);c.fillStyle='#fff1d0';c.beginPath();c.arc(560,HZ-90,34,0,TAU);c.fill();
  // Fuerteventura: larga y baja; Lobos: pequeñita con su cono
  c.fillStyle='#8a6a78';c.beginPath();c.moveTo(-20,HZ);for(let x=-20;x<=1100;x+=10)c.lineTo(x,HZ-30-40*fbm(x*.008,9)-70*Math.exp(-(((x-860)/160)**2))-30*Math.exp(-(((x-300)/120)**2)));c.lineTo(1100,HZ);c.fill();
  c.fillStyle='#7a5a6a';c.beginPath();c.moveTo(150,HZ+2);c.quadraticCurveTo(180,HZ-40,215,HZ-52);c.quadraticCurveTo(250,HZ-40,300,HZ+2);c.fill();
  const gm=c.createLinearGradient(0,HZ,0,1500);gm.addColorStop(0,'#4a8ab0');gm.addColorStop(1,'#2aa8b0');c.fillStyle=gm;c.fillRect(0,HZ,1080,520);
  for(let k=0;k<40;k++){const y=HZ+10+k*k*.4,w=40+k*6;c.fillStyle=`rgba(255,240,200,${.35*(1-k/40)*(.6+.4*Math.sin(t*3+k))})`;c.fillRect(560-w/2+Math.sin(t*2+k)*10,y,w,2)}
  // la orilla y la arena dorada delante
  const gs=c.createLinearGradient(0,1480,0,1920);gs.addColorStop(0,'#f0cf88');gs.addColorStop(1,'#d8a85c');c.fillStyle=gs;c.beginPath();c.moveTo(0,1500);for(let x=0;x<=1080;x+=20)c.lineTo(x,1500+16*Math.sin(x*.012+t*.8));c.lineTo(1080,1920);c.lineTo(0,1920);c.fill();
  c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=5;c.beginPath();for(let x=0;x<=1080;x+=20)c.lineTo(x,1500+16*Math.sin(x*.012+t*.8));c.stroke();
  c.strokeStyle='rgba(160,110,50,.25)';c.lineWidth=3;for(let k=0;k<10;k++){c.beginPath();for(let x=0;x<=1080;x+=20)c.lineTo(x,1580+k*34+6*Math.sin(x*.03+k));c.stroke()}
  // los nombres
  const nm=pr(t,20.2,20.8)*(1-pr(t,22.0,22.4));if(nm>0){c.save();c.globalAlpha*=nm;c.font="600 30px 'Geist Mono',monospace";c.textAlign='center';c.fillStyle='#fff6e6';c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=8;c.fillText('FUERTEVENTURA',860,HZ-130);c.fillText('LOBOS',215,HZ-80);c.restore()}
  c.restore()}
 const fin=pr(t,20.6,22.3);if(fin>0){c.save();c.globalCompositeOperation='lighter';brillo(SOL[0],SOL[1],60+320*fin,[255,240,200],fin);c.restore()}
 c.restore();
 c.save();const gt=c.createLinearGradient(0,0,0,520);gt.addColorStop(0,`rgba(0,0,0,${.45*ap})`);gt.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gt;c.fillRect(0,0,W,520);c.restore();
 finLuz=t>=K.nace-.2;
}
// ---------- intro propia: calas de oro que se encienden a lo largo de la costa, una por latido ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
const CHISPAS=Array.from({length:60},()=>({a:rnd()*TAU,v:200+rnd()*700}));
function intro(t,tr){
 if(t>=4.4)return;
 const f=1-pr(t,3.6,4.4);
 c.save();c.globalCompositeOperation='lighter';
 c.strokeStyle=`rgba(120,180,220,${.25*f})`;c.lineWidth=2;c.beginPath();for(let x=60;x<=1020;x+=10)c.lineTo(x,1250-30*Math.sin((x-60)/960*Math.PI*4));c.stroke();
 LATS.forEach((b,i)=>{const k=pr(tr,b-.03,b+.2);if(k<=0)return;const x=120+i*120,y=1250-30*Math.sin((x-60)/960*Math.PI*4);const lt=Math.exp(-((tr-b)**2)*40);
  c.strokeStyle=`rgba(255,${210+30*lt|0},${130+60*lt|0},${(.4+.6*lt)*f*k})`;c.lineWidth=6;c.beginPath();c.arc(x,y-20,46,.15*Math.PI,.85*Math.PI);c.stroke();brillo(x,y,70,[255,200,110],.35*lt*f)});
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const RR=60+bum*900;const g2=c.createRadialGradient(540,1250,0,540,1250,RR);g2.addColorStop(0,`rgba(255,250,225,${bum})`);g2.addColorStop(.3,`rgba(255,205,120,${.6*bum})`);g2.addColorStop(1,'rgba(200,150,60,0)');c.fillStyle=g2;c.fillRect(540-RR,1250-RR,2*RR,2*RR);
  for(const s of CHISPAS){const q=pr(t,3.6,4.4);c.globalAlpha=(1-q);c.drawImage(SP_CAL,540+Math.cos(s.a)*s.v*q-6,1250+Math.sin(s.a)*s.v*q-6,12,12)}}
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
