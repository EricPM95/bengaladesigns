// (V97e) Mide cuánto sobresale cada pieza de «Todos mis logros» / «Mi colección» de su tarjeta. Uso: APP_URL=... node scripts/destino/_medirV97e.mjs [captura_prefijo]
import { abrirApp } from './_enLaApp.mjs'
const APP = process.env.APP_URL ?? 'http://localhost:5199'
const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0'
const pre = process.argv[2]
const a = await abrirApp(APP, { ruta: RUTA, ancho: 390, alto: 844 })
const AP = "import('/src/components/logros/pantallas/useLogrosPantallas.ts')"
const MIDE = (tarj, nom) => `JSON.stringify([...document.querySelectorAll('${tarj}')].filter((t) => t.querySelector('[data-chapa-igual]')).map((t) => { const r = t.getBoundingClientRect(); const ch = t.querySelector('[data-chapa-igual]'); const cr = ch.getBoundingClientRect(); const n = t.querySelector('${nom}').getBoundingClientRect(); let l=1e9,rr=-1e9,tp=1e9,bt=-1e9; ch.querySelectorAll('path,circle,ellipse,rect,polygon,line,polyline,image').forEach((e)=>{const cs=getComputedStyle(e); if(cs.display==='none'||parseFloat(cs.opacity)<0.3) return; const f=e.getAttribute('fill')??cs.fill; const st=e.getAttribute('stroke')??cs.stroke; if((f==='none'||f==='rgba(0, 0, 0, 0)')&&(!st||st==='none')) return; const q=e.getBoundingClientRect(); if(q.width<1||q.height<1||q.width>cr.width*2.2) return; l=Math.min(l,q.left); rr=Math.max(rr,q.right); tp=Math.min(tp,q.top); bt=Math.max(bt,q.bottom)}); return { logro: ch.parentElement.getAttribute('data-chapa-logro'), circulo: ch.dataset.circulo ?? ch.dataset.llenadoFijo, izq: Math.round(l - r.left), der: Math.round(r.right - rr), arriba: Math.round(tp - r.top), sobreNombre: Math.round(n.top - bt), cx: Math.round((cr.left+cr.width/2) - r.left), w: Math.round(r.width) } }))`
try {
  for (let i = 0; i < 400 && !(await a.evaluar("typeof window.__momentos === 'object'").catch(() => false)); i++) await a.esp(500)
  await a.evaluar(`${AP}.then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'mi_coleccion', grupo: 'tiempo' }); return true })`)
  await a.esp(6000)
  console.log('MI COLECCION', await a.evaluar(MIDE('[data-hueco-de-coleccion]', '[data-nombre-de-hueco]')))
  if (pre) await a.captura(`${pre}_coleccion.jpg`)
  await a.evaluar(`${AP}.then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })`)
  await a.esp(500)
  await a.evaluar(`${AP}.then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'todos' }); return true })`)
  await a.esp(3000)
  await a.evaluar("[...document.querySelectorAll('button')].find((b) => /Todos mis logros/.test(b.textContent))?.click(); true")
  await a.esp(6000)
  console.log('TODOS', await a.evaluar(MIDE('[data-tarjeta-de-viajero]', '[data-nombre-de-viajero]')))
  if (pre) for (const id of ['dos_paises_en_un_dia', 'cuatro_estaciones', 'conocedor', 'paises']) {
    await a.evaluar(`(() => { const t = document.querySelector('[data-fila="${id}"]'); t.scrollIntoView({ block: 'center', inline: 'center' }); return true })()`)
    await a.esp(700)
    await a.captura(`${pre}_todos_${id}.jpg`)
  }
} finally { await a.cerrar() }
