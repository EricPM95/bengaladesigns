// ============================================================================
//  JUTRIP · Película del emblema oculto · EL GOLFO
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: el-golfo.mp3
//
//  Uso:
//    import { crearPelicula } from './el-golfo.js';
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
 {a:4.4,b:7.4,sup:'En la orilla',txt:'Nace un volcán junto al mar<br>y el agua lo hace <i>explotar</i>.'},
 {a:8.0,b:11.4,sup:'Capa a capa',txt:'La ceniza levanta un cráter<br>de <i>rayas de colores</i>.'},
 {a:12.0,b:15.4,sup:'Siglos de olas',txt:'El mar se come<br><i>medio cráter</i>.'},
 {a:16.0,b:19.3,sup:'El charco',txt:'Dentro queda agua de mar,<br>que entra <i>por debajo de la arena</i>.'},
 {a:19.9,b:22.5,sup:'Verde esmeralda',txt:'Unas <i>algas</i> la tiñen de verde,<br>junto a la arena negra.'}];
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
export const EMBLEMA = 'el_golfo';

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
// ---------- El Golfo: un volcán nace en la orilla, el agua lo hace explotar, la ceniza forma un cráter de rayas, el mar se come la mitad y dentro queda el charco verde ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false;
const CC=[640,1210],RX=380,RY=150;           // el cráter
const LAGO=[650,1240];
const CEN=()=>finLuz?LAGO:[CX,960];
const HOR=760;
function hs(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return mix(mix(hs(xi,yi),hs(xi+1,yi),u),mix(hs(xi,yi+1),hs(xi+1,yi+1),u),v)}
function fbm(x,y){return .55*vn(x,y)+.28*vn(x*2.1,y*2.1)+.17*vn(x*4.3,y*4.3)}
const E=(a,r=1)=>[CC[0]+Math.cos(a)*RX*r,CC[1]+Math.sin(a)*RY*r];
const HB=a=>150+150*Math.max(0,-Math.sin(a))+70*(fbm(a*4,1)-.5);     // altura de la pared de atrás
const HF=a=>70+30*(fbm(a*4,2)-.5);                                   // altura de la pared de delante (vista por fuera)
// las rayas de la pared: rojo, ocre, marrón, negro, como capas de ceniza
const CAPAS=Array.from({length:30},(_,k)=>[[150,70,48],[176,124,80],[112,74,56],[62,50,46],[160,96,62],[138,108,84],[96,60,48]][Math.floor(hs(k,3)*7)]);
// la orilla: el mar ocupa la izquierda y abajo
const ORILLA=[[250,HOR],[300,900],[330,1080],[420,1250],[560,1390],[760,1480],[1080,1560]];
function orilla(){c.beginPath();c.moveTo(-50,HOR);ORILLA.forEach(([x,y])=>c.lineTo(x,y));c.lineTo(1130,1560);c.lineTo(1130,2000);c.lineTo(-50,2000);c.closePath()}
// tierra de alrededor (se pinta una vez)
const TERR=document.createElement('canvas');TERR.width=1080;TERR.height=1920;
(function(){const g=TERR.getContext('2d'),im=g.createImageData(1080,1920),d=im.data;for(let y=HOR-60;y<1920;y++)for(let x=0;x<1080;x++){const i=(y*1080+x)*4,n=fbm(x*.01,y*.02),m=.6+.5*fbm(x*.08,y*.12);d[i]=mix(96,150,n)*m;d[i+1]=mix(70,96,n)*m;d[i+2]=mix(56,66,n)*m;d[i+3]=255}g.putImageData(im,0,0)})();
const CHORROS=Array.from({length:26},()=>({a:-Math.PI/2+(rnd()-.5)*1.5,v:.6+rnd()*.7,o:rnd()}));
const VAPOR=Array.from({length:40},()=>({x:(rnd()-.5)*300,v:.5+rnd()*.6,o:rnd(),r:.6+rnd()*.9}));
const ALGAS=Array.from({length:160},()=>({a:rnd()*TAU,r:Math.sqrt(rnd()),o:rnd()}));
function brillo(x,y,r,col,a){if(a<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col[0]},${col[1]},${col[2]},${a})`);g.addColorStop(1,`rgba(${col[0]},${col[1]},${col[2]},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function cielo(t){c.fillStyle='#03060a';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
function suelo(t){}
// una pared con rayas: puntos de la base y de arriba, a lo largo de los ángulos
function pared(a0,a1,base,top,frac,sombra){if(a1<=a0||frac<=0)return;const N=60,B=[],T=[];for(let i=0;i<=N;i++){const a=mix(a0,a1,i/N);B.push(base(a));const tp=top(a),tap=Math.min(1,(i/N)/.1,((N-i)/N)/.1);T.push([mix(B[i][0],tp[0],.25+.75*tap),mix(B[i][1],tp[1],.25+.75*tap)])}
 c.save();c.beginPath();B.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));for(let i=N;i>=0;i--){const[x,y]=T[i];c.lineTo(mix(B[i][0],x,frac),mix(B[i][1],y,frac)+6*Math.sin(i*1.7)*frac)}c.closePath();c.clip();
 const NC=CAPAS.length;for(let k=0;k<NC;k++){const f0=k/NC;if(f0>frac)break;c.beginPath();for(let i=0;i<=N;i++){const f=cl(f0+.5/NC+.025*Math.sin(i*.35+k*1.3)+.02*(fbm(i*.1,k)-.5));const x=mix(B[i][0],T[i][0],f),y=mix(B[i][1],T[i][1],f);i?c.lineTo(x,y):c.moveTo(x,y)}const col=CAPAS[k],sh=sombra*(.9+.2*hs(k,5));c.strokeStyle=`rgb(${col.map(v=>Math.min(255,v*sh)|0)})`;c.lineWidth=30;c.stroke()}
 // barrancos de la lluvia: bajan por la pared
 for(let i=0;i<N;i++){const w=hs(i,a0*10+3);if(w<.35)continue;c.strokeStyle=`rgba(30,18,12,${.1+.15*w})`;c.lineWidth=1.5+3*w;c.beginPath();c.moveTo(mix(B[i][0],T[i][0],frac),mix(B[i][1],T[i][1],frac));c.quadraticCurveTo(mix(B[i][0],T[i][0],.5)+8*(w-.5),mix(B[i][1],T[i][1],.5),B[i][0],B[i][1]);c.stroke()}
 // grano de la roca
 for(let k=0;k<700;k++){const i=Math.floor(hs(k,7)*N),f=hs(k,8)*frac,x=mix(B[i][0],T[i][0],f)+(hs(k,9)-.5)*20,y=mix(B[i][1],T[i][1],f);c.fillStyle=hs(k,10)>.5?'rgba(255,240,220,.12)':'rgba(0,0,0,.18)';c.fillRect(x,y,3,2)}
 // luz de arriba en el borde
 c.strokeStyle='rgba(255,230,200,.35)';c.lineWidth=4;c.beginPath();for(let i=0;i<=N;i++){const x=mix(B[i][0],T[i][0],frac),y=mix(B[i][1],T[i][1],frac)+6*Math.sin(i*1.7)*frac;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();
 c.restore()}
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const ap=pr(t,3.6,4.4);
 const erup=pr(t,3.8,4.4)*(1-pr(t,10.8,12.0)),capa=eio(pr(t,4.4,11.4)),ero=eio(pr(t,12.0,15.4)),agua=eio(pr(t,15.8,18.8)),verde=eio(pr(t,19.8,21.4));
 c.save();c.globalAlpha=ap;
 const zz=1+.1*eio(pr(t,19.4,22.3));c.translate(LAGO[0],LAGO[1]);c.scale(zz,zz);c.translate(-LAGO[0],-LAGO[1]);
 // cielo y mar
 const g=c.createLinearGradient(0,0,0,HOR);g.addColorStop(0,'#5c8fc4');g.addColorStop(1,'#f2dcc0');c.fillStyle=g;c.fillRect(-200,-200,1480,HOR+202);
 c.drawImage(TERR,0,0);
 // montaña al fondo, a la derecha
 c.fillStyle='#8a6450';c.beginPath();c.moveTo(560,HOR);for(let x=560;x<=1280;x+=20)c.lineTo(x,HOR-40-80*fbm(x*.005,3)*cl((x-560)/200));c.lineTo(1280,HOR+40);c.lineTo(560,HOR+40);c.fill();
 c.save();orilla();c.clip();const gm=c.createLinearGradient(0,HOR,0,1920);gm.addColorStop(0,'#5a86b0');gm.addColorStop(.2,'#1f5a8a');gm.addColorStop(1,'#0e3a62');c.fillStyle=gm;c.fillRect(-60,HOR,1200,1300);
 // olas que llegan a la orilla
 c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2;for(let k=0;k<70;k++){const y=HOR+10+Math.pow(hs(k,1),1.3)*1150,f=(y-HOR)/1150,x=((hs(k,2)*1300+t*(10+40*f))%1300)-200;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+20+40*f,y-3,x+40+90*f,y);c.stroke()}
 c.restore();
 // la espuma en la orilla
 c.save();c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=5;c.beginPath();ORILLA.forEach(([x,y],k)=>{const o=6*Math.sin(t*1.8+k);k?c.lineTo(x+o,y+o):c.moveTo(x+o,y+o)});c.stroke();c.restore();
 // la playa de arena negra (aparece cuando el mar ya ha abierto el cráter)
 const pl=pr(t,13.4,15.4);if(pl>0){c.save();c.globalAlpha*=pl;c.fillStyle='#1e1c1c';c.beginPath();const OR=ORILLA.slice(1,6);OR.forEach(([x,y],k)=>k?c.lineTo(x,y):c.moveTo(x,y));for(let k=OR.length-1;k>=0;k--){const[x,y]=OR[k];c.lineTo(x+110,y-50)}c.closePath();c.fill();
  for(let k=0;k<200;k++){const q=hs(k,41)*4,i=Math.floor(q),f=q-i,P=ORILLA.slice(1,6),x=mix(P[i][0],P[i+1][0],f)+hs(k,42)*100,y=mix(P[i][1],P[i+1][1],f)-hs(k,42)*45;c.fillStyle=`rgba(${hs(k,43)>.85?120:200},${hs(k,43)>.85?160:200},${hs(k,43)>.85?90:210},.35)`;c.fillRect(x,y,2,2)}c.restore()}
 // el suelo dentro del cráter
 if(capa>0){c.save();c.globalAlpha*=cl(capa*3);const gs=c.createRadialGradient(CC[0],CC[1],10,CC[0],CC[1],RX);gs.addColorStop(0,'#3a2c26');gs.addColorStop(1,'rgba(70,50,40,0)');c.fillStyle=gs;c.beginPath();c.ellipse(CC[0],CC[1],RX*1.05,RY*1.05,0,0,TAU);c.fill();c.restore()}
 // la pared de atrás, por dentro (lo que se ve desde el mirador); el mar se come su lado izquierdo
 const a0=Math.PI+.55*Math.PI*ero*.55;
 pared(a0,2*Math.PI+.12,a=>E(a,.92),a=>{const[x,y]=E(a,1.22);return[x,y-HB(a)]},capa,1);
 // la laguna: el agua de mar entra por debajo de la arena y la llena; las algas la ponen verde
 if(agua>0){c.save();const rx=250*agua,ry=90*agua;c.beginPath();for(let k=0;k<=40;k++){const a=k/40*TAU,r=1+.08*Math.sin(a*3+1);c.lineTo(LAGO[0]+Math.cos(a)*rx*r,LAGO[1]+Math.sin(a)*ry*r)}c.closePath();
  const col=[mix(50,40,verde),mix(120,170,verde),mix(170,60,verde)];const gl=c.createRadialGradient(LAGO[0]-40,LAGO[1]-20,10,LAGO[0],LAGO[1],rx);gl.addColorStop(0,`rgb(${col.map(v=>Math.min(255,v*1.35)|0)})`);gl.addColorStop(1,`rgb(${col.map(v=>v*.7|0)})`);c.fillStyle=gl;c.fill();c.clip();
  c.strokeStyle=`rgba(255,255,255,${.25})`;c.lineWidth=2;for(let k=0;k<8;k++){c.beginPath();const yy=LAGO[1]-ry+k*ry/4;for(let xx=LAGO[0]-rx;xx<=LAGO[0]+rx;xx+=10)c.lineTo(xx,yy+3*Math.sin(xx*.04+t*1.5+k));c.stroke()}
  // las algas: puntitos verdes que se extienden desde el centro
  if(verde>0)for(const p of ALGAS){if(p.r>verde*1.1)continue;const x=LAGO[0]+Math.cos(p.a)*p.r*rx*.95,y=LAGO[1]+Math.sin(p.a)*p.r*ry*.95;c.fillStyle=`rgba(120,230,120,${.5*(.5+.5*Math.sin(t*3+p.o*9))})`;c.fillRect(x,y,3,2)}
  c.restore();c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=2;c.beginPath();c.ellipse(LAGO[0],LAGO[1],rx,ry,0,0,TAU);c.stroke()}
 // el agua que pasa por debajo de la arena: flechas azules desde el mar
 const fl=pr(t,15.6,16.2)*(1-pr(t,19.0,19.8));if(fl>0){c.save();c.globalAlpha*=fl;c.strokeStyle='rgba(120,200,255,.95)';c.lineWidth=6;c.lineCap='round';c.setLineDash([14,16]);c.lineDashOffset=-t*60;
  for(const[x0,y0]of[[360,1150],[440,1290],[560,1370]]){c.beginPath();c.moveTo(x0-60,y0+40);c.quadraticCurveTo(x0+40,y0+30,LAGO[0]-120+(x0-360)*.4,LAGO[1]+20);c.stroke()}
  c.setLineDash([]);c.font="600 30px 'Geist Mono',monospace";c.fillStyle='#e6f4ff';c.shadowColor='#000';c.shadowBlur=8;c.fillText('el mar entra por debajo',150,1500);c.restore()}
 // la pared de delante (por fuera): se forma con la ceniza y el mar se la come
 const a1=Math.PI*(1-ero);
 pared(0,a1,a=>E(a,1.25),a=>{const[x,y]=E(a,1.02);return[x,y-HF(a)]},capa,.7);
 // las olas rompiendo contra el cráter mientras lo deshacen
 if(ero>0&&ero<1){c.save();c.globalCompositeOperation='lighter';for(let k=0;k<6;k++){const a=a1+(k-3)*.08,[x,y]=E(a,1.15);brillo(x,y-30,60,[255,255,255],.35*(.5+.5*Math.sin(t*6+k)))}c.restore()}
 // la erupción en la orilla: el mar choca con el magma y salen chorros negros de ceniza y nubes de vapor
 if(erup>0){const[x,y]=[CC[0],CC[1]-30];c.save();
  for(const p of CHORROS){const q=((t*p.v+p.o)%1),L=700*q*p.v;c.strokeStyle=`rgba(40,34,32,${.55*erup*(1-q)})`;c.lineWidth=20*(1-q)+4;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(p.a)*L*.6,y+Math.sin(p.a)*L*.6,x+Math.cos(p.a)*L+L*.2*Math.cos(p.a),y+Math.sin(p.a)*L+L*L*.0005);c.stroke()}
  for(const p of VAPOR){const q=((t*.4*p.v+p.o)%1),r=(60+160*q)*p.r;const gx=x+p.x*(.4+q),gy=y-q*780;const gv=c.createRadialGradient(gx,gy,0,gx,gy,r);gv.addColorStop(0,`rgba(250,250,250,${.4*erup*(1-q)})`);gv.addColorStop(1,'rgba(250,250,250,0)');c.fillStyle=gv;c.fillRect(gx-r,gy-r,2*r,2*r)}
  c.globalCompositeOperation='lighter';brillo(x,y,140,[255,120,50],.5*erup*(.7+.3*Math.sin(t*9)));c.restore()}
 // al final: brillo de la tarde y la luz nace en el charco verde
 const fin=pr(t,20.6,22.3);if(fin>0){c.save();c.globalCompositeOperation='lighter';brillo(LAGO[0],LAGO[1],60+320*fin,[220,255,200],fin);c.restore()}
 c.restore();
 c.save();const gt=c.createLinearGradient(0,0,0,520);gt.addColorStop(0,`rgba(0,0,0,${.45*ap})`);gt.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gt;c.fillRect(0,0,W,520);c.restore();
 finLuz=t>=K.nace-.2;
}
// ---------- intro propia: olas de espuma que llegan a la arena negra, una por latido ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
const CHISPAS=Array.from({length:60},()=>({a:rnd()*TAU,v:200+rnd()*700}));
function intro(t,tr){
 if(t>=4.4)return;
 const f=1-pr(t,3.6,4.4);
 c.save();
 LATS.forEach((b,i)=>{const k=pr(tr,b-.05,b+.9);if(k<=0||k>=1)return;const y=mix(1500,1250,eo(k))-i*10,a=(1-k)*f,w=mix(200,520,eo(k));
  c.strokeStyle=`rgba(230,245,255,${.85*a})`;c.lineWidth=5*(1-k)+1.5;c.beginPath();for(let x=-w;x<=w;x+=12){const yy=y-Math.cos(x/w*Math.PI/2)*40;x===-w?c.moveTo(540+x,yy):c.lineTo(540+x,yy)}c.stroke();
  c.strokeStyle=`rgba(120,200,255,${.3*a})`;c.lineWidth=14;c.stroke()});
 c.globalCompositeOperation='lighter';
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const RR=60+bum*900;const g2=c.createRadialGradient(640,1210,0,640,1210,RR);g2.addColorStop(0,`rgba(230,255,240,${bum})`);g2.addColorStop(.3,`rgba(80,220,170,${.6*bum})`);g2.addColorStop(1,'rgba(20,120,90,0)');c.fillStyle=g2;c.fillRect(640-RR,1210-RR,2*RR,2*RR);
  for(const s of CHISPAS){const q=pr(t,3.6,4.4);c.globalAlpha=(1-q);c.drawImage(SP_CAL,640+Math.cos(s.a)*s.v*q-6,1210+Math.sin(s.a)*s.v*q-6,12,12)}}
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
