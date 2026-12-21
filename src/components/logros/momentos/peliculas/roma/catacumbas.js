// ============================================================================
//  JUTRIP · Película del emblema oculto · CATACUMBAS
//  Toda la película se dibuja en un <canvas>. Sin dependencias. El sonido va aparte: catacumbas.mp3
//
//  Uso:
//    import { crearPelicula } from './catacumbas.js';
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
 {a:4.4,b:7.4,sup:'Vía Apia · siglo II',txt:'Bajo los campos,<br>empiezan a <i>excavar</i>.'},
 {a:8.0,b:11.4,sup:'Cuatro pisos',txt:'Veinte kilómetros<br>de <i>galerías</i>.'},
 {a:12.0,b:15.4,sup:'Medio millón',txt:'de cristianos<br><i>descansan aquí</i>.'},
 {a:16.0,b:19.3,sup:'En la roca',txt:'Un pez y un ancla:<br><i>señales de fe</i>.'},
 {a:19.9,b:22.5,sup:'Siglo III',txt:'Y al fondo,<br>la <i>Cripta de los Papas</i>.'}];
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
export const EMBLEMA = 'catacumbas';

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
// ---------- las Catacumbas de San Calixto: bajamos bajo la Vía Apia, la red de galerías crece y la recorremos con un candil ----------
const CX=540,CY=960,OA=380,OB=380,ZM=1;
let t_actual=0,ZC=1,finLuz=false,CRIPTA=[540,900];
const CEN=()=>finLuz?CRIPTA:[CX,960];
// --- 1) el corte del terreno: la superficie (Vía Apia) y los estratos de toba ---
const ESTR=Array.from({length:150},()=>[rnd()*W,rnd()*900,rnd()*1.6+.4,rnd()*TAU]);
const CAPAS=[[0,'#3A2A1E'],[60,'#4E3624'],[150,'#6A4730'],[330,'#7A5236'],[520,'#86593A'],[700,'#6E4A30'],[900,'#5A3C27']];
const ONDA=CAPAS.map(()=>({a:rnd()*TAU,b:rnd()*TAU,f:.004+rnd()*.004}));
const PINOS=[[90,1],[260,.8],[820,1.1],[1000,.85]],CIPR=[[180,.9],[700,1],[930,.8]];
// la red de galerías: 4 pisos, laberinto en rejilla que crece desde la escalera
const NIV=[260,430,590,750],CEL=36,NX=27;
const RED=[];             // segmentos {x0,y0,x1,y1,t}
const PUNTOS=[];          // tumbas (luces diminutas)
NIV.forEach((dy,n)=>{
 const filas=3,vis=new Set(),cola=[[13,1,0]];vis.add('13,1');const t0=8.0+n*.55;
 while(cola.length){const i=Math.floor(rnd()*Math.min(cola.length,3));const[x,y,d]=cola.splice(cola.length-1-i,1)[0];
  for(const[dx,dy2]of[[1,0],[-1,0],[0,1],[0,-1]].sort(()=>rnd()-.5)){const nx=x+dx,ny=y+dy2;if(nx<0||nx>=NX||ny<0||ny>=filas||vis.has(nx+','+ny))continue;if(rnd()<.18)continue;
   vis.add(nx+','+ny);cola.push([nx,ny,d+1]);RED.push({n,x0:x,y0:y,x1:nx,y1:ny,dy,t:t0+d*.065});
   for(let k=0;k<2;k++)PUNTOS.push({n,x:mix(x,nx,rnd()),y:mix(y,ny,rnd()),dy,o:rnd()*.6,ph:rnd()*TAU})}}});
