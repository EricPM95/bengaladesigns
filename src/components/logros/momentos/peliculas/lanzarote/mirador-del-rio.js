// ============================================================================
//  JUTRIP · Película del emblema oculto · MIRADOR DEL RÍO
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: mirador-del-rio.mp3
//
//  Uso:
//    import { crearPelicula } from './mirador-del-rio.js';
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
 {a:4.4,b:7.4,sup:'Risco de Famara',txt:'Estás al borde de un acantilado<br>de <i>475 metros</i>.'},
 {a:8.0,b:11.4,sup:'1898',txt:'Aquí había <i>cañones</i><br>que vigilaban el mar.'},
 {a:12.0,b:15.4,sup:'César Manrique · 1973',txt:'Esconde un mirador<br><i>dentro de la roca</i>.'},
 {a:16.0,b:19.3,sup:'El Río',txt:'Así se llama el <i>brazo de mar</i><br>que te separa de La Graciosa.'},
 {a:19.9,b:22.5,sup:'Y enfrente…',txt:'las <i>islas Chinijas</i>.'}];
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
export const EMBLEMA = 'mirador_del_rio';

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
// ---------- Mirador del Río: desde lo alto del risco miramos La Graciosa; cañones de 1898, la ventana de Manrique, El Río y las islas Chinijas ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false,GRAC=[600,1010];
const CEN=()=>finLuz?GRAC:[CX,960];
const HOR=880;
function hs(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return mix(mix(hs(xi,yi),hs(xi+1,yi),u),mix(hs(xi,yi+1),hs(xi+1,yi+1),u),v)}
function fbm(x,y){return .55*vn(x,y)+.28*vn(x*2.1,y*2.1)+.17*vn(x*4.3,y*4.3)}
function lienzo(){const k=document.createElement('canvas');k.width=1080;k.height=1920;return k}
// una isla vista desde lo alto: forma irregular, tierra ocre, volcanes y un halo turquesa de aguas poco hondas
function isla(g,cx,cy,rx,ry,conos,col,bruma,turq){
 const pts=[];for(let k=0;k<90;k++){const a=k/90*TAU,r=1+.18*(fbm(Math.cos(a)*2+cx,Math.sin(a)*2+cy)-.5)*2+.06*Math.sin(a*7+cx);pts.push([cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry*r])}
 const camino=s=>{g.beginPath();pts.forEach(([x,y],k)=>{const X=cx+(x-cx)*s,Y=cy+(y-cy)*s;k?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath()};
 if(turq){for(let k=4;k>=1;k--){camino(1+k*.05);g.fillStyle=`rgba(70,190,190,${.12})`;g.fill()}}
 camino(1);const gr=g.createLinearGradient(0,cy-ry,0,cy+ry);gr.addColorStop(0,col[0]);gr.addColorStop(1,col[1]);g.fillStyle=gr;g.fill();
 g.save();camino(1);g.clip();
 for(let y=cy-ry*1.3;y<cy+ry*1.3;y+=2)for(let x=cx-rx*1.2;x<cx+rx*1.2;x+=3){const n=fbm(x*.03,y*.08);g.fillStyle=`rgba(${n>.5?255:40},${n>.5?230:25},${n>.5?190:15},${Math.abs(n-.5)*.35})`;g.fillRect(x,y,3,2)}
 for(const[x,y,w,h,cc]of conos){for(let k=0;k<14;k++){const q=k/14,ww=w*(1-q*.85),hh=h*(1-q);const gg=g.createLinearGradient(x-ww/2,0,x+ww/2,0);gg.addColorStop(0,cc[0]);gg.addColorStop(.45,cc[1]);gg.addColorStop(1,cc[2]);g.fillStyle=gg;g.globalAlpha=.18+.06*q;g.beginPath();g.ellipse(x,y-h*q*.85,ww/2,hh*.5+2,0,Math.PI,TAU);g.fill()}g.globalAlpha=1;
  g.fillStyle='rgba(40,20,12,.25)';g.beginPath();g.ellipse(x,y-h*.86,w*.08,h*.05,0,0,TAU);g.fill()}
 g.restore();
 // orilla clara
 camino(1);g.strokeStyle='rgba(255,245,220,.55)';g.lineWidth=1.5;g.stroke();
 if(bruma){camino(1.02);g.fillStyle=`rgba(170,200,230,${bruma})`;g.fill()}}
// el paisaje fijo: cielo, mar, islas y el risco de Famara
const FONDO=lienzo();
(function(){const g=FONDO.getContext('2d');
 const s=g.createLinearGradient(0,0,0,HOR);s.addColorStop(0,'#3E7FC4');s.addColorStop(.6,'#8DB9E2');s.addColorStop(1,'#DCE8F0');g.fillStyle=s;g.fillRect(0,0,1080,HOR);
 const m=g.createLinearGradient(0,HOR,0,1920);m.addColorStop(0,'#6E93B8');m.addColorStop(.08,'#2C6496');m.addColorStop(.4,'#174E80');m.addColorStop(1,'#0B3560');g.fillStyle=m;g.fillRect(0,HOR,1080,1040);
 // reflejos del mar: más pequeños cuanto más lejos
 for(let k=0;k<5000;k++){const y=HOR+Math.pow(hs(k,1),1.6)*1040,f=(y-HOR)/1040,x=hs(k,2)*1080,w=4+f*40;g.fillStyle=`rgba(${hs(k,3)>.6?220:20},${hs(k,3)>.6?235:60},${hs(k,3)>.6?255:100},${.08+.15*hs(k,4)})`;g.fillRect(x,y,w,1+f*2)}
 // las islas: al fondo Alegranza y Montaña Clara, delante La Graciosa
 isla(g,1040,903,40,5,[[1040,904,30,10,['#6b5a55','#5a4a46','#4a3c38']]],['#7c7c86','#6a6a74'],.45,false);
 isla(g,640,898,150,8,[[600,900,90,22,['#86766c','#6f6058','#5c4f48']],[700,899,50,12,['#86766c','#6f6058','#5c4f48']]],['#8a8a92','#777780'],.4,false);
 isla(g,900,920,60,10,[[900,922,80,34,['#7a5a48','#5e4436','#4a352a']]],['#80706a','#6c5c56'],.25,true);
 isla(g,GRAC[0],GRAC[1],330,60,[[430,1000,130,48,['#a8563a','#8a4630','#6a3424']],[705,985,150,62,['#e0b768','#c49a50','#9a7638']],[830,1010,100,36,['#a0523a','#844230','#64321f']],[300,1018,80,22,['#9a6a48','#7e5438','#60402a']]],['#c4a47a','#a3865e'],0,true);
 // Caleta del Sebo: casitas blancas en la orilla de enfrente
 for(let k=0;k<70;k++){const x=520+hs(k,5)*110,y=1050+hs(k,6)*16;g.fillStyle=hs(k,7)>.3?'#f6f2ea':'#cfd6dc';g.fillRect(x,y,3+hs(k,8)*3,2+hs(k,9)*2)}
 // el risco de Famara: la pared enorme que baja hasta el mar por la izquierda
 const R=[[0,700],[40,722],[80,712],[120,770],[160,835],[205,893]],B=[[205,897],[175,960],[125,1080],[65,1220],[0,1370]];
 const RB=(L,u)=>{const f=u*(L.length-1),i=Math.min(L.length-2,Math.floor(f)),q=f-i;return[mix(L[i][0],L[i+1][0],q),mix(L[i][1],L[i+1][1],q)]};
 // la pared se pinta punto a punto: grandes espolones y barrancos, capas de lava vieja y bruma al fondo
 const FASE=u=>u*13*Math.PI+2.4*fbm(u*4,7.3);
 const yT=x=>{for(let i=1;i<R.length;i++)if(x<=R[i][0])return mix(R[i-1][1],R[i][1],(x-R[i-1][0])/(R[i][0]-R[i-1][0]))+10*(fbm(x*.08,2)-.5)*(1-x/210);return 897};
 const yB0=x=>{for(let i=B.length-1;i>0;i--){const[x1,y1]=B[i],[x2,y2]=B[i-1];if(x>=x1&&x<=x2)return mix(y1,y2,(x-x1)/(x2-x1||1))}return 900};
 const yB=x=>{const u=x/205;return yB0(x)+40*(1-u)*(.5+.5*Math.cos(FASE(u-.12)))};
 {const im=g.getImageData(0,590,460,1330),d=im.data;
  for(let x=0;x<=205;x++){const t0=yT(x),b0=yB(x),u=x/205,ph=FASE(u);for(let y=Math.floor(t0);y<Math.min(1919,b0);y++){const v=(y-t0)/(b0-t0),i=((y-590)*460+x)*4;
   const sp=fbm(u*5+.6*v,v*.9),rid=Math.pow(1-Math.abs(2*fbm(u*24+1.6*sp,v*2.2)-1),2.2);
   let k=.32+.5*sp+.42*rid;k*=.78+.44*fbm(u*95,v*30);k*=1-.3*v;
   const capa=fbm(u*1.5,v*16);let r=mix(120,150,capa)*k,gg=mix(92,90,capa)*k,bb=mix(66,60,capa)*k;
   const veg=cl(1-v/.09)*(.5+.5*fbm(u*40,v*40));r=mix(r,118*k+20,veg*.6);gg=mix(gg,118*k+20,veg*.6);bb=mix(bb,70*k,veg*.6);
   const vol=.75+.35*Math.pow(u,.6)-.15*v;r*=vol;gg*=vol;bb*=vol;const hz=Math.pow(u,1.5)*.75;r=mix(r,150,hz);gg=mix(gg,172,hz);bb=mix(bb,194,hz);
   d[i]=r;d[i+1]=gg;d[i+2]=bb;d[i+3]=255}}
  g.putImageData(im,0,590)}
 const BB=[];for(let x=0;x<=205;x+=3)BB.push([x,yB(x)]);
 // el borde de arriba, con un poco de matorral
 g.strokeStyle='rgba(120,120,70,.8)';g.lineWidth=4;g.beginPath();R.forEach(([x,y],k)=>k?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
 // espuma en la orilla
 g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2.5;g.beginPath();BB.forEach(([x,y],k)=>k?g.lineTo(x+2,y+1):g.moveTo(x+2,y+1));g.stroke();
})();
// el primer plano: el borde de la terraza, piedra volcánica y la barandilla
const PRIMER=lienzo();
(function(){const g=PRIMER.getContext('2d');g.beginPath();g.moveTo(0,1640);for(let x=0;x<=1080;x+=20)g.lineTo(x,1640+14*Math.sin(x*.01)+8*fbm(x*.05,1));g.lineTo(1080,1920);g.lineTo(0,1920);g.closePath();
 const p=g.createLinearGradient(0,1640,0,1920);p.addColorStop(0,'#3a3330');p.addColorStop(1,'#17120f');g.fillStyle=p;g.fill();g.save();g.clip();
 for(let k=0;k<5000;k++){const x=hs(k,21)*1080,y=1630+hs(k,22)*300;g.fillStyle=`rgba(${hs(k,23)>.5?120:0},${hs(k,23)>.5?110:0},${hs(k,23)>.5?100:0},${.25*hs(k,24)})`;g.beginPath();g.arc(x,y,1+hs(k,25)*4,0,TAU);g.fill()}g.restore();
 // barandilla de hierro
 g.strokeStyle='#15110f';g.lineWidth=7;g.beginPath();g.moveTo(0,1580);g.lineTo(1080,1572);g.stroke();g.lineWidth=4;for(let x=30;x<1080;x+=110){g.beginPath();g.moveTo(x,1578);g.lineTo(x,1660);g.stroke()}
 g.strokeStyle='rgba(255,230,190,.25)';g.lineWidth=2;g.beginPath();g.moveTo(0,1576);g.lineTo(1080,1568);g.stroke()})();
// un cañón de hierro de 1898, en su cureña, apuntando al mar
function canon(x,y,s,a){c.save();c.globalAlpha*=a;c.translate(x,y);c.scale(s,s);
 // rueda y cureña de madera
 c.fillStyle='#2a1c12';c.beginPath();c.moveTo(-120,0);c.lineTo(110,-20);c.lineTo(120,12);c.lineTo(-110,30);c.fill();
 for(const wx of[-70,60]){const g=c.createRadialGradient(wx-6,14,4,wx,18,46);g.addColorStop(0,'#5a3c24');g.addColorStop(1,'#1c120a');c.fillStyle=g;c.beginPath();c.arc(wx,18,46,0,TAU);c.fill();c.strokeStyle='#120c08';c.lineWidth=5;for(let k=0;k<8;k++){const q=k/8*TAU;c.beginPath();c.moveTo(wx,18);c.lineTo(wx+Math.cos(q)*44,18+Math.sin(q)*44);c.stroke()}c.fillStyle='#0c0806';c.beginPath();c.arc(wx,18,9,0,TAU);c.fill()}
 // el tubo, con brillo de metal
 c.rotate(-.16);const g=c.createLinearGradient(0,-60,0,8);g.addColorStop(0,'#0d0d0f');g.addColorStop(.3,'#6e6e74');g.addColorStop(.45,'#2a2a2e');g.addColorStop(1,'#08080a');c.fillStyle=g;
 c.beginPath();c.moveTo(-150,-52);c.lineTo(200,-38);c.lineTo(200,-4);c.lineTo(-150,6);c.closePath();c.fill();
 c.fillStyle='#1a1a1d';c.fillRect(196,-42,14,42);c.fillRect(-160,-56,16,66);c.beginPath();c.arc(-168,-24,16,0,TAU);c.fill();
 for(const bx of[-80,20,120]){c.fillStyle='rgba(120,120,126,.45)';c.fillRect(bx,-50+bx*.04,6,54-bx*.02)}
 c.restore()}
const BARCO={x0:1180,x1:860,y:905};
const FERRY=[[980,1480],[880,1300],[740,1150],[600,1068]];
const ISLAS=[[GRAC[0],1000,'La Graciosa',60],[900,905,'Montaña Clara',120],[640,893,'Alegranza',190]];
const NUBES=Array.from({length:7},(_,i)=>({x:rnd()*1400-200,y:520+rnd()*300,s:.6+rnd()*.9,v:6+rnd()*10}));
function nube(x,y,s,a){c.save();c.globalAlpha*=a;for(let k=0;k<7;k++){const dx=(k-3)*44*s,dy=-Math.abs(Math.sin(k*1.3))*26*s,r=(40+18*Math.sin(k*2.1))*s;const g=c.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,r);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x+dx-r,y+dy-r,2*r,2*r)}c.restore()}
function brillo(x,y,r,col,a){if(a<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col[0]},${col[1]},${col[2]},${a})`);g.addColorStop(1,`rgba(${col[0]},${col[1]},${col[2]},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function cielo(t){c.fillStyle='#02040a';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
function suelo(t){}
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const ap=pr(t,3.6,4.6),bruma=1-eio(pr(t,4.2,7.4)),can=pr(t,7.8,8.6)*(1-pr(t,11.6,12.4)),ven=eio(pr(t,12.0,13.6))*(1-eio(pr(t,15.4,16.6))),rio=pr(t,15.8,16.6)*(1-pr(t,19.6,20.2)),isl=pr(t,19.8,20.4);
 c.save();c.globalAlpha=ap;
 // nos asomamos: la vista baja un poco desde el cielo hasta el mar
 const dy=mix(140,0,eio(pr(t,3.6,7.6)));const zz=1+.16*eio(pr(t,19.4,22.3));
 c.translate(GRAC[0],GRAC[1]);c.scale(zz,zz);c.translate(-GRAC[0],-GRAC[1]+dy);
 c.drawImage(FONDO,0,0);
 // el sol de la tarde reflejado en el mar
 c.save();c.globalCompositeOperation='lighter';brillo(760,900,260,[255,240,210],.25);for(let k=0;k<40;k++){const y=HOR+8+k*k*.5,w=30+k*4;c.fillStyle=`rgba(255,245,220,${.10*(1-k/40)*(.6+.4*Math.sin(t*3+k))})`;c.fillRect(760-w/2+Math.sin(t*2+k)*8,y,w,2)}c.restore();
 // olas que se mueven en el estrecho
 c.save();c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=1.5;for(let k=0;k<60;k++){const y=HOR+40+hs(k,31)*620,f=(y-HOR)/700,x=((hs(k,32)*1300+t*(6+12*f))%1300)-110;if(x<215*(1-(y-900)/470)+20)continue;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+10+30*f,y-2-2*f,x+20+60*f,y);c.stroke()}c.restore();
 // las nubes y, al principio, la bruma que tapa las islas
 for(const n of NUBES)nube(((n.x+t*n.v)%1500)-200,n.y,n.s,.5);
 if(bruma>0){const g=c.createLinearGradient(0,600,0,1500);g.addColorStop(0,`rgba(225,235,245,${bruma})`);g.addColorStop(.5,`rgba(215,228,240,${bruma})`);g.addColorStop(1,`rgba(200,215,232,${.6*bruma})`);c.fillStyle=g;c.fillRect(0,-200,1080,2200)}
 // 1898: un barco de guerra en el horizonte y los cañones en la batería
 if(can>0){const x=mix(BARCO.x0,BARCO.x1,eio(pr(t,7.8,11.4)));c.save();c.globalAlpha*=can;c.fillStyle='#2c3440';c.beginPath();c.moveTo(x-46,BARCO.y);c.lineTo(x+46,BARCO.y);c.lineTo(x+38,BARCO.y+8);c.lineTo(x-40,BARCO.y+8);c.fill();c.fillRect(x-20,BARCO.y-12,30,12);c.fillRect(x-6,BARCO.y-24,8,12);c.fillRect(x+16,BARCO.y-20,6,8);
  c.fillStyle='rgba(120,120,130,.5)';for(let k=0;k<5;k++){c.beginPath();c.arc(x-2+k*10,BARCO.y-30-k*6,6+k*2,0,TAU);c.fill()}c.restore()}
 c.drawImage(PRIMER,0,0);
 if(can>0){canon(310,1720,1.35,can);canon(860,1770,1.0,can);
  // el disparo de aviso
  const tir=Math.exp(-((t-10.2)**2)*40);if(tir>.01){c.save();c.globalCompositeOperation='lighter';brillo(310+270*Math.cos(-.16)*1.35,1720-70,180,[255,220,160],tir*can);c.restore()}
  const hu=pr(t,10.2,11.6);if(hu>0&&hu<1){c.save();for(let k=0;k<8;k++){const q=hu,x=310+290+k*18*q*3,y=1640-k*12*q*3;c.fillStyle=`rgba(230,230,230,${.35*(1-q)*can})`;c.beginPath();c.arc(x,y,30+q*80+k*6,0,TAU);c.fill()}c.restore()}}
 // Manrique: la gran ventana del mirador, escondida en la roca, enmarca la vista
 if(ven>0){c.save();const m=mix(0,70,ven),top=mix(-200,420,ven),bot=mix(2100,1560,ven);
  c.beginPath();c.rect(-300,-300,1680,2520);c.moveTo(m+60,top);c.lineTo(1080-m-60,top);c.quadraticCurveTo(1080-m,top,1080-m,top+60);c.lineTo(1080-m,bot);c.lineTo(m,bot);c.lineTo(m,top+60);c.quadraticCurveTo(m,top,m+60,top);c.closePath();
  const g=c.createLinearGradient(0,0,1080,0);g.addColorStop(0,'#e8e2d6');g.addColorStop(.5,'#f4f0e8');g.addColorStop(1,'#d8d0c2');c.fillStyle=g;c.globalAlpha*=ven;c.fill('evenodd');
  // la madera del marco y la sombra de dentro
  c.strokeStyle='#4a3424';c.lineWidth=12;c.beginPath();c.moveTo(m+60,top);c.lineTo(1080-m-60,top);c.quadraticCurveTo(1080-m,top,1080-m,top+60);c.lineTo(1080-m,bot);c.lineTo(m,bot);c.lineTo(m,top+60);c.quadraticCurveTo(m,top,m+60,top);c.stroke();
  c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=30;c.stroke();
  // el techo curvo con su lámpara, típico de Manrique
  c.restore()}
 // El Río: el brazo de mar brilla y cruza el barco de La Graciosa
 if(rio>0){c.save();c.globalCompositeOperation='lighter';for(let k=0;k<90;k++){const q=k/90,x=mix(260,1080,q)+Math.sin(k*3.1)*20,y=mix(1180,1110,q)+Math.sin(q*6+t)*30+hs(k,41)*80;c.fillStyle=`rgba(180,235,255,${.35*rio*(.5+.5*Math.sin(t*4+k))})`;c.fillRect(x,y,10+hs(k,42)*18,2)}c.restore();
  const fe=eio(pr(t,16.0,19.4));const seg=fe*(FERRY.length-1),i=Math.min(FERRY.length-2,Math.floor(seg)),f=seg-i;const fx=mix(FERRY[i][0],FERRY[i+1][0],f),fy=mix(FERRY[i][1],FERRY[i+1][1],f),fs=mix(1.4,.4,fe);
  c.save();c.globalAlpha*=rio;c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=2*fs;c.beginPath();c.moveTo(fx+10*fs,fy);c.lineTo(fx+90*fs,fy+50*fs);c.moveTo(fx+10*fs,fy+4*fs);c.lineTo(fx+70*fs,fy+60*fs);c.stroke();
  c.fillStyle='#f4f4f4';c.beginPath();c.moveTo(fx-26*fs,fy);c.lineTo(fx+20*fs,fy-4*fs);c.lineTo(fx+16*fs,fy+8*fs);c.lineTo(fx-22*fs,fy+10*fs);c.fill();c.fillStyle='#2a6fb0';c.fillRect(fx-10*fs,fy-10*fs,20*fs,8*fs);c.restore();
  const tx=pr(t,16.4,17.2)*(1-pr(t,19.2,19.8));if(tx>0){c.save();c.globalAlpha*=tx;c.font="400 italic 76px 'Instrument Serif',serif";c.textAlign='center';c.fillStyle='rgba(255,255,255,.92)';c.shadowColor='rgba(0,30,60,.8)';c.shadowBlur=16;c.fillText('El Río',640,1300);c.restore()}}
 // las islas Chinijas, una a una
 if(isl>0){ISLAS.forEach(([x,y,n,hl],k)=>{const a=pr(t,19.9+k*.35,20.3+k*.35)*(1-pr(t,22.0,22.4));if(a<=0)return;c.save();c.globalCompositeOperation='lighter';brillo(x,y,40,[255,230,170],.8*a);c.restore();
  c.save();c.globalAlpha*=a;c.fillStyle='#fff6e0';c.beginPath();c.arc(x,y,5,0,TAU);c.fill();c.strokeStyle='rgba(255,246,224,.8)';c.lineWidth=2;c.beginPath();c.moveTo(x,y-8);c.lineTo(x,y-hl);c.stroke();
  c.font="600 26px 'Geist Mono',monospace";c.textAlign='center';c.fillStyle='#fff6e0';c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=8;c.fillText(n,Math.min(900,Math.max(160,x)),y-hl-12);c.restore()})}
 c.restore();
 finLuz=t>=K.nace-.2;
}
// ---------- intro propia: el faro de Alegranza parpadea en la noche, un destello por latido ----------
const D=1.6,LATS=[.6,1.5,2.4,3.2,3.7,4.2,4.55,4.85];
const CHISPAS=Array.from({length:60},()=>({a:rnd()*TAU,v:200+rnd()*700}));
function intro(t,tr){
 if(t>=4.6)return;
 const f=1-pr(t,3.6,4.6);
 c.save();
 // el mar de noche y la línea del horizonte
 c.globalAlpha=f;const g=c.createLinearGradient(0,HOR-300,0,1920);g.addColorStop(0,'#02040a');g.addColorStop(.25,'#060d1c');g.addColorStop(1,'#02060e');c.fillStyle=g;c.fillRect(0,0,W,H);
 c.globalCompositeOperation='lighter';
 let luz=0;LATS.forEach(b=>{luz=Math.max(luz,Math.exp(-((tr-b)**2)*40))});
 const fx=640,fy=HOR+10;
 // el haz que barre y el destello del faro
 c.save();c.translate(fx,fy);c.rotate(-Math.PI/2+Math.sin(tr*1.2)*1.2);const hz=c.createLinearGradient(0,0,0,-900);hz.addColorStop(0,`rgba(255,240,200,${.35*luz})`);hz.addColorStop(1,'rgba(255,240,200,0)');c.fillStyle=hz;c.beginPath();c.moveTo(0,0);c.lineTo(-90,-900);c.lineTo(90,-900);c.closePath();c.fill();c.restore();
 brillo(fx,fy,30+90*luz,[255,236,190],.25+.75*luz);
 // su reflejo en el agua
 for(let k=0;k<26;k++){const y=fy+12+k*k*1.2,w=8+k*3;c.fillStyle=`rgba(255,230,180,${.3*luz*(1-k/26)})`;c.fillRect(fx-w/2+Math.sin(tr*3+k)*6,y,w,2)}
 const bum=Math.exp(-((t-3.62)**2)*90);if(bum>.01){const RR=60+bum*900;const g2=c.createRadialGradient(fx,fy,0,fx,fy,RR);g2.addColorStop(0,`rgba(255,245,220,${bum})`);g2.addColorStop(.3,`rgba(255,220,160,${.6*bum})`);g2.addColorStop(1,'rgba(200,160,90,0)');c.fillStyle=g2;c.fillRect(fx-RR,fy-RR,2*RR,2*RR);
  for(const s of CHISPAS){const q=pr(t,3.6,4.4);c.globalAlpha=(1-q);c.drawImage(SP_CAL,fx+Math.cos(s.a)*s.v*q-6,fy+Math.sin(s.a)*s.v*q-6,12,12)}}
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
