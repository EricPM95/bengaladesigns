// ============================================================================
//  JUTRIP · Película del emblema oculto · MADRUGADOR (LANZAROTE)
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: madrugador-lanzarote.mp3
//
//  Uso:
//    import { crearPelicula } from './madrugador-lanzarote.js';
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
 {a:4.4,b:7.4,sup:'Muy temprano',txt:'La isla aún duerme.<br>Tú ya estás <i>en pie</i>.'},
 {a:8.0,b:11.4,sup:'El primer azul',txt:'Por el este, el cielo<br>empieza a <i>clarear</i>.'},
 {a:12.0,b:15.4,sup:'Los volcanes',txt:'Sus siluetas salen<br>de la <i>oscuridad</i>.'},
 {a:16.0,b:19.3,sup:'El sol',txt:'Asoma por el mar<br>y lo pinta todo de <i>oro</i>.'},
 {a:19.9,b:22.5,sup:'Antes que nadie',txt:'Este momento<br><i>es solo tuyo</i>.'}];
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
export const EMBLEMA = 'lz_madrugador';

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
// ---------- Madrugador (Lanzarote): de noche a amanecer sobre los volcanes; el cielo clarea, salen las siluetas, el sol asoma por el mar y lo dora todo ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false;
const SOLX=650,HOR=1100;
const SOLF=[SOLX,960];
const CEN=()=>finLuz?SOLF:[CX,960];
function hs(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return mix(mix(hs(xi,yi),hs(xi+1,yi),u),mix(hs(xi,yi+1),hs(xi+1,yi+1),u),v)}
function fbm(x,y){return .55*vn(x,y)+.28*vn(x*2.1,y*2.1)+.17*vn(x*4.3,y*4.3)}
const ESTR=Array.from({length:220},()=>[rnd()*1080,rnd()*1000,rnd()]);
// tres capas de volcanes: lejos, medio (con el pueblo) y cerca
const CAPAS=[{base:1130,conos:[[60,110,170],[260,80,130],[960,120,150]],noche:[16,20,40],dia:[140,120,140]},
 {base:1380,conos:[[160,200,230],[520,150,210],[900,240,260]],noche:[10,12,26],dia:[150,96,70]},
 {base:1920,conos:[[60,420,340],[420,300,300],[820,460,360],[1100,380,300]],noche:[4,5,12],dia:[92,54,40]}];