const ESCAL=NIV.map((dy,n)=>({dy0:n?NIV[n-1]:0,dy1:dy,t:n?7.6+n*.55:5.2}));
// --- 2) la galería en primera persona: paredes de toba llenas de nichos (lóculos) ---
const VP=[540,930],FZ=330;
const P3=(X,Y,z)=>[VP[0]+X*FZ/z,VP[1]+Y*FZ/z];
const SEG=Array.from({length:40},(_,i)=>({z:i*.55,jy:[0,1,2,3].map(()=>(rnd()-.5)*.06),L:[0,1,2,3].map(()=>({tipo:rnd()<.45?1:0,ins:rnd()<.3,j:rnd(),rota:rnd()<.12})),R:[0,1,2,3].map(()=>({tipo:rnd()<.45?1:0,ins:rnd()<.3,j:rnd(),rota:rnd()<.12}))})).map((s,i)=>(s.i=i,s.P=Array.from({length:36},()=>({sd:rnd()<.5?-1:1,y:mix(-.92,1.1,rnd()),f:rnd(),r:.004+rnd()*.012})),s));
const vn2=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),sx=(x-xi)*(x-xi)*(3-2*(x-xi)),sy=(y-yi)*(y-yi)*(3-2*(y-yi));return mix(mix(h2(xi,yi),h2(xi+1,yi),sx),mix(h2(xi,yi+1),h2(xi+1,yi+1),sx),sy)};
const h2=(x,y)=>{let h=(Math.imul(x+11,374761393)+Math.imul(y+3,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h&0xffff)/65535};
const ROWS=[[-.78,-.5],[-.38,-.12],[.02,.28],[.42,.66]];
const PEZ=[[0,0],[.06,-.05],[.16,-.07],[.28,-.04],[.34,0],[.28,.04],[.16,.07],[.06,.05],[0,0],[-.05,-.05],[-.05,.05],[0,0]];
const ANCLA=[[.48,-.12],[.48,.1],[.4,.06],[.48,.1],[.56,.06],[.48,.1],[.48,-.12],[.44,-.1],[.52,-.1]];
const NOMBRES=['ΑΝΤΕΡΩΣ · ΕΠΙ','ΦΑΒΙΑΝΟΣ · ΕΠΙ · ΜΡ','ΛΟΥΚΙΣ','ΕΥΤΥΧΙΑΝΟΣ · ΕΠΙ'];
function cielo(t){c.fillStyle='#05060A';c.fillRect(0,0,W,H)}
function basilica(t){}
function arena(t){}
function suelo(t){}
function corte(t){
 const a=pr(t,3.6,4.5)*(1-pr(t,12.9,13.5));if(a<=0)return;
 const baja=eio(pr(t,4.2,7.6)),G=mix(1320,560,baja);           // la línea del suelo sube: nos metemos bajo tierra
 const zoom=ei(pr(t,12.2,13.5)),zx=540,zy=G+NIV[1]+CEL;            // al final nos metemos en una galería del 2º piso
 c.save();c.globalAlpha=a;c.translate(zx,zy);c.scale(1+zoom*7,1+zoom*7);c.translate(-zx,-zy);
 // el cielo nocturno sobre la Vía Apia
 let g=c.createLinearGradient(0,G-900,0,G);g.addColorStop(0,'#070A1C');g.addColorStop(1,'#1E2440');c.fillStyle=g;c.fillRect(-200,G-1400,W+400,1400);
 for(const[x,y,r,f]of ESTR){if(G-y<G-1400)continue;c.fillStyle=`rgba(230,235,255,${.3+.4*Math.abs(Math.sin(t+f))})`;c.fillRect(x,G-900+y,r,r)}
 c.fillStyle='rgba(240,235,210,.9)';c.beginPath();c.arc(860,G-640,34,0,TAU);c.fill();
 // siluetas: pinos piñoneros, cipreses y la tumba redonda de Cecilia Metela
 c.fillStyle='#0B0C14';
 for(const[x,s]of PINOS){c.fillRect(x-5*s,G-150*s,10*s,150*s);c.beginPath();c.ellipse(x,G-160*s,90*s,34*s,0,0,TAU);c.fill();c.beginPath();c.ellipse(x-30*s,G-150*s,50*s,22*s,0,0,TAU);c.fill()}
 for(const[x,s]of CIPR){c.beginPath();c.moveTo(x-16*s,G);c.quadraticCurveTo(x-20*s,G-120*s,x,G-230*s);c.quadraticCurveTo(x+20*s,G-120*s,x+16*s,G);c.fill()}
 c.fillRect(420,G-110,240,110);c.fillRect(400,G-118,280,12);c.fillRect(440,G-150,200,34);
 c.strokeStyle='rgba(200,190,160,.25)';c.lineWidth=2;for(let i=0;i<14;i++){c.beginPath();c.moveTo(i*80,G+2);c.lineTo(i*80+60,G+2);c.stroke()}
 // los estratos de la tierra
 for(let i=0;i<CAPAS.length;i++){const[dy,col]=CAPAS[i],o=ONDA[i];c.fillStyle=col;c.beginPath();c.moveTo(-200,G+1600);for(let x=-200;x<=W+200;x+=30)c.lineTo(x,G+dy+(i?Math.sin(x*o.f+o.a)*14+Math.sin(x*o.f*2.3+o.b)*6:0));c.lineTo(W+200,G+1600);c.closePath();c.fill()}
 c.fillStyle='rgba(0,0,0,.25)';for(let k=0;k<160;k++){const x=(k*137.3)%W,y=G+40+((k*89.1)%1100);c.fillRect(x,y,3,2)}
 // las galerías: huecos excavados en la toba, con la luz de los candiles dentro
 const ox=540-13*CEL;
 c.save();c.lineCap='round';c.lineJoin='round';
 for(const e of ESCAL){const k=pr(t,e.t,e.t+.6);if(k<=0)continue;const y0=G+e.dy0+(e.dy0?CEL*.5:0),y1=G+e.dy1+CEL*.5,yk=mix(y0,y1,k);   // escalera tallada en diagonal
  c.save();c.beginPath();c.rect(0,y0-4,W,yk-y0+8);c.clip();c.fillStyle='#140B06';c.beginPath();c.moveTo(512,y0);c.lineTo(548,y0);c.lineTo(572,y1);c.lineTo(536,y1);c.closePath();c.fill();
  c.strokeStyle='rgba(255,170,90,.35)';c.lineWidth=2;for(let y=y0+8;y<y1;y+=11){const x=mix(512,536,(y-y0)/(y1-y0));c.beginPath();c.moveTo(x+4,y);c.lineTo(x+30,y);c.stroke()}c.restore()}
 for(const s of RED){const k=pr(t,s.t,s.t+.22);if(k<=0)continue;const x0=ox+s.x0*CEL,y0=G+s.dy+s.y0*CEL,x1=ox+mix(s.x0,s.x1,k)*CEL,y1=G+s.dy+mix(s.y0,s.y1,k)*CEL;
  c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.strokeStyle='rgba(30,18,10,.55)';c.lineWidth=30;c.stroke();c.strokeStyle='#160C07';c.lineWidth=22;c.stroke()}
 c.globalCompositeOperation='lighter';
 for(const s of RED){const k=pr(t,s.t,s.t+.22);if(k<=0)continue;const x0=ox+s.x0*CEL,y0=G+s.dy+s.y0*CEL,x1=ox+mix(s.x0,s.x1,k)*CEL,y1=G+s.dy+mix(s.y0,s.y1,k)*CEL;
  c.beginPath();c.moveTo(x0,y0+3);c.lineTo(x1,y1+3);c.strokeStyle='rgba(255,150,70,.16)';c.lineWidth=12;c.stroke();
  if(k<1){c.globalAlpha=a;c.drawImage(SP_CAL,x1-18,y1-18,36,36);c.globalCompositeOperation='source-over';
   for(let i=0;i<7;i++){const q=((t*2.6+i/7)%1);c.fillStyle=`rgba(150,105,65,${.9*(1-q)})`;c.fillRect(x1+Math.sin(i*2.3+t*7)*12,y1+q*26,3,3)}c.globalCompositeOperation='lighter'}}
 c.restore();c.save();c.globalCompositeOperation='lighter';
 // medio millón de tumbas: luces diminutas por todas las galerías
 const tk=pr(t,11.2,12.4);if(tk>0)for(const p of PUNTOS){const k=pr(tk,p.o*.6,p.o*.6+.4);if(k<=0)continue;c.globalAlpha=a*k*(.5+.4*Math.sin(t*3+p.ph));c.drawImage(SP_PAL,ox+p.x*CEL-5,G+p.dy+p.y*CEL-5,10,10)}
 c.restore();
 // los pisos
 const lk=pr(t,8.4,9.4);if(lk>0){c.font="600 26px 'Geist Mono',monospace";c.textAlign='left';c.fillStyle=`rgba(243,216,143,${.85*lk})`;['I','II','III','IV'].forEach((r,i)=>c.fillText(r,26,G+NIV[i]+CEL*1.3));
  const k2=pr(t,10.2,11);c.textAlign='right';c.fillStyle=`rgba(243,216,143,${.9*k2})`;c.fillText('20 km · −20 m',1050,G+NIV[3]+CEL*4)}
 c.restore();
}
function galeria(t){
 const a=pr(t,13.0,13.8);if(a<=0)return;
 const trav=Math.max(0,(t-13.0)*.34)+.6*eio(pr(t,19.9,22.3));
 const fl=.88+.12*Math.sin(t*19)*Math.sin(t*6.1)+.05*Math.sin(t*37);
 const cr=pr(t,19.9,21.6);                                     // la cripta al fondo
 const zC=5.6-trav;                                            // la puerta de la cripta
 c.save();c.globalAlpha=a;c.fillStyle='#050302';c.fillRect(0,0,W,H);
 const luzZ=z=>fl*1.25/(1+(z*1.35)**2);
 const W0=.52,Ytop=-.95,Yfl=1.15;
 const col=(b,r0,g0,b0)=>`rgb(${Math.min(255,r0*b)|0},${Math.min(255,g0*b)|0},${Math.min(255,b0*b)|0})`;
 // la puerta de la cripta, iluminada desde dentro
 if(cr>0&&zC>.3){const[a1,b1]=P3(-W0,Ytop,zC),[a2,b2]=P3(W0,Yfl,zC);const g=c.createRadialGradient((a1+a2)/2,(b1+b2)/2,10,(a1+a2)/2,(b1+b2)/2,(a2-a1));g.addColorStop(0,`rgba(255,236,190,${cr})`);g.addColorStop(1,`rgba(255,170,80,${.8*cr})`);c.fillStyle=g;c.fillRect(a1,b1,a2-a1,b2-b1);
  c.save();c.globalAlpha=a*cr;c.fillStyle='rgba(120,70,30,.7)';c.textAlign='center';NOMBRES.forEach((n,i)=>{c.font=`600 ${Math.max(8,(a2-a1)*.075)|0}px Georgia,serif`;c.fillText(n,(a1+a2)/2,mix(b1,b2,.3+i*.14))});c.restore();CRIPTA=[(a1+a2)/2,(b1+b2)/2]}
 // segmentos de lejos a cerca
 const vis=[];for(const s of SEG){const z1=s.z-trav,z2=s.z+.55-trav;if(z2<.2||z1>Math.min(9,cr>0?zC:9))continue;vis.push([Math.max(.2,z1),z2,s])}
 vis.sort((p,q)=>q[0]-p[0]);
 for(const[z1,z2r,s]of vis){const z2=Math.min(z2r,cr>0?zC:99);const zn=z1,zf=z2,b=luzZ((zn+zf)/2),fe=Math.max(0,1-(zn+zf)/2/8.5);
  const quad=(pts,fill)=>{c.beginPath();pts.forEach(([X,Y,z],i)=>{const[p,q]=P3(X,Y,z);i?c.lineTo(p,q):c.moveTo(p,q)});c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=fill;c.lineWidth=1;c.stroke()};
  for(let zi=0;zi<4;zi++){const za=mix(zn,zf,zi/4),zb=mix(zn,zf,(zi+1)/4),bb=luzZ((za+zb)/2)*Math.max(0,1-(za+zb)/2/8.5);for(let xi=0;xi<3;xi++){const xa=mix(-W0,W0,xi/3),xb=mix(-W0,W0,(xi+1)/3),n1=h2(s.i*4+zi,xi+90),n2=h2(s.i*4+zi,xi+120);
   quad([[xa,Ytop,zb],[xb,Ytop,zb],[xb,Ytop,za],[xa,Ytop,za]],col(bb*.45*(.9+.15*n1),125,82,55));quad([[xa,Yfl,zb],[xb,Yfl,zb],[xb,Yfl,za],[xa,Yfl,za]],col(bb*.7*(.9+.14*n2),118,84,58))}}
  for(const sd of[-1,1]){
   const NZ=(zn+zf)>3?3:6,NY=(zn+zf)>3?8:16;
   for(let zi=0;zi<NZ;zi++){const za=mix(zn,zf,zi/NZ),zb=mix(zn,zf,(zi+1)/NZ),bb=luzZ((za+zb)/2)*Math.max(0,1-(za+zb)/2/8.5),zw=(za+zb)/2+trav;
    for(let yi=0;yi<NY;yi++){const ya=mix(Ytop,Yfl,yi/NY),yb=mix(Ytop,Yfl,(yi+1)/NY),nz=vn2(zw*5+(sd>0?40:0),(ya+yb)*3.5)*.65+vn2(zw*14+9,(ya+yb)*9)*.35;
     quad([[sd*W0,ya,zb],[sd*W0,yb,zb],[sd*W0,yb,za],[sd*W0,ya,za]],col(bb*(sd<0?.8:.66)*(.8+.32*nz),156,100,60))}}
   for(const p of s.P)if(p.sd===sd){const z=mix(zn,zf,p.f);if(z<.25)continue;const[x,y]=P3(sd*W0,p.y,z);c.fillStyle=`rgba(25,14,8,${.55*Math.min(1,luzZ(z)*1.5)})`;c.beginPath();c.ellipse(x,y,p.r*FZ/z*.4,p.r*FZ/z,0,0,TAU);c.fill()}
   const L=sd<0?s.L:s.R;ROWS.forEach(([y00,y10],r)=>{const y0=y00+s.jy[r],y1=y10+s.jy[r]*.5;const q=L[r],u0=mix(zn,zf,.1+q.j*.04),u1=mix(zn,zf,.9-q.j*.05);if(u1<=.2)return;
    const bq=luzZ((u0+u1)/2)*Math.max(0,1-(u0+u1)/2/8.5),X2=sd*(W0+.17);
    const boca=[[sd*W0,y0,u1],[sd*W0,y1,u1],[sd*W0,y1,u0],[sd*W0,y0,u0]];
    if(q.tipo&&!q.rota){quad(boca,col(bq*.62*(.85+.2*q.j),205,192,165));
     c.strokeStyle=col(bq*.35,90,70,50);c.lineWidth=Math.max(.6,FZ/u0*.003);c.beginPath();boca.forEach(([X,Y,z],i)=>{const[p,qq]=P3(X,Y,z);i?c.lineTo(p,qq):c.moveTo(p,qq)});c.closePath();c.stroke();
     if(q.ins){c.strokeStyle=col(bq*.6,90,70,50);c.lineWidth=Math.max(.6,FZ/u0*.004);c.beginPath();for(let k=0;k<2;k++){const yy=mix(y0,y1,.38+k*.26),[p0,q0]=P3(sd*W0,yy,mix(u0,u1,.2)),[p1,q1]=P3(sd*W0,yy,mix(u0,u1,.2+.5*q.j+.2));c.moveTo(p0,q0);c.lineTo(p1,q1)}c.stroke()}}
    else{c.save();c.beginPath();boca.forEach(([X,Y,z],i)=>{const[p,qq]=P3(X,Y,z);i?c.lineTo(p,qq):c.moveTo(p,qq)});c.closePath();c.clip();
     quad([[X2,y0,u1],[X2,y1,u1],[X2,y1,u0],[X2,y0,u0]],col(bq*.16,90,58,36));                 // el fondo del nicho
     quad([[sd*W0,y0,u1],[X2,y0,u1],[X2,y0,u0],[sd*W0,y0,u0]],col(bq*.08,90,58,36));            // el techo del nicho, en sombra
     quad([[sd*W0,y1,u1],[X2,y1,u1],[X2,y1,u0],[sd*W0,y1,u0]],col(bq*.5,150,100,62));           // el borde de abajo, iluminado
     quad([[sd*W0,y0,u1],[X2,y0,u1],[X2,y1,u1],[sd*W0,y1,u1]],col(bq*.36,150,100,62));          // el lado del fondo
     if(q.rota)quad([[sd*W0,mix(y0,y1,.45),u1],[sd*W0,y1,u1],[sd*W0,y1,mix(u0,u1,.55)]],col(bq*.55,205,192,165));   // losa rota
     c.restore()}})}}
 // el pez y el ancla grabados en la toba: se encienden al pasar el candil
 const pk=pr(t,16.2,17.6);if(pk>0){const zp=2.9-trav;if(zp>.3){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=a*(1-pr(t,19.0,19.7));c.lineCap='round';c.lineJoin='round';
  const dib=(pts,k,w)=>{c.beginPath();const m=Math.max(2,Math.ceil(pts.length*k));for(let i=0;i<m;i++){const[dz,dy]=pts[i];const[p,q]=P3(-W0,-.2+dy*1.6,zp+dz*1.6);i?c.lineTo(p,q):c.moveTo(p,q)}c.strokeStyle=`rgba(255,200,120,${.25*k})`;c.lineWidth=w*3;c.stroke();c.strokeStyle='rgba(255,236,190,.95)';c.lineWidth=w;c.stroke()};
  const w=Math.max(2,FZ/zp*.02);dib(PEZ,pk,w);dib(ANCLA,pr(t,16.9,17.9),w);c.restore()}}
 // la luz del candil que llevamos
 const g=c.createRadialGradient(700,1500,40,700,1500,1300);g.addColorStop(0,`rgba(255,170,80,${.22*fl})`);g.addColorStop(1,'rgba(255,140,60,0)');c.save();c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(0,0,W,H);
 if(cr>0){const[x,y]=CRIPTA;const g2=c.createRadialGradient(x,y,10,x,y,700);g2.addColorStop(0,`rgba(255,220,160,${.35*cr})`);g2.addColorStop(1,'rgba(255,160,80,0)');c.fillStyle=g2;c.fillRect(0,0,W,H)}
 // polvo en el aire y la oscuridad que rodea la luz
 c.globalCompositeOperation='lighter';for(const m of MOTAS){const y=((m.y-t*m.v)%1400+1400)%1400+300;c.globalAlpha=a*(.25+.2*Math.sin(t*2+m.ph));c.drawImage(SP_CAL,m.x-m.s*3,y-m.s*3,m.s*6,m.s*6)}
 c.globalCompositeOperation='source-over';c.globalAlpha=a;const vg=c.createRadialGradient(560,1000,200,560,1000,1150);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.8)');c.fillStyle=vg;c.fillRect(0,0,W,H);
 c.restore();c.restore();
}
const MOTAS=Array.from({length:70},()=>({x:rnd()*W,y:rnd()*1400,s:rnd()*1.2+.5,v:rnd()*10+4,ph:rnd()*TAU}));
function perlas(t){corte(t);galeria(t);finLuz=t>=K.nace-.2}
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
 const cx=540,cy=1060,h=40+Math.min(8,n)*14+lat*22,fl=Math.sin(tr*23)*4;
 c.strokeStyle=O(.6);c.lineWidth=4;c.beginPath();c.ellipse(cx-20,cy+24,110,30,0,0,TAU);c.stroke();c.beginPath();c.moveTo(cx+80,cy+14);c.lineTo(cx+120,cy+4);c.stroke();c.beginPath();c.moveTo(cx-130,cy+24);c.quadraticCurveTo(cx-170,cy+20,cx-150,cy+50);c.stroke();
 brillo(cx+122,cy-h*.4,h*2.6,.45+.35*lat);
 c.fillStyle=OB(.9);c.beginPath();c.moveTo(cx+122,cy+4);c.quadraticCurveTo(cx+100+fl,cy-h*.4,cx+122+fl*.5,cy-h);c.quadraticCurveTo(cx+144+fl,cy-h*.4,cx+122,cy+4);c.fill();
 estalla(cx+122,cy-h*.5);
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
 // columna de luz que sube desde la cripta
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
