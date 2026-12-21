// ============================================================================
//  JUTRIP · Película del emblema oculto · BOCA DE LA VERDAD
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: boca-de-la-verdad.mp3
//
//  Uso:
//    import { crearPelicula } from './boca-de-la-verdad.js';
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
 {a:4.4,b:7.4,sup:'Roma · hace 2.000 años',txt:'Seguramente era<br>una <i>tapa de alcantarilla</i>.'},
 {a:8.0,b:11.4,sup:'Mármol · siglo I',txt:'El rostro de <i>Océano</i>,<br>dios de las aguas.'},
 {a:12.0,b:15.4,sup:'Edad Media',txt:'Dicen que <i>muerde</i><br>a quien miente.'},
 {a:16.0,b:19.3,sup:'La prueba',txt:'Mete la mano…<br><i>y di la verdad</i>.'},
 {a:19.9,b:22.5,sup:'Silencio…',txt:'Si eres sincero,<br><i>te deja ir</i>.'}];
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
export const EMBLEMA = 'boca_de_la_verdad';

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
// ---------- la Boca de la Verdad: un disco de mármol en relieve, iluminado de verdad ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false,BOCA=[540,1200];
const CEN=()=>finLuz?BOCA:[CX,960];
const sm=x=>x*x*(3-2*x);
// --- el relieve (mapa de alturas) del rostro de Océano ---
const NM=720,HM=new Float32Array(NM*NM),NX=new Float32Array(NM*NM),NY=new Float32Array(NM*NM),NZ=new Float32Array(NM*NM),AL=new Float32Array(NM*NM*3),MK=new Uint8Array(NM*NM),UU=new Float32Array(NM*NM),VV=new Float32Array(NM*NM);
function hsh(x,y){let h=(Math.imul(x,374761393)+Math.imul(y,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h&0xffff)/65535}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=sm(x-xi),yf=sm(y-yi);return mix(mix(hsh(xi,yi),hsh(xi+1,yi),xf),mix(hsh(xi,yi+1),hsh(xi+1,yi+1),xf),yf)}
const fbm=(x,y)=>vn(x,y)*.5+vn(x*2.1+5,y*2.1)*.25+vn(x*4.3,y*4.3+9)*.125+vn(x*8.7+3,y*8.7)*.0625;
const G=(u,v,x,y,sx,sy)=>Math.exp(-(((u-x)/sx)**2+((v-y)/sy)**2));
const AGU=(u,v,x,y,rx,ry,e=.22)=>{const d=Math.hypot((u-x)/rx,(v-y)/ry);return d<1?1:Math.max(0,1-(d-1)/e)};
const OJOS=[[-.23,-.06],[.23,-.06]],BOC=[0,.39,.17,.1];
function altura(u,v){
 const r=Math.hypot(u,v),ang=Math.atan2(v,u);
 let h=.16*sm(pr(r,.86,.9))*(1-sm(pr(r,.975,1)))+.02*sm(pr(r,.9,.93));             // el borde del disco
 const cara=Math.exp(-((u/.44)**2+((v-.06)/.56)**2)*2.2);
 h+=.15*cara;
 h+=.1*G(u,v,-.22,-.23,.17,.055)+.1*G(u,v,.22,-.23,.17,.055);                        // cejas
 h-=.03*G(u,v,0,-.2,.05,.05);
 h+=.13*Math.exp(-((u/(.05+.05*pr(v,-.2,.18)))**2))*sm(pr(v,-.24,-.12))*(1-sm(pr(v,.14,.22)));  // la nariz
 h+=.06*G(u,v,0,.16,.1,.045);
 h+=.08*G(u,v,-.32,.1,.13,.12)+.08*G(u,v,.32,.1,.13,.12);                          // mejillas
 for(const s of[-1,1])for(let k=0;k<7;k++){const a=k/6;h+=.045*G(u,v,s*mix(.04,.36,a),mix(.25,.4,a*a),.06,.03)}     // bigote
 for(let k=0;k<4;k++)h+=.012*Math.sin(v*90)*G(u,v,0,-.36,.3,.06);                  // arrugas de la frente
 const pel=sm(pr(r,.47,.57))*(1-sm(pr(r,.8,.86)))*(1-cara*.9);                       // melena y barba en mechones
 h+=pel*(.045+.05*(.5+.5*Math.sin(ang*34+r*16+Math.sin(ang*6)*2.4)));
 const bm=sm(pr(v,.47,.55))*(1-sm(pr(r,.8,.86)))*Math.exp(-((u/.46)**2));
 h+=bm*(.05+.04*Math.sin(u*42+Math.sin(v*11)*2.4));
 for(const[x,y]of OJOS)h+=.04*Math.max(0,1-Math.abs(Math.hypot((u-x)/.12,(v-y)/.085)-1)*6);   // párpados
 h+=.04*Math.max(0,1-Math.abs(Math.hypot(u/.2,(v-.39)/.125)-1)*5);                   // labios
 h+=.025*fbm(u*7+20,v*7)+.012*fbm(u*24,v*24);                                         // la piedra gastada
 const gr=Math.min(Math.abs(v-(.62+u*.35+Math.sin(u*9)*.03)),Math.abs(u-(-.6+v*.2+Math.sin(v*11)*.02))+(v<.2?1:0));  // grietas
 h-=.05*Math.exp(-((gr/.008)**2))*sm(pr(r,.2,.5));
 let ag=0;for(const[x,y]of OJOS)ag=Math.max(ag,AGU(u,v,x,y,.1,.065));ag=Math.max(ag,AGU(u,v,BOC[0],BOC[1],BOC[2],BOC[3]));
 for(const s of[-1,1])ag=Math.max(ag,.4*AGU(u,v,s*.05,.19,.025,.018,.5));
 return h*(1-ag)-.55*ag;
}
(function(){
 for(let j=0;j<NM;j++)for(let i=0;i<NM;i++){const u=(i+.5)/NM*2-1,v=(j+.5)/NM*2-1,k=j*NM+i;UU[k]=u;VV[k]=v;const r=Math.hypot(u,v);
  if(r>1.004){MK[k]=0;HM[k]=0;continue}MK[k]=Math.round(255*cl((1.004-r)*NM*.5));HM[k]=altura(u,v)}
 const du=2/NM;
 for(let j=1;j<NM-1;j++)for(let i=1;i<NM-1;i++){const k=j*NM+i;if(!MK[k])continue;
  const gx=(HM[k+1]-HM[k-1])/(2*du),gy=(HM[k+NM]-HM[k-NM])/(2*du),n=1/Math.hypot(gx,gy,1);NX[k]=-gx*n;NY[k]=-gy*n;NZ[k]=n;
  const lap=(HM[k+1]+HM[k-1]+HM[k+NM]+HM[k-NM]-4*HM[k])/(du*du);
  const u=UU[k],v=VV[k],f=fbm(u*3,v*3),vena=Math.abs(Math.sin(u*6+v*2+fbm(u*2+4,v*2)*7));
  let b=(.8+.2*f)*(vena<.06?.82+vena*3:1)*cl(1-lap*.004,.55,1.05)*cl((HM[k]+.55)/.45,.05,1);
  const man=fbm(u*1.5+7,v*1.5)*.25;                       // manchas de los siglos
  AL[k*3]=b*(.9-man*.3);AL[k*3+1]=b*(.87-man*.35);AL[k*3+2]=b*(.8-man*.45)}
})();
const OC=document.createElement('canvas');OC.width=OC.height=NM;const OX=OC.getContext('2d'),ID=OX.createImageData(NM,NM);
// ilumina el mármol con una luz que se mueve (Lx,Ly en radios del disco, Lz altura); col luz, amb luz ambiente
function iluminar(Lx,Ly,Lz,I,col,amb,ambc,esp,boca){
 const d=ID.data;const[cr,cg,cb]=col,[ar,ag,ab]=ambc;
 for(let k=0;k<NM*NM;k++){const m=MK[k];if(!m){d[k*4+3]=0;continue}
  const lx=Lx-UU[k],ly=Ly-VV[k],lz=Lz-HM[k],dd=Math.sqrt(lx*lx+ly*ly+lz*lz),nl=(NX[k]*lx+NY[k]*ly+NZ[k]*lz)/dd;
  let df=nl>0?nl*I/(1+dd*dd*.35):0;
  const hz=lz/dd+1,hn=Math.sqrt((lx/dd)**2+(ly/dd)**2+hz*hz),sp=nl>0?Math.pow(Math.max(0,(NX[k]*lx/dd+NY[k]*ly/dd+NZ[k]*hz)/hn),22)*esp:0;
  let gl=0;if(boca>0){const bx=UU[k]-BOC[0],by=(VV[k]-BOC[1])*1.5;gl=boca*Math.exp(-(bx*bx+by*by)*9)*(HM[k]<-.3?1.6:.7)}
  const a=AL[k*3],b=AL[k*3+1],c3=AL[k*3+2];
  d[k*4]=255*(a*(amb*ar+df*cr)+sp*cr+gl*1.0);d[k*4+1]=255*(b*(amb*ag+df*cg)+sp*cg+gl*.78);d[k*4+2]=255*(c3*(amb*ab+df*cb)+sp*cb+gl*.42);d[k*4+3]=m}
 OX.putImageData(ID,0,0);
}
// --- la calle romana (adoquines de basalto) ---
const ADO=[];{const N=9,P=[];for(let j=0;j<=2*N;j++){P[j]=[];for(let i=0;i<=2*N;i++)P[j][i]=[(i-N)*.42+(rnd()-.5)*.16,(j-N)*.42+(rnd()-.5)*.16]}
 for(let j=0;j<2*N;j++)for(let i=0;i<2*N;i++){const q=[P[j][i],P[j][i+1],P[j+1][i+1],P[j+1][i]],cx=(q[0][0]+q[2][0])/2,cy=(q[0][1]+q[2][1])/2;if(Math.hypot(cx,cy)<1.05)continue;
  ADO.push({q:q.map(([x,y])=>[cx+(x-cx)*.9,cy+(y-cy)*.9]),d:Math.hypot(cx,cy),g:20+rnd()*16})}}
