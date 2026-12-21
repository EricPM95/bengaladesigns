// ============================================================================
//  JUTRIP · Película del emblema oculto · OJO DE LA CERRADURA
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: ojo-cerradura.mp3
//
//  Uso:
//    import { crearPelicula } from './ojo-cerradura.js';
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
 {a:4.4,b:7.4,sup:'Colina del Aventino',txt:'Una plaza tranquila<br>y <i>una puerta cerrada</i>.'},
 {a:8.0,b:11.4,sup:'Piranesi · 1765',txt:'La dibujó un artista<br>que <i>grababa sueños</i>.'},
 {a:12.0,b:15.4,sup:'Acércate…',txt:'Pon el ojo<br><i>en la cerradura</i>.'},
 {a:16.0,b:19.3,sup:'Al fondo',txt:'Un túnel de setos<br>y <i>la cúpula de San Pedro</i>.'},
 {a:19.9,b:22.5,sup:'De un vistazo',txt:'Malta, Italia<br>y <i>el Vaticano</i>.'}];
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
export const EMBLEMA = 'ojo_cerradura';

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
// ---------- el Ojo de la Cerradura: un grabado de Piranesi que cobra vida, y lo que se ve por el agujero ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false,CUP=[540,700];
const CEN=()=>finLuz?CUP:[CX,960];
const TINTA='48,32,18';
// el papel (grano, fibras y bordes tostados)
const PAP=document.createElement('canvas');PAP.width=540;PAP.height=960;{const x=PAP.getContext('2d');x.fillStyle='#EBE0C7';x.fillRect(0,0,540,960);
 for(let i=0;i<9000;i++){const v=rnd();x.fillStyle=v<.5?`rgba(120,90,50,${rnd()*.08})`:`rgba(255,250,235,${rnd()*.12})`;x.fillRect(rnd()*540,rnd()*960,1+rnd()*1.5,1+rnd()*1.5)}
 x.strokeStyle='rgba(120,90,50,.05)';for(let i=0;i<120;i++){const a=rnd()*540,b=rnd()*960;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+rnd()*30-15,b+rnd()*30-15,a+rnd()*40-20,b+rnd()*40-20);x.stroke()}
 const g=x.createRadialGradient(270,480,200,270,480,620);g.addColorStop(0,'rgba(120,80,30,0)');g.addColorStop(1,'rgba(110,70,25,.38)');x.fillStyle=g;x.fillRect(0,0,540,960)}
// trazos a mano: cada línea se subdivide y tiembla un poco
function mano(pts){const o=[];for(let i=0;i<pts.length-1;i++){const[a,b]=pts[i],[c2,d]=pts[i+1],n=Math.max(1,Math.round(Math.hypot(c2-a,d-b)/22));for(let j=0;j<n;j++){const u=j/n;o.push([mix(a,c2,u)+(rnd()-.5)*1.6,mix(b,d,u)+(rnd()-.5)*1.6])}}o.push(pts[pts.length-1]);return o}
const LIN=[],RAY=[];
const ln=(pts,t,o={})=>LIN.push({p:mano(pts),t,d:o.d||.7,w:o.w||2.2,a:o.a||.9});
const rc=(x0,y0,x1,y1,t,o)=>ln([[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]],t,o);
const ra=(poli,ang,gap,t,d,a=.35)=>RAY.push({poli,ang,gap,t,d,a});
const cuad=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
// 1) la plaza: suelo, muro y la puerta del priorato (4,4–7,8)
ln([[0,1520],[1080,1520]],4.4,{d:.9,w:2.6});
for(const y of[1570,1640,1740,1880])ln([[0,y],[1080,y]],4.6+(y-1500)/900,{w:1.3,a:.55});
for(let i=-6;i<=6;i++)ln([[540+i*60,1520],[540+i*210,1940]],4.7+Math.abs(i)*.05,{w:1.2,a:.45});
ln([[0,700],[1080,700]],4.9,{w:2.6});ln([[0,724],[1080,724]],5.0,{w:1.6});ln([[0,1478],[1080,1478]],5.1,{w:1.6});
rc(380,980,700,1520,5.4,{w:2.6});rc(420,1040,660,1520,5.7);ln([[356,980],[540,898],[724,980],[356,980]],5.9,{w:2.4});ln([[540,1040],[540,1520]],6.1);
for(const[x0,y0,x1,y1]of[[436,1060,528,1220],[552,1060,644,1220],[436,1260,528,1500],[552,1260,644,1500]])rc(x0,y0,x1,y1,6.3+y0/5000,{w:1.5,a:.75});
ra(cuad(420,1040,660,1520),Math.PI/2,7,6.4,1.1,.4);
rc(516,1196,564,1292,6.9,{w:1.8});rc(522,1202,558,1286,7.0,{w:1,a:.6});
function ciprés(x,yb,h,w,t){const p=[];for(let i=0;i<=16;i++){const a=Math.PI*i/16;p.push([x-Math.cos(a)*w*Math.pow(Math.sin(a),.4)+(rnd()-.5)*6,yb-Math.sin(a/2)*0-h*Math.pow(i/16,1)*0])}
 const q=[[x-w,yb]];for(let i=1;i<=12;i++){const u=i/12;q.push([x-w*(1-u)*(1+.15*Math.sin(u*9))+(rnd()-.5)*5,yb-h*u])}for(let i=11;i>=0;i--){const u=i/12;q.push([x+w*(1-u)*(1+.15*Math.cos(u*8))+(rnd()-.5)*5,yb-h*u])}
 ln(q,t,{d:1,w:1.8,a:.8});ra(q,1.1,9,t+.3,.9,.3)}
