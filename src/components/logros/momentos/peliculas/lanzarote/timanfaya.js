// ============================================================================
//  JUTRIP · Película del emblema oculto · TIMANFAYA
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: timanfaya.mp3
//
//  Uso:
//    import { crearPelicula } from './timanfaya.js';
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
 {a:4.4,b:7.4,sup:'1 de septiembre de 1730',txt:'Bajo Lanzarote, el magma sube<br>y <i>la tierra se abre</i>.'},
 {a:8.0,b:11.4,sup:'Seis años de fuego',txt:'Nacen decenas de volcanes.<br>La lava cubre <i>un cuarto de la isla</i>.'},
 {a:12.0,b:15.4,sup:'Hoy, bajo tus pies',txt:'El calor sigue ahí:<br>a 13 metros, <i>600 grados</i>.'},
 {a:16.0,b:19.3,sup:'Prueba de fuego',txt:'Echan agua por un tubo…<br>y vuelve como <i>géiser</i>.'},
 {a:19.9,b:22.5,sup:'Timanfaya',txt:'Aquí la tierra<br><i>aún respira</i>.'}];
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
export const EMBLEMA = 'timanfaya';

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
// ---------- Timanfaya: el paisaje arriba y la tierra cortada abajo; el magma sube, se abre la grieta, nacen los volcanes, el calor que queda y el géiser explicado ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false;
const HOR=880,FR0=1050,TUBO=[700,1050],HONDO=1450;   // horizonte, borde del corte, el tubo y los 13 metros
const HOYO=[700,1050];
const CEN=()=>finLuz?HOYO:[CX,960];
function hs(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return mix(mix(hs(xi,yi),hs(xi+1,yi),u),mix(hs(xi,yi+1),hs(xi+1,yi+1),u),v)}
function fbm(x,y){return .55*vn(x,y)+.28*vn(x*2.1,y*2.1)+.17*vn(x*4.3,y*4.3)}
function lienzo(){const k=document.createElement('canvas');k.width=1080;k.height=1920;return k}
// lo que se pinta una vez: campos de antes, malpaís negro, y el corte de la tierra con sus capas
const CAMPOS=lienzo(),MALP=lienzo(),CORTE=lienzo();
(function(){const a=CAMPOS.getContext('2d'),A=a.createImageData(1080,1920),b=MALP.getContext('2d'),B=b.createImageData(1080,1920),k2=CORTE.getContext('2d'),C=k2.createImageData(1080,1920);
 for(let y=HOR;y<1920;y++)for(let x=0;x<1080;x++){const i=(y*1080+x)*4;
  if(y<FR0+2){const p=(y-HOR)/(FR0-HOR),sx=(x-540)/(.25+.75*p)+540,sy=1/(.05+p);
   // campos: parcelas de tierra y verde con muros de piedra (en perspectiva)
   const px=Math.floor(sx/140),py=Math.floor(sy*3),f=hs(px,py),bor=(Math.abs(((sx/140)%1+1)%1-.5)>.47)||(Math.abs(((sy*3)%1+1)%1-.5)>.46);
   let r=f>.6?120:150,g=f>.6?130:112,bb=f>.6?70:76;const n=.8+.35*fbm(sx*.03,sy*4);if(bor){r=70;g=60;bb=52}
   A.data[i]=r*n;A.data[i+1]=g*n;A.data[i+2]=bb*n;A.data[i+3]=255;
   const m=.5+.9*Math.pow(1-Math.abs(2*fbm(sx*.02,sy*3)-1),3)+.4*fbm(sx*.1,sy*12);B.data[i]=34*m;B.data[i+1]=30*m;B.data[i+2]=29*m;B.data[i+3]=255}
  else{// el corte: capas de coladas antiguas, cada una de un tono
   const n=fbm(x*.01,y*.03),cap=Math.floor((y+40*Math.sin(x*.006)+60*n)/70),P=[[70,50,40],[48,38,34],[88,58,42],[40,32,30],[76,44,34]][((cap%5)+5)%5];
   const k=.65+.5*fbm(x*.08,y*.12);const poro=hs(Math.floor(x/5),Math.floor(y/5))>.985?.45:1;C.data[i]=P[0]*k*poro;C.data[i+1]=P[1]*k*poro;C.data[i+2]=P[2]*k*poro;C.data[i+3]=255}}
 a.putImageData(A,0,0);b.putImageData(B,0,0);k2.putImageData(C,0,0)})();
