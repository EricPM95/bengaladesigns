// ============================================================================
//  JUTRIP · Película del emblema oculto · PLAZA DE SAN PEDRO
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: plaza-san-pedro.mp3
//
//  Uso:
//    import { crearPelicula } from './plaza-san-pedro.js';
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
 {a:4.4,b:7.4,sup:'Ciudad del Vaticano',txt:'El país más pequeño<br><i>del mundo</i>.'},
 {a:8.0,b:11.4,sup:'Bernini · 1656',txt:'Dos brazos de columnas<br>para <i>abrazar</i> al mundo.'},
 {a:12.0,b:15.4,sup:'284 columnas',txt:'Y en lo alto,<br><i>140 santos</i> vigilan.'},
 {a:16.0,b:19.3,sup:'En el centro',txt:'Un obelisco egipcio<br>traído por <i>Calígula</i>.'},
 {a:19.9,b:22.5,sup:'Una línea blanca en el suelo',txt:'<i>Aquí termina Italia.</i>'}];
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
export const EMBLEMA = 'plaza_san_pedro';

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
// ---------- la Plaza de San Pedro vista desde el cielo ----------
const CX=540,CY=1190,A=240,B=170;
const OA=240,OB=170;                                   // el óvalo de Bernini (m)
let ROT=0,ZM=1,OY=0,TL=.9,HV=.35;
function proy3(x,z,h){if(z===DZ)h-=20;const cs=Math.cos(ROT),sn=Math.sin(ROT);const X=x*cs-z*sn,Z=x*sn+z*cs;const p=1/(1-Z*.0006*(1-TL));return[CX+X*ZM*1.75*p,CY+(Z*TL-h*HV)*ZM*1.75*p+OY,Z/300]}
// columnas: 4 filas en cada brazo
const COL=[];const ARMS=[[-55,55],[125,235]];
ARMS.forEach(([a0,a1],brazo)=>{for(let fila=0;fila<4;fila++){const r=1+fila*.045,n=36;for(let i=0;i<n;i++){const u=i/(n-1),a=(a0+(a1-a0)*u)*Math.PI/180;
 // los brazos se cierran desde la basílica (arriba) hacia la entrada (abajo)
 const orden=brazo===0?1-u:u;COL.push({x:OA*r*Math.cos(a),z:OB*r*Math.sin(a),t:8.0+orden*2.4+fila*.12+rnd()*.08,fila,santo:fila===3&&i%1===0,ph:rnd()*TAU,ts:12.0+orden*2.6+rnd()*.3})}}});
