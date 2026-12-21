// ============================================================================
//  JUTRIP · Película del emblema oculto · NOCTURNO
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: nocturno.mp3
//
//  Uso:
//    import { crearPelicula } from './nocturno.js';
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
 {a:4.4,b:7.4,sup:'21:00',txt:'Roma <i>enciende</i><br>sus luces.'},
 {a:8.0,b:11.4,sup:'Vespas y risas',txt:'Las calles se llenan<br>de <i>luces que corren</i>.'},
 {a:12.0,b:15.4,sup:'El Coliseo',txt:'Sus <i>80 arcos</i><br>se encienden uno a uno.'},
 {a:16.0,b:19.3,sup:'Hace 2.000 años',txt:'aquí rugían<br><i>50.000 personas</i>.'},
 {a:19.9,b:22.5,sup:'Nocturno',txt:'Roma de noche<br>es <i>otra Roma</i>.'}];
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
export const EMBLEMA = 'nocturno';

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
// ---------- Nocturno: Roma enciende sus luces, estelas de tráfico, el Coliseo arco a arco y la luna ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false,COL=[540,1240];
const CEN=()=>finLuz?COL:[CX,960];
const ESTR=Array.from({length:220},()=>[rnd()*W,rnd()*1000,rnd()*1.6+.4,rnd()*TAU]);
// --- la ciudad: edificios con ventanas que se encienden ---
const EDIF=[];for(let i=0;i<30;i++){const cerca=i%2,x=-40+i*40+rnd()*20,w=70+rnd()*60,h=cerca?70+rnd()*90:90+rnd()*110;EDIF.push({x,w,h,cerca,y:cerca?1440:1330,torre:!cerca&&rnd()<.18})}
EDIF.sort((a,b)=>a.cerca-b.cerca);
const VENT=[];EDIF.forEach((e,i)=>{for(let y=e.y-e.h+18;y<e.y-14;y+=34)for(let x=e.x+10;x<e.x+e.w-14;x+=26)if(rnd()<.5)VENT.push({x,y,t:4.2+rnd()*3.8,c:rnd(),e:i})});
const PINOS=[[90,1.0],[420,.8],[930,1.1],[640,.7]];
const FAROLES=[];for(let k=0;k<3;k++)for(let i=0;i<14;i++)FAROLES.push({k,i,t:5.0+k*.5+i*.08});
const DOMOS=[[250,1260,170],[700,1250,260],[470,1290,110]];
// --- estelas de luz de coches y vespas (exposición larga) ---
const CALLES=[[[-100,1900],[300,1560],[700,1520],[1180,1400]],[[1180,1920],[760,1640],[340,1600],[-100,1480]],[[200,1940],[420,1700],[620,1660],[1180,1560]]];
function bez(p,u){const a=1-u;return[a*a*a*p[0][0]+3*a*a*u*p[1][0]+3*a*u*u*p[2][0]+u*u*u*p[3][0],a*a*a*p[0][1]+3*a*a*u*p[1][1]+3*a*u*u*p[2][1]+u*u*u*p[3][1]]}
const COCHES=Array.from({length:30},()=>({c:Math.floor(rnd()*3),o:rnd(),v:.18+rnd()*.12,rojo:rnd()<.5,dy:(rnd()-.5)*26}));
const BOKEH=Array.from({length:26},()=>({x:rnd()*W,y:1450+rnd()*470,r:20+rnd()*60,c:rnd(),ph:rnd()*TAU}));
// --- el Coliseo de noche ---
const CO={cx:540,R:520,base:1560};
const PISOS=[[1560,1380],[1380,1205],[1205,1035]],ATICO=[1035,930];
const TH=[];for(let k=0;k<=22;k++)TH.push(-1.18+k*2.36/22);
const YC=(y,th)=>y+34*(Math.cos(th)-1)*-1-34;        // las líneas se curvan: más bajas en el centro
const XC=th=>CO.cx+CO.R*Math.sin(th);
const ROTO=th=>th<.42?4:th<.72?3:th<.98?2:1;         // pisos que quedan en pie (el anillo exterior está roto a la derecha)
const ARCOS=[];PISOS.forEach(([yb,yt],p)=>{for(let k=0;k<22;k++){const th=(TH[k]+TH[k+1])/2;if(ROTO(th)<=p)continue;ARCOS.push({p,th,x0:XC(TH[k]),x1:XC(TH[k+1]),yb,yt,t:12.3+(p*22+k)/62*2.6})}});
const ALMAS=Array.from({length:240},()=>({x:120+rnd()*820,y:1000+rnd()*120,v:40+rnd()*90,o:rnd(),s:.6+rnd()*.8,ph:rnd()*TAU}));
function cielo(t){c.fillStyle='#02030A';c.fillRect(0,0,W,H)}
function fondo(t){const a=pr(t,3.8,9);const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,`rgb(${mix(30,6,a)|0},${mix(44,10,a)|0},${mix(96,30,a)|0})`);g.addColorStop(.62,`rgb(${mix(90,26,a)|0},${mix(80,28,a)|0},${mix(140,60,a)|0})`);g.addColorStop(1,'#0A0C18');c.fillStyle=g;c.fillRect(0,0,W,H);
 const e=pr(t,6,9);for(const[x,y,r,f]of ESTR){c.fillStyle=`rgba(235,240,255,${e*(.25+.5*Math.abs(Math.sin(t*1.1+f)))})`;c.fillRect(x,y,r,r)}}
