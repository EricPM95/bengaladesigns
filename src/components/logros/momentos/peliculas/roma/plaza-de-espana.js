// ============================================================================
//  JUTRIP · Película del emblema oculto · PLAZA DE ESPAÑA
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: plaza-de-espana.mp3
//
//  Uso:
//    import { crearPelicula } from './plaza-de-espana.js';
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
 {a:4.4,b:7.4,sup:'Roma · 1598',txt:'El Tíber se desborda<br>y deja <i>una barca</i>.'},
 {a:8.0,b:11.4,sup:'Bernini · 1629',txt:'Padre e hijo<br>la vuelven <i>fuente</i>.'},
 {a:12.0,b:15.4,sup:'1725',txt:'<i>135 escalones</i><br>hacia el cielo.'},
 {a:16.0,b:19.3,sup:'En primavera',txt:'Se llenan<br>de <i>azaleas</i>.'},
 {a:19.9,b:22.5,sup:'Arriba del todo',txt:'la <i>Trinità dei Monti</i><br>te espera.'}];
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
export const EMBLEMA = 'plaza_de_espana';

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
// ---------- la Plaza de España: un libro de papel que se despliega (pop-up) ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false,IGL=[540,700];
const CEN=()=>finLuz?IGL:[CX,960];
const bk=x=>{const c1=1.9,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};   // rebote del papel al levantarse
const PAP=document.createElement('canvas');PAP.width=540;PAP.height=960;{const x=PAP.getContext('2d');for(let i=0;i<7000;i++){x.fillStyle=rnd()<.5?`rgba(90,60,30,${rnd()*.06})`:`rgba(255,255,255,${rnd()*.08})`;x.fillRect(rnd()*540,rnd()*960,1+rnd()*2,1+rnd()*2)}}
// la cámara: primero abajo (la barca), luego sube y se abre a toda la escalinata, y al final se acerca a la iglesia
function cam(t){const a=eio(pr(t,11.6,15.4)),b=eio(pr(t,19.6,22.3));
 const S=mix(mix(1.35,.95,a),1.12,b),fy=mix(mix(1640,1180,a),930,b),sy=mix(mix(1200,1150,a),1040,b);return{S,fy,sy}}
const MW=(p,C)=>[(p[0]-540)*C.S+540,(p[1]-C.fy)*C.S+C.sy];
// capa de papel que se levanta desde su base (y0) con sombra
function capa(t,t0,yb,dibu,col,sombra=.28,dur=.55){const k=pr(t,t0,t0+dur);if(k<=0)return 0;const s=Math.max(0,bk(k));
 c.save();c.translate(0,yb);c.scale(1,s);c.translate(0,-yb);c.shadowColor=`rgba(70,35,20,${sombra})`;c.shadowBlur=16;c.shadowOffsetY=7;c.fillStyle=col;c.beginPath();dibu();c.fill();c.restore();return k}
const R=(x0,y0,x1,y1)=>()=>c.rect(x0,y0,x1-x0,y1-y0);
// casas de los lados
const CASAS=[[-20,900,150,'#D9A066',3],[120,1010,260,'#C8734A',4],[-30,1230,200,'#E8B865',3],[880,940,1100,'#E1A35F',3],[820,1060,960,'#CC7A52',4],[880,1260,1110,'#E9BE6B',3]];
// escalones: 45 tiras (3 escalones cada una), ancho según la altura, con dos rellanos curvos
const TERR=[{y:1374,rx:340,ry:30,t:13.0},{y:1078,rx:310,ry:28,t:14.0},{y:826,rx:290,ry:22,t:14.9}];
const ESC=[];{let i=0;for(let y=1500;y>830;y-=15.2){if(TERR.some(T=>Math.abs(y-T.y)<T.ry+4))continue;let w;
 if(y>1374)w=mix(720,580,(1500-y)/126);else if(y>1078)w=mix(560,450,(1374-y)/296);else w=mix(440,390,(1078-y)/252);
 w+=24*Math.sin((y-830)*.022);ESC.push({y,w,t:12.0+i*.072,div:y<1350});i++}}