// pasillos rectos hacia la fachada
for(const s of[-1,1])for(let fila=0;fila<2;fila++)for(let i=0;i<10;i++){const x0=s*OA*1.05*Math.cos(55*Math.PI/180),z0=-OB*1.05*Math.sin(55*Math.PI/180);COL.push({x:mix(x0,s*(118+fila*14),i/9),z:mix(z0,-330,i/9),t:7.6+(9-i)*.06,fila,santo:false,ph:rnd()*TAU,ts:99})}
// la línea blanca (frontera) entre los extremos de los brazos
const FRA=[ [OA*1.07*Math.cos(125*Math.PI/180),OB*1.07*Math.sin(125*Math.PI/180)], [OA*1.07*Math.cos(55*Math.PI/180),OB*1.07*Math.sin(55*Math.PI/180)] ];
// la frontera del país entero (muralla), un polígono que se dibuja
const MURO=[FRA[1],[300,60],[430,-200],[380,-470],[160,-600],[-140,-610],[-360,-500],[-430,-220],[-300,60],FRA[0]];
const VIA=Array.from({length:16},(_,i)=>({z:FRA[0][1]+12+i*26,t:20.0+(15-i)*.1})); // los pasos del viajero llegando por la Via della Conciliazione
const FUENTES=[[-118,0],[118,0]];
const CEN=()=>{const p=proy3(0,FRA[0][1],0);return finLuz?p:proy3(0,0,0)};let finLuz=false;
// ---------- cielo ----------
function cielo(t){
 const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0B0F18');g.addColorStop(.55,'#141B28');g.addColorStop(1,'#06080D');c.fillStyle=g;c.fillRect(0,0,W,H);
 const sun=pr(t,11.5,14)*(1-pr(t,K.implota,K.implota+.6));
 if(sun>0){const hz=proy3(0,-520,0)[1];
  const s=c.createLinearGradient(0,0,0,hz+40);s.addColorStop(0,`rgba(20,28,60,${sun})`);s.addColorStop(.55,`rgba(90,60,110,${sun})`);s.addColorStop(.85,`rgba(240,140,90,${sun})`);s.addColorStop(1,`rgba(255,200,130,${sun})`);c.fillStyle=s;c.fillRect(0,0,W,hz+40);
  const sx=CX+120,sg=c.createRadialGradient(sx,hz-40,4,sx,hz-40,420);sg.addColorStop(0,`rgba(255,235,190,${.95*sun})`);sg.addColorStop(.15,`rgba(255,190,120,${.6*sun})`);sg.addColorStop(1,'rgba(255,150,90,0)');c.fillStyle=sg;c.fillRect(0,0,W,H);
  // nubes finas
  for(let i=0;i<6;i++){const y=hz-120-i*70,x=((t*14+i*230)%1500)-200;c.fillStyle=`rgba(255,${180-i*12},${140-i*10},${.10*sun})`;c.beginPath();c.ellipse(x,y,260,10+i*2,0,0,TAU);c.fill()}
  // vencejos/palomas a lo lejos
  for(let i=0;i<7;i++){const bx=((t*60+i*150)%1300)-100,by=hz-260+Math.sin(t*2+i)*30+i*14,w=6+Math.sin(t*12+i*2)*3;c.strokeStyle=`rgba(30,20,40,${.6*sun})`;c.lineWidth=1.6;c.beginPath();c.moveTo(bx-8,by-w*.4);c.quadraticCurveTo(bx-3,by-w,bx,by);c.quadraticCurveTo(bx+3,by-w,bx+8,by-w*.4);c.stroke()}
  // el suelo de la plaza, travertino cálido
  const pf=c.createLinearGradient(0,hz,0,H);pf.addColorStop(0,`rgba(70,60,70,${.85*sun})`);pf.addColorStop(1,`rgba(18,20,30,${.9*sun})`);c.fillStyle=pf;c.fillRect(0,hz,W,H-hz)}
}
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
 const cx=540,cy=1010,rx=380,ry=190,k=Math.min(1,(n+lat*.4)/8)+pr(t,3.3,3.58)*.0;
 for(const sd of[-1,1]){const a0=-Math.PI/2,a1=a0+sd*Math.PI*k;c.strokeStyle=O(.6+.3*lat);c.lineWidth=4;c.beginPath();c.ellipse(cx,cy,rx,ry,0,a0,a1,sd<0);c.stroke();
  for(let i=0;i<=16;i++){const a=a0+sd*Math.PI*i/16;if(i/16>k)break;const x=cx+Math.cos(a)*rx,y=cy+Math.sin(a)*ry;c.strokeStyle=O(.5);c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-26);c.stroke()}}
 c.strokeStyle=OB(.5+.5*lat);c.lineWidth=5;c.beginPath();c.moveTo(cx,cy+10);c.lineTo(cx,cy-180);c.stroke();c.beginPath();c.moveTo(cx-10,cy-180);c.lineTo(cx,cy-205);c.lineTo(cx+10,cy-180);c.stroke();
 brillo(cx,cy-80,100+lat*120,.3+.4*lat);
 estalla(cx,cy);
 c.restore();
}