ciprés(70,700,250,40,7.0);ciprés(205,700,200,34,7.15);ciprés(880,700,230,38,7.25);ciprés(1015,700,270,42,7.4);
// 2) Piranesi: estelas, obeliscos, trofeos y guirnaldas, con su sombreado (8–11,5)
[110,280,800,970].forEach((x,i)=>{const t=8.0+i*.45;
 rc(x-40,760,x+40,1478,t,{w:2.2,d:.9});rc(x-30,770,x+30,1468,t+.2,{w:1.2,a:.6});
 ln([[x-46,760],[x+46,760],[x+46,740],[x-46,740],[x-46,760]],t+.3,{w:1.8});
 ln([[x-18,740],[x,550],[x+18,740]],t+.45,{w:2});ra([[x,550],[x+18,740],[x,740]],.2,6,t+.7,.6,.45);
 ln(arcP(x,1000,26,0,TAU,30),t+.6,{w:1.6});ln([[x-22,1060],[x+22,1130]],t+.75,{w:1.6});ln([[x+22,1060],[x-22,1130]],t+.8,{w:1.6});
 ln(arcP(x,1190,22,0,TAU,26).map(([a,b])=>[a,1190+(b-1190)*1.35]),t+.9,{w:1.6});ln([[x,1160],[x,1220]],t+1,{w:1.2});
 for(let k=0;k<3;k++)ln([[x-20,1290+k*50],[x+20,1290+k*50]],t+1.05+k*.05,{w:1.1,a:.6});
 ra(cuad(x+10,770,x+30,1468),Math.PI/2,6,t+1,.8,.45)});