const MACETAS=[];ESC.forEach((e,i)=>{if(i%3===1)for(const sd of[-1,1])MACETAS.push({x:540+sd*(e.w/2+16),y:e.y-6,t:16.0+((ESC.length-1-i)/(ESC.length-1))*2.2+(sd>0?.08:0),flores:Array.from({length:7},()=>[(rnd()-.5)*26,-8-rnd()*18,4+rnd()*4])})});
const PETALOS=Array.from({length:60},()=>({x:rnd()*W,y:rnd()*H,v:30+rnd()*50,s:4+rnd()*4,ph:rnd()*TAU}));
const OLAS=[0,1,2].map(i=>({a:rnd()*TAU,f:.008+i*.003,c:['#5D8FB5','#7BA9C9','#9CC3DA'][i]}));
const CHORRO=Array.from({length:70},()=>({o:rnd(),lado:rnd()<.5?-1:1,v:.8+rnd()*.4,tipo:rnd()<.4?0:1}));
function cielo(t){const tor=1-pr(t,7.2,9.5);const g=c.createLinearGradient(0,0,0,H);
 g.addColorStop(0,tor>0?`rgb(${mix(150,96,tor)|0},${mix(196,112,tor)|0},${mix(226,134,tor)|0})`:'#96C4E2');g.addColorStop(.55,tor>0?`rgb(${mix(246,140,tor)|0},${mix(214,150,tor)|0},${mix(190,170,tor)|0})`:'#F6D6BE');g.addColorStop(1,'#F9E6CC');c.fillStyle=g;c.fillRect(0,0,W,H);const os=1-pr(t,3.6,4.4);if(os>0){c.fillStyle=`rgba(8,8,14,${os})`;c.fillRect(0,0,W,H)}}
