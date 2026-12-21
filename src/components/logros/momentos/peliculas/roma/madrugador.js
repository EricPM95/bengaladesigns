// ============================================================================
//  JUTRIP · Película del emblema oculto · MADRUGADOR
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: madrugador.mp3
//
//  Uso:
//    import { crearPelicula } from './madrugador.js';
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
 {a:4.4,b:7.4,sup:'6:00 · Roma duerme',txt:'Calles vacías<br>y el <i>cielo</i> aún azul.'},
 {a:8.0,b:11.4,sup:'6:30 · Fontana de Trevi',txt:'Llegas…<br><i>y no hay nadie</i>.'},
 {a:12.0,b:15.4,sup:'El primer rayo',txt:'El sol enciende<br>la cúpula de <i>San Pedro</i>.'},
 {a:16.0,b:19.3,sup:'7:00',txt:'Huele a <i>café</i>…<br>Roma se despierta.'},
 {a:19.9,b:22.5,sup:'Madrugador',txt:'Has visto Roma<br><i>antes que nadie</i>.'}];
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
export const EMBLEMA = 'madrugador';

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
// ---------- Madrugador: Roma antes que nadie. De la Fontana vacía al primer rayo sobre la cúpula ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false,CUP=[700,900];
const CEN=()=>finLuz?CUP:[CX,960];
const ESTR=Array.from({length:200},()=>[rnd()*W,rnd()*1100,rnd()*1.6+.4,rnd()*TAU]);
const PAJ=Array.from({length:34},(_,i)=>({o:rnd(),y:rnd()*260,v:.7+rnd()*.5,s:.7+rnd()*.6,ph:rnd()*TAU}));
const VAPOR=Array.from({length:5},(_,i)=>({o:i/5,ph:rnd()*TAU}));
// --- el cielo del amanecer: azul noche → violeta → melocotón → oro ---
function cielo(t){c.fillStyle='#03050C';c.fillRect(0,0,W,H)}
function colAlba(t){const a=pr(t,5,21);const ks=[[8,14,34,20,30,62],[36,40,90,120,90,140],[90,100,170,250,170,140],[120,170,230,255,214,160]];
 const f=a*3,i=Math.min(2,Math.floor(f)),u=f-i,A=ks[i],B=ks[i+1];return[0,1].map(j=>`rgb(${mix(A[j*3],B[j*3],u)|0},${mix(A[j*3+1],B[j*3+1],u)|0},${mix(A[j*3+2],B[j*3+2],u)|0})`)}
function fondo(t){const[a,b]=colAlba(t);const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,a);g.addColorStop(.7,b);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,W,H);
 const e=1-pr(t,8,13);for(const[x,y,r,f]of ESTR){c.fillStyle=`rgba(235,240,255,${e*(.3+.5*Math.abs(Math.sin(t*.9+f)))})`;c.fillRect(x,y,r,r)}}
