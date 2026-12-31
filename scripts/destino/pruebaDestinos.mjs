// V113a «Cada destino con lo suyo»: ninguna pantalla enseña datos de OTRO destino.
//   1. Código (rápido, sin navegador): lo que se arregló en la V113a no vuelve (textos de Roma escritos a mano en pantallas de todos los destinos).
//   2. Navegador (un viaje a Lanzarote y otro a Roma; «nuestra ruta» y «la hago yo»): RUTA, DÍAS, EXPLORAR, RESERVAS, HOY antes / durante / después (sin pase, con día de prueba y con pase),
//      «Tu primer día» y el pase como libro. Falla si en un viaje a Lanzarote sale algo de Roma (Coliseo, Vaticano, «Pase Roma», «Roma»…) y, al revés, si en uno a Roma sale algo de Lanzarote.
//      Lo mira en el TEXTO que se ve, en los `alt`, `aria-label` y `title`, y en las direcciones de las fotos.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaDestinos.mjs [codigo|roma|lanza]     CAPTURAS=1 deja capturas en docs/dias/V113a_capturas/
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113a_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 400))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

// Lo que NO puede salir en un viaje a cada destino (palabras enteras).
const DE_ROMA = /\b(Roma|Coliseo|Vaticano|Vaticanos|Trastevere|Panteón|Fontana de Trevi|Piazza Navona|Termini|Fiumicino|Ciampino|Italia|Pase Roma|Via Cavour|Trattoria|Pizza|Gelato|Aperitivo|Street Food)\b/
const DE_LANZAROTE = /\b(Lanzarote|Timanfaya|Teguise|Famara|Arrecife|Jameos|Graciosa|Haría|Órzola|Cueva de los Verdes|Pase Lanzarote)\b/

