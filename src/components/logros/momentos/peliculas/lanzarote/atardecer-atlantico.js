// ============================================================================
//  JUTRIP · Película del emblema oculto · ATARDECER ATLÁNTICO
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: atardecer-atlantico.mp3
//
//  Uso:
//    import { crearPelicula } from './atardecer-atlantico.js';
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
 {a:4.4,b:7.4,sup:'Costa oeste',txt:'Aquí la isla mira<br>al <i>Atlántico</i> abierto.'},
 {a:8.0,b:11.4,sup:'Las olas',txt:'Revientan contra la lava<br>y suben como <i>espuma</i>.'},
 {a:12.0,b:15.4,sup:'El sol baja',txt:'El cielo se vuelve<br><i>naranja y rosa</i>.'},
 {a:16.0,b:19.3,sup:'Un instante',txt:'El sol toca el mar…<br>y se <i>hunde</i> despacio.'},
 {a:19.9,b:22.5,sup:'Con suerte',txt:'un <i>destello verde</i>…<br>y las primeras estrellas.'}];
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
export const EMBLEMA = 'atardecer_atlantico';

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
// ---------- Atardecer atlántico: la costa oeste de lava frente al mar abierto; las olas revientan, el cielo se enciende, el sol se hunde, destello verde y estrellas ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false;
const HOR=1060,SX=560;
const PUNTO=[SX,HOR];
const CEN=()=>finLuz?PUNTO:[CX,960];
function hs(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return mix(mix(hs(xi,yi),hs(xi+1,yi),u),mix(hs(xi,yi+1),hs(xi+1,yi+1),u),v)}
function fbm(x,y){return .55*vn(x,y)+.28*vn(x*2.1,y*2.1)+.17*vn(x*4.3,y*4.3)}
const mixc=(a,b,f)=>a.map((v,i)=>mix(v,b[i],f)|0);
// las rocas de lava delante (como en Los Hervideros)
const ROCA=x=>1500-120*fbm(x*.006,1)-90*Math.exp(-(((x-140)/160)**2))-140*Math.exp(-(((x-930)/180)**2))-30*(fbm(x*.05,2)-.5);
const ROCAC=document.createElement('canvas');ROCAC.width=1080;ROCAC.height=1920;
(function(){const g=ROCAC.getContext('2d'),im=g.createImageData(1080,1920),d=im.data;for(let x=0;x<1080;x++){const top=ROCA(x);for(let y=Math.floor(top);y<1920;y++){const i=(y*1080+x)*4,rid=Math.pow(1-Math.abs(2*fbm(x*.03,y*.03)-1),3),m=.4+.9*rid+.4*fbm(x*.15,y*.15),hole=hs(Math.floor(x/6),Math.floor(y/6))>.97?.4:1;d[i]=24*m*hole;d[i+1]=20*m*hole;d[i+2]=20*m*hole;d[i+3]=255}}g.putImageData(im,0,0)})();
const NUBES=[[220,620,300,40],[800,540,260,34],[460,790,380,30],[920,880,220,24],[120,900,200,22]];
const ESTR=Array.from({length:180},()=>[rnd()*1080,rnd()*950,rnd()]);
const ROCIO=Array.from({length:120},()=>({a:-Math.PI/2+(rnd()-.5)*1.1,v:.5+rnd()*.7,o:rnd(),r:.5+rnd()}));
const GOLPES=[[300,8.0],[800,8.9],[180,9.8],[930,10.6],[520,11.3],[300,13.2],[800,15.0],[540,17.0]];
function brillo(x,y,r,col,a){if(a<=0||r<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col[0]},${col[1]},${col[2]},${a})`);g.addColorStop(1,`rgba(${col[0]},${col[1]},${col[2]},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function cielo(t){c.fillStyle='#04050a';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
function suelo(t){}
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const ap=pr(t,3.6,4.4);
 const baja=eio(pr(t,3.8,19.6)),sy=mix(560,HOR+50,baja);        // el sol baja
 const col=pr(t,11.6,17.0),noche=eio(pr(t,19.4,22.0));
 c.save();c.globalAlpha=ap;
 // el cielo: dorado → naranja y rosa → azul de noche
 const top=mixc(mixc([70,110,170],[90,50,110],col),[10,14,40],noche);
 const mid=mixc(mixc([240,200,140],[240,120,110],col),[40,40,90],noche);
 const low=mixc(mixc([255,220,150],[255,140,60],col),[120,70,90],noche);
 const g=c.createLinearGradient(0,0,0,HOR);g.addColorStop(0,`rgb(${top})`);g.addColorStop(.65,`rgb(${mid})`);g.addColorStop(1,`rgb(${low})`);c.fillStyle=g;c.fillRect(0,0,1080,HOR+2);
 // estrellas al final, y el lucero primero
 if(noche>0){for(const[x,y,b]of ESTR){const a=noche*(.3+.7*b)*cl((t-20-b*1.5)*2);if(a>0){c.fillStyle=`rgba(240,240,255,${a})`;c.fillRect(x,y,b>.85?3:2,b>.85?3:2)}}brillo(760,520,30,[255,250,230],noche);c.fillStyle=`rgba(255,255,240,${noche})`;c.beginPath();c.arc(760,520,4,0,TAU);c.fill()}
 // nubes finas, iluminadas por debajo
 for(const[x,y,w,h]of NUBES){const cc=mixc(mixc([255,240,220],[255,150,120],col),[90,60,90],noche);const gN=c.createLinearGradient(0,y-h,0,y+h);gN.addColorStop(0,`rgba(${cc},0)`);gN.addColorStop(.6,`rgba(${cc},.75)`);gN.addColorStop(1,`rgba(${cc},0)`);c.fillStyle=gN;for(let k=0;k<5;k++){const px=x+(k-2)*w*.35+Math.sin(t*.1+x)*20,py=y+(k%2)*h*.3;c.beginPath();c.ellipse(px,py,w*.45,h*(1-.15*Math.abs(k-2)),0,0,TAU);c.fill()}}
 // el sol: se aplana al tocar el mar y se esconde
 c.save();c.beginPath();c.rect(0,0,1080,HOR);c.clip();c.globalCompositeOperation='lighter';
 const sc=mixc([255,240,200],[255,120,50],col);brillo(SX,sy,380,sc,.55*(1-noche));brillo(SX,sy,120,[255,220,160],.6*(1-noche));c.globalCompositeOperation='source-over';
 const flat=1-.25*pr(sy,HOR-100,HOR);c.fillStyle=`rgb(${mixc([255,248,220],[255,150,70],col)})`;c.beginPath();c.ellipse(SX,sy,48,48*flat,0,0,TAU);c.fill();c.restore();
 // el destello verde: un instante, justo cuando desaparece
 const gv=Math.exp(-((t-19.75)**2)*90);if(gv>.02){c.save();c.globalCompositeOperation='lighter';brillo(SX,HOR-4,90,[80,255,140],.9*gv);c.fillStyle=`rgba(140,255,170,${gv})`;c.beginPath();c.ellipse(SX,HOR-3,22,4,0,0,TAU);c.fill();c.restore()}
 // el mar abierto, con el camino de luz del sol
 const gm=c.createLinearGradient(0,HOR,0,1600);gm.addColorStop(0,`rgb(${mixc(mixc([150,140,150],[190,100,90],col),[30,30,60],noche)})`);gm.addColorStop(1,`rgb(${mixc([20,40,70],[8,10,24],noche)})`);c.fillStyle=gm;c.fillRect(0,HOR,1080,600);
 for(let k=0;k<50;k++){const y=HOR+3+k*k*.18,w=(20+k*6)*(1-noche*.8);c.fillStyle=`rgba(${sc},${.5*(1-k/50)*(1-noche)*(.5+.5*Math.sin(t*3+k*1.7))})`;c.fillRect(SX-w/2+Math.sin(t*2+k)*10,y,w,2)}
 c.strokeStyle=`rgba(255,255,255,${.18*(1-noche*.6)})`;c.lineWidth=2;for(let k=0;k<60;k++){const y=HOR+10+Math.pow(hs(k,1),1.5)*440,f=(y-HOR)/440,x=((hs(k,2)*1300+t*(8+30*f))%1300)-110;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+12+30*f,y-2,x+24+60*f,y);c.stroke()}
 // olas que llegan a las rocas
 c.save();c.strokeStyle=`rgba(255,250,240,${.6*(1-noche*.5)})`;c.lineWidth=4;for(let k=0;k<4;k++){const q=((t*.18+k/4)%1);c.globalAlpha=ap*Math.sin(q*Math.PI);c.beginPath();for(let x=0;x<=1080;x+=10){const y=mix(HOR+60,ROCA(x)-6,q*q);x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}c.restore();
 // las rocas de lava negra, con el borde encendido por el sol
 c.drawImage(ROCAC,0,0);c.strokeStyle=`rgba(${sc},${.6*(1-noche)})`;c.lineWidth=3;c.beginPath();for(let x=0;x<=1080;x+=6)c.lineTo(x,ROCA(x));c.stroke();
 // las olas revientan contra la lava y sube la espuma
 for(const[x0,t0]of GOLPES){const q=pr(t,t0,t0+1.6);if(q<=0||q>=1)continue;const y0=ROCA(x0);const big=t0<12?1:.7;
  for(const p of ROCIO){const qq=cl(q*1.3-p.o*.3);if(qq<=0||qq>=1)continue;const L=820*big*p.v*Math.sin(qq*Math.PI*.9);const x=x0+Math.cos(p.a)*L*.6,y=y0+Math.sin(p.a)*L+qq*qq*260;const r=(24+60*qq)*p.r*big;
   const gS=c.createRadialGradient(x,y,0,x,y,r);gS.addColorStop(0,`rgba(${mixc([255,252,248],[255,220,200],col)},${.8*(1-qq*.8)})`);gS.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gS;c.fillRect(x-r,y-r,2*r,2*r)}}
 const fin=pr(t,20.6,22.3);if(fin>0){c.save();c.globalCompositeOperation='lighter';brillo(PUNTO[0],PUNTO[1],60+320*fin,[255,200,160],fin);c.restore()}
 c.restore();
 c.save();const gt=c.createLinearGradient(0,0,0,520);gt.addColorStop(0,`rgba(0,0,0,${.4*ap})`);gt.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gt;c.fillRect(0,0,W,520);c.restore();
 finLuz=t>=K.nace-.2;
}
// ---------- intro propia: el reflejo del sol se dibuja en el mar oscuro, una raya de oro por latido ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
const CHISPAS=Array.from({length:60},()=>({a:rnd()*TAU,v:200+rnd()*700}));
function intro(t,tr){
 if(t>=4.4)return;
 const f=1-pr(t,3.6,4.4);
 c.save();c.globalCompositeOperation='lighter';
 c.strokeStyle=`rgba(255,180,120,${.25*f})`;c.lineWidth=2;c.beginPath();c.moveTo(80,HOR);c.lineTo(1000,HOR);c.stroke();
 LATS.forEach((b,i)=>{const k=pr(tr,b-.03,b+.25);if(k<=0)return;const y=HOR+380-i*48,w=mix(60,420,1-i/7)*eo(k),lt=Math.exp(-((tr-b)**2)*40);
  c.fillStyle=`rgba(255,${180+50*lt|0},${110+70*lt|0},${(.35+.6*lt)*f})`;c.fillRect(SX-w/2,y,w,5);brillo(SX,y,60+60*lt,[255,170,90],.3*lt*f)});
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const RR=60+bum*900;const g2=c.createRadialGradient(SX,HOR,0,SX,HOR,RR);g2.addColorStop(0,`rgba(255,240,210,${bum})`);g2.addColorStop(.3,`rgba(255,150,80,${.6*bum})`);g2.addColorStop(1,'rgba(200,80,40,0)');c.fillStyle=g2;c.fillRect(SX-RR,HOR-RR,2*RR,2*RR);
  for(const s of CHISPAS){const q=pr(t,3.6,4.4);c.globalAlpha=(1-q);c.drawImage(SP_CAL,SX+Math.cos(s.a)*s.v*q-6,HOR+Math.sin(s.a)*s.v*q-6,12,12)}}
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
