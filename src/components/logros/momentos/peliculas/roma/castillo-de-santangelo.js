// ============================================================================
//  JUTRIP · Película del emblema oculto · CASTILLO DE SANT'ANGELO
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: castillo-de-santangelo.mp3
//
//  Uso:
//    import { crearPelicula } from './castillo-de-santangelo.js';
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
 {a:4.4,b:7.0,sup:'Año 134 · el emperador Adriano',txt:'Levanta su tumba<br>y un <i>puente</i> para llegar a ella.'},
 {a:7.4,b:10.0,sup:'Año 271',txt:'Las murallas de Roma la abrazan:<br>la tumba se vuelve <i>fortaleza</i>.'},
 {a:10.4,b:13.0,sup:'Año 590 · la peste',txt:'Un <i>ángel</i> envaina su espada<br>en lo alto… y la peste termina.'},
 {a:13.4,b:16.1,sup:'Año 1277',txt:'Los papas unen el castillo<br>al Vaticano con un <i>pasadizo secreto</i>.'},
 {a:16.4,b:19.1,sup:'1527 · el saqueo de Roma',txt:'El papa huye por él<br>mientras la <i>Guardia Suiza</i> lo defiende.'},
 {a:19.5,b:22.5,sup:'Bernini · 1669',txt:'Diez ángeles de mármol<br><i>custodian el puente</i>.'}];
export const AJUSTES = {
  fps: 30,
  letraTitulo: "'Instrument Serif', Georgia, serif",   // tienen que estar cargadas en la app
  letraPequena: "'Geist Mono', ui-monospace, monospace",
  tamTexto: 71,            // tamaño de las frases (en el dibujo de 1080 px de ancho)
  marcarHueco: false,         // true = dibuja un círculo donde va el emblema (solo para probar)
};
// Momentos clave en segundos REALES de la película (coinciden con el mp3).
export const MOMENTOS = {"espera": 0, "estalla": 5.22, "naceLuz": 28.58, "emblema": 30.28, "textosApp": 30.78, "fin": 40.0};
// El emblema de esta película (ver la carpeta /emblemas): id en la app.
export const EMBLEMA = 'castillo_de_santangelo';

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
// ---------- el Castillo de Sant'Angelo: de pie sobre el puente, como en la foto; la historia se construye delante de nosotros ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false,ANG=[540,700];
const CEN=()=>finLuz?ANG:[CX,960];
const NUBES=Array.from({length:14},()=>({x:rnd()*1600-300,y:300+rnd()*700,r:90+rnd()*140,v:8+rnd()*16,ph:rnd()*TAU}));
const CIPRESES=Array.from({length:9},(_,i)=>i);
const CHISPAS=Array.from({length:60},()=>({a:rnd()*TAU,v:200+rnd()*700,o:rnd()}));
const ESCENA_PUENTE=t=>cl(1-pr(t,13.4,14.3)+pr(t,19.3,20.2));      // 1 = sobre el puente, 0 = vista del pasadizo
function cielo(t){c.fillStyle='#04050A';c.fillRect(0,0,W,H)}
function colCielo(t){
 const K0=[['#6FA8DA','#D3E6F3'],['#5B6E9A','#E8B88C'],['#2A1A22','#6E3A2E'],['#E9B25E','#FBE2B0'],['#3A1E1E','#B5532E'],['#4A4A86','#F4A26E']];
 const T=[7.4,10.4,12.55,16.4,19.4];const w=[];let prev=1;
 for(let i=0;i<6;i++){const a=i?pr(t,T[i-1],T[i-1]+1.1):1,b=i<5?1-pr(t,T[i],T[i]+1.1):1;w.push(a*b)}
 const sum=w.reduce((p,q)=>p+q,0)||1;
 const hx=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
 return[0,1].map(j=>{let r=0,g=0,b=0;w.forEach((wi,i)=>{const[a,bb,cc]=hx(K0[i][j]);r+=a*wi/sum;g+=bb*wi/sum;b+=cc*wi/sum});return`rgb(${r|0},${g|0},${b|0})`})}
function fondo(t){const[a,b]=colCielo(t);const g=c.createLinearGradient(0,0,0,1400);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,W,H);
 const pe=pr(t,10.4,11.2)*(1-pr(t,12.5,13.2)),sa=pr(t,16.4,17.2)*(1-pr(t,19.2,19.8));
 for(const n of NUBES){const x=((n.x+t*n.v*(1+pe*2+sa))%1700)-300,y=n.y+Math.sin(t*.3+n.ph)*20;const g2=c.createRadialGradient(x,y,0,x,y,n.r);
  const col=pe>0?`${mix(255,70,pe)|0},${mix(250,40,pe)|0},${mix(245,40,pe)|0}`:sa>0?`${mix(255,90,sa)|0},${mix(250,60,sa)|0},${mix(245,50,sa)|0}`:'255,250,245';
  g2.addColorStop(0,`rgba(${col},${.35+.3*Math.max(pe,sa)})`);g2.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g2;c.fillRect(x-n.r,y-n.r,2*n.r,2*n.r)}}
