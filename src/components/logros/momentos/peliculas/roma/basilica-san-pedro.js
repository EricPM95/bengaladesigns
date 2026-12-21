// ============================================================================
//  JUTRIP · Película del emblema oculto · BASÍLICA DE SAN PEDRO
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: basilica-san-pedro.mp3
//
//  Uso:
//    import { crearPelicula } from './basilica-san-pedro.js';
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
 {a:4.4,b:7.4,sup:'Basílica de San Pedro',txt:'Una de las iglesias<br><i>más grandes del mundo</i>.'},
 {a:8.0,b:11.4,sup:'La cúpula de Miguel Ángel',txt:'<i>136 metros</i> desde<br>la cruz hasta el suelo.'},
 {a:12.0,b:15.4,sup:'El baldaquino de Bernini',txt:'Columnas de bronce<br>que <i>giran</i> hacia el cielo.'},
 {a:16.0,b:19.3,sup:'Bajo el altar',txt:'Siglos de iglesias,<br><i>una encima de otra</i>.'},
 {a:19.9,b:22.5,sup:'Y en lo más hondo…',txt:'…la tumba<br>de <i>Pedro</i>.'}];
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
export const EMBLEMA = 'basilica_san_pedro';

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
// ---------- cielo ----------
const EST=Array.from({length:240},()=>[rnd()*W,rnd()*H*.7,rnd()*1.8+.3,rnd()*6.28]);
// ---------- la basílica cortada por la mitad: un viaje vertical de la cruz a la tumba ----------
const CX=540,CY=960,A=380,B=380,OA=380,OB=380,ZM=1,OY=0;
let CAMY=300;                                          // qué altura del mundo está en el centro de la pantalla
const sy=Y=>Y-CAMY+960;
const TY=3760;                                         // la tumba
// trazos: polilíneas en coordenadas del mundo (x desde el centro, Y hacia abajo) con su momento de aparecer
const T=[];function tr2(pts,t,tipo='l'){T.push({pts,t:t+rnd()*.06,tipo,ph:rnd()*TAU})}
function arcoM(cx,w,y0,up=true,n=12){const p=[];for(let i=0;i<=n;i++){const a=Math.PI*i/n;p.push([cx-Math.cos(a)*w,y0-(up?1:-1)*Math.sin(a)*w])}return p}
function semiElipse(rx,ry,cy0,n=40){const p=[];for(let i=0;i<=n;i++){const a=Math.PI*i/n;p.push([-Math.cos(a)*rx,cy0-Math.sin(a)*ry])}return p}
// cruz y linterna
tr2([[0,470],[0,580]],3.9,'c');tr2([[-28,510],[28,510]],4.0,'c');
tr2([[-46,690],[-46,600],[46,600],[46,690]],4.1);tr2(arcoM(0,46,600,true,10),4.2,'c');
for(const x of[-30,-10,10,30])tr2([[x,610],[x,685]],4.3,'f');
// cúpula: cáscara exterior, interior y nervios (corte)
tr2(semiElipse(420,560,1160),4.4,'d');tr2(semiElipse(372,520,1160),4.6,'d');
for(let k=1;k<=4;k++){const r=370*k/5;tr2(semiElipse(r,Math.sqrt(1-(k/5)**2)*520+0,1160).filter(p=>p[1]<1160),5.0+k*.15,'r')}
for(let i=1;i<8;i++){const a=Math.PI*i/8;tr2([[-Math.cos(a)*372,1160-Math.sin(a)*520],[-Math.cos(a)*52,650]],5.2+i*.06,'r')}
// casetones (cuadritos) en la cara interior
const CAS=[];for(let f=0;f<7;f++)for(let i=1;i<16;i++){const a=Math.PI*i/16,u=.38+f*.085;CAS.push({x:-Math.cos(a)*372*Math.sqrt(1-u*u)*1.02,Y:1160-u*520,t:5.6+f*.12+i*.02})}
// tambor con ventanas
tr2([[-420,1160],[-420,1440],[420,1440],[420,1160]],6.0);tr2([[-430,1160],[430,1160]],6.0,'c');
for(const x of[-330,-200,-70,70,200,330]){tr2([[x-34,1420],[x-34,1260],[x+34,1260],[x+34,1420]],6.3);tr2(arcoM(x,34,1260,true,8),6.4,'v')}
// pechinas y grandes arcos del crucero
tr2([[-430,1440],[-520,1560],[-520,3000]],6.8);tr2([[430,1440],[520,1560],[520,3000]],6.8);
tr2(arcoM(0,420,1900,true,30),7.1,'d');tr2([[-420,1900],[-420,3000]],7.3);tr2([[420,1900],[420,3000]],7.3);
// la regla: 136 metros de la cruz al suelo (8–11,4)
const REG={x:-480,y0:470,y1:3000};
// el baldaquino de Bernini: dosel, 4 columnas salomónicas (2 en el corte) y altar
tr2([[-190,2330],[190,2330],[175,2380],[-175,2380],[-190,2330]],12.2,'c');
tr2([[-120,2330],[-60,2250],[0,2210],[60,2250],[120,2330]],12.4,'c');tr2([[0,2210],[0,2160]],12.6,'c');tr2([[-14,2175],[14,2175]],12.6,'c');
for(const s of[-1,1]){const cx=s*150;tr2([[cx-26,2960],[cx+26,2960],[cx+26,2995],[cx-26,2995],[cx-26,2960]],12.0,'f')}
tr2([[-80,2940],[80,2940],[80,3000],[-80,3000],[-80,2940]],12.2,'f');tr2([[-95,2940],[95,2940]],12.3,'c');
// el suelo de hoy, la iglesia de Constantino (siglo IV) y la necrópolis romana
tr2([[-540,3000],[540,3000]],15.9,'c');tr2([[-540,3220],[540,3220]],16.6,'v2');tr2([[-540,3420],[540,3420]],17.3,'v3');
for(const x of[-400,-260,260,400]){tr2([[x-50,3200],[x-50,3100],[x+50,3100],[x+50,3200]],16.9);tr2(arcoM(x,50,3100,true,10),17.0)}
// necrópolis: casas-tumba romanas
for(const [x,w,h] of [[-420,80,140],[-260,70,120],[260,70,120],[420,80,140]]){const y=3880;tr2([[x-w,y],[x-w,y-h],[x+w,y-h],[x+w,y]],18.0+Math.abs(x)/1000);tr2([[x-w-8,y-h],[x,y-h-46],[x+w+8,y-h]],18.3+Math.abs(x)/1000);tr2([[x-18,y],[x-18,y-60],[x+18,y-60],[x+18,y]],18.5)}
// la tumba: el pequeño templete (trofeo) sobre el muro rojo
tr2([[-130,3880],[-130,3640],[130,3640],[130,3880]],19.6,'rojo');
tr2([[-70,3880],[-70,3700],[70,3700],[70,3880]],20.0,'c');tr2([[-82,3700],[0,3660],[82,3700]],20.2,'c');tr2([[-40,3880],[-40,3760],[40,3760],[40,3880]],20.4,'c');
// motas de polvo en los haces de luz
const MOTA=Array.from({length:160},()=>({x:(rnd()-.5)*900,Y:600+rnd()*3300,v:rnd()*.4+.2,ph:rnd()*TAU,s:rnd()*.8+.5}));
const CEN=()=>t_actual<5?[CX,960]:[CX,sy(TY)];let t_actual=0;let finLuz=false;
// ---------- intro: incertidumbre ----------
// ---------- intro: «viene algo» (la brasa que late y la grieta del primer tramo) ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
function intro(t,tr){
 if(t>=4.4)return;
 let lat=0,n=0;LATS.forEach((b,i)=>{lat=Math.max(lat,Math.exp(-((tr-b)**2)*(i<4?34:40+i*6)));if(tr>=b)n++});
 const f=1-pr(t,3.6,4.4),O=(a)=>`rgba(255,214,150,${a*f})`,OB=(a)=>`rgba(255,240,210,${a*f})`;
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';
 const brillo=(x,y,r,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,210,140,${a*f})`);g.addColorStop(1,'rgba(255,160,80,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)};
 const estalla=(x,y)=>{const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const R=60+bum*900;const g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,`rgba(255,245,215,${bum})`);g.addColorStop(.3,`rgba(255,190,100,${.6*bum})`);g.addColorStop(1,'rgba(255,150,60,0)');c.fillStyle=g;c.fillRect(x-R,y-R,2*R,2*R);
  const q=pr(t,3.6,4.4);for(let i=0;i<48;i++){const a=i*2.399,v=220+(i*97)%600;c.globalAlpha=1-q;c.drawImage(SP_ORO,x+Math.cos(a)*v*q-6,y+Math.sin(a)*v*q-6,12,12)}c.globalAlpha=1}};
 const cx=540,top=560,yb=1380,dib=eo(pr(t,.1,1.4));
 c.strokeStyle=O(.6);c.lineWidth=4;c.beginPath();c.arc(cx,top+240,240,Math.PI,Math.PI+Math.PI*dib);c.stroke();c.beginPath();c.moveTo(cx-260,top+240);c.lineTo(cx+260,top+240);c.stroke();
 const L=mix(top,yb,Math.min(1,(n+lat*.6)/8));c.strokeStyle=OB(.55+.4*lat);c.lineWidth=3;c.setLineDash([2,10]);c.beginPath();c.moveTo(cx,top);c.lineTo(cx,L);c.stroke();c.setLineDash([]);
 brillo(cx,L,60+lat*80,.6+.3*lat);c.drawImage(SP_PAL,cx-14,L-14,28,28);
 c.strokeStyle=O(.35);c.lineWidth=2;c.strokeRect(cx-60,yb-10,120,40);
 estalla(cx,yb);
 c.restore();
}

const bk2=x=>{const c1=1.9,c3=c1+1;return x<=0?0:1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
// ---------- el corte de la basílica ----------
function cielo(t){const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#120C05');g.addColorStop(.6,'#1C1208');g.addColorStop(1,'#080503');c.fillStyle=g;c.fillRect(0,0,W,H)}
function suelo(t){ // haces de luz que entran por las ventanas del tambor y el polvo que flota en ellos
 const imp=pr(t,K.implota,K.implota+.6);const k=pr(t,6.6,8.0)*(1-imp);
 c.save();c.globalCompositeOperation='lighter';
 if(k>0)for(const[x,dir]of[[-330,1],[-200,1],[200,-1],[330,-1]]){const y0=sy(1300),y1=sy(2900);const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,`rgba(255,225,160,${.16*k})`);g.addColorStop(1,'rgba(255,200,120,0)');c.fillStyle=g;c.beginPath();c.moveTo(CX+x-30,y0);c.lineTo(CX+x+30,y0);c.lineTo(CX+x*.2+dir*120+90,y1);c.lineTo(CX+x*.2+dir*120-90,y1);c.closePath();c.fill()}
 // luz de la linterna cayendo
 const ll=pr(t,4.4,6)*(1-imp);if(ll>0){const g=c.createLinearGradient(0,sy(690),0,sy(1700));g.addColorStop(0,`rgba(255,240,200,${.22*ll})`);g.addColorStop(1,'rgba(255,220,150,0)');c.fillStyle=g;c.beginPath();c.moveTo(CX-40,sy(690));c.lineTo(CX+40,sy(690));c.lineTo(CX+260,sy(1700));c.lineTo(CX-260,sy(1700));c.closePath();c.fill()}
 // polvo dorado
 const pv=pr(t,4.5,6)*(1-imp);if(pv>0)for(const m of MOTA){const y=sy(m.Y-t*30*m.v);if(y<-20||y>H+20)continue;c.globalAlpha=pv*(.25+.35*Math.abs(Math.sin(t*1.5+m.ph)));const s=6*m.s;c.drawImage(SP_ORO,CX+m.x+Math.sin(t*.6+m.ph)*14-s,y-s,2*s,2*s)}
 c.restore();
}
function basilica(t){} 
function perlas(t){ // todos los trazos de luz
 const imp=eio(pr(t,K.implota,K.blanco-.05));const[cx,cy]=CEN();
 // rellenos: cúpula y muro rojo
 const fd=pr(t,5.4,7)*(1-imp);if(fd>0){c.save();c.globalAlpha=fd*.5;c.beginPath();semiElipse(420,560,1160).forEach(([x,Y],i)=>i?c.lineTo(CX+x,sy(Y)):c.moveTo(CX+x,sy(Y)));semiElipse(372,520,1160).reverse().forEach(([x,Y])=>c.lineTo(CX+x,sy(Y)));c.closePath();const g=c.createLinearGradient(0,sy(600),0,sy(1160));g.addColorStop(0,'#6B5030');g.addColorStop(1,'#3A2814');c.fillStyle=g;c.fill();
  for(const q of CAS){if(t<q.t)continue;c.globalAlpha=fd*.6*pr(t,q.t,q.t+.4);c.strokeStyle='rgba(255,220,160,.7)';c.lineWidth=1;const s=Math.max(4,22*(1-(1160-q.Y)/560));c.strokeRect(CX+q.x-s/2,sy(q.Y)-s/2,s,s)}c.restore()}
 const rj=pr(t,19.7,20.6)*(1-imp);if(rj>0){c.save();c.globalAlpha=rj*.55;c.fillStyle='#7A2418';c.fillRect(CX-130,sy(3640),260,240);c.restore()}
 // estratos de tierra bajo el suelo
 const es=pr(t,16,17.5)*(1-imp);if(es>0){c.save();c.globalAlpha=es;for(const[y0,y1,col]of[[3000,3220,'rgba(70,50,30,.35)'],[3220,3420,'rgba(60,40,24,.4)'],[3420,3900,'rgba(44,28,16,.5)']]){c.fillStyle=col;c.fillRect(0,sy(y0),W,sy(y1)-sy(y0))}
  c.font="600 26px 'Geist Mono',monospace";c.fillStyle='rgba(243,216,143,.85)';c.textAlign='left';c.fillText('Hoy · siglo XVII',40,sy(3000)-14);c.globalAlpha=es*pr(t,16.7,17.3);c.fillText('Siglo IV · Constantino',40,sy(3220)-14);c.globalAlpha=es*pr(t,17.4,18);c.fillText('Siglo I · necrópolis romana',40,sy(3420)-14);c.restore()}
 c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';c.lineCap='round';
 for(const s of T){const k=pr(t,s.t,s.t+.9);if(k<=0)continue;const n=s.pts.length;let pts=s.pts.map(([x,Y])=>[CX+x,sy(Y)]);
  const m=Math.max(2,Math.ceil(n*eo(k)));pts=pts.slice(0,m);
  if(imp>0){const q=cl(imp*1.15-(s.ph/TAU)*.15),f=ei(q);pts=pts.map(([x,y])=>[mix(x,cx,f),mix(y,cy,f)])}
  const col=s.tipo==='rojo'?'255,120,90':s.tipo==='v'?'255,214,150':s.tipo==='v2'?'210,170,120':s.tipo==='v3'?'170,130,90':s.tipo==='r'?'230,200,150':'255,226,170';
  const al=(1-pr(imp,.8,1))*(s.tipo==='r'||s.tipo==='f'?.5:.9);
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=`rgba(${col},${al*.18})`;c.lineWidth=8;c.stroke();c.strokeStyle=`rgba(${col},${al})`;c.lineWidth=s.tipo==='d'||s.tipo==='c'?2.6:1.6;c.stroke();
  if(k<1){const p=pts[pts.length-1];c.drawImage(SP_PAL,p[0]-13,p[1]-13,26,26)}}
 c.restore();
}
function arena(t){ // la regla de 136 m, las columnas que giran, y la tumba
 const imp=pr(t,K.implota,K.implota+.5);
 c.save();c.globalCompositeOperation='lighter';
 // regla
 const rg=pr(t,8.0,11.0)*(1-pr(t,12,13));if(rg>0){const yb=mix(REG.y0,REG.y1,eio(rg));c.strokeStyle=`rgba(255,230,170,.9)`;c.lineWidth=2;c.beginPath();c.moveTo(REG.x+CX-540+540,sy(REG.y0));c.lineTo(REG.x+CX,sy(yb));c.stroke();
  for(let m=0;m<=136;m+=10){const Y=mix(REG.y0,REG.y1,m/136);if(Y>yb)break;c.beginPath();c.moveTo(REG.x+CX-8,sy(Y));c.lineTo(REG.x+CX+8,sy(Y));c.stroke()}
  const metros=Math.round(136*eio(rg));c.font="600 40px 'Geist Mono',monospace";c.fillStyle='rgba(255,230,170,.95)';c.textAlign='left';c.fillText(metros+' m',REG.x+CX+20,Math.min(sy(yb),H-120))}
 // columnas salomónicas de bronce: hélices que se enroscan hacia arriba
 const bk=pr(t,12.4,14.6)*(1-imp);if(bk>0)for(const s of[-1,1]){const cx=CX+s*150,y0=sy(2960),y1=sy(2380);const hy=mix(y0,y1,eo(bk));
  for(const fase of[0,Math.PI]){c.beginPath();for(let y=y0;y>=hy;y-=4){const u=(y0-y)/(y0-y1),a=u*TAU*3+fase+t*1.2;const r=20+6*Math.sin(u*TAU*3*.5);const x=cx+Math.sin(a)*r;y===y0?c.moveTo(x,y):c.lineTo(x,y)}c.strokeStyle='rgba(255,205,120,.85)';c.lineWidth=3;c.stroke()}
  c.globalAlpha=bk;c.drawImage(SP_PAL,cx-16,hy-16,32,32);c.globalAlpha=1}
 // la tumba: un resplandor que late, cada vez más fuerte
 const tk=pr(t,20.2,21.2);if(tk>0&&t<K.blanco){const[x,y]=[CX,sy(TY)];const p=.7+.3*Math.sin(t*5);const g=c.createRadialGradient(x,y,4,x,y,160*tk);g.addColorStop(0,`rgba(255,240,200,${.8*p})`);g.addColorStop(1,'rgba(255,190,110,0)');c.fillStyle=g;c.fillRect(x-200,y-200,400,400)}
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
 t_actual=t;
 const KEY=[[3.6,760],[7.2,1000],[8.0,1060],[11.0,1750],[12.0,2450],[15.2,2600],[16.0,3080],[19.0,3330],[19.9,3640],[22.9,3740]];
 let cy=KEY[0][1];for(let i=0;i<KEY.length-1;i++){const[a0,y0]=KEY[i],[a1,y1]=KEY[i+1];if(t>=a0)cy=mix(y0,y1,eio(pr(t,a0,a1)))}CAMY=t<3.6?960:cy;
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