const bk2=x=>{const c1=1.9,c3=c1+1;return x<=0?0:1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
// ---------- la plaza ----------
function pl(pts){c.beginPath();pts.forEach((p,i)=>{const q=proy3(p[0],p[1],p[2]||0);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])})}
function suelo(t){
 const imp=pr(t,K.implota,K.implota+.5);
 c.save();c.globalCompositeOperation='lighter';
 // onda del estallido
 const ow=pr(t,3.6,4.8);if(ow>0&&ow<1){c.strokeStyle=`rgba(200,225,255,${(1-ow)*.9})`;c.lineWidth=4*(1-ow)+1;pl(Array.from({length:61},(_,i)=>[Math.cos(i/60*TAU)*ow*700,Math.sin(i/60*TAU)*ow*500]));c.stroke()}
 // el suelo de la plaza: óvalo y las 16 líneas de travertino que salen del obelisco
 const sv=pr(t,4.2,6.0)*(1-imp);if(sv>0){c.strokeStyle=`rgba(190,210,240,${.22*sv})`;c.lineWidth=1.4;pl(Array.from({length:91},(_,i)=>[Math.cos(i/90*TAU)*OA*.96,Math.sin(i/90*TAU)*OB*.96]));c.stroke();
  for(let i=0;i<16;i++){const a=i/16*TAU,k=pr(t,4.6+i*.05,5.6+i*.05);if(k<=0)continue;c.beginPath();const p0=proy3(Math.cos(a)*14,Math.sin(a)*14,0),p1=proy3(Math.cos(a)*OA*.96*k,Math.sin(a)*OB*.96*k,0);c.moveTo(...p0);c.lineTo(p1[0],p1[1]);c.stroke()}}
 // la frontera del país: una muralla de luz que rodea el Vaticano (4,4–7,4)
 const mk=pr(t,4.4,6.8)*(1-imp);if(mk>0){c.setLineDash([14,10]);c.lineDashOffset=-t*30;c.strokeStyle=`rgba(170,205,255,${.75*Math.min(1,mk*1.5)*(1-pr(t,7.8,9)*.55)*(1-pr(t,10.6,12))})`;c.lineWidth=2.4;c.shadowColor='#9CC4FF';c.shadowBlur=14;
  const n=MURO.length-1,tot=mk*n;const pts=[];for(let i=0;i<=Math.floor(tot)&&i<=n;i++)pts.push(MURO[i]);if(tot<n){const i=Math.floor(tot),u=tot-i;pts.push([mix(MURO[i][0],MURO[i+1][0],u),mix(MURO[i][1],MURO[i+1][1],u)])}pl(pts);c.stroke();c.setLineDash([]);c.shadowBlur=0}
 // fuentes
 const fu=pr(t,8.4,9)*(1-imp);if(fu>0)for(const[fx,fz]of FUENTES){for(let k=0;k<3;k++){const v=((t*.6+k/3)%1);c.strokeStyle=`rgba(150,210,255,${fu*(1-v)*.8})`;c.lineWidth=1.6;pl(Array.from({length:25},(_,i)=>[fx+Math.cos(i/24*TAU)*v*28,fz+Math.sin(i/24*TAU)*v*28]));c.stroke()}const q=proy3(fx,fz,0);c.globalAlpha=fu;c.drawImage(SP_AGU,q[0]-14,q[1]-14,28,28);c.globalAlpha=1}
 c.restore();
}