const LLUV=Array.from({length:70},()=>({x:rnd()*W,o:rnd(),v:1.6+rnd(),l:30+rnd()*50}));
const GOTAS=Array.from({length:40},()=>({x:(rnd()-.5)*5,y:(rnd()-.5)*6,o:rnd()}));
const HILOS=Array.from({length:60},()=>({a:rnd()*TAU,r:.25+rnd()*.7,o:rnd(),h:rnd()<.5?2:(rnd()<.5?0:1)}));
const POLVO=Array.from({length:90},()=>({x:rnd()*W,y:400+rnd()*1500,s:rnd()*1.4+.5,v:rnd()*8+4,ph:rnd()*TAU}));
const LADR=[];for(let j=0;j<40;j++){const y=j*48;for(let i=-1;i<10;i++)LADR.push([i*124+(j%2)*62+(rnd()-.5)*8,y,116+(rnd()-.5)*6,42,.7+rnd()*.3])}
// --- la cámara y las luces de cada momento ---
function plano(t){
 const lev=eio(pr(t,7.7,9.0));                       // el disco se levanta: de la calle a la pared
 const zk=eio(pr(t,12.4,15.6))*(1-.35*eio(pr(t,20.4,22.3)));
 const z=mix(1,1.32,zk),R=mix(380,400,lev)*z;
 const sy=mix(.6,1,lev);
 const cx=540,cy=mix(1150,1060,lev)-zk*95;
 return{lev,R,sy,cx,cy,zk}}