function basilica(t){}
function arena(t){}
function suelo(t){}
function perlas(t){
 if(t<3.55){finLuz=false;return}
 const C=cam(t),ap=pr(t,3.6,4.4);
 c.save();c.globalAlpha=ap;c.translate(540,C.sy);c.scale(C.S,C.S);c.translate(-540,-C.fy);
 // nubes de papel
 for(let i=0;i<4;i++){const x=((i*290+t*14)%1500)-200,y=560+i*70;capa(t,4.0+i*.2,y+30,()=>{c.ellipse(x,y,120,34,0,0,TAU);c.ellipse(x+70,y-14,80,30,0,0,TAU)},'rgba(255,250,244,.9)',.12)}
 // la iglesia de la Trinità dei Monti con sus dos campanarios y el obelisco
 const il=pr(t,19.9,21.4);
 capa(t,14.6,820,()=>{c.rect(380,530,70,290);c.rect(630,530,70,290);c.moveTo(372,532);c.lineTo(415,468);c.lineTo(458,532);c.moveTo(622,532);c.lineTo(665,468);c.lineTo(708,532)},'#EADCC4',.3,.7);
 capa(t,14.8,820,()=>{c.rect(446,610,188,210);c.moveTo(440,612);c.lineTo(540,560);c.lineTo(640,612)},'#F3E8D4',.3,.7);
 if(pr(t,15.0,15.6)>0){c.save();c.globalAlpha=ap*pr(t,15.0,15.6);c.fillStyle='rgba(120,90,60,.55)';for(const x of[397,647]){c.beginPath();c.moveTo(x,620);c.lineTo(x,595);c.arc(x+18,595,18,Math.PI,0);c.lineTo(x+36,620);c.fill()}
  c.fillStyle=`rgba(${mix(90,255,il)|0},${mix(65,215,il)|0},${mix(45,140,il)|0},.85)`;c.beginPath();c.moveTo(520,820);c.lineTo(520,760);c.arc(540,760,20,Math.PI,0);c.lineTo(560,820);c.fill();
  c.beginPath();c.arc(540,660,22,0,TAU);c.fill();c.restore()}
 capa(t,15.2,830,()=>{c.moveTo(530,830);c.lineTo(533,600);c.lineTo(540,580);c.lineTo(547,600);c.lineTo(550,830);c.rect(520,812,40,18)},'#E4D6BE',.35,.6);
 // las casas de colores
 CASAS.forEach(([x0,y0,x1,col,n],i)=>{capa(t,3.9+i*.18,1900,R(x0,y0,x1,2400),col,.3);const k=pr(t,4.4+i*.18,5);if(k>0){c.save();c.globalAlpha=ap*k;c.fillStyle='#4E7A5A';for(let r=0;r<n;r++)for(let q=0;q<2;q++){const wx=mix(x0,x1,.25+q*.38),wy=y0+60+r*150;c.fillRect(wx,wy,34,64);c.fillStyle='rgba(30,20,10,.25)';c.fillRect(wx+3,wy+3,28,58);c.fillStyle='#4E7A5A'}
  c.fillStyle='rgba(120,50,30,.6)';c.fillRect(x0-6,y0-14,x1-x0+12,14);c.restore()}});
 // el suelo de la plaza
 capa(t,3.8,1900,R(-200,1500,1280,2400),'#DCCBAA',.2);
 // la escalinata: tira a tira, de abajo arriba
 for(const T of TERR){capa(t,T.t,T.y+T.ry,()=>c.ellipse(540,T.y,T.rx,T.ry,0,0,TAU),'#F2E8D4',.3,.5);const k=pr(t,T.t+.3,T.t+.7);if(k>0){c.save();c.globalAlpha=ap*k;c.strokeStyle='#CDBB9A';c.lineWidth=7;c.beginPath();c.ellipse(540,T.y-6,T.rx,T.ry,0,Math.PI*.05,Math.PI*.95);c.stroke();c.fillStyle='#D8C7A6';for(let q=0;q<=12;q++){const a=Math.PI*(.08+q*.84/12);c.fillRect(540+Math.cos(a)*T.rx-3,T.y-6+Math.sin(a)*T.ry-14,6,14)}c.restore()}}
 for(const e of ESC){capa(t,e.t,e.y+14,R(540-e.w/2,e.y,540+e.w/2,e.y+14),'#EFE3CC',.22,.4);const k=pr(t,e.t+.2,e.t+.5);if(k>0){c.save();c.globalAlpha=ap*k;c.fillStyle='rgba(150,120,90,.35)';c.fillRect(540-e.w/2,e.y+9,e.w,5);c.restore()}}
 const nb=pr(t,14.6,15.4);if(nb>0){c.save();c.globalAlpha=ap*nb;c.strokeStyle='#CDBB9A';c.lineWidth=10;c.lineCap='round';for(const sd of[-1,1]){c.beginPath();ESC.forEach((e,i)=>{const x=540+sd*(e.w/2+4);i?c.lineTo(x,e.y):c.moveTo(x,e.y)});c.stroke()}
  c.lineWidth=8;for(const[y0,y1]of[[1350,1104],[1052,846]]){c.beginPath();c.moveTo(540,y0);c.lineTo(540,y1);c.stroke()}c.restore()}
 // el contador de escalones
 const ck=pr(t,12.0,15.2);if(ck>0&&t<16.2){c.save();c.globalAlpha=ap*pr(t,12,12.4)*(1-pr(t,15.6,16.2));c.font="600 44px 'Geist Mono',monospace";c.textAlign='left';c.fillStyle='#8A4B2C';const i=Math.min(ESC.length-1,Math.floor(ck*ESC.length));c.fillText(String(Math.min(135,Math.round(ck*135))),540+ESC[i].w/2+40,ESC[i].y+8);c.restore()}
 // la inundación de 1598: el agua sube, trae la barca y se va
 const ag=pr(t,4.6,6.0)*(1-pr(t,7.0,8.2));
 OLAS.forEach((o,i)=>{if(ag<=0)return;const yb=mix(1910,1560+i*50,ag);c.save();c.shadowColor='rgba(30,50,80,.3)';c.shadowBlur=14;c.shadowOffsetY=6;c.fillStyle=o.c;c.beginPath();c.moveTo(-200,1950);for(let x=-200;x<=1280;x+=30)c.lineTo(x,yb+Math.sin(x*o.f+t*1.6+o.a)*12);c.lineTo(1280,1950);c.closePath();c.fill();c.restore()});
 // la fuente: el estanque y la barca de Bernini
 const pz=capa(t,8.4,1790,()=>c.ellipse(540,1752,300,46,0,0,TAU),'#6FA3C2',.25);
 if(pz>0){c.save();c.globalAlpha=ap*pz;c.strokeStyle='#E8DEC8';c.lineWidth=12;c.beginPath();c.ellipse(540,1752,300,46,0,0,TAU);c.stroke();c.restore()}
 const bx=mix(-260,540,eo(pr(t,4.8,7.0))),by=mix(1520,1700,eo(pr(t,6.8,8.0)))+Math.sin(t*2.4)*6*(1-pr(t,7.6,8.2)),rot=Math.sin(t*1.8)*.05*(1-pr(t,7.6,8.2))+.04*pr(t,7.6,8.2);
 const mar=pr(t,8.2,9.4);
 if(t>4.8){c.save();c.globalAlpha=ap;c.translate(bx,by);c.rotate(rot);c.shadowColor='rgba(60,30,20,.35)';c.shadowBlur=16;c.shadowOffsetY=8;
  c.fillStyle=`rgb(${mix(138,236,mar)|0},${mix(90,226,mar)|0},${mix(58,206,mar)|0})`;c.beginPath();c.moveTo(-210,-40);c.quadraticCurveTo(-170,40,-60,46);c.lineTo(60,46);c.quadraticCurveTo(170,40,210,-40);c.quadraticCurveTo(120,-6,0,-8);c.quadraticCurveTo(-120,-6,-210,-40);c.fill();
  c.shadowColor='transparent';c.strokeStyle=`rgba(${mix(90,170,mar)|0},${mix(55,150,mar)|0},${mix(30,120,mar)|0},.7)`;c.lineWidth=3;c.beginPath();c.moveTo(-160,14);c.quadraticCurveTo(0,30,160,14);c.stroke();
  if(mar>0){c.fillStyle=`rgba(200,180,140,${mar})`;for(const sx of[-110,110]){c.beginPath();c.arc(sx,12,13,0,TAU);c.fill();c.fillStyle=`rgba(255,220,140,${mar})`;c.beginPath();c.arc(sx,12,7,0,TAU);c.fill();c.fillStyle=`rgba(200,180,140,${mar})`}}
  c.restore()}
 // los chorros de agua
 const ch=pr(t,9.2,10.0);if(ch>0){c.save();c.globalAlpha=ap*ch;for(const q of CHORRO){const u=((t*q.v*.6+q.o)%1);let x,y;
   if(q.tipo){x=540+q.lado*u*120;y=1690-Math.sin(u*Math.PI)*110}else{x=540+q.lado*(200+u*60);y=1700+u*u*60}c.drawImage(SP_AGU,x-7,y-7,14,14);c.fillStyle='rgba(235,248,255,.8)';c.beginPath();c.arc(x,y,3,0,TAU);c.fill()}c.restore()}
 // las azaleas en primavera
 for(const m of MACETAS){const k=capa(t,m.t,m.y+10,R(m.x-12,m.y-8,m.x+12,m.y+10),'#B5603A',.25,.4);if(k<=0)continue;
  capa(t,m.t+.12,m.y-4,()=>c.arc(m.x,m.y-14,17,0,TAU),'#3E6B3F',.2,.4);
  const f=bk(pr(t,m.t+.3,m.t+.8));if(f>0){c.save();c.globalAlpha=ap;for(const[dx,dy,r]of m.flores){c.fillStyle='#F29AB5';c.beginPath();c.arc(m.x+dx,m.y+dy,r*f,0,TAU);c.fill();c.fillStyle='rgba(255,230,240,.8)';c.beginPath();c.arc(m.x+dx-1,m.y+dy-1,r*.35*f,0,TAU);c.fill()}c.restore()}}
 c.restore();
 // pétalos que vuelan (en pantalla)
 const pe=pr(t,16.6,17.6)*(1-pr(t,K.nace,K.nace+.5));if(pe>0){c.save();c.globalAlpha=pe*.85;c.fillStyle='#F6A9C0';for(const p of PETALOS){const y=(p.y+t*p.v)%H,x=p.x+Math.sin(t*1.3+p.ph)*40;c.save();c.translate(x,y);c.rotate(t*2+p.ph);c.beginPath();c.ellipse(0,0,p.s*1.6,p.s,0,0,TAU);c.fill();c.restore()}c.restore()}
 // la iglesia se ilumina y repican las campanas
 if(il>0){const[x,y]=MW([540,700],C);c.save();c.globalCompositeOperation='lighter';const r=80+il*260;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,240,200,${.7*il})`);g.addColorStop(1,'rgba(255,190,120,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
 IGL=MW([540,720],C);
 // grano de papel por encima
 c.save();c.globalAlpha=ap*.8;c.drawImage(PAP,0,0,W,H);c.restore();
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
 const cx=540,yb=1360,sh=58;
 for(let i=0;i<8;i++){const k=pr(tr,LATS[i]-.05,LATS[i]+.25);if(k<=0)continue;const y=yb-i*sh,w=mix(420,200,i/7)*eo(k);c.strokeStyle=O(.5+.5*(i===n-1?lat:.2));c.lineWidth=4;c.beginPath();c.moveTo(cx-w,y);c.lineTo(cx+w,y);c.lineTo(cx+w,y-sh*.55);c.stroke();c.beginPath();c.moveTo(cx-w,y);c.lineTo(cx-w,y-sh*.55);c.stroke()}
 const ig=eo(pr(t,3.1,3.5));if(ig>0){const y=yb-8*sh;c.strokeStyle=OB(.9*ig);c.lineWidth=3;c.strokeRect(cx-70,y-90,140,90);c.strokeRect(cx-110,y-150,36,150);c.strokeRect(cx+74,y-150,36,150);c.beginPath();c.moveTo(cx-114,y-150);c.lineTo(cx-92,y-180);c.lineTo(cx-70,y-150);c.moveTo(cx+70,y-150);c.lineTo(cx+92,y-180);c.lineTo(cx+114,y-150);c.stroke()}
 brillo(cx,yb-n*sh,120+lat*110,.3+.4*lat);
 estalla(cx,yb-8*sh-60);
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
 // columna de luz que sube desde la iglesia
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