function alto(cp,x){let h=0;for(const[cx,hh,w]of cp.conos){const d=(x-cx)/w;h=Math.max(h,hh*Math.max(0,1-d*d)**.8*(1-.12*Math.exp(-(((x-cx)/(w*.12))**2))))}return h+12*(fbm(x*.02,cp.base)-.5)}
const CASAS=Array.from({length:11},(_,i)=>{const x=440+i*46+(hs(i,1)-.5)*20;return{x,s:1.1+.5*hs(i,2),off:16.2+hs(i,3)*2.2}});
function brillo(x,y,r,col,a){if(a<=0||r<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col[0]},${col[1]},${col[2]},${a})`);g.addColorStop(1,`rgba(${col[0]},${col[1]},${col[2]},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function cielo(t){c.fillStyle='#03050c';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
function suelo(t){}
const mixc=(a,b,f)=>a.map((v,i)=>mix(v,b[i],f)|0);
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const ap=pr(t,3.6,4.4);
 const L=cl(.35*pr(t,4,9.5)+.3*pr(t,9.5,15.5)+.35*pr(t,15.5,19.5));      // cuánto ha amanecido
 const sol=eo(pr(t,15.6,19.6)),sy=mix(HOR+40,960,sol);
 c.save();c.globalAlpha=ap;
 // el cielo: noche → primer azul → naranja en el horizonte → mañana
 const top=mixc(mixc([4,6,18],[20,40,90],cl(L*2)),[70,130,200],cl(L*2-1));
 const mid=mixc(mixc([8,12,30],[60,70,130],cl(L*2)),[180,200,225],cl(L*2-1));
 const low=mixc(mixc([14,16,36],[230,120,80],cl(L*2)),[255,214,150],cl(L*2-1));
 const g=c.createLinearGradient(0,0,0,HOR);g.addColorStop(0,`rgb(${top})`);g.addColorStop(.6,`rgb(${mid})`);g.addColorStop(1,`rgb(${low})`);c.fillStyle=g;c.fillRect(0,0,1080,HOR+2);
 for(const[x,y,b]of ESTR){const a=(.3+.7*b)*(1-cl(L*2.2))*(.7+.3*Math.sin(t*2+b*30));if(a>0){c.fillStyle=`rgba(240,240,255,${a})`;c.fillRect(x,y,b>.85?3:2,b>.85?3:2)}}
 // el resplandor del este antes de que salga el sol
 c.save();c.globalCompositeOperation='lighter';brillo(SOLX,HOR,mix(200,700,L),[255,150,80],.5*cl(L*1.6)*(1-.4*sol));c.restore();
 // el sol
 if(sol>0){c.save();c.beginPath();c.rect(0,0,1080,HOR);c.clip();c.globalCompositeOperation='lighter';brillo(SOLX,sy,320,[255,210,140],.7*sol);c.fillStyle='#fff3d6';c.beginPath();c.arc(SOLX,sy,42,0,TAU);c.fill();
  // rayos
  c.save();c.translate(SOLX,sy);for(let k=0;k<14;k++){c.rotate(TAU/14);const gr=c.createLinearGradient(0,0,0,-700);gr.addColorStop(0,`rgba(255,230,170,${.18*sol})`);gr.addColorStop(1,'rgba(255,230,170,0)');c.fillStyle=gr;c.beginPath();c.moveTo(-10,0);c.lineTo(-40,-700);c.lineTo(40,-700);c.lineTo(10,0);c.fill()}c.restore();c.restore()}
 // el mar al este
 const gm=c.createLinearGradient(0,HOR,0,1400);gm.addColorStop(0,`rgb(${mixc([10,14,30],[200,150,130],L)})`);gm.addColorStop(1,`rgb(${mixc([4,6,14],[60,90,130],L)})`);c.fillStyle=gm;c.fillRect(0,HOR,1080,320);
 if(L>.3){for(let k=0;k<30;k++){const y=HOR+4+k*k*.25,w=20+k*5;c.fillStyle=`rgba(255,220,160,${.45*cl(L*2-.6)*(1-k/30)*(.6+.4*Math.sin(t*3+k))})`;c.fillRect(SOLX-w/2+Math.sin(t*2+k)*6,y,w,2)}}
 // las capas de volcanes: primero siluetas negras, luego con color y luz en los bordes
 CAPAS.forEach((cp,i)=>{const lit=cl(L*1.3-.15*i);const col=mixc(cp.noche,cp.dia,lit);
  c.beginPath();c.moveTo(-10,cp.base+10);for(let x=-10;x<=1090;x+=6)c.lineTo(x,cp.base-alto(cp,x));c.lineTo(1090,cp.base+10);c.lineTo(1090,1930);c.lineTo(-10,1930);c.closePath();
  const gc=c.createLinearGradient(0,cp.base-500,0,cp.base);gc.addColorStop(0,`rgb(${col})`);gc.addColorStop(1,`rgb(${col.map(v=>v*.6|0)})`);c.fillStyle=gc;c.fill();
  // luz rasante del sol en las laderas que miran hacia él
  if(sol>0){c.save();c.clip();c.globalCompositeOperation='lighter';const gw=c.createRadialGradient(SOLX,sy,50,SOLX,sy,900);gw.addColorStop(0,`rgba(255,170,90,${.35*sol})`);gw.addColorStop(1,'rgba(255,170,90,0)');c.fillStyle=gw;c.fillRect(0,0,1080,1920);c.restore()}
  c.strokeStyle=`rgba(255,200,140,${.5*cl(L*2-.4)})`;c.lineWidth=2;c.beginPath();for(let x=-10;x<=1090;x+=6)c.lineTo(x,cp.base-alto(cp,x));c.stroke();
  // la bruma del valle, que se levanta con el sol
  if(i<2){const br=(1-sol)*cl(L*2);const gb=c.createLinearGradient(0,cp.base-120,0,cp.base+20);const cc=mixc([60,70,110],[255,230,210],L);gb.addColorStop(0,`rgba(${cc},0)`);gb.addColorStop(.6,`rgba(${cc},${.35*br})`);gb.addColorStop(1,`rgba(${cc},0)`);c.fillStyle=gb;c.fillRect(0,cp.base-120,1080,140)}
  // el pueblo en la capa del medio: luces que se apagan
  if(i===1){for(const h of CASAS){const y=cp.base-alto(cp,h.x)+18+10*hs(h.x,5),s=h.s;c.fillStyle=`rgb(${mixc([60,62,80],[250,246,236],cl(L*1.4))})`;c.fillRect(h.x-12*s,y-16*s,24*s,16*s);const on=1-pr(t,h.off,h.off+.3);if(on>0){c.save();c.globalCompositeOperation='lighter';c.fillStyle=`rgba(255,200,110,${on})`;c.fillRect(h.x-3*s,y-11*s,6*s,6*s);brillo(h.x,y-8*s,16*s,[255,180,90],.4*on);c.restore()}}}
 });
 // la hora, abajo
 const min=Math.floor(mix(6*60+12,7*60+41,pr(t,3.6,22.3)));const hh=Math.floor(min/60),mm=min%60;
 c.save();c.textAlign='center';c.font="300 120px 'Geist Mono',monospace";c.fillStyle=`rgba(255,240,220,${.85})`;c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=20;c.fillText(`${hh}:${String(mm).padStart(2,'0')}`,540,1760);c.restore();
 const fin=pr(t,20.6,22.3);if(fin>0){c.save();c.globalCompositeOperation='lighter';brillo(SOLF[0],SOLF[1],60+320*fin,[255,240,200],fin);c.restore()}
 c.restore();
 c.save();const gt=c.createLinearGradient(0,0,0,520);gt.addColorStop(0,`rgba(0,0,0,${.4*ap})`);gt.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gt;c.fillRect(0,0,W,520);c.restore();
 finLuz=t>=K.nace-.2;
}
// ---------- intro propia: las estrellas se apagan una a una, una por latido ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
const CHISPAS=Array.from({length:60},()=>({a:rnd()*TAU,v:200+rnd()*700}));
const E8=[[200,520],[820,430],[400,300],[700,700],[300,820],[880,880],[540,560],[640,1000]];
function intro(t,tr){
 if(t>=4.4)return;
 const f=1-pr(t,3.6,4.4);
 c.save();c.globalCompositeOperation='lighter';
 E8.forEach(([x,y],i)=>{const b=LATS[i],k=1-pr(tr,b,b+.35),lt=Math.exp(-((tr-b)**2)*50);const a=(.5+.5*Math.sin(tr*6+i))*.5*k+lt;
  brillo(x,y,20+50*lt,[220,230,255],a*f);c.fillStyle=`rgba(255,255,255,${Math.min(1,a)*f})`;c.beginPath();c.arc(x,y,3,0,TAU);c.fill()});
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const RR=60+bum*900;const g2=c.createRadialGradient(SOLX,HOR,0,SOLX,HOR,RR);g2.addColorStop(0,`rgba(255,248,220,${bum})`);g2.addColorStop(.3,`rgba(255,180,100,${.6*bum})`);g2.addColorStop(1,'rgba(200,100,50,0)');c.fillStyle=g2;c.fillRect(SOLX-RR,HOR-RR,2*RR,2*RR);
  for(const s of CHISPAS){const q=pr(t,3.6,4.4);c.globalAlpha=(1-q);c.drawImage(SP_CAL,SOLX+Math.cos(s.a)*s.v*q-6,HOR+Math.sin(s.a)*s.v*q-6,12,12)}}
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
