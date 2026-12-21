// ============================================================================
//  JUTRIP · Película del emblema oculto · EL COLISEO
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: coliseo.mp3
//
//  Uso:
//    import { crearPelicula } from './coliseo.js';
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
 {a:4.4,b:7.4,sup:'Roma · año 72',txt:'Un emperador soñó<br>algo <i>nunca visto</i>.'},
 {a:8.0,b:11.4,sup:'Ocho años de obra',txt:'Ochenta arcos.<br>Cuatro plantas.'},
 {a:12.0,b:15.4,sup:'Día de inauguración',txt:'<i>Cincuenta mil</i> voces<br>rugían aquí.'},
 {a:16.0,b:19.3,sup:'En la arena',txt:'Gladiadores, fieras…<br>y <i>leyendas</i>.'},
 {a:19.9,b:22.5,sup:'Casi dos mil años después',txt:'Sigue en pie.<br><i>Y hoy, tú estás dentro.</i>'}];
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
export const EMBLEMA = 'coliseo';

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
const SP_ORO=sprite(255,206,110),SP_CAL=sprite(255,170,80),SP_PAL=sprite(255,236,190);
const emb={};const _src='emblema_coliseo.png';
// ---------- cielo ----------
const EST=Array.from({length:240},()=>[rnd()*W,rnd()*H*.7,rnd()*1.8+.3,rnd()*6.28]);
// ---------- el Coliseo hecho de perlas ----------
const N=48,CX=540,CY=1130,A=400,B=250,HP=[0,64,128,192,240];
const roto=(i,p)=>(p===3&&i>=30&&i<=41)||(p===2&&i>=33&&i<=38);
const P=[]; // cada perla: th (ángulo), h (altura), rf (radio), t (llega), ...
function perla(th,h,rf,t,tipo,i,p){P.push({th,h,rf,t,tipo,rt:roto(i,p)&&tipo==='muro',
 cr:mix(60,560,Math.sqrt(rnd())),ca:rnd()*TAU,cw:(rnd()*.5+.35)*(rnd()<.5?-1:1),dur:.8+rnd()*.7,sz:rnd()*.6+.7,ph:rnd()*TAU,
 bend:(rnd()-.5)*420,sal:rnd()})}
