// ============================================================================
//  JUTRIP · Película del emblema oculto · JAMEOS DEL AGUA
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: jameos-del-agua.mp3
//
//  Uso:
//    import { crearPelicula } from './jameos-del-agua.js';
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
 {a:4.4,b:7.4,sup:'Volcán de la Corona',txt:'Un río de <i>lava</i><br>corre hacia el mar.'},
 {a:8.0,b:11.4,sup:'La lava se va…',txt:'y deja un <i>túnel</i><br>que llega bajo el mar.'},
 {a:12.0,b:15.4,sup:'El techo se hunde',txt:'Nace un <i>jameo</i>:<br>una ventana al cielo.'},
 {a:16.0,b:19.3,sup:'En el lago',txt:'Un cangrejo diminuto,<br><i>ciego y blanco</i>.'},
 {a:19.9,b:22.5,sup:'César Manrique · 1966',txt:'La cueva se vuelve<br><i>una obra de arte</i>.'}];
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
export const EMBLEMA = 'jameos';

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
// ---------- Jameos del Agua: el río de lava, el tubo hasta el mar, el techo que se hunde, el cangrejito ciego y Manrique ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false,LAGO=[540,1420];
const CEN=()=>finLuz?LAGO:[CX,960];
const ESTR=Array.from({length:160},()=>[rnd()*W,rnd()*700,rnd()*1.6+.4,rnd()*TAU]);
// --- el corte del terreno: superficie con pendiente desde el volcán (izquierda) hasta el mar (derecha) ---
const SUP=x=>mix(820,1060,x/W)+Math.sin(x*.012)*14;           // la superficie
const TUBO=x=>SUP(x)+150+Math.sin(x*.008+1)*20;                  // el centro del tubo
const RT=44;                                                     // radio del tubo
const MAR=900,JX=430;                                            // dónde empieza el mar; dónde se hunde el techo
const ROCAS=Array.from({length:30},()=>({dx:(rnd()-.5)*160,v:300+rnd()*500,r:6+rnd()*16,o:rnd()*.3,giro:rnd()*6}));
const CANG=Array.from({length:70},()=>({x:rnd(),y:rnd(),ph:rnd()*TAU,s:.6+rnd()*.8}));
const HOJAS=Array.from({length:26},(_,i)=>({x:i<13?40+rnd()*200:840+rnd()*200,y:520+rnd()*700,r:20+rnd()*40,a:rnd()*TAU}));
function cielo(t){c.fillStyle='#03050B';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
function suelo(t){}

// --- textura de lava de verdad: costra negra, rojo, naranja y amarillo en vetas que fluyen ---
const LT=document.createElement('canvas');LT.width=1024;LT.height=96;{const x=LT.getContext('2d'),im=x.createImageData(1024,96);
 const hh=(a,b)=>{let h=(Math.imul(a,374761393)+Math.imul(b,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h&0xffff)/65535};
 const vn=(px,py,per)=>{const xi=Math.floor(px),yi=Math.floor(py),fx=px-xi,fy=py-yi,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),X0=((xi%per)+per)%per,X1=(X0+1)%per;return mix(mix(hh(X0,yi),hh(X1,yi),sx),mix(hh(X0,yi+1),hh(X1,yi+1),sx),sy)};
 for(let j=0;j<96;j++)for(let i=0;i<1024;i++){const u=i/1024,v=j/96;
  let n=vn(u*16,v*3,16)*.5+vn(u*32,v*7+9,32)*.28+vn(u*64,v*14+3,64)*.14+vn(u*128,v*24+7,128)*.08;
  const borde=Math.min(v,1-v)*2;n=n*.85+borde*.35-.1;              // más caliente en el centro del río
  let r,g,b;if(n<.38){const k=n/.38;r=20+60*k;g=10+14*k;b=8+6*k}else if(n<.52){const k=(n-.38)/.14;r=80+120*k;g=24+20*k;b=14}else if(n<.68){const k=(n-.52)/.16;r=200+46*k;g=44+70*k;b=14+6*k}else{const k=Math.min(1,(n-.68)/.2);r=246+9*k;g=114+110*k;b=20+110*k}
  const o=(j*1024+i)*4;im.data[o]=r;im.data[o+1]=g;im.data[o+2]=b;im.data[o+3]=255}
 x.putImageData(im,0,0)}
// dibuja la textura a lo largo de un camino (cinta), desplazándola para que fluya
function cinta(pts,anchos,desp,alfa){
 let acc=0;for(let i=0;i<pts.length-1;i++){const[x0,y0]=pts[i],[x1,y1]=pts[i+1],L=Math.hypot(x1-x0,y1-y0);if(L<.5)continue;const a=alfa(i/pts.length);if(a<=0){acc+=L;continue}
  const w=anchos(i/pts.length),sx=((acc*1.2-desp)%1024+1024)%1024;c.save();c.globalAlpha*=a;c.translate(x0,y0);c.rotate(Math.atan2(y1-y0,x1-x0));
  c.drawImage(LT,sx,0,Math.min(L*1.2+2,1024-sx),96,0,-w/2,L+1.5,w);c.restore();acc+=L}}
function corte(t,al){
 c.save();c.globalAlpha*=al;
 const lava=pr(t,4.2,7.2),vacia=pr(t,8.4,10.8),hund=pr(t,11.6,12.6);
 // cielo y mar
 const g=c.createLinearGradient(0,0,0,1100);g.addColorStop(0,'#0B1230');g.addColorStop(1,`rgb(${mix(40,120,lava*(1-vacia))|0},${mix(40,50,lava)|0},${mix(80,60,lava)|0})`);c.fillStyle=g;c.fillRect(0,0,W,1200);
 for(const[x,y,r,f]of ESTR){c.fillStyle=`rgba(235,240,255,${.3+.5*Math.abs(Math.sin(t+f))})`;c.fillRect(x,y,r,r)}
 // el volcán de la Corona arriba a la izquierda
 c.fillStyle='#1E1512';c.beginPath();c.moveTo(-80,SUP(0)+20);c.lineTo(60,560);c.lineTo(180,560);c.lineTo(360,SUP(360));c.lineTo(-80,SUP(360)+40);c.fill();
 if(lava>0&&vacia<1){c.save();c.globalCompositeOperation='lighter';const gc=c.createRadialGradient(120,560,0,120,560,200);gc.addColorStop(0,`rgba(255,180,90,${.8*lava*(1-vacia)})`);gc.addColorStop(1,'rgba(255,80,20,0)');c.fillStyle=gc;c.fillRect(-80,360,400,400);c.restore()}
 // el mar a la derecha
 const mg=c.createLinearGradient(0,1000,0,1920);mg.addColorStop(0,'#1C4D6E');mg.addColorStop(1,'#08202F');c.fillStyle=mg;c.fillRect(MAR,SUP(MAR)+10,W-MAR+20,1920);
 // la tierra (capas de basalto)
 c.fillStyle='#2A2220';c.beginPath();c.moveTo(-10,H);for(let x=-10;x<=MAR;x+=20)c.lineTo(x,SUP(x));c.lineTo(MAR,SUP(MAR)+40);c.lineTo(MAR+60,1920);c.closePath();c.fill();
 c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=3;for(let k=1;k<9;k++){c.beginPath();for(let x=0;x<=MAR;x+=24)c.lineTo(x,SUP(x)+k*80+Math.sin(x*.02+k)*8);c.stroke()}
 // el camino de la lava: del cráter por la ladera y luego por dentro del tubo, hasta el mar
 const camino=[];for(let k=0;k<=12;k++){const u=k/12;camino.push([mix(120,300,u),mix(570,TUBO(300),u*u*(3-2*u))])}
 for(let x=310;x<=W+40;x+=10)camino.push([x,TUBO(Math.min(x,MAR))+(x>MAR?(x-MAR)*.35:0)]);
 const N=camino.length,frente=eo(lava),vac=vacia;
 // el hueco del tubo (oscuro) por donde ya pasó la lava
 c.lineCap='round';c.lineJoin='round';c.strokeStyle='#0A0606';c.lineWidth=RT*2;c.beginPath();camino.forEach(([x,y],k)=>{if(k<13||k/N>frente)return;k===13?c.moveTo(x,y):c.lineTo(x,y)});c.stroke();
 // el resplandor que calienta la roca alrededor
 if(lava>0&&vac<1){c.save();c.globalCompositeOperation='lighter';c.filter='blur(28px)';c.strokeStyle=`rgba(255,90,30,${.45*(1-vac)})`;c.lineWidth=RT*3;c.beginPath();camino.forEach(([x,y],k)=>{if(k/N>frente||k/N<vac)return;c.lineTo(x,y)});c.stroke();c.filter='none';c.restore()}
 // la lava (textura que fluye); se va vaciando desde arriba
 const anch=q=>q<13/N?mix(18,42,q*N/13):RT*2-6;
 cinta(camino,anch,t*160,q=>{if(q>frente)return 0;const borde=cl((frente-q)*30);const sale=cl((q-vac)*20);return borde*sale});
 // el frente de lava, más brillante
 if(lava>0&&lava<1){const k=Math.min(N-1,Math.floor(frente*N)),[fx,fy]=camino[k];c.save();c.globalCompositeOperation='lighter';const g2=c.createRadialGradient(fx,fy,0,fx,fy,90);g2.addColorStop(0,'rgba(255,230,160,.9)');g2.addColorStop(1,'rgba(255,100,30,0)');c.fillStyle=g2;c.fillRect(fx-90,fy-90,180,180);c.restore()}
 // costra que se enfría en el techo del tubo
 if(vac>0){c.strokeStyle=`rgba(40,26,22,${.8*vac})`;c.lineWidth=6;c.beginPath();camino.forEach(([x,y],k)=>{if(k<13)return;k===13?c.moveTo(x,y-RT+3):c.lineTo(x,y-RT+3)});c.stroke()}
 // vapor donde la lava toca el mar
 if(lava>.85&&vacia<1){c.save();c.globalCompositeOperation='lighter';for(let k=0;k<10;k++){const q=((t*.4+k/10)%1),x=MAR+40+k*12,y=SUP(MAR)-q*200;const g2=c.createRadialGradient(x,y,0,x,y,60);g2.addColorStop(0,`rgba(255,255,255,${.25*(1-q)*(1-vacia)})`);g2.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g2;c.fillRect(x-60,y-60,120,120)}c.restore()}
 // la etiqueta del túnel
 const et=pr(t,9.4,10.2)*(1-pr(t,11.4,11.9));if(et>0){c.save();c.globalAlpha*=et;c.font="600 36px 'Geist Mono',monospace";c.textAlign='center';c.fillStyle='rgba(230,240,255,.95)';c.fillText('6 km de túnel · 1,5 km bajo el mar',540,1560);c.restore()}
 // el techo se hunde: rocas que caen y se abre la ventana al cielo
 if(hund>0){const yS=SUP(JX),yT=TUBO(JX);c.fillStyle='#0A0606';c.beginPath();c.moveTo(JX-110,yS);c.lineTo(JX+110,yS);c.lineTo(JX+70,yT);c.lineTo(JX-70,yT);c.fill();
  for(const r of ROCAS){const q=pr(hund,r.o,r.o+.6);if(q<=0||q>=1)continue;c.save();c.translate(JX+r.dx*.7,yS+q*q*(yT-yS+40));c.rotate(r.giro*q);c.fillStyle='#3A2E2A';c.fillRect(-r.r,-r.r,2*r.r,2*r.r*.8);c.restore()}
  c.save();c.globalCompositeOperation='lighter';const g3=c.createLinearGradient(0,yS,0,yT);g3.addColorStop(0,`rgba(200,230,255,${.4*hund})`);g3.addColorStop(1,'rgba(200,230,255,0)');c.fillStyle=g3;c.beginPath();c.moveTo(JX-90,yS);c.lineTo(JX+90,yS);c.lineTo(JX+60,yT);c.lineTo(JX-60,yT);c.fill();c.restore()}
 c.restore();
}
// --- dentro del jameo: el lago, los cangrejitos y luego la obra de Manrique ---
const LIANAS=Array.from({length:22},(_,i)=>({a:Math.PI*(.05+.9*i/21),L:80+rnd()*170,ph:rnd()*TAU}));
const ROCA=Array.from({length:90},()=>({x:rnd()*W,y:rnd()*1300,r:20+rnd()*70,k:rnd()}));
const LAMP=[[150,1080],[930,1060],[260,1240],[820,1250],[90,900],[990,880]];
function dentro(t,al){
 c.save();c.globalAlpha*=al;
 const arte=pr(t,19.4,21.2),OX=540,OY=660;
 c.fillStyle='#0A0807';c.fillRect(0,0,W,H);
 // la roca de la cueva, iluminada por la luz del agujero
 for(const r of ROCA){const d=Math.hypot(r.x-OX,r.y-OY),lu=cl(1-d/900);c.fillStyle=`rgba(${mix(34,100,lu)|0},${mix(28,82,lu)|0},${mix(26,72,lu)|0},${.28+.18*r.k})`;c.beginPath();c.ellipse(r.x,r.y,r.r,r.r*.7,r.k*3,0,TAU);c.fill()}
 // la boca del jameo: el cielo
 c.save();c.beginPath();c.ellipse(OX,OY,320,160,0,0,TAU);c.clip();const bg=c.createLinearGradient(0,OY-160,0,OY+160);bg.addColorStop(0,'#9CCBF0');bg.addColorStop(1,'#E8F4FF');c.fillStyle=bg;c.fillRect(0,OY-170,W,340);
 c.fillStyle='rgba(255,255,255,.7)';for(let k=0;k<3;k++){const x=((t*14+k*300)%900)+90;c.beginPath();c.ellipse(x,OY-60+k*40,90,22,0,0,TAU);c.fill()}c.restore();
 c.strokeStyle=arte>0?`rgb(${mix(60,236,arte)|0},${mix(46,230,arte)|0},${mix(40,220,arte)|0})`:'#3C2E28';c.lineWidth=22;c.beginPath();c.ellipse(OX,OY,320,160,0,0,TAU);c.stroke();
 // los rayos de luz
 c.save();c.globalCompositeOperation='lighter';for(let k=0;k<6;k++){const x=OX-200+k*80+Math.sin(t*.4+k)*16;const g2=c.createLinearGradient(0,OY,0,1450);g2.addColorStop(0,`rgba(220,240,255,${.11+.03*Math.sin(t+k)})`);g2.addColorStop(1,'rgba(220,240,255,0)');c.fillStyle=g2;c.beginPath();c.moveTo(x,OY+150);c.lineTo(x+36,OY+150);c.lineTo(x+90,1440);c.lineTo(x+20,1440);c.fill()}c.restore();
 // Manrique: lianas que cuelgan del borde, terrazas blancas y luces cálidas
 if(arte>0){c.save();c.globalAlpha*=arte;
  for(const l of LIANAS){const x=OX+Math.cos(l.a)*320,y=OY+Math.sin(l.a)*160;const L=l.L*arte;c.strokeStyle='rgba(50,110,50,.95)';c.lineWidth=3;c.beginPath();c.moveTo(x,y);const sw=Math.sin(t*1.2+l.ph)*8;c.quadraticCurveTo(x+sw,y+L*.5,x+sw*1.5,y+L);c.stroke();
   c.fillStyle='rgba(80,160,70,.95)';for(let k=1;k<8;k++){const q=k/8;c.beginPath();c.ellipse(x+sw*1.5*q+(k%2?8:-8),y+L*q,9,4,(k%2?.6:-.6),0,TAU);c.fill()}}
  for(const sd of[-1,1]){c.fillStyle='#F2EEE6';c.beginPath();c.moveTo(OX+sd*560,1240);c.quadraticCurveTo(OX+sd*420,1250,OX+sd*360,1330);c.lineTo(OX+sd*360,1920);c.lineTo(OX+sd*600,1920);c.fill();c.fillStyle='#DCD6CA';c.fillRect(sd<0?0:OX+360,1330,180,12)}
  c.globalCompositeOperation='lighter';for(const[x,y]of LAMP){const g5=c.createRadialGradient(x,y,0,x,y,120);g5.addColorStop(0,'rgba(255,210,140,.55)');g5.addColorStop(1,'rgba(255,170,90,0)');c.fillStyle=g5;c.fillRect(x-120,y-120,240,240)}
  c.restore()}
 // el lago turquesa, con reflejos que tiemblan
 const LX=540,LY=1470;c.save();c.beginPath();c.moveTo(LX-470,LY);c.bezierCurveTo(LX-460,LY-150,LX+420,LY-170,LX+470,LY-10);c.bezierCurveTo(LX+480,LY+150,LX-440,LY+170,LX-470,LY);c.closePath();
 const lg=c.createRadialGradient(LX,LY-40,40,LX,LY,520);lg.addColorStop(0,`rgba(${mix(70,120,arte)|0},${mix(200,235,arte)|0},${mix(210,240,arte)|0},1)`);lg.addColorStop(1,'rgba(8,48,66,1)');c.fillStyle=lg;c.fill();c.clip();
 c.globalCompositeOperation='lighter';c.strokeStyle='rgba(230,255,255,.18)';c.lineWidth=3;for(let k=0;k<14;k++){const y=LY-130+k*20;c.beginPath();for(let x=LX-480;x<=LX+480;x+=24)c.lineTo(x,y+Math.sin(x*.02+t*1.4+k*1.3)*5);c.stroke()}
 // los cangrejitos ciegos, como estrellas en el fondo
 const ck=pr(t,15.6,16.6);if(ck>0){for(const p of CANG){const a=p.x*TAU,r=Math.sqrt(p.y);const x=LX+Math.cos(a)*420*r,y=LY+Math.sin(a)*140*r;c.globalAlpha=al*ck*(.4+.6*Math.abs(Math.sin(t*1.5+p.ph)));c.drawImage(SP_PAL,x-6*p.s,y-6*p.s,12*p.s,12*p.s)}}
 c.restore();
 // primer plano: un cangrejito de verdad, en el centro del lago
 const zz=pr(t,16.4,17.2)*(1-pr(t,19.2,19.8));if(zz>0){c.save();c.globalAlpha*=zz;c.fillStyle='rgba(0,20,30,.45)';c.beginPath();c.ellipse(LX,LY+10,150,60,0,0,TAU);c.fill();c.translate(LX,LY);const s=2.3+Math.sin(t*1.2)*.05;c.scale(s,s);c.strokeStyle='rgba(250,250,250,.95)';c.lineWidth=2.4;c.lineCap='round';
  for(const sd of[-1,1])for(let k=0;k<3;k++){const mv=Math.sin(t*6+k+sd)*.08;c.beginPath();c.moveTo(sd*16,k*6-4);c.quadraticCurveTo(sd*(34+k*4),k*6-16+mv*40,sd*(46+k*6),k*10+6);c.stroke()}
  for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*12,-10);c.quadraticCurveTo(sd*30,-34,sd*20,-48);c.stroke();c.beginPath();c.ellipse(sd*19,-50,7,4,sd*.6,0,TAU);c.fillStyle='rgba(250,250,250,.95)';c.fill()}
  c.fillStyle='rgba(255,255,255,.96)';c.beginPath();c.ellipse(0,0,20,14,0,0,TAU);c.fill();c.strokeStyle='rgba(200,215,230,.7)';c.lineWidth=1;c.beginPath();c.moveTo(-12,-4);c.quadraticCurveTo(0,-9,12,-4);c.stroke();
  c.restore();c.save();c.globalAlpha*=zz;c.font="600 34px 'Geist Mono',monospace";c.textAlign='center';c.fillStyle='rgba(230,245,255,.95)';c.shadowColor='#000';c.shadowBlur=10;c.fillText('1 cm · solo vive aquí',540,1690);c.restore()}
 const lz=pr(t,20.6,22.3);if(lz>0){c.save();c.globalCompositeOperation='lighter';const r=80+lz*360;const g4=c.createRadialGradient(LX,LY,0,LX,LY,r);g4.addColorStop(0,`rgba(220,255,250,${lz})`);g4.addColorStop(.4,`rgba(120,230,240,${.5*lz})`);g4.addColorStop(1,'rgba(80,200,220,0)');c.fillStyle=g4;c.fillRect(LX-r,LY-r,2*r,2*r);c.restore()}
 c.restore();LAGO=[LX,LY];
}
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const ap=pr(t,3.6,4.4),pa=pr(t,12.9,13.8);
 c.save();c.globalAlpha=ap;
 if(pa<1){const z=mix(1,3.2,ei(pr(t,12.6,13.8)));c.save();c.translate(JX,SUP(JX)+80);c.scale(z,z);c.translate(-JX,-SUP(JX)-80);corte(t,1-pa);c.restore()}
 if(pa>0)dentro(t,pa);
 c.restore();
 finLuz=t>=K.nace-.2;
}
// ---------- intro propia: gotas que caen en un lago a oscuras, una por latido ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
const CHISPAS=Array.from({length:60},()=>({a:rnd()*TAU,v:200+rnd()*700}));
function intro(t,tr){
 if(t>=4.4)return;
 const f=1-pr(t,3.6,4.4),cx=540,ly=1080;
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
 c.strokeStyle=`rgba(150,220,235,${.25*f})`;c.lineWidth=2;c.beginPath();c.moveTo(200,ly);c.lineTo(880,ly);c.stroke();
 LATS.forEach((b,i)=>{const q=tr-b+.35;if(q<0)return;
  if(q<.35){const y=mix(560,ly,(q/.35)**2);c.fillStyle=`rgba(210,245,255,${.9*f})`;c.beginPath();c.ellipse(cx,y,5,8,0,0,TAU);c.fill()}
  else{const r=(q-.35)*260;if(r<420){for(let k=0;k<3;k++){const rr=r-k*36;if(rr<=0)continue;c.strokeStyle=`rgba(150,225,240,${(1-rr/420)*.6*f})`;c.lineWidth=2.5;c.beginPath();c.ellipse(cx,ly,rr,rr*.22,0,0,TAU);c.stroke()}}}});
 let lat=0;LATS.forEach((b,i)=>{lat=Math.max(lat,Math.exp(-((tr-b)**2)*(i<4?34:40+i*6)))});
 const g=c.createRadialGradient(cx,ly,0,cx,ly,160+lat*120);g.addColorStop(0,`rgba(140,220,235,${(.25+.4*lat)*f})`);g.addColorStop(1,'rgba(80,180,210,0)');c.fillStyle=g;c.fillRect(cx-300,ly-300,600,600);
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const RR=60+bum*900;const g2=c.createRadialGradient(cx,ly,0,cx,ly,RR);g2.addColorStop(0,`rgba(235,255,255,${bum})`);g2.addColorStop(.3,`rgba(120,220,235,${.6*bum})`);g2.addColorStop(1,'rgba(60,160,200,0)');c.fillStyle=g2;c.fillRect(cx-RR,ly-RR,2*RR,2*RR);
  for(const s of CHISPAS){const q=pr(t,3.6,4.4);c.globalAlpha=(1-q);c.drawImage(SP_PAL,cx+Math.cos(s.a)*s.v*q-6,ly+Math.sin(s.a)*s.v*q-6,12,12)}}
 c.restore();
}

// ---------- el final: nace una luz en el centro y aparece el emblema ----------
function luz(t){
 const k=pr(t,K.nace,K.blanco);if(k<=0||t>=K.emblema+.6)return;
 const [cx,cy]=CEN();const e=ei(k);
 c.save();c.globalCompositeOperation='lighter';
 const R=40+e*1500+Math.sin(t*40)*6*k;
 const g=c.createRadialGradient(cx,cy,0,cx,cy,R);g.addColorStop(0,`rgba(255,250,230,${.5+.5*k})`);g.addColorStop(.15,`rgba(255,215,140,${.25+.6*e})`);g.addColorStop(1,'rgba(255,160,60,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
 // columna de luz que sube desde el lago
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