// ---------- la Basílica de San Pedro: fachada de Maderno y cúpula de Miguel Ángel ----------
const BZ=-372,DZ=-440;
const BT=[];function bt(pts,t,tipo='l',z=BZ){BT.push({pts,t:t+rnd()*.05,tipo,z})}
function arcoE(cx,w,h0,n=10){const p=[[cx-w,h0]];for(let i=0;i<=n;i++){const a=Math.PI*(1-i/n);p.push([cx+Math.cos(a)*w,h0+Math.sin(a)*w])}p.push([cx+w,h0]);return p}
function perfilCupula(R,h0,h1,top,n=24){const p=[];for(let i=0;i<=n;i++){const u=i/n,a=u*Math.PI/2;const x=R*Math.cos(a)*(1-.12*Math.sin(a*2)),h=h0+(h1-h0)*Math.pow(Math.sin(a),1.25);p.push([x,h])}return p.map(([x,h])=>[x,h]).concat([[top,h1]])}
// fachada
bt([[-120,0],[120,0],[120,92],[-120,92],[-120,0]],10.20,'f');
bt([[-124,76],[124,76]],10.60);bt([[-126,92],[126,92]],10.65);bt([[-124,100],[124,100]],10.70);
[-108,-88,-62,-40,-16,16,40,62,88,108].forEach((x,i)=>{bt([[x-3,4],[x-3,72]],10.70+i*.05);bt([[x+3,4],[x+3,72]],10.75+i*.05);bt([[x-5,72],[x+5,72],[x+5,76],[x-5,76]],11.00+i*.05,'c')});
bt([[-44,92],[0,112],[44,92]],11.20,'c');
for(const x of[-98,-75,-51,51,75,98]){bt(arcoE(x,6,26),8.1);bt([[x-6,46],[x+6,46],[x+6,58],[x-6,58],[x-6,46]],11.35)}
bt(arcoE(0,9,50),8.2,'v');bt(arcoE(-28,6,26),8.25);bt(arcoE(28,6,26),8.25);bt(arcoE(0,8,8),8.3,'v');
// cúpulas pequeñas
for(const s of[-1,1]){const x0=s*132;bt([[x0-18,92],[x0+18,92],[x0+18,110],[x0-18,110],[x0-18,92]],11.80,'f',-400);const pf=perfilCupula(18,110,136,5,12);bt(pf.map(([x,h])=>[x0+x,h]),8.8,'l',-400);bt(pf.map(([x,h])=>[x0-x,h]),8.8,'l',-400);bt([[x0-4,136],[x0-4,146],[x0+4,146],[x0+4,136]],12.20,'c',-400)}
// tambor con columnas pareadas
bt([[-72,112],[72,112],[72,166],[-72,166],[-72,112]],12.10,'f',DZ);
for(let i=-5;i<=5;i++){const x=i*13;bt([[x-1.8,116],[x-1.8,162]],12.20+Math.abs(i)*.03,'l',DZ);bt([[x+1.8,116],[x+1.8,162]],12.22+Math.abs(i)*.03,'l',DZ);if(i<5&&i>-6)bt(arcoE(x+6.5,3.5,134,6),9.1,'v',DZ)}
bt([[-76,166],[76,166]],12.40,'c',DZ);
// la cúpula: perfil, nervios y linterna
const PC=perfilCupula(72,168,252,15,28);bt(PC.map(([x,h])=>[x,h]),9.3,'d',DZ);bt(PC.map(([x,h])=>[-x,h]),9.3,'d',DZ);
for(const k of[.25,.5,.75]){bt(PC.map(([x,h])=>[x*k*1.0,h]).slice(0,-1),9.6+k*.2,'r',DZ);bt(PC.map(([x,h])=>[-x*k,h]).slice(0,-1),9.6+k*.2,'r',DZ)}
bt([[-15,252],[-15,270],[15,270],[15,252]],13.20,'c',DZ);bt(arcoE(0,14,270,10),10.1,'c',DZ);bt([[0,284],[0,294]],13.40,'c',DZ);bt([[-4,290],[4,290]],13.40,'c',DZ);
const ESTAT=Array.from({length:13},(_,i)=>({x:-114+i*19,ph:rnd()*TAU}));
function poliP(pts,z){c.beginPath();pts.forEach(([x,h],i)=>{const q=proy3(x,z,h);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])})}
function basilica(t){
 const imp=pr(t,K.implota,K.implota+.6);if(t<9.9||imp>=1)return;
 const sun=pr(t,11.5,14);
 // relleno de piedra (aparece cuando ya está dibujada), con la luz cálida del atardecer
 const fk=pr(t,12.6,14.2)*(1-imp);
 if(fk>0){c.save();
  const gd=c.createLinearGradient(0,proy3(0,DZ,290)[1],0,proy3(0,DZ,112)[1]);gd.addColorStop(0,`rgba(${mix(70,120,sun)},${mix(80,96,sun)},${mix(110,110,sun)},${.75*fk})`);gd.addColorStop(1,`rgba(${mix(40,90,sun)},${mix(48,70,sun)},${mix(70,72,sun)},${.75*fk})`);
  c.fillStyle=gd;poliP(PC.concat(PC.slice().reverse().map(([x,h])=>[-x,h])),DZ);c.fill();poliP([[-72,112],[72,112],[72,166],[-72,166]],DZ);c.fill();
  for(const s of[-1,1]){poliP(perfilCupula(18,110,136,5,12).map(([x,h])=>[s*132+x,h]).concat(perfilCupula(18,110,136,5,12).reverse().map(([x,h])=>[s*132-x,h])),-400);c.fill()}
  const gf=c.createLinearGradient(0,proy3(0,BZ,112)[1],0,proy3(0,BZ,0)[1]);gf.addColorStop(0,`rgba(${mix(80,190,sun)},${mix(86,150,sun)},${mix(110,110,sun)},${.8*fk})`);gf.addColorStop(1,`rgba(${mix(36,90,sun)},${mix(42,64,sun)},${mix(62,60,sun)},${.85*fk})`);
  c.fillStyle=gf;poliP([[-120,0],[120,0],[120,92],[44,92],[0,112],[-44,92],[-120,92]],BZ);c.fill();c.restore()}
 // trazos de luz
 c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';c.lineCap='round';
 for(const s of BT){const k=pr(t,s.t,s.t+.7);if(k<=0)continue;const n=s.pts.length,m=Math.max(2,Math.ceil(n*eo(k)));
  const col=s.tipo==='v'?'255,214,150':s.tipo==='d'||s.tipo==='c'?'255,240,210':s.tipo==='r'?'230,220,200':'215,225,245';const al=(1-imp)*(s.tipo==='r'?.45:.85);
  poliP(s.pts.slice(0,m),s.z);c.strokeStyle=`rgba(${col},${al*.18})`;c.lineWidth=7;c.stroke();c.strokeStyle=`rgba(${col},${al})`;c.lineWidth=s.tipo==='d'?2.4:1.5;c.stroke();
  if(k<1){const p=s.pts[m-1],q=proy3(p[0],s.z,p[1]);c.drawImage(SP_PAL,q[0]-12,q[1]-12,24,24)}}
 // ventanas encendidas
 const ve=pr(t,13.4,14.4)*(1-imp);if(ve>0){for(const x of[-98,-75,-51,0,51,75,98]){const q=proy3(x,BZ,x===0?56:32);c.globalAlpha=ve*(.6+.4*Math.sin(t*2+x));c.drawImage(SP_ORO,q[0]-12,q[1]-12,24,24)}c.globalAlpha=1}
 // las 13 estatuas del ático: chispas que se encienden con los santos
 const ks=pr(t,13.6,14.6)*(1-imp);if(ks>0)for(const e of ESTAT){const q=proy3(e.x,BZ,104);c.globalAlpha=ks*(.6+.4*Math.sin(t*4+e.ph));c.drawImage(SP_ORO,q[0]-10,q[1]-14,20,20)}
 // la cruz de la linterna brilla
 const cr=pr(t,13.4,14.0)*(1-imp);if(cr>0){const q=proy3(0,DZ,282);c.globalAlpha=cr*(.8+.2*Math.sin(t*3));c.drawImage(SP_PAL,q[0]-22,q[1]-22,44,44)}
 c.restore();
}
function perlas(t){ // las 284 columnas y los 140 santos
 if(t<7.5)return;const imp=eio(pr(t,K.implota,K.blanco-.05));const[cx,cy]=CEN();
 const L=[];
 for(const p of COL){const k=pr(t,p.t,p.t+.35);if(k<=0)continue;let[x,y,z]=proy3(p.x,p.z,0);const top=proy3(p.x,p.z,40*eo(k));const hy=y-top[1];let al=1,s=(4+p.fila*.6)*(1+(1-eo(k))*2.5);
  if(imp>0){const q=cl(imp*1.15-(p.ph/TAU)*.15),f=ei(q);x=mix(x,cx,f);y=mix(y,cy,f);al*=1-pr(q,.8,1)}
  L.push([z,x,y,s,al,k<1,p,hy])}
 L.sort((a,b)=>a[0]-b[0]);
 c.save();c.globalCompositeOperation='lighter';
 for(const[z,x,y,s,al,pop,p,hy]of L){
  const lum=al*(.55+.3*cl((z+1)/2));c.globalAlpha=lum;c.strokeStyle='rgba(225,232,250,.18)';c.lineWidth=7;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-hy);c.stroke();c.strokeStyle='rgba(240,244,255,.9)';c.lineWidth=2.4;c.stroke();c.fillStyle='rgba(240,244,255,.9)';c.fillRect(x-4,y-hy-2,8,3);c.fillRect(x-3.5,y-2,7,3);
  if(pop){c.strokeStyle=`rgba(255,240,210,${al*.6})`;c.lineWidth=1;c.beginPath();c.arc(x,y,s*2,0,TAU);c.stroke()}
  // santos: una chispa encima de la fila exterior
  if(p.santo){const ks=pr(t,p.ts,p.ts+.4)*(1-pr(t,15.6,16.6)*.6);if(ks>0){const tw=.6+.4*Math.sin(t*5+p.ph);c.globalAlpha=al*ks*tw;c.drawImage(SP_ORO,x-10,y-hy-30,20,20);c.globalAlpha=al*ks*.6;c.fillStyle='rgba(255,220,150,.7)';c.fillRect(x-1,y-hy-20,2,12)}}
 }
 c.restore();
}
function arena(t){ // el obelisco (16–19,3), su sombra de reloj de sol, la línea blanca y el viajero
 const imp=pr(t,K.implota,K.implota+.4);
 c.save();c.globalCompositeOperation='lighter';
 const ob=eio(pr(t,15.8,17.0))*(1-imp);if(ob>0){const b0=proy3(0,0,0),b1=proy3(0,0,25.5*ob*4.3);
  // sombra que gira como un reloj de sol sobre la plaza
  const a=-.6+pr(t,16.5,19.3)*1.6;const sp=proy3(Math.cos(a)*150*ob,Math.sin(a)*95*ob,0);c.strokeStyle=`rgba(120,150,200,${.45*ob})`;c.lineWidth=5;c.beginPath();c.moveTo(b0[0],b0[1]);c.lineTo(sp[0],sp[1]);c.stroke();
  for(let i=0;i<12;i++){const aa=i/12*TAU;const q=proy3(Math.cos(aa)*60,Math.sin(aa)*60,0);c.globalAlpha=ob*.6;c.drawImage(SP_AGU,q[0]-5,q[1]-5,10,10)}c.globalAlpha=1;
  const g=c.createLinearGradient(b0[0],b0[1],b1[0],b1[1]);g.addColorStop(0,`rgba(255,225,170,${.95*ob})`);g.addColorStop(1,`rgba(255,250,230,${ob})`);
  c.fillStyle=g;c.beginPath();c.moveTo(b0[0]-9,b0[1]);c.lineTo(b1[0]-4,b1[1]+10);c.lineTo(b1[0],b1[1]);c.lineTo(b1[0]+4,b1[1]+10);c.lineTo(b0[0]+9,b0[1]);c.closePath();c.fill();
  c.drawImage(SP_PAL,b1[0]-22,b1[1]-22,44,44)}
 else{const b0=proy3(0,0,0),k=pr(t,7.6,8.4)*(1-imp);if(k>0){c.globalAlpha=k*.8;c.drawImage(SP_PAL,b0[0]-10,b0[1]-10,20,20);c.globalAlpha=1}}
 // la línea blanca: la frontera que no se ve
 const lk=pr(t,19.9,20.6),fade=1-pr(t,K.implota+.3,K.implota+.8);if(lk>0){const a=proy3(...FRA[0],0),b=proy3(...FRA[1],0);const pulso=.7+.3*Math.sin(t*6);
  c.lineWidth=8;c.strokeStyle=`rgba(255,255,255,${.25*lk*fade})`;c.beginPath();c.moveTo(...a.slice(0,2));c.lineTo(mix(a[0],b[0],eo(lk)),mix(a[1],b[1],eo(lk)));c.stroke();
  c.lineWidth=3;c.strokeStyle=`rgba(255,255,255,${pulso*lk*fade})`;c.stroke()}
 // tú: un punto de luz que llega por la Via della Conciliazione y cruza la línea
 const yo=pr(t,20.0,22.3);if(yo>0&&t<K.blanco){const z=mix(FRA[0][1]+380,FRA[0][1],eio(yo));const q=proy3(0,z,0);
  for(const v of VIA){if(v.z<z||t<v.t)continue;const qq=proy3((v.z%52<26?-6:6),v.z,0);c.globalAlpha=.35*fade;c.drawImage(SP_PAL,qq[0]-6,qq[1]-4,12,8)}
  c.globalAlpha=fade;const s=16+4*Math.sin(t*8);c.drawImage(SP_PAL,q[0]-s,q[1]-s,2*s,2*s);c.strokeStyle=`rgba(255,255,255,${.5*fade})`;c.lineWidth=1.5;c.beginPath();c.arc(q[0],q[1],s*1.6+Math.sin(t*4)*4,0,TAU);c.stroke()}
 finLuz=t>=K.nace-.1;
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
 const cam=eio(pr(t,3.6,22.9));ROT=mix(.16,-.08,cam);
 const baja=eio(pr(t,10.6,13.2));TL=mix(.9,.42,baja);HV=mix(.32,1.0,baja);
 ZM=mix(1.0,.9,eio(pr(t,4,9)))*mix(1,1.04,baja)*mix(1,1.1,eio(pr(t,15.5,17.5)))*mix(1,1/1.1,eio(pr(t,19.4,20.6)))*mix(1,1.12,eio(pr(t,20.6,22.8)));
 OY=mix(-40,250,baja)+mix(0,40,eio(pr(t,15.5,17.5)))*(1-eio(pr(t,19.4,20.6)))-mix(0,60,eio(pr(t,20.6,22.8)));
 if(t<K.emblema){
  emblemaReal(t,0,0);cielo(t);
  const sg=c.createRadialGradient(CX,CY,20,CX,CY,A*2.2);sg.addColorStop(0,`rgba(150,180,230,${.14*pr(t,3.6,6)})`);sg.addColorStop(1,'rgba(150,180,230,0)');c.fillStyle=sg;c.fillRect(0,0,W,H);
  suelo(t);intro(t,tr);basilica(t);perlas(t);arena(t);luz(t);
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