function parteCodigo() {
  console.log('1. Código')
  const primerDia = sinComentarios(leer('src/components/logros/momentos/PrimerDia.tsx') + leer('src/components/logros/momentos/primerDia/TuDiaDeHoy.tsx'))
  debe(/rutaEsDeEsteViaje|mismoDestino/.test(primerDia), 'primer-dia-guarda', '«Tu día de hoy» solo enseña la ruta del viaje de la pantalla (no la de otro viaje abierto antes)')
  debe(!/\?\? \(alCerrar \? 'Roma'/.test(primerDia) || /alCerrar/.test(primerDia), 'primer-dia-ciudad', 'la ciudad de «Tu primer día» sale del viaje')
  const cerr = sinComentarios(leer('src/lib/pasarDiaARoma.ts'))
  debe(!/'Día pasado a Roma'/.test(cerr), 'pasar-dia', '«Día pasado a …» lleva el destino del viaje, no «Roma»')
  const plan = sinComentarios(leer('src/lib/planLlegadaVuelta.ts'))
  debe(!/Pasar este día a Roma/.test(plan), 'pasar-este-dia', 'el botón «Pasar este día a …» no dice «Roma» a mano')
  const aloj = sinComentarios(leer('src/components/route/reservas/ReservaDelAlojamiento.tsx'))
  debe(!/Via Cavour 12, Roma/.test(aloj), 'ejemplo-direccion', 'el ejemplo gris de la dirección del alojamiento no es una calle de Roma')
  const vuelo = sinComentarios(leer('src/components/route/reservas/HojaDelVuelo.tsx'))
  debe(!/"Ciampino"|'Ciampino'|"Aeropuerto de Lanzarote"/.test(vuelo), 'ejemplo-aeropuerto', 'el ejemplo gris del aeropuerto sale del destino (sin «Ciampino» ni «Aeropuerto de Lanzarote» escritos)')
  const dd = sinComentarios(leer('src/components/route/dayDetail/DayDetailPanel.tsx'))
  debe(!/'Aeropuerto de Lanzarote'/.test(dd), 'aeropuerto-dias', 'el trayecto al aeropuerto en DÍAS sale del destino')
}

const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago'

const datosDelPrimerDia = (lanza) =>
  lanza
    ? { ciudad: 'Lanzarote', medalla: { id: 'lanzarote', grado: null }, colecciones: 7, secretos: 11, maravilla: null, patrimonios: [], pais: null, destino: null, km: { este: 3980, pct: 10, total: 3980, actual: { km: 1000, nombre: 'Los primeros mil' }, siguiente: { km: 5000, nombre: 'Gran recorrido', faltan: 1020 } }, viajero: { da: ['Con amigos'], otros: ['Con amigos'], mas: 30 }, primer_viaje: true, dorados: 5, coleccion: null, nuevos: [], exclusivos: [] }
    : { ciudad: 'Roma', medalla: { id: 'roma', grado: null }, colecciones: 11, secretos: 14, maravilla: 'El Coliseo', patrimonios: ['Centro histórico de Roma'], pais: { nombre: 'Italia', n: 1 }, destino: { nombre: 'Roma', n: 1 }, km: { este: 860, pct: 2, total: 860, actual: null, siguiente: { km: 1000, nombre: 'Los primeros mil', faltan: 140 } }, viajero: { da: ['Con amigos'], otros: ['Con amigos'], mas: 33 }, primer_viaje: true, dorados: 5, coleccion: 'imprescindibles', nuevos: [], exclusivos: [] }

async function parteNavegador(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  const DEST = lanza ? 'Lanzarote' : 'Roma'
  const MALO = lanza ? DE_ROMA : DE_LANZAROTE
  const FOTO_MALA = lanza ? /coliseo|colosseo|\/fotos\/roma\/|vatican|trevi|pantheon/i : /\/fotos\/lanzarote\/|timanfaya|teguise|famara|jameos/i
  console.log(`2. Navegador · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: RUTA })
  const { a, ev } = v
  const IDA = lanza ? '2026-11-08' : '2026-10-17'
  const sumar = (iso, k) => {
    const d = new Date(`${iso}T12:00:00Z`)
    d.setUTCDate(d.getUTCDate() + k)
    return d.toISOString().slice(0, 10)
  }
  try {
    if (aMano) await ev(`(async () => { const b = JSON.parse(window.__base); b.planMode = 'manual'; b.days = b.days.map((z) => ({ ...z, dayType: 'manual' })); window.__base = JSON.stringify(b); ${R}.setState({ route: b }); return true })()`)
    const finViaje = await ev(`${R}.getState().route.answers.dateRange.end`)
    /** Lo que se ve y se oye de la pantalla de ahora: texto, alt, aria-label, title y direcciones de fotos (src y fondos). */
    const leerPantalla = () =>
      ev(`(() => {
        const t = [document.body.innerText]
        for (const e of document.querySelectorAll('[alt],[aria-label],[title]')) t.push(e.getAttribute('alt') || '', e.getAttribute('aria-label') || '', e.getAttribute('title') || '')
        const fotos = []
        for (const e of document.querySelectorAll('img')) fotos.push(e.currentSrc || e.src || '')
        for (const e of document.querySelectorAll('[style*="url("]')) fotos.push(e.getAttribute('style') || '')
        return JSON.stringify({ texto: t.join('\\n'), fotos: fotos.join('\\n') })
      })()`).then((s) => JSON.parse(s))
    const mirar = async (donde) => {
      await a.esp(900)
      const p = await leerPantalla()
      const texto = p.texto
      debe(texto.replace(/\s+/g, ' ').length > 120, `${NOM}-${donde}-vista`, `${donde}: la pantalla tiene contenido (${texto.length} letras)`)
      const m = texto.match(MALO)
      const f = p.fotos.match(FOTO_MALA)
      debe(!m, `${NOM}-${donde}-texto`, m ? `${donde}: sale «${m[0]}» en un viaje a ${DEST}: …${texto.slice(Math.max(0, m.index - 70), m.index + 70).replace(/\s+/g, ' ')}…` : `${donde}: sin datos de otro destino`)
      debe(!f, `${NOM}-${donde}-foto`, f ? `${donde}: una foto de otro destino (${f[0]})` : `${donde}: ninguna foto de otro destino`)
      if (CAPTURAS && /^(hoy-sin-pase|primer-dia)/.test(donde)) await a.captura(`${DIR}/${NOM}_${donde}.jpg`)
    }
    const ponerPase = (estado) =>
      ev(`(async () => { window.__pruebaDelPase = ${estado === 'sin' ? "{ cobro: true, conPase: false, puede: false, pruebaGastada: true, sabido: true }" : estado === 'prueba' ? "{ cobro: true, conPase: false, puede: false, pruebaGastada: false, sabido: true, prueba: { estado: 'pendiente', tripId: null, fecha: '" + IDA + "' } }" : "{ cobro: true, conPase: true, puede: true, pruebaGastada: false, sabido: true }"}; return true })()`)
    const irA = async (modo, iso = IDA, min = 600) => {
      await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${iso}'); window.__horaFalsa = ${min}; window.__pos = null; window.__perm = 'denied'; ${R}.getState().setMode('${modo}'); return true })()`)
      await a.esp(2500)
      // Lo que sale por delante (avisos, hojas de bienvenida) se cierra para ver la pantalla.
      for (let i = 0; i < 3; i++) {
        const h = await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Continuar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
        if (!h) break
        await a.esp(500)
      }
    }
    // Las pantallas principales, con pase.
    await ponerPase('con')
    for (const [modo, nombre] of [['route', 'ruta'], ['days', 'dias'], ['explore', 'explorar'], ['bookings', 'reservas']]) {
      await irA(modo)
      await mirar(nombre)
    }
    // «Tu primer día» (con los datos del destino y la ruta del viaje).
    await ponerPase('sin')
    await irA('route', IDA, 600)
    await ev(`(async () => { const api = await import('/src/components/logros/momentos/api.ts'); api.datosDePrueba.primerDia = ${JSON.stringify(datosDelPrimerDia(lanza))}; const ui = await import('/src/components/logros/momentos/useMomentosUI.ts'); ui.useMomentosUI.getState().ponerPrimerDia(false); await new Promise((r) => setTimeout(r, 200)); ui.useMomentosUI.getState().ponerPrimerDia(true); return true })()`)
    const ok = await a.hasta(`Boolean(document.querySelector('[data-primer-dia]'))`, { segundos: 30 })
    debe(ok, `${NOM}-primer-dia-abre`, '«Tu primer día» se abre')
    await a.esp(2200)
    await mirar('primer-dia')
    const dia = await ev(`document.querySelector('[data-primer-dia-empiezas]')?.textContent ?? ''`)
    console.log('   «Tu día de hoy»:', dia)
    debe(await ev(`Boolean(document.querySelector('[data-primer-dia-hoy]'))`), `${NOM}-tu-dia-de-hoy`, `«Tu día de hoy» sale con las paradas de ${DEST}: ${dia}`)
    // El caso de Eric: la pantalla es de un viaje a ${DEST} pero la ruta abierta en el móvil es de OTRO destino → «Tu día de hoy» no sale (nunca «Empiezas en el Coliseo» en Lanzarote).
    await ev(`(async () => { const r = ${R}.getState().route; window.__destinoReal = r.destination; ${R}.setState({ route: { ...r, destination: '${lanza ? 'Roma' : 'Lanzarote'}' } }); return true })()`)
    await a.esp(700)
    debe(!(await ev(`Boolean(document.querySelector('[data-primer-dia-hoy]'))`)), `${NOM}-ruta-de-otro-viaje`, 'con la ruta de otro destino abierta, «Tu día de hoy» no enseña sus paradas')
    await ev(`(async () => { const r = ${R}.getState().route; ${R}.setState({ route: { ...r, destination: window.__destinoReal } }); return true })()`)
    await ev(`(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().ponerPrimerDia(false); return true })()`)
    // El pase como libro.
    await ev(`(async () => { (await import('/src/lib/pago.ts')).abrirPase(); return true })()`)
    const libro = await a.hasta(`Boolean(document.querySelector('[data-libro-del-pase]'))`, { segundos: 40 })
    debe(libro, `${NOM}-libro-abre`, 'el pase como libro se abre')
    if (libro) {
      // Todas las páginas están en la pantalla (se pasan de lado): su texto entero cuenta.
      await mirar('libro-del-pase')
      await ev(`(() => { document.querySelector('[data-libro-del-pase] [data-pelicula-cerrar]')?.click(); return true })()`)
      await a.esp(500)
    }
    // HOY antes / durante / después × sin pase / prueba / con pase.
    for (const pase of ['sin', 'prueba', 'con']) {
      await ponerPase(pase)
      await irA('today', sumar(IDA, -3), 600)
      await mirar(`hoy-antes-${pase}`)
      await irA('today', IDA, 600)
      await mirar(`hoy-durante-${pase}`)
      await irA('today', sumar(finViaje, 4), 600)
      await mirar(`hoy-despues-${pase}`)
      if (pase === 'sin') {
        // HOY sin pase el día de la víspera (la pantalla de Eric): el texto del pase y «Cuando estés en…».
        await irA('today', sumar(IDA, -1), 600)
        await mirar('hoy-sin-pase-vispera')
      }
    }
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'lanza') {
  await parteNavegador(true, false)
  await parteNavegador(true, true)
}
if (QUE === 'todo' || QUE === 'roma') {
  await parteNavegador(false, false)
  await parteNavegador(false, true)
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log('  FALLA', f.regla, String(f.texto).slice(0, 300))
  process.exit(1)
}
process.exit(0)