// la cámara sube como una grúa: de la Fontana (abajo) a los tejados de Roma (arriba)
const camY=t=>1920*eio(pr(t,11.4,13.6));
// --- 1) la Fontana de Trevi vacía, de madrugada ---
const VENT=[];for(const x0 of[60,170,280,730,840,950])for(const y0 of[760,930,1100])VENT.push([x0,y0,rnd()]);
function fontana(t){
 const k=pr(t,3.7,5.0),luz=pr(t,5.6,8),alba=pr(t,8,13);
 // el palacio y el arco de triunfo, en silueta que se ilumina con los faroles
 const g=c.createLinearGradient(0,640,0,1390);g.addColorStop(0,`rgb(${mix(40,170,alba)|0},${mix(38,150,alba)|0},${mix(54,130,alba)|0})`);g.addColorStop(1,`rgb(${mix(140,236,luz*.6+alba*.4)|0},${mix(110,200,luz*.6+alba*.4)|0},${mix(80,150,luz*.6+alba*.4)|0})`);
 c.save();c.globalAlpha*=k;c.fillStyle=g;c.fillRect(20,660,1040,730);
 c.fillStyle='rgba(20,16,24,.35)';c.fillRect(20,660,1040,22);
 c.fillStyle=`rgba(${mix(60,230,alba)|0},${mix(50,210,alba)|0},${mix(50,180,alba)|0},.5)`;for(const x of[352,420,660,728])c.fillRect(x-14,820,28,500);
 c.fillRect(330,770,420,40);c.fillRect(360,690,360,80);
 c.fillStyle='rgba(30,22,20,.75)';c.beginPath();c.moveTo(470,1330);c.lineTo(470,960);c.arc(540,960,70,Math.PI,0);c.lineTo(610,1330);c.fill();
 const gh=c.createRadialGradient(540,1130,10,540,1130,240);gh.addColorStop(0,`rgba(255,220,160,${.35*luz})`);gh.addColorStop(1,'rgba(255,190,120,0)');c.fillStyle=gh;c.fillRect(300,880,480,480);
 for(const[x0,y0,r]of VENT){const o=pr(t,16.0+r*2.5,16.5+r*2.5);c.fillStyle=o>0?`rgba(255,200,120,${.55*o})`:'rgba(20,18,26,.55)';c.fillRect(x0,y0,56,96)}
 // las rocas, el agua y el borde del estanque
 c.fillStyle=`rgba(${mix(90,190,alba)|0},${mix(85,175,alba)|0},${mix(90,160,alba)|0},.95)`;c.beginPath();c.moveTo(20,1390);for(let x=20;x<=1060;x+=40)c.lineTo(x,1330-Math.abs(Math.sin(x*.013))*50-((x*7)%23));c.lineTo(1060,1390);c.fill();
 const wg=c.createLinearGradient(0,1390,0,1600);wg.addColorStop(0,`rgba(${mix(40,90,alba)|0},${mix(120,180,alba)|0},${mix(140,190,alba)|0},1)`);wg.addColorStop(1,'rgba(20,60,80,1)');c.fillStyle=wg;c.fillRect(0,1390,W,210);
 c.strokeStyle='rgba(210,245,255,.35)';c.lineWidth=2;for(let i=0;i<8;i++){const y=1405+i*24;c.beginPath();for(let x=0;x<=W;x+=24)c.lineTo(x,y+Math.sin(x*.02+t*2+i)*4);c.stroke()}
 c.strokeStyle='rgba(230,250,255,.5)';c.setLineDash([16,10]);c.lineDashOffset=-t*120;for(const x of[300,540,780]){c.beginPath();c.moveTo(x,1300);c.quadraticCurveTo(x+10,1350,x+16,1395);c.stroke()}c.setLineDash([]);
 c.fillStyle=`rgb(${mix(120,215,alba)|0},${mix(110,200,alba)|0},${mix(100,180,alba)|0})`;c.fillRect(0,1590,W,40);
 // la plaza vacía y los faroles
 const pg=c.createLinearGradient(0,1630,0,1920);pg.addColorStop(0,`rgb(${mix(40,140,alba)|0},${mix(38,128,alba)|0},${mix(46,118,alba)|0})`);pg.addColorStop(1,'#1A1820');c.fillStyle=pg;c.fillRect(0,1630,W,400);
 c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=1.5;for(let y=1650;y<1920;y+=22){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()}
 for(const x of[110,970]){const on=luz*(1-pr(t,10.6,11.6));c.fillStyle='#14121A';c.fillRect(x-5,1380,10,300);c.fillRect(x-18,1360,36,24);
  if(on>0){c.save();c.globalCompositeOperation='lighter';const g2=c.createRadialGradient(x,1372,0,x,1372,260);g2.addColorStop(0,`rgba(255,200,120,${.7*on})`);g2.addColorStop(1,'rgba(255,160,80,0)');c.fillStyle=g2;c.fillRect(x-260,1112,520,520);c.restore()}}
 c.restore();
 // «nadie»: el contador de gente
 const nk=pr(t,8.4,9.0)*(1-pr(t,10.8,11.4));if(nk>0){c.save();c.globalAlpha*=nk;c.font="600 34px 'Geist Mono',monospace";c.textAlign='center';c.fillStyle='rgba(255,236,200,.95)';c.fillText('0 personas',540,1760);c.font="500 24px 'Geist Mono',monospace";c.fillStyle='rgba(255,236,200,.6)';c.fillText('a mediodía, miles',540,1800);c.restore()}
}
// --- 2) los tejados de Roma desde arriba (encima de la Fontana en el mundo) ---
const TECH=Array.from({length:22},(_,i)=>({x:-40+i*54+rnd()*20,h:120+rnd()*180,w:50+rnd()*40,tipo:rnd()}));
const CERCA=Array.from({length:9},(_,i)=>({x:-30+i*130,h:260+rnd()*120,w:150,v:Array.from({length:6},()=>rnd())}));
const PINOS=[[120,1.0],[330,.8],[940,1.1]];
function tejados(t,oy){ // oy: desplazamiento vertical del mundo (los tejados están 1920 px por encima)
 const alba=pr(t,12,21),ray=pr(t,14.0,16.0),ola=(t-14.2)*700;
 c.save();c.translate(0,oy);
 const hz=1180;
 // colinas lejanas (el Gianicolo)
 c.fillStyle=`rgb(${mix(50,150,alba)|0},${mix(50,120,alba)|0},${mix(90,150,alba)|0})`;c.beginPath();c.moveTo(0,hz);for(let x=0;x<=W;x+=40)c.lineTo(x,hz-50-Math.sin(x*.006)*30);c.lineTo(W,hz+40);c.lineTo(0,hz+40);c.fill();
 // la cúpula de San Pedro y otras cúpulas y campanarios
 const tono=(x,k=1)=>{const lit=ola>0?cl(1-Math.abs(x-700-ola*0)/900)*cl(ola/(Math.abs(x-700)+200)):0;return`rgb(${mix(40,215,alba*.5+lit*.5)*k|0},${mix(38,170,alba*.5+lit*.5)*k|0},${mix(62,140,alba*.5+lit*.5)*k|0})`};
 function cupula(x,base,w,k){c.fillStyle=tono(x,k);c.fillRect(x-w*.5,base-w*.24,w,w*.24);c.beginPath();c.moveTo(x-w*.46,base-w*.24);c.bezierCurveTo(x-w*.46,base-w*.75,x-w*.1,base-w*.9,x,base-w*.92);c.bezierCurveTo(x+w*.1,base-w*.9,x+w*.46,base-w*.75,x+w*.46,base-w*.24);c.fill();c.fillRect(x-w*.05,base-w*1.06,w*.1,w*.15);c.fillRect(x-w*.012,base-w*1.17,w*.024,w*.12)}
 cupula(700,hz+20,300,1);cupula(330,hz+60,150,.92);cupula(520,hz+80,110,.9);
 c.fillStyle=tono(880,.88);c.fillRect(870,hz-120,26,200);c.beginPath();c.moveTo(864,hz-120);c.lineTo(883,hz-170);c.lineTo(902,hz-120);c.fill();
 c.fillStyle=tono(180,.85);c.fillRect(120,hz-40,180,120);
 // el primer rayo: la cúpula se enciende de arriba abajo
 if(ray>0){c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(700,hz-250,0,700,hz-250,320);g.addColorStop(0,`rgba(255,210,140,${.6*ray})`);g.addColorStop(1,'rgba(255,170,90,0)');c.fillStyle=g;c.fillRect(380,hz-570,640,640);
  c.strokeStyle=`rgba(255,226,160,${.9*ray})`;c.lineWidth=5;c.beginPath();c.moveTo(700-138,hz-52);c.bezierCurveTo(700-138,hz-205,700-30,hz-250,700,hz-256);c.stroke();c.restore()}
 CUP=[700,hz-280+oy];
 // tejados lejanos
 for(const r of TECH){c.fillStyle=tono(r.x,.75);c.fillRect(r.x,hz+120-r.h*.4,r.w,r.h);if(r.tipo<.3){c.fillRect(r.x+r.w*.4,hz+120-r.h*.4-40,10,40)}}
 for(const[x,s]of PINOS){c.fillStyle=`rgba(${mix(20,60,alba)|0},${mix(30,70,alba)|0},${mix(30,50,alba)|0},1)`;c.fillRect(x-4*s,hz+40-140*s,8*s,150*s);c.beginPath();c.ellipse(x,hz+40-150*s,80*s,30*s,0,0,TAU);c.fill()}
 // las casas cercanas: tejas, ventanas y persianas que se abren
 for(const r of CERCA){const top=hz+300-r.h*.3;c.fillStyle=`rgb(${mix(70,200,alba)|0},${mix(46,120,alba)|0},${mix(40,80,alba)|0})`;c.fillRect(r.x,top,r.w,900);
  c.fillStyle=`rgb(${mix(60,170,alba)|0},${mix(30,70,alba)|0},${mix(26,50,alba)|0})`;c.beginPath();c.moveTo(r.x-10,top);c.lineTo(r.x+r.w/2,top-50);c.lineTo(r.x+r.w+10,top);c.fill();
  r.v.forEach((v,j)=>{const wx=r.x+20+(j%2)*64,wy=top+40+Math.floor(j/2)*110,ab=pr(t,16.2+v*2.6,16.8+v*2.6);c.fillStyle=ab>0?`rgba(255,205,130,${.45+.4*ab})`:'rgba(30,22,26,.7)';c.fillRect(wx,wy,42,70);
   c.fillStyle='#3F6B52';const ws=21*(1-ab*.85);c.fillRect(wx,wy,ws,70);c.fillRect(wx+42-ws,wy,ws,70)})}
 // la terraza: barandilla y la taza de café humeante
 const tk=pr(t,15.8,16.6);if(tk>0){c.save();c.globalAlpha*=tk;c.fillStyle='#2A2026';c.fillRect(0,1760,W,14);for(let x=20;x<W;x+=60)c.fillRect(x,1774,8,150);
  const cx=760,cy=1740;c.fillStyle='#F3EEE6';c.beginPath();c.ellipse(cx,cy+18,90,16,0,0,TAU);c.fill();c.fillStyle='#FFFFFF';c.beginPath();c.moveTo(cx-46,cy-40);c.lineTo(cx+46,cy-40);c.quadraticCurveTo(cx+44,cy+12,cx,cy+14);c.quadraticCurveTo(cx-44,cy+12,cx-46,cy-40);c.fill();
  c.strokeStyle='#FFFFFF';c.lineWidth=9;c.beginPath();c.arc(cx+52,cy-20,16,-1.2,1.2);c.stroke();c.fillStyle='#4A2A18';c.beginPath();c.ellipse(cx,cy-40,44,8,0,0,TAU);c.fill();c.fillStyle='rgba(200,150,100,.7)';c.beginPath();c.ellipse(cx-8,cy-41,26,4,0,0,TAU);c.fill();
  c.lineCap='round';for(const v of VAPOR){const q=((t*.35+v.o)%1);c.strokeStyle=`rgba(255,255,255,${.35*Math.sin(q*Math.PI)})`;c.lineWidth=5;c.beginPath();for(let k=0;k<=20;k++){const y=cy-50-k*8-q*120;c.lineTo(cx+Math.sin(k*.5+t*2+v.ph)*14*(k/20+.2)+(v.o-.5)*30,y)}c.stroke()}c.restore()}
 c.restore();
 // los pájaros (vencejos) cruzan el cielo
 const pj=pr(t,16.0,16.6)*(1-pr(t,21.6,22.3));if(pj>0){c.save();c.strokeStyle=`rgba(30,20,30,${.8*pj})`;c.lineWidth=2.5;c.lineCap='round';for(const p of PAJ){const x=((t*.09*p.v+p.o)%1)*1400-160,y=620+p.y+Math.sin(t*2+p.ph)*16,a=Math.sin(t*14+p.ph)*.5,s=12*p.s;c.beginPath();c.moveTo(x-s,y-s*.3*a-3);c.quadraticCurveTo(x-s*.4,y-4,x,y);c.quadraticCurveTo(x+s*.4,y-4,x+s,y-s*.3*a-3);c.stroke()}c.restore()}
}
function basilica(t){}
function arena(t){}
function suelo(t){}
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const ap=pr(t,3.6,4.4),cy=camY(t);
 c.save();c.globalAlpha=ap;fondo(t);
 c.save();c.translate(0,cy);fontana(t);c.restore();
 if(cy>0)tejados(t,cy-1920);
 c.restore();
 const fz=pr(t,20.6,22.3);if(fz>0){const[x,y]=CUP;c.save();c.globalCompositeOperation='lighter';const r=80+fz*300;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,236,190,${fz})`);g.addColorStop(1,'rgba(255,170,90,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
 finLuz=t>=K.nace-.2;
}
const bk=x=>{const c1=1.9,c3=c1+1;return x<=0?0:1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
// ---------- intro propia: un reloj que late hacia las 6 y el despertador que suena ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
const CHISPAS=Array.from({length:60},()=>({a:rnd()*TAU,v:200+rnd()*700}));
function intro(t,tr){
 if(t>=4.4)return;
 const cx=540,cy=960,f=1-pr(t,3.6,4.4),R=230;
 let lat=0,n=0;LATS.forEach((b,i)=>{lat=Math.max(lat,Math.exp(-((tr-b)**2)*(i<4?34:40+i*6)));if(tr>=b)n++});
 c.save();c.globalCompositeOperation='lighter';
 // la esfera se dibuja poco a poco
 const dib=eo(pr(t,.1,1.6));c.strokeStyle=`rgba(255,214,160,${(.45+.4*lat)*f})`;c.lineWidth=3;c.beginPath();c.arc(cx,cy,R,-Math.PI/2,-Math.PI/2+TAU*dib);c.stroke();
 for(let i=0;i<12;i++){const a=i/12*TAU-Math.PI/2,k=pr(t,.3+i*.08,.5+i*.08);if(k<=0)continue;c.strokeStyle=`rgba(255,220,170,${.7*k*f})`;c.lineWidth=i%3?2:5;c.beginPath();c.moveTo(cx+Math.cos(a)*(R-14),cy+Math.sin(a)*(R-14));c.lineTo(cx+Math.cos(a)*(R-(i%3?30:44)),cy+Math.sin(a)*(R-(i%3?30:44)));c.stroke()}
 // las agujas avanzan a saltos con cada latido hacia las 6:00
 const paso=n+(lat>.5?0:0),min=-Math.PI/2+Math.min(8,n)/8*TAU*.98,hor=-Math.PI/2+(5.5+Math.min(8,n)/16)/12*TAU;
 c.strokeStyle=`rgba(255,236,200,${.9*f})`;c.lineCap='round';c.lineWidth=7;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(hor)*R*.48,cy+Math.sin(hor)*R*.48);c.stroke();
 c.lineWidth=4;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(min)*R*.78,cy+Math.sin(min)*R*.78);c.stroke();
 c.fillStyle=`rgba(255,236,200,${f})`;c.beginPath();c.arc(cx,cy,9,0,TAU);c.fill();
 // cada latido, un brillo que respira
 const r=(R*.4+lat*R*.5);const g=c.createRadialGradient(cx,cy,0,cx,cy,r*2);g.addColorStop(0,`rgba(255,200,140,${.25*lat*f})`);g.addColorStop(1,'rgba(255,160,90,0)');c.fillStyle=g;c.fillRect(cx-r*2,cy-r*2,r*4,r*4);
 // ¡el despertador suena!: tiembla y estalla
 const vib=pr(t,3.1,3.6);if(vib>0){c.strokeStyle=`rgba(255,226,170,${vib*f})`;c.lineWidth=3;for(const sd of[-1,1])for(let k=0;k<3;k++){const a=-Math.PI/2+sd*(.45+k*.1),rr=R+24+k*20+Math.sin(t*60)*4;c.beginPath();c.arc(cx,cy,rr,a-.12,a+.12);c.stroke()}}
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const RR=60+bum*900;const g2=c.createRadialGradient(cx,cy,0,cx,cy,RR);g2.addColorStop(0,`rgba(255,245,215,${bum})`);g2.addColorStop(.3,`rgba(255,190,110,${.6*bum})`);g2.addColorStop(1,'rgba(255,150,70,0)');c.fillStyle=g2;c.fillRect(cx-RR,cy-RR,2*RR,2*RR);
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