const llega=(i,p)=>p===0?5.0+((i+6)%N)/N*2.5+rnd()*.25:8.0+(p-1)*1.1+((i*5)%N)/N*.9+rnd()*.2;
for(let p=0;p<4;p++)for(let i=0;i<N;i++){
 const y0=HP[p],y1=HP[p+1],th0=i/N*TAU,dth=TAU/N,T=()=>llega(i,p);
 // cornisa superior de la planta
 for(let u=0;u<1;u+=1/9)perla(th0+u*dth,y1,1,T(),'muro',i,p);
 if(p===0)for(let u=0;u<1;u+=1/7)perla(th0+u*dth,0,1,T()-.3,'muro',i,p);
 if(p<3){
  for(let y=y0+5;y<y1;y+=6)perla(th0,y,1,T(),'muro',i,p); // pilar
  const w=.3,spr=y0+(y1-y0)*.42,rad=w*dth; // arco de medio punto
  for(let y=y0+2;y<spr;y+=6){perla(th0+(.5-w)*dth,y,1,T()+.05,'arco',i,p);perla(th0+(.5+w)*dth,y,1,T()+.05,'arco',i,p)}
  for(let a=0;a<=Math.PI;a+=Math.PI/9)perla(th0+(.5-w*Math.cos(a))*dth,spr+Math.sin(a)*(y1-y0)*.42,1,T()+.1,'arco',i,p);
 }else{ // ático: ventanas pequeñas cada dos
  for(let y=y0+4;y<y1;y+=8)perla(th0,y,1,T(),'muro',i,p);
  if(i%2===0)for(let u=.35;u<=.65;u+=.1){perla(th0+u*dth,y0+18,1,T()+.1,'arco',i,p);perla(th0+u*dth,y0+34,1,T()+.1,'arco',i,p)}
 }
}
// gradas por dentro (anillos que bajan hacia la arena) y la arena
const GR=[[.93,200],[.85,160],[.77,118],[.69,78],[.61,40]];
GR.forEach(([rf,h],k)=>{const n=Math.round(300*rf);for(let j=0;j<n;j++){const th=j/n*TAU;perla(th,h,rf,4.6+k*.35+j/n*1.4+rnd()*.2,'grada',0,0)}});
for(let j=0;j<220;j++){const th=j/220*TAU;perla(th,0,.53,6.4+j/220*1.0,'arena',0,0)}
// motas de la intro (0–3,6): aparecen sueltas en la oscuridad y se juntan
const MOT=Array.from({length:70},(_,k)=>({ap:.25+Math.pow(k/70,1.3)*2.6,x:rnd()*W,y:rnd()*H*.85+80,a:rnd()*TAU,r:mix(260,430,rnd()),w:(.6+rnd()*.6)}));
// ---------- proyección ----------
let ROT=0,ZM=1,OY=0;
function proy(th,h,rf){const a=th+ROT;const x=CX+A*rf*Math.cos(a),y=CY+B*rf*Math.sin(a)-h;return[CX+(x-CX)*ZM,CY+(y-CY)*ZM+OY,Math.sin(a)]}
const CEN=()=>[CX,CY+OY-40*ZM];
// ---------- cielo ----------
function cielo(t){
 const am=pr(t,19.8,22.0)*(1-pr(t,22.6,23.4));
 const g=c.createLinearGradient(0,0,0,H);
 g.addColorStop(0,`rgb(${mix(5,34,am)},${mix(6,24,am)},${mix(16,62,am)})`);
 g.addColorStop(.6,`rgb(${mix(12,190,am)},${mix(10,110,am)},${mix(28,80,am)})`);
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
 const [cx,cy]=CEN();
 let lat=0;LATS.forEach((b,i)=>{lat=Math.max(lat,Math.exp(-((tr-b)**2)*(i<4?34:40+i*6)))});
 const r=(8+lat*26*(tr<D+1.8?.85:1)+pr(t,3.3,3.6)*60)*ZM;
 const g=c.createRadialGradient(cx,cy,1,cx,cy,r*6);g.addColorStop(0,`rgba(255,226,150,${.9*(1-pr(t,3.6,4.4))})`);g.addColorStop(.25,`rgba(255,150,60,${.35*(1-pr(t,3.6,4.4))})`);g.addColorStop(1,'rgba(255,120,40,0)');
 c.fillStyle=g;c.beginPath();c.arc(cx,cy,r*6,0,TAU);c.fill();
 const gk=pr(t,2.0,3.6);if(gk>0){c.save();c.strokeStyle=`rgba(255,210,130,${.9*(1-pr(t,3.6,4.4))})`;c.lineWidth=3;c.shadowColor='#FFB860';c.shadowBlur=20;
  c.beginPath();for(let a=0;a<=TAU*gk;a+=.04){const jj=Math.sin(a*23)*6;const x=CX+(A+jj)*ZM*Math.cos(a-1.57),y=CY+OY+(B+jj*.4)*ZM*Math.sin(a-1.57);a?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();c.restore()}
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const R=60+bum*900;const g2=c.createRadialGradient(cx,cy,0,cx,cy,R);g2.addColorStop(0,`rgba(255,245,215,${bum})`);g2.addColorStop(.3,`rgba(255,190,90,${.6*bum})`);g2.addColorStop(1,'rgba(255,150,60,0)');c.save();c.globalCompositeOperation='lighter';c.fillStyle=g2;c.fillRect(cx-R,cy-R,2*R,2*R);c.restore()}
}
// ---------- las perlas ----------
function brillo(p,t){ // efectos de la historia sobre cada perla
 let b=1;
 if(p.tipo==='grada'){const pub=pr(t,12,12.8)*(1-pr(t,15.6,16.4));if(pub>0){const ola=.5+.5*Math.sin(t*7-(p.th+ROT)*3+p.ph*.3);b+=pub*(ola*1.6+(Math.sin(t*23+p.ph*9)>.85?1.5:0))}}
 return b}