function ciudad(t,al){
 c.save();c.globalAlpha*=al;
 for(const[x,b,w]of DOMOS){c.fillStyle='#141830';c.fillRect(x-w*.5,b-w*.24,w,w*.24+200);c.beginPath();c.moveTo(x-w*.46,b-w*.24);c.bezierCurveTo(x-w*.46,b-w*.75,x-w*.1,b-w*.9,x,b-w*.92);c.bezierCurveTo(x+w*.1,b-w*.9,x+w*.46,b-w*.75,x+w*.46,b-w*.24);c.fill();c.fillRect(x-w*.05,b-w*1.06,w*.1,w*.15);
  const k=pr(t,6.6,7.6);if(k>0){c.save();c.globalCompositeOperation='lighter';c.strokeStyle=`rgba(255,210,140,${.6*k})`;c.lineWidth=3;c.beginPath();c.moveTo(x-w*.46,b-w*.24);c.bezierCurveTo(x-w*.46,b-w*.75,x-w*.1,b-w*.9,x,b-w*.92);c.bezierCurveTo(x+w*.1,b-w*.9,x+w*.46,b-w*.75,x+w*.46,b-w*.24);c.stroke();const g=c.createRadialGradient(x,b-w*.4,0,x,b-w*.4,w*.9);g.addColorStop(0,`rgba(255,200,130,${.25*k})`);g.addColorStop(1,'rgba(255,180,100,0)');c.fillStyle=g;c.fillRect(x-w,b-w*1.3,2*w,1.8*w);c.restore()}}
 EDIF.forEach((e,i)=>{c.fillStyle=e.cerca?'#0B0D18':'#11142A';c.fillRect(e.x,e.y-e.h,e.w,e.h+600);c.beginPath();c.moveTo(e.x-6,e.y-e.h);c.lineTo(e.x+e.w/2,e.y-e.h-22);c.lineTo(e.x+e.w+6,e.y-e.h);c.fill();if(e.torre){c.fillRect(e.x+e.w/2-12,e.y-e.h-150,24,150);c.beginPath();c.moveTo(e.x+e.w/2-16,e.y-e.h-150);c.lineTo(e.x+e.w/2,e.y-e.h-186);c.lineTo(e.x+e.w/2+16,e.y-e.h-150);c.fill()}});
 for(const[x,sc]of PINOS){c.fillStyle='#090B14';c.fillRect(x-4*sc,1330-150*sc,8*sc,160*sc);c.beginPath();c.ellipse(x,1330-160*sc,80*sc,28*sc,0,0,TAU);c.fill()}
 c.save();c.globalCompositeOperation='lighter';
 for(const v of VENT){const k=pr(t,v.t,v.t+.25);if(k<=0)continue;c.fillStyle=v.c<.75?`rgba(255,${190+v.c*40|0},120,${.75*k})`:`rgba(170,200,255,${.6*k})`;c.fillRect(v.x,v.y,12,16)}
 // las cadenas de farolas
 for(const f of FAROLES){const k=pr(t,f.t,f.t+.2);if(k<=0)continue;const y=1460+f.k*70,x=f.i*82+(f.k%2)*40;const g=c.createRadialGradient(x,y,0,x,y,36);g.addColorStop(0,`rgba(255,215,140,${.9*k})`);g.addColorStop(1,'rgba(255,170,80,0)');c.fillStyle=g;c.fillRect(x-36,y-36,72,72)}
 c.restore();
 // estelas de luz (8–11,8)
 const tr=pr(t,7.8,8.8);if(tr>0){c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
  for(const q of COCHES){const u0=((t*q.v+q.o)%1),u1=Math.max(0,u0-.22);const p=CALLES[q.c];c.beginPath();for(let k=0;k<=16;k++){const u=mix(u1,u0,k/16),[x,y]=bez(p,u);k?c.lineTo(x,y+q.dy):c.moveTo(x,y+q.dy)}
   c.strokeStyle=q.rojo?`rgba(255,60,50,${.5*tr})`:`rgba(255,240,210,${.55*tr})`;c.lineWidth=7;c.stroke();c.strokeStyle=q.rojo?`rgba(255,140,120,${.9*tr})`:`rgba(255,255,240,${.9*tr})`;c.lineWidth=2.4;c.stroke()}
  for(const b of BOKEH){const k=tr*(.25+.2*Math.sin(t*1.5+b.ph));const g=c.createRadialGradient(b.x,b.y,b.r*.6,b.x,b.y,b.r);g.addColorStop(0,b.c<.6?`rgba(255,200,120,${k})`:`rgba(255,90,70,${k})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(b.x,b.y,b.r,0,TAU);c.fill()}
  c.restore()}
 c.restore();
}
function coliseo(t,al){
 c.save();c.globalAlpha*=al;
 const enc=pr(t,12.0,13.0);
 // la luna sale por detrás
 const lu=eo(pr(t,19.3,21.4));if(lu>0){const x=830,y=mix(1000,600,lu);c.save();c.globalCompositeOperation='lighter';const g4=c.createRadialGradient(x,y,0,x,y,260);g4.addColorStop(0,'rgba(220,228,255,.5)');g4.addColorStop(1,'rgba(160,180,255,0)');c.fillStyle=g4;c.fillRect(x-260,y-260,520,520);c.restore();
  c.fillStyle='#E9EDFA';c.beginPath();c.arc(x,y,70,0,TAU);c.fill();c.fillStyle='rgba(170,180,210,.35)';for(const[dx,dy,r]of[[-20,-12,16],[18,10,12],[4,-30,9],[-8,26,10]]){c.beginPath();c.arc(x+dx,y+dy,r,0,TAU);c.fill()}
  // vuelve a dibujar el borde roto delante de la luna
  }

 // la fachada de travertino, iluminada desde abajo, curva como el óvalo del anfiteatro
 const piedra=(y)=>{const k=cl((y-930)/630);return`rgb(${mix(mix(40,170,enc),mix(60,240,enc),k)|0},${mix(mix(38,130,enc),mix(50,190,enc),k)|0},${mix(mix(54,96,enc),mix(56,126,enc),k)|0})`};
 const alt=th=>{const n=ROTO(th);return n>=4?ATICO[1]:n===3?PISOS[2][1]:n===2?PISOS[1][1]:PISOS[0][1]};
 const g=c.createLinearGradient(0,930,0,CO.base);g.addColorStop(0,piedra(930));g.addColorStop(1,piedra(CO.base));c.fillStyle=g;
 c.beginPath();c.moveTo(XC(TH[0]),YC(CO.base,TH[0]));for(const th of TH)c.lineTo(XC(th),YC(alt(th),th)+(ROTO(th)<4?Math.sin(th*40)*14:0));c.lineTo(XC(TH[22]),YC(CO.base,TH[22]));for(let k=22;k>=0;k--)c.lineTo(XC(TH[k]),YC(CO.base,TH[k]));c.closePath();c.fill();
 // cornisas entre pisos y pilastras
 c.strokeStyle='rgba(40,26,20,.45)';c.lineWidth=5;for(const y of[PISOS[0][1],PISOS[1][1],PISOS[2][1]]){c.beginPath();let first=true;for(const th of TH){if(alt(th)>y+1){first=true;continue}const x=XC(th),yy=YC(y,th);first?c.moveTo(x,yy):c.lineTo(x,yy);first=false}c.stroke()}
 c.fillStyle='rgba(30,20,16,.55)';for(let k=0;k<22;k+=1){const th=(TH[k]+TH[k+1])/2;if(ROTO(th)<4)continue;const x=XC(th),w=(XC(TH[k+1])-XC(TH[k]))*.3;c.fillRect(x-w/2,YC(ATICO[1]+40,th),w,30)}
 for(const a of ARCOS){const w=a.x1-a.x0,aw=w*.6,ax=a.x0+w*.2,yb=YC(a.yb,a.th),h=(a.yb-a.yt)*.68,k=pr(t,a.t,a.t+.35);
  c.fillStyle='rgba(14,9,10,.9)';c.beginPath();c.moveTo(ax,yb);c.lineTo(ax,yb-h+aw/2);c.arc(ax+aw/2,yb-h+aw/2,aw/2,Math.PI,0);c.lineTo(ax+aw,yb);c.fill();
  if(k>0){const gg=c.createLinearGradient(0,yb-h,0,yb);gg.addColorStop(0,`rgba(255,236,180,${.95*k})`);gg.addColorStop(1,`rgba(255,170,80,${.9*k})`);c.fillStyle=gg;c.fill();
   c.save();c.globalCompositeOperation='lighter';const r=aw*1.5;const g2=c.createRadialGradient(ax+aw/2,yb-h*.5,0,ax+aw/2,yb-h*.5,r);g2.addColorStop(0,`rgba(255,200,120,${.3*k})`);g2.addColorStop(1,'rgba(255,170,90,0)');c.fillStyle=g2;c.fillRect(ax+aw/2-r,yb-h*.5-r,2*r,2*r);c.restore()}
  c.fillStyle='rgba(255,226,180,.12)';c.fillRect(a.x0+w*.03,YC(a.yt,a.th),Math.max(2,w*.1),yb-YC(a.yt,a.th))}
 // el suelo
 const sg=c.createLinearGradient(0,CO.base,0,1920);sg.addColorStop(0,'#2A2026');sg.addColorStop(1,'#0B0A10');c.fillStyle=sg;c.fillRect(0,CO.base,W,400);
 c.save();c.globalCompositeOperation='lighter';const rg=c.createRadialGradient(540,CO.base,0,540,CO.base,700);rg.addColorStop(0,`rgba(255,170,90,${.25*enc})`);rg.addColorStop(1,'rgba(255,140,60,0)');c.fillStyle=rg;c.fillRect(0,CO.base-300,W,700);c.restore();
 // el contador de arcos
 const ck=pr(t,12.3,14.9);if(ck>0&&t<16){c.save();c.globalAlpha*=pr(t,12.3,12.7)*(1-pr(t,15.4,16));c.font="600 40px 'Geist Mono',monospace";c.textAlign='center';c.fillStyle='rgba(255,230,180,.95)';c.fillText(Math.round(ck*80)+' arcos',540,1700);c.restore()}
 // hace 2.000 años: el rugido de 50.000 personas (luces que suben desde dentro)
 const al2=pr(t,15.9,16.6)*(1-pr(t,19.4,20.2));if(al2>0){c.save();c.globalCompositeOperation='lighter';for(const s of ALMAS){const q=((t-15.9)*.25+s.o)%1;const y=s.y-q*s.v*6,x=s.x+Math.sin(t*1.4+s.ph)*14;c.globalAlpha=al2*Math.sin(q*Math.PI)*.8;c.drawImage(SP_ORO,x-6*s.s,y-6*s.s,12*s.s,12*s.s)}
  const g3=c.createRadialGradient(540,1000,0,540,1000,600);g3.addColorStop(0,`rgba(255,190,110,${.3*al2})`);g3.addColorStop(1,'rgba(255,150,70,0)');c.globalAlpha=1;c.fillStyle=g3;c.fillRect(0,400,W,1200);c.restore();
  c.save();c.globalAlpha*=pr(t,16.4,16.9)*(1-pr(t,19.0,19.5));c.font="600 40px 'Geist Mono',monospace";c.textAlign='center';c.fillStyle='rgba(255,230,180,.95)';c.fillText('50.000',540,1700);c.restore()}
 c.restore();
 COL=[540,YC(1560,0)-110];
}
function basilica(t){}
function arena(t){}
function suelo(t){}
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const ap=pr(t,3.6,4.4),cc=pr(t,11.4,12.4);
 c.save();c.globalAlpha=ap;fondo(t);
 if(cc<1){ciudad(t,1-cc)}
 if(cc>0){c.save();const z=mix(1.25,1,eo(cc));c.translate(540,1250);c.scale(z,z);c.translate(-540,-1250);coliseo(t,cc);c.restore()}
 c.restore();
 const fz=pr(t,20.8,22.3);if(fz>0){const[x,y]=COL;c.save();c.globalCompositeOperation='lighter';const r=80+fz*320;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,236,190,${fz})`);g.addColorStop(1,'rgba(255,170,90,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
 finLuz=t>=K.nace-.2;
}
// ---------- intro propia: la luna crece con cada latido hasta llenarse ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
const CHISPAS=Array.from({length:60},()=>({a:rnd()*TAU,v:200+rnd()*700}));
function intro(t,tr){
 if(t>=4.4)return;
 const cx=540,cy=960,f=1-pr(t,3.6,4.4),R=120;
 let lat=0,n=0;LATS.forEach((b,i)=>{lat=Math.max(lat,Math.exp(-((tr-b)**2)*(i<4?34:40+i*6)));if(tr>=b)n++});
 const fase=Math.min(1,(n+lat*.4)/8);           // de luna nueva a llena
 c.save();
 // halo
 c.globalCompositeOperation='lighter';const r=R*(1.6+lat*.9);const g=c.createRadialGradient(cx,cy,R*.8,cx,cy,r*1.8);g.addColorStop(0,`rgba(200,214,255,${(.18+.3*lat)*f*Math.max(.2,fase)})`);g.addColorStop(1,'rgba(150,170,255,0)');c.fillStyle=g;c.fillRect(cx-r*2,cy-r*2,r*4,r*4);
 c.globalCompositeOperation='source-over';
 // el disco iluminado: un círculo con la sombra que se retira
 c.save();c.beginPath();c.arc(cx,cy,R,0,TAU);c.clip();
 c.fillStyle=`rgba(232,236,250,${(.85+.15*lat)*f})`;c.fillRect(cx-R,cy-R,2*R,2*R);
 c.fillStyle=`rgba(170,180,210,${.3*f})`;for(const[dx,dy,rr]of[[-30,-20,22],[26,14,16],[6,-44,12],[-12,40,14]]){c.beginPath();c.arc(cx+dx,cy+dy,rr,0,TAU);c.fill()}
 const sx=mix(-R*2.05,R*2.05,fase);c.fillStyle='#02030A';c.beginPath();c.arc(cx+sx,cy,R*1.03,0,TAU);c.fill();
 c.restore();
 c.strokeStyle=`rgba(200,214,255,${.25*f})`;c.lineWidth=1.5;c.beginPath();c.arc(cx,cy,R,0,TAU);c.stroke();
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){c.globalCompositeOperation='lighter';const RR=60+bum*900;const g2=c.createRadialGradient(cx,cy,0,cx,cy,RR);g2.addColorStop(0,`rgba(240,244,255,${bum})`);g2.addColorStop(.3,`rgba(190,205,255,${.6*bum})`);g2.addColorStop(1,'rgba(150,170,255,0)');c.fillStyle=g2;c.fillRect(cx-RR,cy-RR,2*RR,2*RR);
  for(const s of CHISPAS){const q=pr(t,3.6,4.4);c.globalAlpha=(1-q);c.drawImage(SP_PAL,cx+Math.cos(s.a)*s.v*q-6,cy+Math.sin(s.a)*s.v*q-6,12,12)}}
 c.restore();
}

// ---------- el final: nace una luz en el centro y aparece el emblema ----------
function luz(t){
 const k=pr(t,K.nace,K.blanco);if(k<=0||t>=K.emblema+.6)return;
 const [cx,cy]=CEN();const e=ei(k);
 c.save();c.globalCompositeOperation='lighter';
 const R=40+e*1500+Math.sin(t*40)*6*k;
 const g=c.createRadialGradient(cx,cy,0,cx,cy,R);g.addColorStop(0,`rgba(255,250,230,${.5+.5*k})`);g.addColorStop(.15,`rgba(255,215,140,${.25+.6*e})`);g.addColorStop(1,'rgba(255,160,60,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
 // columna de luz que sube desde el Coliseo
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