const bk=x=>{const c1=1.9,c3=c1+1;return x<=0?0:1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
// ================= 1) LA VISTA DESDE EL PUENTE (perspectiva) =================
const F=500,VPY=1290,CAMH=.55;
let camZ=0;
function P(X,Y,Z){const z=Math.max(.05,Z-camZ),s=F/z;return[540+X*s,VPY+(CAMH-Y)*s]}
const SZ=Z=>F/Math.max(.05,Z-camZ);
function poly(pts,fill){c.beginPath();pts.forEach(([X,Y,Z],i)=>{const[x,y]=P(X,Y,Z);i?c.lineTo(x,y):c.moveTo(x,y)});c.closePath();c.fillStyle=fill;c.fill()}
const PED=[2.0,3.0,4.0,5.0,6.0];
const TIPO=['cruz','columna','corona','lanza','clavos','sudario','dados','esponja','inscripcion','latigo'];
const ESTB=[];PED.forEach((z,i)=>{for(const sd of[-1,1])ESTB.push({z,sd,k:TIPO[(i*2+(sd>0?1:0))%10],t:19.9+(4-i)*.34+(sd>0?.12:0)})});
const ADOQ=Array.from({length:240},()=>({x:(rnd()-.5)*1.7,z:.4+rnd()*6.2,w:.04+rnd()*.05,g:rnd()}));
// la luz del sol (de la derecha) según la hora
function sol(t){const a=pr(t,19.4,20.4);return{k:mix(1,.92,a),r:mix(1,1.08,a),g:mix(1,.9,a),b:mix(1,.74,a)}}
function marmol(k,s,al=1){return`rgba(${Math.min(255,228*k*s.r)|0},${Math.min(255,220*k*s.g)|0},${Math.min(255,204*k*s.b)|0},${al})`}
function vistaPuente(t){
 camZ=.3*eio(pr(t,3.8,22.3));
 const s0=sol(t);
 // --- el castillo al fondo ---
 const cz=8.2,Rz=4.3;
 // la gran base cuadrada del mausoleo (luego muralla con almenas)
 const hb=eo(pr(t,5.2,6.2)),marmo=1-pr(t,8.0,9.8);
 const piedra=(k)=>`rgb(${mix(170,236,marmo)*k*s0.r|0},${mix(118,230,marmo)*k*s0.g|0},${mix(86,218,marmo)*k*s0.b|0})`;
 if(hb>0){const[xa,ya]=P(-5.2,0,cz-.7),[xb,yb]=P(5.2,1.9*hb,cz-.7);c.fillStyle=piedra(.86);c.fillRect(xa,yb,xb-xa,ya-yb)}
 // el tambor redondo
 const hd=eo(pr(t,5.8,7.3));if(hd>0){const yTop=1.4+6.0*hd,[xl,yb]=P(-Rz,1.4,cz),[xr]=P(Rz,1.4,cz),[,yt]=P(0,yTop,cz),bul=(xr-xl)*.04;
  const g=c.createLinearGradient(xl,0,xr,0);g.addColorStop(0,piedra(.62));g.addColorStop(.42,piedra(1.04));g.addColorStop(.75,piedra(.92));g.addColorStop(1,piedra(.6));c.fillStyle=g;
  c.beginPath();c.moveTo(xl,yb);c.lineTo(xl,yt);c.quadraticCurveTo(540,yt+bul,xr,yt);c.lineTo(xr,yb);c.quadraticCurveTo(540,yb+bul,xl,yb);c.fill();
  c.strokeStyle=`rgba(70,50,40,${.18+.15*(1-marmo)})`;c.lineWidth=1.5;for(let y=yb-14;y>yt;y-=16){c.beginPath();c.moveTo(xl,y);c.quadraticCurveTo(540,y+bul,xr,y);c.stroke()}
  // la franja de arquillos del castillo (cuando ya es fortaleza)
  const fa=pr(t,8.8,9.8);if(fa>0){const[,yf]=P(0,6.0,cz);c.fillStyle=`rgba(90,60,40,${.7*fa})`;c.fillRect(xl,yf,xr-xl,8);for(let x=xl+6;x<xr-6;x+=12){c.beginPath();c.arc(x,yf+14,4,Math.PI,0);c.fill()}
   c.fillStyle=`rgba(40,25,20,${.8*fa})`;for(const fx of[-.5,.3,.9])c.beginPath(),c.arc(540+fx*(xr-xl)/2,yf+46,4,0,TAU),c.fill()}}
 // cipreses del jardín de Adriano
 const cp=pr(t,7.0,7.6)*(1-pr(t,8.6,9.4));if(cp>0)for(const i of CIPRESES){const X=-3.4+i*.85,[x,y]=P(X,7.4,cz),h=SZ(cz)*.9*bk(pr(t,7.0+i*.05,7.5+i*.05));c.fillStyle=`rgba(40,70,40,${cp})`;c.beginPath();c.moveTo(x-6,y);c.quadraticCurveTo(x-7,y-h*.6,x,y-h);c.quadraticCurveTo(x+7,y-h*.6,x+6,y);c.fill()}
 // la parte de los papas encima (logia y ventanas) y la torrecilla
 const ap=bk(pr(t,9.2,10.2));if(ap>0){const[xa,ya]=P(-1.5,7.4,cz-.2),[xb,yb]=P(1.5,7.4+2.3*ap,cz-.2);c.fillStyle=piedra(.95);c.fillRect(xa,yb,xb-xa,ya-yb);
  c.fillStyle=`rgba(50,32,24,${.75*ap})`;for(let r=0;r<3;r++)for(let q=0;q<4;q++){const x=mix(xa,xb,.14+q*.22),y=mix(yb,ya,.12+r*.3);c.fillRect(x,y,(xb-xa)*.07,(ya-yb)*.14)}
  const[ta,tb]=P(-.28,9.7,cz-.2),[tc,td]=P(.28,9.7+.6*ap,cz-.2);c.fillStyle=piedra(.88);c.fillRect(ta,td,tc-ta,tb-td)}
 // la muralla delante (desde el año 271), con almenas y la puerta
 const mu=eo(pr(t,7.6,8.8));if(mu>0){const zm=6.9,[xa,ya]=P(-6,0,zm),[xb,yb]=P(6,2.2*mu,zm);c.fillStyle=piedra(.9);c.fillRect(xa,yb,xb-xa,ya-yb);
  const[,yc]=P(0,2.2*mu,zm),w=SZ(zm)*.22;c.fillStyle=piedra(.9);for(let x=xa;x<xb;x+=w*2)c.fillRect(x,yc-w*.9,w,w*.9);
  c.fillStyle=`rgba(40,28,20,${.6*mu})`;c.fillRect(xa,yb+(ya-yb)*.18,xb-xa,3);
  const[ga,gb]=P(-.38,0,zm),[gc,gd]=P(.38,1.1*mu,zm);c.fillStyle=`rgba(35,25,20,${mu})`;c.fillRect(ga,gd,gc-ga,gb-gd);c.beginPath();c.arc((ga+gc)/2,gd,(gc-ga)/2,Math.PI,0);c.fill();
  // la puerta se ilumina en el saqueo (el papa se refugia dentro)
  const sq=pr(t,18.0,18.6)*(1-pr(t,19.6,20.2));}
 // --- el puente: el suelo de adoquines, las aceras y los pretiles de mármol ---
 const pu=pr(t,3.8,5.6);   // el puente se construye desde nosotros hacia el castillo
 const zMax=mix(.3,6.65,eo(pu));
 if(pu>0){
  poly([[-.95,0,.2],[.95,0,.2],[.95,0,zMax],[-.95,0,zMax]],`rgb(${118*s0.r|0},${110*s0.g|0},${104*s0.b|0})`);
  c.fillStyle="rgba(30,30,36,.16)";for(const a of ADOQ){if(a.z>zMax)continue;const[x,y]=P(a.x,0,a.z),s=SZ(a.z);c.fillRect(x,y,a.w*s,.012*s)}
  for(const sd of[-1,1]){poly([[sd*.68,.06,.2],[sd*.92,.06,.2],[sd*.92,.06,zMax],[sd*.68,.06,zMax]],marmol(.62,s0));poly([[sd*.68,0,.2],[sd*.68,.06,.2],[sd*.68,.06,zMax],[sd*.68,0,zMax]],marmol(.5,s0))}
  for(const sd of[-1,1]){
   poly([[sd*.92,0,.2],[sd*.92,.47,.2],[sd*.92,.47,zMax],[sd*.92,0,zMax]],marmol(sd<0?.86:.7,s0));
   poly([[sd*.92,.47,.2],[sd*1.14,.47,.2],[sd*1.14,.47,zMax],[sd*.92,.47,zMax]],marmol(1.02,s0));
   // pilares y rejas de hierro
   for(let z=.55;z<zMax;z+=.42){const s=SZ(z),[x,y]=P(sd*.92,.47,z),[,yb]=P(sd*.92,0,z),w=.1*s;c.fillStyle=marmol(sd<0?.95:.8,s0);c.fillRect(sd<0?x:x-w,y,w,yb-y);
    if(z+.42<zMax){const[x2,y2]=P(sd*.92,.4,z+.21),[,yb2]=P(sd*.92,.08,z+.21),ww=.16*s;c.strokeStyle='rgba(30,30,30,.55)';c.lineWidth=Math.max(1,s*.006);c.beginPath();for(let k=0;k<5;k++){const xx=x2+(sd<0?1:-1)*(k-2)*ww*.18;c.moveTo(xx,y2);c.lineTo(xx,yb2)}c.moveTo(x2-ww*.4,(y2+yb2)/2);c.lineTo(x2+ww*.4,(y2+yb2)/2);c.stroke()}}}}
 // --- los ángeles de Bernini sobre sus pedestales (de lejos a cerca) ---
 const ord=ESTB.slice().sort((a,b)=>b.z-a.z);
 for(const e of ord){const k=pr(t,e.t,e.t+.6);if(k<=0)continue;const s=SZ(e.z),X=e.sd*1.03;
  const[x0,y0]=P(X,.47,e.z),[,y1]=P(X,1.05,e.z),w=.3*s;c.save();c.globalAlpha=k;
  c.fillStyle=marmol(e.sd<0?.98:.82,s0);c.fillRect(x0-w/2,y1,w,y0-y1);c.fillStyle=marmol(1.06,s0);c.fillRect(x0-w*.58,y1,w*1.16,w*.1);c.fillRect(x0-w*.56,y0-w*.08,w*1.12,w*.08);
  c.strokeStyle=marmol(.6,s0,.5);c.lineWidth=Math.max(1,s*.004);c.strokeRect(x0-w*.36,y1+(y0-y1)*.2,w*.72,(y0-y1)*.55);
  const rise=bk(k);angelEstatua(x0,y1,1.25*s*rise,-e.sd,e.k,s0);
  // el brillo al aparecer
  if(k<1){c.globalCompositeOperation='lighter';const g=c.createRadialGradient(x0,y1-.6*s,0,x0,y1-.6*s,.9*s);g.addColorStop(0,`rgba(255,230,180,${.6*(1-k)})`);g.addColorStop(1,'rgba(255,200,120,0)');c.fillStyle=g;c.fillRect(x0-s,y1-1.5*s,2*s,2*s)}
  c.restore()}
 ANG=P(0,10.6,cz-.2);
}
// un ángel de Bernini en mármol: alas, túnica al viento, cabeza y el objeto de la Pasión que sostiene
function angelEstatua(x,y,h,mira,tipo,s0){
 if(h<4)return;c.save();c.translate(x,y);c.scale(mira*h,h);
 const L=(k,a=1)=>marmol(k,s0,a);
 // ala de atrás
 c.fillStyle=L(.72);c.beginPath();c.moveTo(.05,-.74);c.bezierCurveTo(.18,-.95,.26,-1.12,.2,-1.28);c.bezierCurveTo(.3,-1.05,.33,-.86,.24,-.62);c.bezierCurveTo(.2,-.66,.15,-.62,.12,-.66);c.closePath();c.fill();
 // túnica (cuerpo)
 const g=c.createLinearGradient(-.3,0,.3,0);g.addColorStop(0,L(1.06));g.addColorStop(.55,L(.9));g.addColorStop(1,L(.62));c.fillStyle=g;
 c.beginPath();c.moveTo(-.24,0);c.bezierCurveTo(-.2,-.2,-.17,-.42,-.12,-.56);c.bezierCurveTo(-.15,-.66,-.15,-.74,-.13,-.79);c.quadraticCurveTo(-.06,-.84,-.03,-.86);c.lineTo(.04,-.86);c.quadraticCurveTo(.1,-.83,.14,-.78);
 c.bezierCurveTo(.15,-.68,.13,-.6,.12,-.54);c.bezierCurveTo(.2,-.5,.32,-.42,.36,-.3);c.bezierCurveTo(.3,-.32,.26,-.3,.22,-.26);c.bezierCurveTo(.24,-.16,.25,-.07,.27,0);c.closePath();c.fill();
 // pliegues
 c.strokeStyle=L(.55,.55);c.lineWidth=.008;for(const[a,b,cc]of[[-.16,-.5,-.12],[-.06,-.55,-.02],[.04,-.52,.1],[.13,-.45,.2]]){c.beginPath();c.moveTo(a,b);c.bezierCurveTo(a-.04,b*.6,cc-.06,-.2,cc,-.02);c.stroke()}
 c.strokeStyle=L(1.2,.45);c.lineWidth=.006;c.beginPath();c.moveTo(-.1,-.48);c.bezierCurveTo(-.14,-.3,-.13,-.15,-.17,-.03);c.stroke();
 // ala de delante, con plumas
 c.fillStyle=L(.95);c.beginPath();c.moveTo(-.04,-.76);c.bezierCurveTo(-.2,-.92,-.3,-1.1,-.24,-1.32);c.bezierCurveTo(-.34,-1.12,-.38,-.9,-.3,-.62);for(let i=0;i<5;i++){const u=i/5;c.quadraticCurveTo(mix(-.3,-.08,u)+.02,mix(-.62,-.7,u)+.05,mix(-.3,-.06,u+.2),mix(-.62,-.72,u+.2))}c.closePath();c.fill();
 c.strokeStyle=L(.62,.6);c.lineWidth=.006;for(let i=0;i<6;i++){c.beginPath();c.moveTo(-.08-i*.035,-.76-i*.02);c.quadraticCurveTo(-.2-i*.02,-.9-i*.04,-.24-i*.01,-1.05-i*.04);c.stroke()}
 // cabeza y pelo
 c.fillStyle=L(1.0);c.beginPath();c.ellipse(.01,-.92,.055,.068,-.15,0,TAU);c.fill();c.fillStyle=L(.82);c.beginPath();c.ellipse(-.015,-.95,.06,.05,-.3,Math.PI*.9,Math.PI*2.1);c.fill();
 // brazos y el objeto
 c.strokeStyle=L(.98);c.lineCap='round';c.lineWidth=.04;c.beginPath();c.moveTo(.1,-.76);c.quadraticCurveTo(.16,-.66,.06,-.6);c.stroke();c.beginPath();c.moveTo(-.1,-.76);c.quadraticCurveTo(-.14,-.66,-.02,-.62);c.stroke();
 c.fillStyle=L(.86);c.strokeStyle=L(.86);c.lineWidth=.03;
 if(tipo==='cruz'){c.fillRect(.0,-1.12,.03,.7);c.fillRect(-.09,-.98,.21,.03)}
 else if(tipo==='columna'){c.fillRect(-.03,-.78,.08,.38);c.fillRect(-.045,-.8,.11,.03)}
 else if(tipo==='corona'){c.beginPath();c.ellipse(.02,-.64,.08,.035,0,0,TAU);c.stroke()}
 else if(tipo==='lanza'){c.beginPath();c.moveTo(-.06,-.3);c.lineTo(.08,-1.15);c.stroke();c.beginPath();c.moveTo(.08,-1.15);c.lineTo(.05,-1.06);c.lineTo(.11,-1.07);c.fill()}
 else if(tipo==='sudario'){c.beginPath();c.moveTo(-.12,-.66);c.quadraticCurveTo(.02,-.56,.16,-.66);c.lineTo(.14,-.42);c.quadraticCurveTo(.02,-.36,-.1,-.42);c.closePath();c.fill()}
 else if(tipo==='inscripcion'){c.fillRect(-.1,-.72,.22,.1)}
 else{c.beginPath();c.arc(.02,-.62,.03,0,TAU);c.fill()}
 c.restore();
}
// ================= 2) LA VISTA DEL PASADIZO (de lado, a lo lejos el Vaticano) =================
function castillo(t){
 const marmol=1-pr(t,8.2,10.2);       // mármol blanco → piedra y ladrillo
 const piedra=(k)=>`rgb(${mix(150,236,marmol)*k|0},${mix(108,230,marmol)*k|0},${mix(84,218,marmol)*k|0})`;
 const sombra=(f)=>{c.shadowColor=`rgba(20,10,10,${f})`;c.shadowBlur=24;c.shadowOffsetY=10};
 // la base cuadrada (y luego sus bastiones)
 const hb=eo(pr(t,3.9,5.2));if(hb>0){c.save();sombra(.35);c.fillStyle=piedra(.86);c.fillRect(200,1500-240*hb,680,240*hb);c.restore();
  c.save();c.strokeStyle=`rgba(80,60,50,${.25*hb})`;c.lineWidth=2;for(let y=1480;y>1500-240*hb;y-=26){c.beginPath();c.moveTo(200,y);c.lineTo(880,y);c.stroke()}c.restore()}
 const bs=bk(pr(t,9.2,10.0));if(bs>0)for(const x of[200,880]){c.save();sombra(.35);c.fillStyle=piedra(.78);c.beginPath();c.moveTo(x-90*bs,1500);c.lineTo(x-90*bs,1330);c.lineTo(x,1270);c.lineTo(x+90*bs,1330);c.lineTo(x+90*bs,1500);c.closePath();c.fill();c.restore()}
 // el gran tambor redondo: sube hilada a hilada
 const hd=eo(pr(t,4.6,7.0));if(hd>0){const y0=1262,y1=y0-320*hd;c.save();sombra(.4);const g=c.createLinearGradient(300,0,780,0);g.addColorStop(0,piedra(.62));g.addColorStop(.35,piedra(1.02));g.addColorStop(.7,piedra(.9));g.addColorStop(1,piedra(.55));c.fillStyle=g;
  c.beginPath();c.moveTo(300,y0);c.lineTo(300,y1);c.ellipse(540,y1,240,34,0,Math.PI,0,true);c.lineTo(780,y0);c.ellipse(540,y0,240,34,0,0,Math.PI);c.closePath();c.fill();c.restore();
  c.save();c.strokeStyle=`rgba(70,50,40,${.22+.2*(1-marmol)})`;c.lineWidth=2;for(let y=y0-28;y>y1;y-=30){c.beginPath();c.ellipse(540,y,240,34,0,.05,Math.PI-.05);c.stroke()}c.restore();
  c.fillStyle=piedra(.75);c.beginPath();c.ellipse(540,y1,240,34,0,0,TAU);c.fill()}
 // cipreses sobre la tumba de Adriano (se van cuando llega la fortaleza)
 const cp=pr(t,6.6,7.6)*(1-pr(t,8.6,9.4));if(cp>0)for(const i of CIPRESES){const a=Math.PI*(i/8),x=540-Math.cos(a)*200,y=942-Math.sin(a)*20,h=90*bk(pr(t,6.6+i*.06,7.2+i*.06));c.fillStyle=`rgba(40,70,40,${cp})`;c.beginPath();c.moveTo(x-11,y);c.quadraticCurveTo(x-13,y-h*.6,x,y-h);c.quadraticCurveTo(x+13,y-h*.6,x+11,y);c.fill()}
 // almenas
 const al=pr(t,9.0,9.8);if(al>0){c.fillStyle=piedra(.8);for(let i=0;i<15;i++){const a=Math.PI*(.06+i*.88/14),x=540-Math.cos(a)*236,y=942+Math.sin(a)*22;c.fillRect(x-9,y-26*bk(cl(al*1.4-i*.03)),18,26*bk(cl(al*1.4-i*.03)))}}
 // los apartamentos de los papas, la torre y el ángel arriba
 const ap=bk(pr(t,9.4,10.4));if(ap>0){c.save();sombra(.35);c.fillStyle=piedra(.9);c.fillRect(420,942-180*ap,240,180*ap);c.fillStyle=piedra(.82);c.fillRect(500,942-250*ap,80,70*ap);c.restore();
  c.fillStyle=`rgba(60,35,25,${.6*ap})`;for(let r=0;r<2;r++)for(let q=0;q<5;q++)c.fillRect(440+q*44,800+r*62+(1-ap)*100,18,30);
  c.fillStyle=`rgba(255,220,150,${.5*pr(t,18.6,20)})`;for(let r=0;r<2;r++)for(let q=0;q<5;q++)c.fillRect(440+q*44,800+r*62,18,30)}

}

function angel(t,x,y,s,al,env,ab){
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=al;c.translate(x,y);c.scale(s,s);c.lineCap='round';
 for(const sd of[-1,1])for(let k=0;k<7;k++){const L=(60+k*22)*ab;c.strokeStyle=`rgba(255,236,190,${.55-k*.05})`;c.lineWidth=5-k*.4;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(sd*L*.6,-L*.9-k*6,sd*L,-L*.35+k*12);c.stroke()}
 const g=c.createRadialGradient(0,0,0,0,0,70);g.addColorStop(0,'rgba(255,245,220,.95)');g.addColorStop(1,'rgba(255,200,120,0)');c.fillStyle=g;c.fillRect(-70,-70,140,140);
 const lh=mix(220,40,env);c.strokeStyle='rgba(255,250,235,.95)';c.lineWidth=6;c.beginPath();c.moveTo(0,10);c.lineTo(0,-lh);c.stroke();c.strokeStyle='rgba(255,215,140,.6)';c.lineWidth=18;c.stroke();
 c.strokeStyle='rgba(255,225,160,.9)';c.lineWidth=6;c.beginPath();c.moveTo(-26,14);c.lineTo(26,14);c.stroke();
 c.restore()}

function vistaPasadizo(t){
 const S=.62,fx=-110,fy=1180,sy=1160;
 c.save();c.translate(540,sy);c.scale(S,S);c.translate(-fx,-fy);
 // el río (de lado)
 const g=c.createLinearGradient(0,1560,0,2400);g.addColorStop(0,'rgba(70,80,90,1)');g.addColorStop(1,'rgba(20,28,36,1)');c.fillStyle=g;c.fillRect(-2000,1560,4600,1400);
 c.strokeStyle='rgba(255,255,255,.1)';c.lineWidth=2;for(let k=0;k<14;k++){const y=1580+k*26;c.beginPath();for(let x=-2000;x<=2600;x+=40)c.lineTo(x,y+Math.sin(x*.01+t*1.4+k)*4);c.stroke()}
 // la ciudad y San Pedro a lo lejos
 const dx=-900;c.fillStyle='rgba(60,46,62,.92)';c.fillRect(dx-300,1200,600,360);c.beginPath();c.moveTo(dx-170,1200);c.bezierCurveTo(dx-170,1020,dx-45,955,dx,950);c.bezierCurveTo(dx+45,955,dx+170,1020,dx+170,1200);c.fill();c.fillRect(dx-16,890,32,62);c.fillRect(dx-5,850,10,42);
 c.fillStyle='rgba(80,60,60,.85)';for(let i=0;i<14;i++){const x=-1600+i*130,h=60+((i*37)%5)*30;c.fillRect(x,1560-h,110,h)}
 // fuegos del saqueo de 1527
 const sq=pr(t,16.5,17.2)*(1-pr(t,19.0,19.6));if(sq>0){c.save();c.globalCompositeOperation='lighter';for(let i=0;i<9;i++){const x=-1500+i*190,fl=.6+.4*Math.sin(t*9+i*2.1);const r=90+40*fl;const g2=c.createRadialGradient(x,1520,0,x,1520,r);g2.addColorStop(0,`rgba(255,120,40,${.55*sq*fl})`);g2.addColorStop(1,'rgba(200,40,10,0)');c.fillStyle=g2;c.fillRect(x-r,1520-r,2*r,2*r)}c.restore()}
 // el Passetto: una muralla con arcos que se construye desde el Vaticano hasta el castillo
 const pb=eo(pr(t,14.2,15.8)),xEnd=mix(dx+170,200,pb);if(pb>0){c.fillStyle='rgba(126,98,86,.98)';c.fillRect(dx+170,1330,xEnd-(dx+170),230);
  c.fillStyle='rgba(50,36,32,.7)';for(let x=dx+210;x<xEnd-30;x+=74){c.beginPath();c.moveTo(x-22,1560);c.lineTo(x-22,1460);c.arc(x,1460,22,Math.PI,0);c.lineTo(x+22,1560);c.fill()}
  c.fillStyle='rgba(126,98,86,.98)';for(let x=dx+170;x<xEnd;x+=26)c.fillRect(x,1316,16,14)}
 castillo(t);
 const[a]=colCielo(t);
 angel(t,540,640,1,.55,1,1);
 // el papa huye por el pasadizo (1527), y detrás llegan los soldados
 const run=pr(t,16.8,18.6);if(run>0&&run<1.0001){const x=mix(dx+170,200,eio(run));c.save();c.globalCompositeOperation='lighter';
  const g3=c.createLinearGradient(dx+170,0,x,0);g3.addColorStop(0,'rgba(255,220,150,.05)');g3.addColorStop(1,'rgba(255,230,170,.9)');c.strokeStyle=g3;c.lineWidth=8;c.beginPath();c.moveTo(dx+170,1322);c.lineTo(x,1322);c.stroke();c.drawImage(SP_PAL,x-34,1288,68,68);c.restore()}
 const per=pr(t,17.3,19.0);if(per>0&&per<1){c.save();c.globalCompositeOperation='lighter';for(let i=0;i<7;i++){const x=mix(dx+170,180,eio(Math.max(0,per-i*.03)));c.globalAlpha=.8;c.drawImage(SP_CAL,x-14-i*16,1308,28,28)}c.restore()}
 // la puerta del castillo se cierra tras él (destello)
 const cierra=Math.exp(-((t-18.7)**2)*30);if(cierra>.02){c.save();c.globalCompositeOperation='lighter';const g4=c.createRadialGradient(200,1400,0,200,1400,260);g4.addColorStop(0,`rgba(255,230,180,${cierra})`);g4.addColorStop(1,'rgba(255,190,120,0)');c.fillStyle=g4;c.fillRect(-60,1140,520,520);c.restore()}
 // la distancia
 const lb=pr(t,15.2,15.8)*(1-pr(t,19.0,19.4));if(lb>0){c.font="600 46px 'Geist Mono',monospace";c.textAlign='center';c.fillStyle=`rgba(255,236,190,${lb})`;c.fillText('800 m',(dx+200)/2,1280);c.strokeStyle=`rgba(255,236,190,${.7*lb})`;c.lineWidth=3;c.beginPath();c.moveTo(dx+180,1296);c.lineTo(190,1296);c.stroke()}
 c.restore();
}
function basilica(t){}
function arena(t){}
function suelo(t){}
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const ap=pr(t,3.6,4.4),EP=ESCENA_PUENTE(t);
 c.save();c.globalAlpha=ap;fondo(t);
 if(EP<1){c.save();c.globalAlpha=ap*(1-EP);vistaPasadizo(t);c.restore()}
 if(EP>0){c.save();c.globalAlpha=ap*EP;vistaPuente(t);
  // el ángel de la peste, en lo alto del castillo
  const aa=pr(t,10.9,11.6);if(aa>0){const env=eio(pr(t,12.0,12.5)),ab=eo(pr(t,11.0,11.8)),[x,y]=ANG;angel(t,x,y,.75,ap*EP*aa*(1-.5*pr(t,13.2,14)),env,ab);
   const bum=Math.exp(-((t-12.55)**2)*40);if(bum>.02){c.globalCompositeOperation='lighter';const R=60+bum*1400;const g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,`rgba(255,245,215,${bum})`);g.addColorStop(1,'rgba(255,190,110,0)');c.fillStyle=g;c.fillRect(x-R,y-R,2*R,2*R);
    for(let j=0;j<18;j++){const a=j/18*TAU;c.globalAlpha=.25*bum;c.fillStyle='rgb(255,230,170)';c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a-.03)*2400,y+Math.sin(a-.03)*2400);c.lineTo(x+Math.cos(a+.03)*2400,y+Math.sin(a+.03)*2400);c.fill()}c.globalCompositeOperation='source-over'}}
  c.restore()}
 c.restore();
 const fz=pr(t,20.9,22.3);if(fz>0){const[x,y]=ANG;c.save();c.globalCompositeOperation='lighter';const r=60+fz*240;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,240,200,${fz})`);g.addColorStop(1,'rgba(255,180,100,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
 finLuz=t>=K.nace-.2;
}
// ---------- intro propia: la espada de luz que late y vuelve a su vaina ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
function intro(t,tr){
 if(t>=4.4)return;
 const cx=540,cy=1000,f=1-pr(t,3.6,4.4);
 let lat=0;LATS.forEach((b,i)=>{lat=Math.max(lat,Math.exp(-((tr-b)**2)*(i<4?34:40+i*6)))});
 const crece=eo(pr(t,.2,3.0)),env=ei(pr(t,3.25,3.58));
 const L=mix(40,460,crece)*(1-env);
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
 // la empuñadura
 c.strokeStyle=`rgba(255,210,140,${(.5+.5*lat)*f})`;c.lineWidth=7;c.beginPath();c.moveTo(cx-46,cy);c.lineTo(cx+46,cy);c.moveTo(cx,cy);c.lineTo(cx,cy+70);c.stroke();
 c.fillStyle=`rgba(255,220,160,${(.6+.4*lat)*f})`;c.beginPath();c.arc(cx,cy+78,10,0,TAU);c.fill();
 // la hoja: crece y late con cada latido
 if(L>2){const g=c.createLinearGradient(0,cy-L,0,cy);g.addColorStop(0,'rgba(255,250,235,0)');g.addColorStop(.2,`rgba(255,248,225,${(.45+.55*lat)*f})`);g.addColorStop(1,`rgba(255,235,190,${(.6+.4*lat)*f})`);
  c.strokeStyle=g;c.lineWidth=5+lat*5;c.beginPath();c.moveTo(cx,cy-8);c.lineTo(cx,cy-L);c.stroke();c.lineWidth=22+lat*30;c.globalAlpha=.25;c.stroke();c.globalAlpha=1}
 // en cada latido, chispas que suben por la hoja
 LATS.forEach((b,i)=>{const q=tr-b;if(q<0||q>.9)return;for(let k=0;k<6;k++){const y=cy-10-q*(300+k*60);if(y<cy-L)continue;c.globalAlpha=(1-q/.9)*f;c.drawImage(SP_PAL,cx-8+Math.sin(k*2+i)*10,y-8,16,16)}c.globalAlpha=1});
 // un halo suave que respira
 const r=(40+lat*90)*(1+pr(t,3.3,3.6));const gh=c.createRadialGradient(cx,cy-60,0,cx,cy-60,r*3);gh.addColorStop(0,`rgba(255,215,150,${.35*f})`);gh.addColorStop(1,'rgba(255,160,80,0)');c.fillStyle=gh;c.fillRect(cx-r*3,cy-60-r*3,r*6,r*6);
 // ¡shing!: la espada entra en su vaina y todo estalla
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const R=60+bum*900;const g2=c.createRadialGradient(cx,cy,0,cx,cy,R);g2.addColorStop(0,`rgba(255,245,215,${bum})`);g2.addColorStop(.3,`rgba(255,190,90,${.6*bum})`);g2.addColorStop(1,'rgba(255,150,60,0)');c.fillStyle=g2;c.fillRect(cx-R,cy-R,2*R,2*R);
  for(const s of CHISPAS){const q=pr(t,3.6,4.4);c.globalAlpha=(1-q);c.drawImage(SP_ORO,cx+Math.cos(s.a)*s.v*q-6,cy+Math.sin(s.a)*s.v*q-6,12,12)}}
 c.restore();
}

// ---------- el final: nace una luz en el centro y aparece el emblema ----------
function luz(t){
 const k=pr(t,K.nace,K.blanco);if(k<=0||t>=K.emblema+.6)return;
 const [cx,cy]=CEN();const e=ei(k);
 c.save();c.globalCompositeOperation='lighter';
 const R=40+e*1500+Math.sin(t*40)*6*k;
 const g=c.createRadialGradient(cx,cy,0,cx,cy,R);g.addColorStop(0,`rgba(255,250,230,${.5+.5*k})`);g.addColorStop(.15,`rgba(255,215,140,${.25+.6*e})`);g.addColorStop(1,'rgba(255,160,60,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
 // columna de luz que sube desde el ángel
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