function perlas(t){
 const [cx,cy]=CEN();
 const imp=eio(pr(t,K.implota,K.blanco-.05)); // todas vuelven al centro, a la luz
 const vis=[];
 for(const p of P){
  if(t<K.estalla)break;
  const nube=eo(pr(t,K.estalla,K.estalla+1.1));
  // en la nube: giran alrededor del centro esperando su turno
  const ang=p.ca+(t-K.estalla)*p.cw*.9,cr=p.cr*nube;
  let x=cx+Math.cos(ang)*cr,y=cy-120*nube+Math.sin(ang)*cr*.7,z=1,llegada=0;
  const k=pr(t,p.t-p.dur,p.t);
  if(k>0){const[tx,ty,tz]=proy(p.th,p.h,p.rf);const e=eio(k);
   const mx=(x+tx)/2+p.bend*(1-Math.abs(.5-e)*2)*.0,my=Math.min(y,ty)-140-p.sal*120;
   const qx=(1-e)*(1-e)*x+2*(1-e)*e*(x+tx)/2+e*e*tx,qy=(1-e)*(1-e)*y+2*(1-e)*e*my+e*e*ty;
   x=qx;y=qy;z=tz;llegada=k>=1?Math.exp(-(t-p.t)*5):0}
  let al=1,s=p.sz*(k>0?mix(7.5,5.2,k):4.5)*(k>0?(z<0?.8:1.1):1);
  if(k<=0)al=.55*(.6+.4*Math.sin(t*3+p.ph));
  // el lado roto se deshace en polvo con los siglos
  if(p.rt){const d=pr(t,20.2+p.sal*.9,21.6+p.sal*.9);if(d>0){y-=d*d*260;x+=Math.sin(p.ph+t*2)*30*d;al*=1-d;s*=1+d}}
  // final: todo es absorbido por la luz del centro
  if(imp>0){const q=cl(imp*1.15-p.sal*.15);x=mix(x,cx,ei(q));y=mix(y,cy,ei(q));s*=1-q*.6;al*=1-pr(q,.85,1)}
  if(al<=.01)continue;
  vis.push([z,x,y,s,al*(z<0&&k>=1?.55:1)*brillo(p,t)+llegada*1.2,p.tipo])}
 vis.sort((a,b)=>a[0]-b[0]);
 c.save();c.globalCompositeOperation='lighter';
 for(const[z,x,y,s,al,tp]of vis){c.globalAlpha=Math.min(1,al*.62);c.drawImage(tp==='arco'?SP_PAL:tp==='grada'?SP_CAL:SP_ORO,x-s,y-s,2*s,2*s)}
 c.restore();
}
// cuerpo muy suave del edificio (para que se lea el volumen, sin taparlo)
function cuerpo(t){
 const imp=pr(t,K.implota,K.implota+.5);
 c.save();
 for(let p=0;p<4;p++)for(let i=0;i<N;i++){
  if(roto(i,p)&&t>20.4)continue;
  const k=pr(t,llegaMed(i,p),llegaMed(i,p)+1.2)*(1-imp);if(k<=0)continue;
  const a0=i/N*TAU,a1=(i+1)/N*TAU,[x0,y0,z]=proy(a0,HP[p],1),[x1,y1]=proy(a1,HP[p],1),[x2,y2]=proy(a1,HP[p+1],1),[x3,y3]=proy(a0,HP[p+1],1);
  c.globalAlpha=k*(z<0?.10:.16);c.fillStyle=z<0?'#6A4A1E':'#B88A3A';c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.lineTo(x2,y2);c.lineTo(x3,y3);c.fill()}
 c.restore();
}
const LM={};const llegaMed=(i,p)=>LM[i+'_'+p]??(LM[i+'_'+p]=p===0?5.0+((i+6)%N)/N*2.5:8.0+(p-1)*1.1+((i*5)%N)/N*.9);
// ---------- la arena: gladiadores ----------
function arena(t){
 const k=pr(t,7,8)*(1-pr(t,K.implota,K.implota+.4));if(k<=0)return;
 const [cx]=CEN(),cy=CY+OY;
 c.save();c.globalCompositeOperation='lighter';
 const g=c.createRadialGradient(cx,cy,10,cx,cy,A*.55*ZM);g.addColorStop(0,`rgba(255,190,110,${.18*k})`);g.addColorStop(1,'rgba(255,190,110,0)');c.fillStyle=g;c.beginPath();c.ellipse(cx,cy,A*.55*ZM,B*.55*ZM,0,0,TAU);c.fill();
 const gl=pr(t,16,16.6)*(1-pr(t,19,19.6));
 if(gl>0){const ph=Math.sin(t*4.2);for(const s of[-1,1]){const x=cx+s*(70-48*Math.max(0,ph)),y=cy-8;c.globalAlpha=gl;c.drawImage(s<0?SP_CAL:SP_PAL,x-26,y-26,52,52)}
  const ch=Math.max(0,ph);if(ch>.9)for(let j=0;j<18;j++){const a=j*.35+t*3,r=10+(ch-.9)*900;c.globalAlpha=gl*(1-(ch-.9)*8);c.drawImage(SP_PAL,cx+Math.cos(a)*r-6,cy-8+Math.sin(a)*r*.6-6,12,12)}}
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
 const cam=eio(pr(t,4,22.9));ROT=-.35+cam*.95;
 ZM=mix(1.12,1.04,eio(pr(t,4,11)))*mix(1,1.08,eio(pr(t,11,22.6)));OY=mix(0,-30,cam);
 if(t<K.emblema){
  emblemaReal(t,0,0);cielo(t);
  const sg=c.createRadialGradient(CX,CY+30,20,CX,CY+30,A*1.6);sg.addColorStop(0,`rgba(255,170,80,${.16*pr(t,3.6,6)})`);sg.addColorStop(1,'rgba(255,170,80,0)');c.fillStyle=sg;c.fillRect(0,0,W,H);
  cuerpo(t);intro(t,tr);arena(t);perlas(t);luz(t);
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