const ESTR=Array.from({length:140},()=>[rnd()*1080,rnd()*820,rnd()]);
// el pueblo: casas blancas en la llanura, a la izquierda
const CASAS=Array.from({length:12},(_,i)=>{const y=920+hs(i,3)*100,p=(y-HOR)/(FR0-HOR);return{x:130+hs(i,4)*300*(.6+.4*p),y,s:.35+.65*p}}).sort((a,b)=>a.y-b.y);
// los volcanes nacen en fila, siguiendo la grieta (de lejos a cerca)
const GRIETA=[[300,892],[620,1040]];
const CONOS=[[250,905,.9,0],[420,898,1.2,1],[620,908,.8,2],[790,900,1.1,0],[940,912,.9,1],[330,950,1.0,2],[860,965,1.25,1],[560,1000,1.1,0]].map(([x,y,h,tipo],i)=>({x,y,s:.3+.7*(y-HOR)/(FR0-HOR),h,tipo,t0:8.0+i*.42})).sort((a,b)=>a.y-b.y);
const VAP=Array.from({length:90},()=>({o:rnd(),dx:(rnd()-.5)*1,r:.6+rnd()*.8,v:.7+rnd()*.6}));
function brillo(x,y,r,col,a){if(a<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col[0]},${col[1]},${col[2]},${a})`);g.addColorStop(1,`rgba(${col[0]},${col[1]},${col[2]},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function cielo(t){c.fillStyle='#050304';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
function suelo(t){}
function cono(o,t,frio,a){const{x,y,s,tipo}=o,h=o.h*290*s*a,w=360*s*(.55+.45*a);if(a<=0)return;
 const PAL=[[[176,74,44],[120,46,30]],[[150,96,58],[96,60,38]],[[92,58,48],[54,36,32]]][tipo];
 const A=[mix(46,PAL[0][0],frio),mix(30,PAL[0][1],frio),mix(26,PAL[0][2],frio)],B=[mix(22,PAL[1][0],frio),mix(14,PAL[1][1],frio),mix(12,PAL[1][2],frio)];
 const g=c.createLinearGradient(x-w/2,y-h,x+w/2,y);g.addColorStop(0,`rgb(${A.map(v=>v|0)})`);g.addColorStop(1,`rgb(${B.map(v=>v|0)})`);
 // ladera suave y un cráter ancho arriba
 const cw=w*.13;c.fillStyle=g;c.beginPath();c.moveTo(x-w/2,y);c.bezierCurveTo(x-w*.26,y-h*.25,x-cw*1.8,y-h*.92,x-cw,y-h);c.quadraticCurveTo(x,y-h+8*s,x+cw,y-h);c.bezierCurveTo(x+cw*1.8,y-h*.92,x+w*.26,y-h*.25,x+w/2,y);c.closePath();c.fill();
 c.strokeStyle='rgba(0,0,0,.16)';c.lineWidth=1.6*s;for(let k=0;k<7;k++){const u=(k+.5)/7-.5;c.beginPath();c.moveTo(x+u*cw*2,y-h+4*s);c.quadraticCurveTo(x+u*w*.55,y-h*.45,x+u*w*.95,y);c.stroke()}
 c.fillStyle=`rgba(255,240,220,${.1})`;c.beginPath();c.moveTo(x-cw,y-h);c.quadraticCurveTo(x-w*.3,y-h*.5,x-w*.42,y-2);c.lineTo(x-w*.36,y-2);c.quadraticCurveTo(x-w*.22,y-h*.5,x-cw*.7,y-h+2);c.fill();
 const viv=1-frio;c.fillStyle=`rgb(${mix(255,30,frio)|0},${mix(140,20,frio)|0},${mix(50,18,frio)|0})`;c.beginPath();c.ellipse(x,y-h+3*s,cw*.9,5*s+1,0,0,TAU);c.fill();
 if(viv>0){c.save();c.globalCompositeOperation='lighter';brillo(x,y-h,70*s+20,[255,110,30],.7*viv);
  for(let k=0;k<16;k++){const q=((t*1.3+hs(k,o.x))%1),ang=-Math.PI/2+(hs(k,o.y)-.5)*.9,v=150*s*o.h;const px=x+Math.cos(ang)*v*q*1.2,py=y-h+Math.sin(ang)*v*q*2+v*q*q*2;c.fillStyle=`rgba(255,${170-80*q|0},50,${viv*(1-q)})`;c.beginPath();c.arc(px,py,(2.5+3*s)*(1-q*.5),0,TAU);c.fill()}
  c.restore()}}
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const ap=pr(t,3.6,4.4);
 const fuego=pr(t,5.8,6.4)*(1-pr(t,11.4,12.6)),frio=pr(t,11.4,12.6),dia=pr(t,11.6,12.8)*(1-pr(t,19.4,21)),tarde=pr(t,19.4,21);
 c.save();c.globalAlpha=ap;
 // el cielo: noche, rojo de fuego, día azul y atardecer
 const top=[mix(mix(mix(6,40,fuego),70,dia),60,tarde),mix(mix(mix(8,10,fuego),130,dia),40,tarde),mix(mix(mix(22,12,fuego),200,dia),80,tarde)];
 const bot=[mix(mix(mix(20,220,fuego),200,dia),255,tarde),mix(mix(mix(20,70,fuego),225,dia),150,tarde),mix(mix(mix(40,30,fuego),240,dia),90,tarde)];
 const g=c.createLinearGradient(0,0,0,HOR);g.addColorStop(0,`rgb(${top.map(v=>v|0)})`);g.addColorStop(1,`rgb(${bot.map(v=>v|0)})`);c.fillStyle=g;c.fillRect(0,0,1080,HOR+2);
 const noche=1-Math.max(fuego,dia,tarde);if(noche>0)for(const[x,y,b]of ESTR){c.fillStyle=`rgba(240,235,255,${noche*(.3+.6*b)})`;c.fillRect(x,y,b>.8?3:2,b>.8?3:2)}
 // humo del volcán
 if(fuego>0){c.save();for(let k=0;k<10;k++){const x=300+k*40+Math.sin(t*.4+k)*30,y=820-((t*40+k*90)%700),r=120+k*12;const gh=c.createRadialGradient(x,y,0,x,y,r);gh.addColorStop(0,`rgba(40,26,24,${.3*fuego})`);gh.addColorStop(1,'rgba(40,26,24,0)');c.fillStyle=gh;c.fillRect(x-r,y-r,2*r,2*r)}c.restore()}
 // montañas lejanas
 c.fillStyle=`rgb(${mix(18,120,dia)|0},${mix(16,110,dia)|0},${mix(26,120,dia)|0})`;c.beginPath();c.moveTo(0,HOR);for(let x=0;x<=1080;x+=20)c.lineTo(x,HOR-20-30*fbm(x*.006,2)-40*Math.exp(-(((x-880)/120)**2)));c.lineTo(1080,HOR);c.fill();
 // la llanura: campos de antes; la lava la va cubriendo y queda el malpaís
 c.drawImage(CAMPOS,0,0);
 const cub=eio(pr(t,8.6,11.6));
 if(cub>0){c.save();c.beginPath();c.moveTo(1100,FR0);for(let y=FR0;y>=HOR;y-=6){const p=(y-HOR)/(FR0-HOR);c.lineTo(mix(700,-120,cub)+60*Math.sin(y*.09+1)+40*fbm(y*.05,t*.2)-80*p*(1-cub),y)}
  c.lineTo(1100,HOR);c.lineTo(1100,FR0);c.closePath();c.clip();c.drawImage(MALP,0,0);
  if(frio<1){c.globalCompositeOperation='lighter';c.fillStyle=`rgba(255,90,20,${.45*(1-frio)})`;c.fillRect(0,HOR,1080,FR0-HOR);for(let k=0;k<40;k++){const x=hs(k,21)*1080,y=HOR+hs(k,22)*(FR0-HOR);c.strokeStyle=`rgba(255,180,80,${.5*(1-frio)})`;c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(x+30*(hs(k,23)-.5),y+8);c.stroke()}}
  c.restore()}
 // el pueblo (las casas desaparecen bajo la lava)
 for(const h of CASAS){const xl=mix(700,-120,cub)+60*Math.sin(h.y*.09+1);const tap=cl((h.x-xl+30)/40);const a=1-tap;if(a<=0)continue;const s=h.s;c.save();c.globalAlpha*=a;c.fillStyle='rgba(0,0,0,.3)';c.fillRect(h.x-12*s+4,h.y-16*s+3,26*s,16*s);c.fillStyle='#ece6da';c.fillRect(h.x-13*s,h.y-18*s,26*s,18*s);c.fillStyle='#5a4a3a';c.fillRect(h.x-3*s,h.y-10*s,6*s,10*s);
  const lw=(1-fuego*.0)*(1-dia);if(lw>0){c.fillStyle=`rgba(255,200,110,${lw*.8})`;c.fillRect(h.x+5*s,h.y-14*s,4*s,4*s)}c.restore()}
 // la grieta que se abre en la llanura
 const gr=eio(pr(t,5.9,6.8));if(gr>0&&frio<1){c.save();c.globalCompositeOperation='lighter';const[a,b]=GRIETA;const ex=mix(b[0],a[0],gr),ey=mix(b[1],a[1],gr);c.strokeStyle=`rgba(255,200,90,${1-frio})`;c.lineWidth=5;c.shadowColor='#ff6020';c.shadowBlur=30;c.beginPath();c.moveTo(b[0],b[1]);for(let q=0;q<=1;q+=.05){c.lineTo(mix(b[0],ex,q)+Math.sin(q*30)*6,mix(b[1],ey,q))}c.stroke();
  // cortina de fuego a lo largo de la grieta
  for(let k=0;k<40;k++){const q=hs(k,31)*gr,x=mix(b[0],a[0],q),y=mix(b[1],a[1],q),p=(y-HOR)/(FR0-HOR),hh=(60+80*hs(k,32))*(.3+.7*p)*(.6+.4*Math.sin(t*8+k))*(1-pr(t,8.0,9.0));if(hh>0)brillo(x,y-hh*.5,hh*.6,[255,130,40],.5*(1-frio))}c.restore()}
 // los volcanes
 for(const o of CONOS)cono(o,t,frio,eo(pr(t,o.t0,o.t0+1.4)));
 // ---- el corte: lo que hay debajo ----
 c.drawImage(CORTE,0,FR0,1080,1920-FR0,0,FR0,1080,1920-FR0);
 // una capa nueva de lava negra encima, después de la erupción
 const capa=pr(t,9.0,11.0);if(capa>0){c.fillStyle=`rgba(20,18,17,${capa})`;c.fillRect(0,FR0,1080,40*capa)}
 // la cámara de magma abajo del todo
 const vivo=1-.55*frio;c.save();c.globalCompositeOperation='lighter';brillo(540,1960,520,[255,80,20],.75*vivo);brillo(540,1960,260,[255,200,120],.5*vivo);c.restore();
 // el magma sube por una grieta hasta la superficie
 const sb=eio(pr(t,3.9,6.0));if(sb>0){c.save();c.lineCap='round';const yy=mix(1900,FR0,sb);c.beginPath();c.moveTo(540,1900);for(let y=1900;y>=yy;y-=20)c.lineTo(540+Math.sin(y*.02)*24+Math.sin(y*.051)*10,y);
  const col=frio<1?`rgba(255,${mix(140,60,frio)|0},40,${mix(1,.0,frio)})`:'rgba(0,0,0,0)';c.strokeStyle=`rgba(${mix(255,30,frio)|0},${mix(110,22,frio)|0},${mix(30,20,frio)|0},1)`;c.lineWidth=mix(20,16,frio);c.stroke();c.strokeStyle=`rgba(255,${mix(200,60,frio)|0},120,${1-frio})`;c.lineWidth=6;c.stroke();
  if(frio<1){c.globalCompositeOperation='lighter';c.strokeStyle=`rgba(255,70,10,${.35*(1-frio)})`;c.lineWidth=50;c.shadowColor='#ff3000';c.shadowBlur=40;c.stroke()}c.restore()}
 // hoy: el calor que queda — una mancha caliente que sube hasta el tubo, y la regla de profundidad
 const cal=pr(t,12.0,13.2);if(cal>0){c.save();c.globalCompositeOperation='lighter';const pul=.85+.15*Math.sin(t*2.2);brillo(TUBO[0],1700,560,[255,90,30],.55*cal*pul);brillo(TUBO[0],HONDO+60,260,[255,140,60],.5*cal*pul);
  // ondas de calor que suben
  c.strokeStyle=`rgba(255,170,90,${.35*cal})`;c.lineWidth=3;for(let k=0;k<7;k++){const x=TUBO[0]-180+k*60,y0=HONDO+80-((t*60+k*50)%380);c.beginPath();for(let y=y0;y>y0-90;y-=6)c.lineTo(x+8*Math.sin(y*.08+k),y);c.stroke()}c.restore();
  // la regla
  const rg=pr(t,12.4,13.4);c.save();c.globalAlpha*=rg;c.strokeStyle='rgba(255,240,220,.9)';c.lineWidth=3;c.beginPath();c.moveTo(110,FR0);c.lineTo(110,mix(FR0,HONDO,rg));c.stroke();
  for(const[y,txt,sub]of[[FR0,'0 m',''],[HONDO,'−13 m','600 °C']]){if(y>mix(FR0,HONDO,rg)+1)continue;c.beginPath();c.moveTo(96,y);c.lineTo(124,y);c.stroke();c.font="600 40px 'Geist Mono',monospace";c.fillStyle='#fff1dc';c.shadowColor='#000';c.shadowBlur=10;c.fillText(txt,140,y+14);if(sub){c.font="400 italic 84px 'Instrument Serif',serif";c.fillStyle='#FFB25A';c.fillText(sub,140,y+100)}}
  // línea punteada a los 13 metros
  c.setLineDash([12,12]);c.strokeStyle='rgba(255,200,140,.5)';c.lineWidth=2;c.beginPath();c.moveTo(130,HONDO);c.lineTo(1000,HONDO);c.stroke();c.setLineDash([]);
  c.font="600 30px 'Geist Mono',monospace";c.fillStyle='rgba(255,220,180,.85)';c.textAlign='center';c.fillText('magma · a 2–4 km',540,1880);c.restore()}
 // la prueba: el tubo, el agua que baja, se convierte en vapor y sale disparada
 const tb=pr(t,15.6,16.2);if(tb>0){const[x]=TUBO,w=34;c.save();c.globalAlpha*=tb;
  const gm=c.createLinearGradient(x-w/2-8,0,x+w/2+8,0);gm.addColorStop(0,'#6c6c70');gm.addColorStop(.3,'#c9c9cc');gm.addColorStop(1,'#4a4a4e');c.fillStyle=gm;c.fillRect(x-w/2-8,FR0-40,w+16,HONDO-FR0+40);c.fillStyle='#120e0c';c.fillRect(x-w/2,FR0-40,w,HONDO-FR0+40);
  c.fillStyle='#8a8a8e';c.fillRect(x-w/2-14,FR0-46,w+28,10);
  // el chorro de agua que cae desde arriba
  const ch=pr(t,16.0,16.3)*(1-pr(t,16.8,17.0));if(ch>0){c.fillStyle=`rgba(120,190,255,${.85*ch})`;for(let k=0;k<6;k++)c.fillRect(x-6+Math.sin(t*20+k)*3,FR0-520+k*80,12,80)}
  // el agua bajando dentro del tubo
  const ab=pr(t,16.3,17.6),yA=mix(FR0-40,HONDO-10,ab);if(ab>0&&t<17.75){c.fillStyle='rgba(90,170,255,.95)';c.fillRect(x-w/2+3,Math.max(FR0-40,yA-160),w-6,Math.min(160,yA-FR0+40))}
  // abajo: el agua toca los 600 grados y se vuelve vapor de golpe
  const fl=Math.exp(-((t-17.75)**2)*40);if(fl>.01){c.globalCompositeOperation='lighter';brillo(x,HONDO,200,[255,255,255],fl)}
  const vs=pr(t,17.75,18.0);if(vs>0&&vs<1){c.globalCompositeOperation='source-over';c.fillStyle='rgba(245,245,245,.95)';const yV=mix(HONDO,FR0-40,vs);c.fillRect(x-w/2+3,yV,w-6,HONDO-yV)}
  c.restore()}
 // el géiser
 const gz=pr(t,17.95,18.2)*(1-pr(t,19.6,21.0));if(gz>0){c.save();const x=TUBO[0],y=FR0-40;for(const p of VAP){const q=((t-17.95)*p.v*.7+p.o)%1,h=q*900*gz,px=x+p.dx*q*160,py=y-h;c.fillStyle=`rgba(250,250,252,${.25*(1-q)*gz})`;c.beginPath();c.arc(px,py,(20+80*q)*p.r,0,TAU);c.fill()}
  c.globalCompositeOperation='lighter';brillo(x,y,120,[255,255,255],.35*gz);c.restore()}
 // al final: vapor suave que sale del suelo y la luz nace en la boca del tubo
 if(tarde>0){c.save();for(let k=0;k<8;k++){const x=150+k*110,q=((t*.25+k*.13)%1);c.fillStyle=`rgba(255,230,210,${.12*tarde*(1-q)})`;c.beginPath();c.arc(x+Math.sin(q*6+k)*20,FR0-10-q*200,30+q*50,0,TAU);c.fill()}c.globalCompositeOperation='lighter';brillo(HOYO[0],HOYO[1],60+320*pr(t,20.6,22.3),[255,236,190],pr(t,20.6,22.3));c.restore()}
 // el borde del corte
 c.fillStyle='rgba(255,220,180,.25)';c.fillRect(0,FR0-1,1080,2);
 c.restore();
 c.save();const gt=c.createLinearGradient(0,0,0,520);gt.addColorStop(0,`rgba(0,0,0,${.45*ap})`);gt.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gt;c.fillRect(0,0,W,520);c.restore();
 finLuz=t>=K.nace-.2;
}
// ---------- intro propia: el corazón de la tierra late bajo el suelo y sube ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
const CHISPAS=Array.from({length:60},()=>({a:rnd()*TAU,v:200+rnd()*700}));
function intro(t,tr){
 if(t>=4.4)return;
 let lat=0,n=0;LATS.forEach((b,i)=>{lat=Math.max(lat,Math.exp(-((tr-b)**2)*(i<4?34:40+i*6)));if(tr>=b)n++});
 const f=1-pr(t,3.6,4.4),cx=540,sueloY=FR0,sube=Math.min(8,n)/8,cy=mix(1600,1110,sube)-lat*10,R=40+sube*50+lat*26;
 c.save();
 c.strokeStyle=`rgba(255,170,110,${.35*f})`;c.lineWidth=2;c.beginPath();c.moveTo(140,sueloY);c.lineTo(940,sueloY);c.stroke();
 c.globalCompositeOperation='lighter';
 const g=c.createRadialGradient(cx,cy,0,cx,cy,R*3);g.addColorStop(0,`rgba(255,230,160,${(.8+.2*lat)*f})`);g.addColorStop(.25,`rgba(255,120,40,${(.6+.3*lat)*f})`);g.addColorStop(1,'rgba(200,40,10,0)');c.fillStyle=g;c.fillRect(cx-R*3,cy-R*3,R*6,R*6);
 c.strokeStyle=`rgba(255,150,70,${(.3+.5*lat)*f})`;c.lineWidth=3;for(let k=0;k<5;k++){const a=-Math.PI/2+(k-2)*.35;let x=cx,y=cy;c.beginPath();c.moveTo(x,y);const L=(cy-sueloY)*(.4+.6*sube);for(let s=1;s<=6;s++){x+=Math.cos(a+Math.sin(s*1.9+k)*.5)*L/6;y+=Math.sin(a)*L/6;c.lineTo(x,y)}c.stroke()}
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const RR=60+bum*900;const g2=c.createRadialGradient(cx,sueloY,0,cx,sueloY,RR);g2.addColorStop(0,`rgba(255,240,200,${bum})`);g2.addColorStop(.3,`rgba(255,120,40,${.7*bum})`);g2.addColorStop(1,'rgba(200,40,10,0)');c.fillStyle=g2;c.fillRect(cx-RR,sueloY-RR,2*RR,2*RR);
  for(const s of CHISPAS){const q=pr(t,3.6,4.4);c.globalAlpha=(1-q);c.drawImage(SP_CAL,cx+Math.cos(s.a)*s.v*q-6,sueloY+Math.sin(s.a)*s.v*q-6,12,12)}}
 c.restore();
}

// ---------- el final: nace una luz en el centro y aparece el emblema ----------
function luz(t){
 const k=pr(t,K.nace,K.blanco);if(k<=0||t>=K.emblema+.6)return;
 const [cx,cy]=CEN();const e=ei(k);
 c.save();c.globalCompositeOperation='lighter';
 const R=40+e*1500+Math.sin(t*40)*6*k;
 const g=c.createRadialGradient(cx,cy,0,cx,cy,R);g.addColorStop(0,`rgba(255,250,230,${.5+.5*k})`);g.addColorStop(.15,`rgba(255,215,140,${.25+.6*e})`);g.addColorStop(1,'rgba(255,160,60,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
 // columna de luz que sube desde el agujero del géiser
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