function luces(t){
 const fl=.85+.15*Math.sin(t*23)*Math.sin(t*7.3)+.05*Math.sin(t*41);            // la llama tiembla
 if(t<8.6){const k=pr(t,3.8,6.4);return{L:[-.5,-1.1,2.6],I:1.25*k,col:[.62,.72,.95],amb:.06+.05*k,ambc:[.6,.7,1],esp:.6*k,boca:0,llama:null}}
 const bar=eio(pr(t,8.7,11.6));                                                    // el farol barre la cara de izquierda a derecha
 const Lx=mix(-1.7,-.95,bar)+.55*Math.sin(bar*Math.PI),Ly=mix(-.2,-.85,bar),Lz=mix(.55,1.0,bar);
 const rojo=pr(t,12.2,13.6)*(1-pr(t,20.2,21.4));
 const col=[1,mix(.8,.6,rojo),mix(.6,.42,rojo)];
 const bo=pr(t,20.3,22.3);
 return{L:[Lx,Ly,Lz],I:mix(1.5,1.25,rojo)*fl*(1-.5*bo),col,amb:.05+.04*bo,ambc:[1,.8,.6],esp:.25,boca:ei(bo)*1.3,llama:[Lx,Ly]}}
// --- dibujar ---
function cielo(t){c.fillStyle='#050405';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
function suelo(t){ // la calle bajo la lluvia (antes de levantarse)
 if(t<3.55||t>9.2)return;const p=plano(t),a=pr(t,3.6,4.6)*(1-p.lev);if(a<=0)return;
 c.save();c.globalAlpha=a;c.translate(p.cx,p.cy);c.scale(p.R,p.R*p.sy);
 const ap=pr(t,3.8,7.2);
 for(const s of ADO){const k=cl(ap*3.2-s.d*.5);if(k<=0)continue;c.globalAlpha=a*k;c.fillStyle=`rgb(${s.g},${s.g+2},${s.g+6})`;c.beginPath();s.q.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();
  c.strokeStyle=`rgba(150,170,210,${.22*k})`;c.lineWidth=.008;c.beginPath();c.moveTo(s.q[0][0],s.q[0][1]);c.lineTo(s.q[1][0],s.q[1][1]);c.stroke()}
 // charcos que reflejan la luz de la luna
 c.globalCompositeOperation='lighter';
 for(const g of GOTAS){const q=((t*.7+g.o)%1);c.globalAlpha=a*(1-q)*.5*ap;c.strokeStyle='rgb(170,190,230)';c.lineWidth=.006;c.beginPath();c.ellipse(g.x,g.y,.02+q*.16,.02+q*.16,0,0,TAU);c.stroke()}
 c.restore();
}
function disco(t){
 if(t<3.55)return;const p=plano(t),Lt=luces(t);
 if(t>=8.6)pared(t,p,Lt);
 iluminar(Lt.L[0],Lt.L[1],Lt.L[2],Lt.I,Lt.col,Lt.amb,Lt.ambc,Lt.esp,Lt.boca);
 // temblor: cuando la boca «muerde»
 const tb=Math.exp(-((t-18.4)**2)*30)*10+Math.exp(-((t-14.2)**2)*40)*4;const sx=Math.sin(t*90)*tb,sy2=Math.cos(t*77)*tb;
 const ap=pr(t,3.6,5.2);
 c.save();c.globalAlpha=ap;c.drawImage(OC,p.cx-p.R+sx,p.cy-p.R*p.sy+sy2,2*p.R,2*p.R*p.sy);c.restore();
 BOCA=[p.cx+BOC[0]*p.R+sx,p.cy+BOC[1]*p.R*p.sy+sy2];
 const ojo=(i)=>[p.cx+OJOS[i][0]*p.R+sx,p.cy+OJOS[i][1]*p.R*p.sy+sy2];
 c.save();c.globalCompositeOperation='lighter';
 // en la calle: el agua de la lluvia se cuela por los ojos y la boca
 const ag=pr(t,5.4,6.4)*(1-pr(t,7.6,8.4));
 if(ag>0)for(const h of HILOS){const q=((t*.45+h.o)%1),dest=h.h<2?OJOS[h.h]:[BOC[0],BOC[1]],r=h.r*(1-q);const x=p.cx+(dest[0]+Math.cos(h.a)*r)*p.R,y=p.cy+(dest[1]+Math.sin(h.a)*r)*p.R*p.sy;c.globalAlpha=ag*.8*Math.sin(q*Math.PI);c.drawImage(SP_AGU,x-6,y-6,12,12)}
 // los ojos que miran (rojo) al hablar de la mentira
 const roj=pr(t,13,14.4)*(1-pr(t,20,21));
 const fl=.7+.3*Math.sin(t*5);if(roj>0)for(let i=0;i<2;i++){const[x,y]=ojo(i),r=p.R*.11;const g=c.createRadialGradient(x,y,0,x,y,r*2.2);g.addColorStop(0,`rgba(255,90,40,${.55*roj*fl})`);g.addColorStop(.4,`rgba(200,40,20,${.25*roj*fl})`);g.addColorStop(1,'rgba(150,20,10,0)');c.fillStyle=g;c.fillRect(x-r*2.2,y-r*2.2,r*4.4,r*4.4)}
 // y al final la luz nace dentro de la boca
 const bo=pr(t,20.3,22.3);if(bo>0){const[x,y]=BOCA,r=p.R*(.25+.6*ei(bo));const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,240,200,${.8*bo})`);g.addColorStop(.3,`rgba(255,190,100,${.45*bo})`);g.addColorStop(1,'rgba(255,150,60,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  for(let i=0;i<2;i++){const[ex,ey]=ojo(i),r2=p.R*.18*bo;const g2=c.createRadialGradient(ex,ey,0,ex,ey,r2);g2.addColorStop(0,`rgba(255,230,170,${.6*bo})`);g2.addColorStop(1,'rgba(255,200,120,0)');c.fillStyle=g2;c.fillRect(ex-r2,ey-r2,2*r2,2*r2)}}
 c.restore();
 // la medida (1,75 m)
 const mk=pr(t,10.2,11.2)*(1-pr(t,11.9,12.5));if(mk>0){c.save();c.strokeStyle=`rgba(243,216,143,${.85*mk})`;c.lineWidth=2;const y=p.cy+p.R+44,x0=p.cx-p.R,x1=mix(x0,p.cx+p.R,eo(pr(t,10.2,11)));c.beginPath();c.moveTo(x0,y-14);c.lineTo(x0,y+14);c.moveTo(x0,y);c.lineTo(x1,y);if(x1>p.cx+p.R-2){c.moveTo(x1,y-14);c.lineTo(x1,y+14)}c.stroke();
  c.fillStyle=`rgba(243,216,143,${mk})`;c.font="600 30px 'Geist Mono',monospace";c.textAlign='center';c.fillText('1,75 m · 1.300 kg',p.cx,y+52);c.restore()}
 // la lluvia
 const ll=pr(t,3.7,4.6)*(1-pr(t,7.6,8.6));if(ll>0){c.save();c.strokeStyle='rgba(170,190,230,.35)';c.lineWidth=1.4;c.globalAlpha=ll;for(const d of LLUV){const y=((t*d.v+d.o)%1)*(H+200)-100;c.beginPath();c.moveTo(d.x,y);c.lineTo(d.x-6,y+d.l);c.stroke()}c.restore()}
 // el destello de la llama del farol
 if(Lt.llama&&t<20.6){const[lx,ly]=Lt.llama,x=p.cx+lx*p.R,y=p.cy+ly*p.R,a=pr(t,8.7,9.4)*(1-pr(t,20,20.6));c.save();c.globalCompositeOperation='lighter';const r=90+Math.sin(t*19)*8;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,236,190,${.9*a})`);g.addColorStop(.2,`rgba(255,170,80,${.4*a})`);g.addColorStop(1,'rgba(255,120,40,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
 mano(t,p);
}
function pared(t,p,Lt){ // el pórtico de Santa María in Cosmedin: muro de ladrillo antiguo a la luz del farol
 const a=pr(t,8.4,9.6);const[lx,ly]=Lt.llama||[0,-1];const X=p.cx+lx*p.R,Y=p.cy+ly*p.R;
 c.save();c.globalAlpha=a;c.fillStyle='#0E0A08';c.fillRect(0,0,W,H);
 const g=c.createRadialGradient(X,Y,20,X,Y,1300);g.addColorStop(0,`rgba(${Lt.col[0]*255|0},${Lt.col[1]*200|0},${Lt.col[2]*150|0},.42)`);g.addColorStop(1,'rgba(0,0,0,0)');
 for(const[x,y,w,h,b]of LADR){c.fillStyle=`rgba(${70*b|0},${48*b|0},${36*b|0},.55)`;c.fillRect(x,y,w,h)}
 c.globalCompositeOperation='multiply';c.fillStyle=g;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';
 c.fillStyle=g;c.globalAlpha=a*.6;c.fillRect(0,0,W,H);
 // la sombra del disco en la pared
 c.globalAlpha=a*.6;const sxo=-lx*60,syo=-ly*60;const sg=c.createRadialGradient(p.cx+sxo,p.cy+syo,p.R*.9,p.cx+sxo,p.cy+syo,p.R*1.15);sg.addColorStop(0,'rgba(0,0,0,.9)');sg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=sg;c.fillRect(0,0,W,H);
 c.restore();
 // motas de polvo en el haz del farol
 c.save();c.globalCompositeOperation='lighter';for(const m of POLVO){const y=((m.y-t*m.v)%1500+1500)%1500+300,d=Math.hypot(m.x-X,y-Y);c.globalAlpha=a*cl(1-d/700)*(.35+.25*Math.sin(t*2+m.ph));c.drawImage(SP_CAL,m.x-m.s*3,y-m.s*3,m.s*6,m.s*6)}c.restore();
}
// --- la mano (de verdad): contorno suave de una mano real, dorso hacia arriba, dedos juntos ---
function spline(pts){const n=pts.length;c.moveTo(pts[0][0],pts[0][1]);for(let i=0;i<n;i++){const p0=pts[(i-1+n)%n],p1=pts[i],p2=pts[(i+1)%n],p3=pts[(i+2)%n];
 c.bezierCurveTo(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6,p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6,p2[0],p2[1])}c.closePath()}
const MANO=[[900,-62],[560,-54],[430,-50],[330,-55],[235,-59],[150,-55],[70,-52],[32,-51],[19,-46],[15,-40],[19,-33],[34,-28],[74,-27],[30,-25],[8,-21],[2,-14],[6,-6],[28,-1],[70,0],[34,2],[13,6],[9,12],[13,19],[33,24],[82,25],[52,27],[35,31],[32,37],[37,43],[58,47],[130,53],[225,58],[330,58],[430,55],[560,58],[900,64]];
const PULGAR=[[340,-50],[260,-64],[190,-74],[150,-80],[132,-76],[136,-66],[175,-58],[250,-46]];
const DED2=[[15,-40,12,-27],[2,-14,13,0],[9,12,12.5,25],[32,37,10.5,47]];   // punta x, centro y, medio ancho, borde inferior
function mano(t,p){
 const ent=eo(pr(t,16.3,17.9)),sal=ei(pr(t,19.9,21.1));if(ent<=0||sal>=1)return;
 const tiron=Math.exp(-((t-18.42)**2)*60)*28;
 const[bx,by]=BOCA,s=p.R/400*1.02,ang=-.62;
 const dist=mix(900,-30,ent)+sal*1000+tiron;
 const Lt=luces(t),lc=Lt.col,I=Math.min(1.25,Lt.I)*(1+Lt.boca*.4);
 const piel=(k,a=1)=>{let r=(200*lc[0]*I+26)*k,g=(158*lc[1]*I+22)*k,b=(136*lc[2]*I+20)*k;const y=(r+g+b)/3;r=mix(r,y,.35);g=mix(g,y,.35);b=mix(b,y,.35);return`rgba(${Math.min(255,r)|0},${Math.min(255,g)|0},${Math.min(255,b)|0},${a})`};
 c.save();
 c.beginPath();c.ellipse(bx,by,BOC[2]*p.R,BOC[3]*p.R,0,0,TAU);c.save();c.translate(bx,by);c.rotate(-ang);c.rect(0,-900,3000,1800);c.restore();c.clip('nonzero');
 c.translate(bx,by);c.rotate(-ang);c.scale(s,s);c.translate(dist,0);
 // sombra suave sobre la piedra
 c.save();c.translate(14,20);c.beginPath();spline(MANO);c.fillStyle='rgba(0,0,0,.4)';c.filter='blur(10px)';c.fill();c.restore();
 // pulgar (por debajo)
 c.beginPath();spline(PULGAR);let g=c.createLinearGradient(0,-80,0,-44);g.addColorStop(0,piel(.95));g.addColorStop(1,piel(.6));c.fillStyle=g;c.fill();c.strokeStyle=piel(.4,.6);c.lineWidth=1.5;c.stroke();
 c.fillStyle=piel(1.15,.5);c.beginPath();c.ellipse(148,-74,10,5,-.35,0,TAU);c.fill();
 // la mano
 c.beginPath();spline(MANO);g=c.createLinearGradient(0,-62,0,64);g.addColorStop(0,piel(1.08));g.addColorStop(.35,piel(.98));g.addColorStop(.75,piel(.78));g.addColorStop(1,piel(.5));c.fillStyle=g;c.fill();
 c.save();c.clip();
 c.save();c.beginPath();spline(MANO);c.strokeStyle=piel(.35,.6);c.lineWidth=22;c.filter='blur(7px)';c.stroke();c.restore();
 // luz suave sobre los nudillos y el dorso
 const rg=c.createRadialGradient(210,-20,10,210,-20,170);rg.addColorStop(0,piel(1.2,.35));rg.addColorStop(1,piel(1,0));c.fillStyle=rg;c.fillRect(0,-100,500,200);
 for(const[px,yc,hw,yb]of DED2){
  c.fillStyle=piel(1.25,.28);c.beginPath();c.ellipse(222,yc+1,15,hw*.8,0,0,TAU);c.fill();                         // nudillo
  c.strokeStyle=piel(.55,.55);c.lineWidth=1.3;for(const kx of[px+46,px+100]){c.beginPath();c.moveTo(kx+2,yc-hw*.55);c.quadraticCurveTo(kx-3,yc,kx+2,yc+hw*.55);c.stroke()}   // pliegues
  c.fillStyle=piel(1.25,.55);c.beginPath();c.moveTo(px+6,yc);c.ellipse(px+17,yc,12,hw*.62,0,0,TAU);c.fill();c.strokeStyle=piel(.7,.5);c.lineWidth=1;c.stroke();   // uña
  c.strokeStyle=piel(.42,.7);c.lineWidth=2;c.beginPath();c.moveTo(px+20,yb);c.quadraticCurveTo(px+90,yb+1,180+Math.abs(yb)*.3,yb*1.08);c.stroke()}   // separación entre dedos
 c.strokeStyle=piel(1.2,.16);c.lineWidth=4;for(const y of[-36,-12,13,37]){c.beginPath();c.moveTo(236,y);c.quadraticCurveTo(320,y*.8,410,y*.45);c.stroke()}   // tendones
 // la manga
 c.fillStyle='#161A26';c.beginPath();c.moveTo(560,-90);c.quadraticCurveTo(540,0,560,90);c.lineTo(1000,90);c.lineTo(1000,-90);c.fill();
 c.strokeStyle='rgba(120,130,160,.35)';c.lineWidth=3;c.beginPath();c.moveTo(560,-90);c.quadraticCurveTo(540,0,560,90);c.stroke();
 c.restore();
 c.restore();
 c.save();c.beginPath();c.ellipse(bx,by,BOC[2]*p.R,BOC[3]*p.R,0,0,TAU);c.clip();const g2=c.createRadialGradient(bx-20,by-10,0,bx,by,BOC[2]*p.R);g2.addColorStop(0,'rgba(0,0,0,.92)');g2.addColorStop(.7,'rgba(0,0,0,.55)');g2.addColorStop(1,'rgba(0,0,0,.25)');c.fillStyle=g2;c.fillRect(bx-300,by-300,600,600);c.restore();
}
function perlas(t){disco(t);finLuz=t>=K.nace-.2}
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
 const cx=540,cy=980;
 for(let i=0;i<8;i++){const k=pr(tr,LATS[i]-.02,LATS[i]+.35);if(k<=0)continue;const a0=i*2.4+.3;
  c.strokeStyle=`rgba(255,140,70,${(.45+.5*(i===n-1?lat:.2))*f})`;c.lineWidth=4;c.beginPath();c.moveTo(cx,cy);let x=cx,y=cy;for(let s=1;s<=10*k;s++){const a=a0+Math.sin(s*1.7+i)*.5;x+=Math.cos(a)*38;y+=Math.sin(a)*38;c.lineTo(x,y)}c.stroke();
  c.strokeStyle=`rgba(255,220,170,${.8*f})`;c.lineWidth=1.5;c.stroke()}
 brillo(cx,cy,80+lat*140,.4+.5*lat);
 estalla(cx,cy);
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
 // columna de luz que sube desde la boca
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