for(const[a,b]of[[150,240],[320,760],[840,930]]){const m=(a+b)/2,n=Math.max(1,Math.round((b-a)/120));for(let k=0;k<n;k++){const x0=a+(b-a)*k/n,x1=a+(b-a)*(k+1)/n;const p=[];for(let i=0;i<=14;i++){const u=i/14;p.push([mix(x0,x1,u),790+Math.sin(u*Math.PI)*42])}ln(p,9.6+x0/2000,{w:1.5,a:.8})}}
ra(cuad(0,724,1080,1478),.78,15,9.8,1.6,.22);
ra(cuad(380,980,700,1040),0,6,10.6,.6,.35);
// la cerradura (forma de la app: círculo arriba y trapecio abajo)
const KH=[540,1236],KS=9,KF=[540,860],KSF=280;
function cerr(x,y,s){const a=Math.atan2(.75,.66);c.moveTo(x+.66*s,y+.75*s);c.arc(x,y,s,a,Math.PI-a,true);c.lineTo(x-1.09*s,y+2.5*s);c.lineTo(x+1.09*s,y+2.5*s);c.closePath()}
// el túnel de setos y la cúpula (lo que se ve por el agujero)
const VP=[540,830],FZ=260;
const P3=(X,Y,z)=>[VP[0]+X*FZ/z,VP[1]+Y*FZ/z];
const ARC=[[-.55,1.5],[-.55,-.15]];for(let i=1;i<16;i++){const a=Math.PI+Math.PI*i/16;ARC.push([.55*Math.cos(a),-.15+.55*Math.sin(a)])}ARC.push([.55,-.15],[.55,1.5]);
const ARCL=[0];for(let i=1;i<ARC.length;i++)ARCL.push(ARCL[i-1]+Math.hypot(ARC[i][0]-ARC[i-1][0],ARC[i][1]-ARC[i-1][1]));
function enArco(a){const L=a*ARCL[ARCL.length-1];let i=1;while(i<ARCL.length-1&&ARCL[i]<L)i++;const u=(L-ARCL[i-1])/(ARCL[i]-ARCL[i-1]);return[mix(ARC[i-1][0],ARC[i][0],u),mix(ARC[i-1][1],ARC[i][1],u)]}
const ZW=Array.from({length:9},(_,i)=>.3+i*.28);
const HOJ=ZW.map(()=>Array.from({length:110},()=>({a:rnd(),f:rnd(),s:.6+rnd()*.8,v:rnd()})));
const TECHOS=Array.from({length:26},(_,i)=>({x:-1+i/12.5+rnd()*.04,h:.04+rnd()*.12,w:.05+rnd()*.06}));
const RAYAS=Array.from({length:140},()=>[rnd()*W,rnd()*H,20+rnd()*120,-.4+rnd()*.3]);
const ETQ=[{t:20.0,txt:'ORDEN DE MALTA',lado:-1},{t:20.55,txt:'ITALIA',lado:-1},{t:21.1,txt:'VATICANO',lado:1}];
function arcP(cx,cy,r,a0,a1,n=30){const p=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}return p}
// --- dibujar el grabado ---
function grabado(t){
 c.lineJoin='round';c.lineCap='round';
 for(const r of RAY){const k=pr(t,r.t,r.t+r.d);if(k<=0)continue;
  c.save();c.beginPath();r.poli.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[x,y]of r.poli){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
  const cx=(x0+x1)/2,cy=(y0+y1)/2,R=Math.hypot(x1-x0,y1-y0)/2+4,dx=Math.cos(r.ang),dy=Math.sin(r.ang),n=Math.ceil(2*R/r.gap),m=Math.floor(n*k);
  c.strokeStyle=`rgba(${TINTA},${r.a})`;c.lineWidth=1.1;c.beginPath();
  for(let i=0;i<m;i++){const o=-R+i*r.gap,px=cx-dy*o,py=cy+dx*o;c.moveTo(px-dx*R,py-dy*R);c.lineTo(px+dx*R,py+dy*R)}c.stroke();c.restore()}
 for(const s of LIN){const k=pr(t,s.t,s.t+s.d);if(k<=0)continue;const m=Math.max(2,Math.ceil(s.p.length*eo(k)));
  c.strokeStyle=`rgba(${TINTA},${s.a})`;c.lineWidth=s.w;c.beginPath();for(let i=0;i<m;i++){const[x,y]=s.p[i];i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}
 // la placa de bronce y el agujero negro de la cerradura
 const pk=pr(t,6.9,7.6);if(pk>0){c.save();c.globalAlpha=pk;const g=c.createLinearGradient(516,1196,564,1292);g.addColorStop(0,'rgba(150,110,55,.55)');g.addColorStop(.5,'rgba(95,65,30,.55)');g.addColorStop(1,'rgba(150,110,55,.55)');c.fillStyle=g;c.fillRect(518,1198,44,92);
  c.beginPath();cerr(KH[0],KH[1],KS);c.fillStyle=`rgba(20,12,6,.95)`;c.fill();c.restore()}
}
// --- lo que se ve al otro lado ---
function vista(t){
 const trav=1.0*eio(pr(t,15.4,22.3)),zE=Math.max(.6,2.5-trav);
 // cielo del atardecer
 let g=c.createLinearGradient(0,VP[1]-420,0,VP[1]+120);g.addColorStop(0,'#3B3F78');g.addColorStop(.45,'#B86D7A');g.addColorStop(.8,'#F2A65A');g.addColorStop(1,'#FFD9A0');c.fillStyle=g;c.fillRect(0,0,W,H);
 const gy=P3(0,1.5,zE)[1],tp=P3(0,-.7,zE)[1],hw=.55*FZ/zE;
 // la ciudad lejana y la cúpula de San Pedro, recortadas contra el sol
 const hor=gy-(gy-tp)*.08,dw=hw*1.7;
 c.save();c.globalCompositeOperation='lighter';const sg=c.createRadialGradient(540,hor-dw*.5,0,540,hor-dw*.5,dw*2.4);sg.addColorStop(0,'rgba(255,230,170,.9)');sg.addColorStop(.3,'rgba(255,180,100,.35)');sg.addColorStop(1,'rgba(255,150,80,0)');c.fillStyle=sg;c.fillRect(0,0,W,H);c.restore();
 c.fillStyle='rgba(120,70,80,.75)';for(const r of TECHOS){const x=540+r.x*hw*1.1;c.fillRect(x,hor-r.h*hw,r.w*hw,r.h*hw+(gy-hor)+2)}
 cupula(540,hor,dw,t);
 // el túnel de setos, de lo lejos a lo cerca
 const zs=[[zE,-1]];for(let i=ZW.length-1;i>=0;i--){const z=ZW[i]-trav;if(z>.26&&z<zE-.05)zs.push([z,i])}zs.push([.26,-1]);
 for(let k=0;k<zs.length-1;k++){const[z1]=zs[k],[z2,i2]=zs[k+1],zm=(z1+z2)/2,fog=Math.exp(-zm*.45),cal=1-fog;
  for(let j=0;j<ARC.length-1;j++){const[X1,Y1]=ARC[j],[X2,Y2]=ARC[j+1],ar=-(Y1+Y2)/2;const b=.55+.25*ar;
   const r=mix(26*b,190,cal*.55),gg=mix(62*b,140,cal*.55),bb=mix(30*b,110,cal*.55);c.fillStyle=`rgb(${r|0},${gg|0},${bb|0})`;
   const a=P3(X1,Y1,z1),bq=P3(X2,Y2,z1),cq=P3(X2,Y2,z2),d=P3(X1,Y1,z2);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(bq[0],bq[1]);c.lineTo(cq[0],cq[1]);c.lineTo(d[0],d[1]);c.closePath();c.fill();c.strokeStyle=c.fillStyle;c.lineWidth=1;c.stroke()}
  // el camino de grava
  const w1=P3(-.55,1.5,z1),w2=P3(.55,1.5,z1),w3=P3(.55,1.5,z2),w4=P3(-.55,1.5,z2);c.fillStyle=`rgb(${mix(96,225,cal*.55)|0},${mix(84,180,cal*.55)|0},${mix(70,140,cal*.55)|0})`;c.beginPath();c.moveTo(w1[0],w1[1]);c.lineTo(w2[0],w2[1]);c.lineTo(w3[0],w3[1]);c.lineTo(w4[0],w4[1]);c.closePath();c.fill();
  // hojas
  const hs=HOJ[i2>=0?i2:0];
  for(const h of hs){const zw=mix(z1,z2,h.f);const[X,Y]=enArco(h.a);const[x,y]=P3(X*.98,Y*.98,zw);const r=h.s*FZ/zw*.045;
   const lu=.5+.5*h.v+(-Y)*.15;c.fillStyle=`rgba(${mix(40*lu,200,cal*.5)|0},${mix(95*lu,150,cal*.5)|0},${mix(40*lu,100,cal*.5)|0},.9)`;c.beginPath();c.ellipse(x,y,r*1.3,r,h.v*3,0,TAU);c.fill()}
  // el borde de cada arco, tocado por el sol
  if(i2>=0){c.beginPath();ARC.forEach(([X,Y],q)=>{const[p,qq]=P3(X*.97,Y*.97,z2);q?c.lineTo(p,qq):c.moveTo(p,qq)});c.strokeStyle=`rgba(255,200,120,${.35*fog})`;c.lineWidth=Math.min(6,2/z2);c.stroke()}}
 // rayos del atardecer por el túnel
 c.save();c.globalCompositeOperation='lighter';const rg=c.createRadialGradient(540,hor-dw*.4,10,540,hor-dw*.4,700);rg.addColorStop(0,'rgba(255,200,130,.25)');rg.addColorStop(1,'rgba(255,170,100,0)');c.fillStyle=rg;c.fillRect(0,0,W,H);c.restore();
}
function cupula(x,base,w,t){ // la cúpula de San Pedro: tambor con columnas, cúpula con nervios, linterna y cruz
 const col='rgba(70,40,60,.95)';c.save();c.fillStyle=col;c.strokeStyle='rgba(255,215,150,.75)';c.lineWidth=Math.max(1,w*.012);
 const dh=w*.26,dy=base-dh;
 c.fillRect(x-w*.62,base-w*.08,w*1.24,w*.1);         // la fachada debajo
 c.fillRect(x-w*.5,dy,w,dh);
 for(let i=0;i<9;i++){const xx=x-w*.44+i*w*.11;c.beginPath();c.moveTo(xx,dy+dh*.12);c.lineTo(xx,base-2);c.globalAlpha=.6;c.stroke();c.globalAlpha=1}
 c.beginPath();c.moveTo(x-w*.47,dy);c.bezierCurveTo(x-w*.47,dy-w*.5,x-w*.12,dy-w*.66,x,dy-w*.68);c.bezierCurveTo(x+w*.12,dy-w*.66,x+w*.47,dy-w*.5,x+w*.47,dy);c.closePath();c.fill();c.stroke();
 c.globalAlpha=.55;for(const f of[-.3,-.15,0,.15,.3]){c.beginPath();c.moveTo(x+f*w*1.4,dy);c.quadraticCurveTo(x+f*w*1.15,dy-w*.5,x+f*w*.15,dy-w*.66);c.stroke()}c.globalAlpha=1;
 c.fillRect(x-w*.05,dy-w*.82,w*.1,w*.15);c.strokeRect(x-w*.05,dy-w*.82,w*.1,w*.15);
 c.beginPath();c.moveTo(x-w*.06,dy-w*.82);c.lineTo(x,dy-w*.9);c.lineTo(x+w*.06,dy-w*.82);c.fill();
 c.beginPath();c.moveTo(x,dy-w*.9);c.lineTo(x,dy-w*.99);c.moveTo(x-w*.025,dy-w*.955);c.lineTo(x+w*.025,dy-w*.955);c.stroke();
 c.restore();CUP=[x,dy-w*.35];
}
function cielo(t){c.fillStyle='#0A0705';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
function suelo(t){}
function perlas(t){
 if(t>=3.55){
  const zk=eio(pr(t,12.0,15.6)),Z=Math.exp(Math.log(KSF/KS)*zk),A=[mix(KH[0],KF[0],zk),mix(KH[1],KF[1],zk)];
  c.save();c.globalAlpha=pr(t,3.6,4.4);c.drawImage(PAP,0,0,W,H);
  c.translate(A[0],A[1]);c.scale(Z,Z);c.translate(-KH[0],-KH[1]);c.globalAlpha=pr(t,3.6,4.4)*(1-pr(Z,4,11));grabado(t);c.restore();
  // de cerca: la placa de bronce gastado que rodea el agujero
  const br=pr(Z,3.5,11);if(br>0){c.save();c.globalAlpha=br;const g=c.createRadialGradient(A[0]-160,A[1]-220,40,A[0],A[1]+200,1300);g.addColorStop(0,'#B98E4E');g.addColorStop(.35,'#7A5528');g.addColorStop(.75,'#4A3116');g.addColorStop(1,'#23160A');c.fillStyle=g;c.fillRect(0,0,W,H);
   c.strokeStyle='rgba(255,225,170,.10)';c.lineWidth=1.2;for(const[a,b,l,q]of RAYAS){c.beginPath();c.moveTo(a,b);c.lineTo(a+Math.cos(q)*l,b+Math.sin(q)*l);c.stroke()}
   c.translate(A[0],A[1]);const ss=KS*Z;for(const[k,al,cl2]of[[1.22,.5,'20,12,5'],[1.3,.35,'255,220,160'],[1.42,.4,'20,12,5']]){c.beginPath();cerr(0,0,ss*k);c.save();c.translate(0,-ss*(k-1)*.9);c.restore();c.strokeStyle=`rgba(${cl2},${al})`;c.lineWidth=Math.max(1,ss*.02);c.stroke()}
   c.restore()}
  // el agujero: al acercarnos se ve lo que hay al otro lado
  const s=KS*Z,va=pr(Z,2.5,9);
  if(va>0){c.save();c.beginPath();cerr(A[0],A[1],s);c.clip();
   c.translate(A[0],A[1]);c.scale(s/KSF,s/KSF);c.translate(-KF[0],-KF[1]);c.globalAlpha=va;vista(t);c.restore();
   // el borde del agujero, en bronce
   c.save();c.beginPath();cerr(A[0],A[1],s);c.strokeStyle=`rgba(60,38,16,${va})`;c.lineWidth=Math.max(2,s*.05);c.stroke();c.strokeStyle=`rgba(230,190,120,${.5*va})`;c.lineWidth=Math.max(1,s*.012);c.stroke();c.restore()}
  // con el ojo pegado, los bordes se oscurecen
  const os=pr(t,15.2,16.4);if(os>0){const g=c.createRadialGradient(KF[0],KF[1]+260,KSF*1.3,KF[0],KF[1]+260,1150);g.addColorStop(0,'rgba(10,6,3,0)');g.addColorStop(1,`rgba(10,6,3,${.75*os})`);c.fillStyle=g;c.fillRect(0,0,W,H)}
  // las tres soberanías de un vistazo
  for(const e of ETQ){const k=eo(pr(t,e.t,e.t+.5))*(1-pr(t,K.nace,K.nace+.6));if(k<=0)continue;
   let px,py;if(e.txt==='VATICANO'){px=CUP[0];py=CUP[1]}else if(e.txt==='ITALIA'){px=505;py=P3(0,1.5,Math.max(.6,2.5-eio(pr(t,15.4,22.3))))[1]-30}else{px=560;py=1470}
   const lx=e.lado>0?850:330;c.save();c.globalAlpha=k;c.strokeStyle='rgba(243,216,143,.9)';c.lineWidth=2;c.beginPath();c.moveTo(px,py);c.lineTo(mix(px,lx,k),py);c.stroke();
   c.fillStyle='#F3D88F';c.beginPath();c.arc(px,py,6,0,TAU);c.fill();c.font="600 25px 'Geist Mono',monospace";c.textAlign=e.lado>0?'left':'right';c.shadowColor='#000';c.shadowBlur=12;c.fillText(e.txt,lx+(e.lado>0?14:-14),py+10);c.restore()}
  // la cúpula se enciende
  const cg=pr(t,20.8,22.3);if(cg>0){c.save();c.globalCompositeOperation='lighter';const[x,y]=CUP,r=60+cg*220;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,240,200,${cg})`);g.addColorStop(.4,`rgba(255,200,120,${.5*cg})`);g.addColorStop(1,'rgba(255,160,80,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
 }
 finLuz=t>=K.nace-.2;
}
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
 const cx=540,cy=900,s=40+Math.min(8,n)*5+lat*6;
 const kp=()=>{const a=Math.atan2(.75,.66);c.beginPath();c.moveTo(cx+.66*s,cy+.75*s);c.arc(cx,cy,s,a,Math.PI-a,true);c.lineTo(cx-1.09*s,cy+2.5*s);c.lineTo(cx+1.09*s,cy+2.5*s);c.closePath()};
 for(let i=0;i<12;i++){const a=i/12*TAU,L=(200+Math.min(8,n)*60)*(.6+.4*lat);c.strokeStyle=O(.12+.15*lat);c.lineWidth=10;c.beginPath();c.moveTo(cx,cy+s);c.lineTo(cx+Math.cos(a)*L,cy+s+Math.sin(a)*L);c.stroke()}
 kp();c.fillStyle=OB(.75+.25*lat);c.fill();brillo(cx,cy+s,s*3+lat*90,.4+.4*lat);
 estalla(cx,cy+s);
 c.restore();
}

const bk2=x=>{const c1=1.9,c3=c1+1;return x<=0?0:1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
// ---------- el final: nace una luz en el centro y aparece el emblema ----------
function luz(t){
 const k=pr(t,K.nace,K.blanco);if(k<=0||t>=K.emblema+.6)return;
 const [cx,cy]=CEN();const e=ei(k);
 c.save();c.globalCompositeOperation='lighter';
 const R=40+e*1500+Math.sin(t*40)*6*k;
 const g=c.createRadialGradient(cx,cy,0,cx,cy,R);g.addColorStop(0,`rgba(255,250,230,${.5+.5*k})`);g.addColorStop(.15,`rgba(255,215,140,${.25+.6*e})`);g.addColorStop(1,'rgba(255,160,60,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
 // columna de luz que sube desde la cúpula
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
