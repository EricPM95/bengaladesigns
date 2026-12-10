// (V98b) La tabla «cada pieza, antes y después» (docs/dias/V98b_capturas/TABLA.md). El DESPUÉS se mide en pantalla (_medirV98b.mjs). El ANTES se reproduce sobre los mismos dibujos con el cálculo de la V97e:
// el primer aro visible de ≥40 % de la caja → 0,735 de la caja (si no había aro, la unión de los trazos → 0,9); las demás piezas, por regla de tres con el tamaño con el que se pedían.   Uso: APP_URL=http://localhost:5199 node scripts/destino/_tablaV98b.mjs
import fs from 'node:fs'
import { abrirApp } from './_enLaApp.mjs'
import { medirPiezas } from './_medirV98b.mjs'

const a = await abrirApp(process.env.APP_URL ?? 'http://localhost:5199', { ruta: '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0', ancho: 390, alto: 844 })
const EXCL = ['fundador', 'pionero', 'edicion_anio', 'probador']
const filas = []
const banco = async (piezas) => {
  await a.evaluar(`import('/src/dev/piezasLogros.tsx').then((m) => { m.quitar(); m.poner(${JSON.stringify(piezas)}, 190, 2); return true })`)
  await a.esp(1500)
  await a.hasta("[...document.querySelectorAll('[data-pieza]')].every((c) => c.querySelector('svg, .dib'))", { segundos: 90 })
  await a.esp(3500)
}
// El factor que aplicaba la V97e a esa pieza (sobre la caja sin escalar).
const FACTOR_VIEJO = `(() => [...document.querySelectorAll('[data-pieza] [data-chapa-logro]')].map((el) => {
  const c = el.querySelector('[data-chapa-igual]') || el.closest('[data-chapa-igual]'); const d = c.firstElementChild
  const antes = d.style.transform; d.style.transform = 'none'; const b = c.getBoundingClientRect(); let s = null
  const visible = (e) => { const cs = getComputedStyle(e); const f = e.getAttribute('fill') ?? cs.fill; const t = e.getAttribute('stroke') ?? cs.stroke; return !(cs.display === 'none' || cs.visibility === 'hidden') && !((f === 'none' || f === 'rgba(0, 0, 0, 0)') && (!t || t === 'none')) ? parseFloat(cs.opacity) : 0 }
  for (const e of d.querySelectorAll('circle,ellipse')) { if (visible(e) < 0.5) continue; const q = e.getBoundingClientRect(); if (Math.abs(q.width - q.height) > 1.5 || q.width < 0.4 * b.width) continue; s = Math.min(2, Math.max(0.5, (0.735 * b.width) / q.width)); break }
  if (s == null) { let l = 1e9, t = 1e9, r = -1e9, bo = -1e9; d.querySelectorAll('path,circle,rect,ellipse,polygon,line,polyline,image').forEach((e) => { if (!visible(e)) return; const q = e.getBoundingClientRect(); if (q.width < 0.5 || q.height < 0.5) return; l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); bo = Math.max(bo, q.bottom) }); const k = Math.max(r - l, bo - t) / b.width; s = r > l && k >= 0.45 ? Math.min(1.45, Math.max(0.6, 0.9 / k)) : 1 }
  d.style.transform = antes
  const nuevo = new DOMMatrix(getComputedStyle(d).transform).a || 1
  return { viejo: s, nuevo }
}))()`
try {
  await a.hasta("typeof window.__momentos === 'object'", { segundos: 240, lanzar: 'no arranca' })
  await a.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  const d = JSON.parse(await a.evaluar(`Promise.all([import('/src/components/logros/dibujos/Chapa.tsx'), import('/src/components/logros/dibujos/partes.ts'), import('/src/components/logros/dibujos/EmblemaLanza.tsx'), import('/src/components/logros/dibujos/cuerpos.ts')]).then(([c, p, l, k]) => JSON.stringify({ chapas: c.LOGROS_CON_CHAPA, escalones: c.ESCALONES_DE,
    insignias: Object.keys(p.COLECCIONES_POR_PARTES).map((id) => ({ id, tam: k.tamDeInsigniaEnLista(id) })),
    emblemas: ['coliseo','foro_romano','museos_vaticanos','plaza_san_pedro','basilica_san_pedro','panteon','fontana_de_trevi','boca_de_la_verdad','ojo_cerradura','catacumbas','plaza_de_espana','castillo_de_santangelo','madrugador','nocturno', ...l.IDS_EMBLEMAS_LANZA, 'pompeya'].map((id) => ({ id, tam: k.tamDeEmblemaEnLista(id) })) }))`))
  const chapas = []
  for (const id of d.chapas) {
    const esc = d.escalones[id] ?? ['']
    if (EXCL.includes(id)) { chapas.push({ tipo: 'chapa', id, tam: 126, lista: true, destino: 'roma', variante: id === 'edicion_anio' ? '2027' : '' }); continue }
    for (const e of [...new Set([esc[0], esc[Math.floor(esc.length / 2)], esc.at(-1)])]) chapas.push({ tipo: 'chapa', id, tam: 126, lista: true, variante: String(e) })
    chapas.push({ tipo: 'chapa', id, tam: 126, lista: true, variante: String(esc[0]), gris: true })
  }
  for (let i = 0; i < chapas.length; i += 24) {
    const grupo = chapas.slice(i, i + 24)
    await banco(grupo)
    const factores = await a.evaluar(FACTOR_VIEJO)
    const med = await medirPiezas(a, '[data-pieza] [data-chapa-logro]')
    grupo.forEach((p, j) => {
      const excl = EXCL.includes(p.id)
      const v = excl ? (med[j].px / factores[j].nuevo) * 0.9 * (124 / 126) : (med[j].px * factores[j].viejo) / factores[j].nuevo
      filas.push({ grupo: excl ? 'Exclusivos' : 'Logros de viajero', pieza: p.id, estado: `${p.variante && !excl ? p.variante : ''}${p.gris ? ' gris' : ''}`.trim(), antes: v, antes2: excl ? null : (v * 104) / 126, despues: med[j].px })
    })
  }
  const resto = [
    ['Colecciones (página del destino)', d.insignias.flatMap(({ id, tam }) => ['completa', 'vacia'].map((v) => ({ tipo: 'insignia', id, tam, variante: v }))), (px, p) => (px * 132) / p.tam, '[data-pieza] > span:first-child'],
    ['Emblemas y sitios únicos', d.emblemas.map(({ id, tam }) => ({ tipo: 'emblema', id, tam })), (px, p) => (px * (p.id === 'pompeya' ? 84 : 88)) / p.tam, '[data-pieza] > span:first-child'],
    ['Medallas de destino (página del destino)', ['roma', 'vaticano', 'lanzarote'].map((id) => ({ tipo: 'sello', id, tam: 87, variante: 'oro' })), () => 118, '[data-pieza] > span:first-child'],
  ]
  for (const [grupo, piezas, viejo, sel] of resto) {
    await banco(piezas)
    const med = await medirPiezas(a, sel)
    piezas.forEach((p, j) => filas.push({ grupo, pieza: p.id, estado: p.tipo === 'insignia' ? p.variante : '', antes: viejo(med[j].px, p), antes2: null, despues: med[j].px }))
  }
} finally {
  a.cerrar()
}
filas.push({ grupo: 'Otros', pieza: 'Tarjeta «Por destino» de Todos mis logros (medalla)', estado: '', antes: 70, antes2: null, despues: 87 })
filas.push({ grupo: 'Otros', pieza: 'Hueco «?» de un secreto (página del destino)', estado: '', antes: 74, antes2: null, despues: 87 })
filas.push({ grupo: 'Otros', pieza: 'Escudo de un Dorado (página del destino)', estado: '', antes: 76.5, antes2: null, despues: 88 })
filas.push({ grupo: 'Otros', pieza: 'Hueco «por conseguir» de Mi colección', estado: '', antes: 87, antes2: null, despues: 87 })
const n = (x) => (x == null ? '—' : String(Math.round(x)))
const todos = filas.map((f) => f.despues)
const peor = Math.max(...todos.map((x) => Math.abs(x - 87) / 87)) * 100
const viejos = filas.flatMap((f) => [f.antes, f.antes2]).filter((x) => x != null)
let md = `# V98b · el círculo de cada pieza, antes y después (px de diámetro a 390 px)\n\nObjetivo: 87 px (la medalla de viajero de la V97e, 92,6 px, menos 6). Después: de ${Math.min(...todos)} a ${Math.max(...todos)} px (máxima diferencia ${peor.toFixed(1).replace('.', ',')} %). Antes: de ${n(Math.min(...viejos))} a ${n(Math.max(...viejos))} px.\n\n«El círculo» es el cuerpo con su borde, sin laureles, puntas, avión, órbita ni halos; en las formas que no son redondas, su lado más largo. El «antes» se reproduce con el cálculo antiguo sobre los mismos dibujos.\n`
for (const g of [...new Set(filas.map((f) => f.grupo))]) {
  const dos = g === 'Logros de viajero'
  md += `\n## ${g}\n\n| Pieza | Estado | ${dos ? 'Antes (Todos mis logros) | Antes (Mi colección)' : 'Antes'} | Después |\n|---|---|---|---|${dos ? '---|' : ''}\n`
  for (const f of filas.filter((x) => x.grupo === g)) md += `| ${f.pieza} | ${f.estado || '—'} | ${n(f.antes)} |${dos ? ` ${n(f.antes2)} |` : ''} ${n(f.despues)} |\n`
}
fs.writeFileSync('docs/dias/V98b_capturas/TABLA.md', md)
console.log(md.split('\n').slice(0, 5).join('\n'), '\nfilas', filas.length)
