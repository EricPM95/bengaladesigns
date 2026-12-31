process.env.TARJETAS_ABIERTAS = '1' // (V106a) las tarjetas guardadas de RESERVAS entran cerradas: ver _enLaApp.mjs
// Tanda 10S7b (agente V) · apartados 4 y 6:
//   4 · «Empezar de cero»: el diálogo ya no dice «el día de prueba» y añade «Las pruebas gratis que ya has usado no vuelven.» (pruebaTanda10J comprueba el texto exacto y se pasa aparte);
//   6 · la reserva del hotel en un viaje compartido: nombre, dirección, fechas, teléfono y (V120d) localizador los ven todos los que se alojan; el privado de antes (10S7b) solo quien lo escribió.
// Capturas docs/dias/capturas_jutrip/10s7b_hotel_<n>.jpg (390 x 844).
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaTanda10S7b_V.mjs
// (Con SOLO_SECO=1 se pasa solo la parte sin navegador.)
import fs from 'node:fs'
import path from 'node:path'

const APP = process.env.APP_URL ?? 'http://localhost:5173'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')

/* ───────────────────────── A. Sin navegador ───────────────────────── */
console.log('A. «Empezar de cero»')
{
  const panel = leer('src/components/panel/logros/Herramientas.tsx')
  // (V35B) El diálogo ya puede llevar dentro más cosas (p. ej. el aviso de los pases pagados) y el «¿Seguro?» en su propia línea: se mira la frase fija y que el «¿Seguro?» siga dentro del mismo diálogo.
  const bloque = panel.match(/data-empezar-de-cero-dialogo[\s\S]*?(?=data-reiniciar|<\/div>\s*\)\}\s*\n\s*\{confirmando === 'reiniciar')/)?.[0] ?? panel.slice(panel.indexOf('data-empezar-de-cero-dialogo'), panel.indexOf('data-empezar-de-cero-dialogo') + 1800)
  const dialogo = (bloque.match(/Se borrará todo[^<{\n]*/)?.[0] ?? '').replace(/\s*¿Seguro\?\s*$/, '').trim() // (con el «¿Seguro?» en la misma línea o en la siguiente)
  debe(dialogo === 'Se borrará todo lo de tu cuenta: viajes, reservas, fotos, logros, experiencia y los pases. La cuenta se queda. Las pruebas gratis que ya has usado no vuelven.' && /¿Seguro\?/.test(bloque), 'dialogo', `el diálogo dice el texto nuevo (${dialogo})`)
  debe(!/el día de prueba/.test(dialogo) && /Las pruebas gratis que ya has usado no vuelven\./.test(dialogo), 'dialogo', 'sin «el día de prueba» y con la línea nueva')
  const explicacion = panel.match(/QUE_BORRA_EMPEZAR_DE_CERO =\s*'([^']*)'/)?.[1] ?? ''
  debe(explicacion.length > 0 && !/día de prueba/.test(explicacion), 'dialogo', 'la explicación de encima del botón tampoco promete borrar el día de prueba')
  const reinicio = panel.match(/QUE_BORRA_REINICIAR =\s*'([^']*)'/)?.[1] ?? ''
  debe(/el día de prueba de HOY/.test(reinicio), 'dialogo', '«Reiniciar mis pruebas» no se toca (sigue hablando del día de prueba de HOY)')
  const j = leer('scripts/destino/pruebaTanda10J.mjs')
  debe(/Las pruebas gratis que ya has usado no vuelven/.test(j) && !/experiencia, el día de prueba y los pases\. La cuenta se queda\. ¿Seguro\?'/.test(j), 'dialogo', 'pruebaTanda10J comprueba el texto nuevo y lo dejó escrito «antes → ahora → decisión de Eric (10S7b, 31-oct)»')
  debe(/decisión de Eric \(10S7b, 31-oct\)/.test(j), 'dialogo', 'con la anotación en la prueba')
}

console.log('A. La reserva del hotel: sin migración propia')
{
  const store = leer('src/store/useBilleteStore.ts')
  // (V120d, antes privado: 10S7b) El localizador del hotel va en la reserva y lo ven todos los que se alojan; lo que se guardó en privado sigue subiendo solo a la fila de quien lo puso.
  debe(/delDueno[\s\S]*datos\.alojamientos/.test(store), 'privado', 'el localizador privado de antes solo sube a la fila de quien lo puso (delDueno)')
  // antes → ahora → decisión de Eric (10S8, 31-oct): la 0073 (contador de lecturas de documentos) es de la 10S8, no de la 10S7b; la 10S7b sigue sin migración propia.
  // (V35B) Ya no se cuentan las migraciones por su número (hay migraciones nuevas legítimas de otras tandas hasta la 0091): lo que importaba es que el localizador del hotel NO tiene tabla ni columna propia,
  // vive en el documento privado de `billetes_personales` (0070), y que ninguna migración posterior a la 0070 toca un «localizador» (ni de alojamiento ni de nada).
  const todas = fs.readdirSync('supabase/migrations').filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort()
  const m70 = todas.find((f) => /^0070_billetes_personales/.test(f))
  debe(Boolean(m70) && /billetes_personales/.test(leer(`supabase/migrations/${m70}`)), 'migracion', 'la tabla privada billetes_personales (0070) existe')
  const conLocalizador = todas.filter((f) => f > '0070_zzz' && !/documentos_de_entrada/.test(f) && /* 0095: el documento (QR y localizador) de las ENTRADAS y excursiones de varias personas; no es el del hotel */ /localizador/i.test(leer(`supabase/migrations/${f}`).replace(/--.*$/gm, '')))
  debe(conLocalizador.length === 0, 'migracion', `ninguna migración posterior a la 0070 añade un «localizador» (la 10S7b sigue sin migración propia): ${conLocalizador.join(', ') || 'ninguna'}`)
}

if (process.env.SOLO_SECO) {
  console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos (solo la parte sin navegador)`)
  for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
  process.exit(fallos.length ? 1 : 0)
}

/* ───────────────────────── B. La pantalla (navegador) ───────────────────────── */
const { abrirApp } = await import('./_enLaApp.mjs')
const SALIDA = path.resolve('docs/dias/capturas_jutrip')
fs.mkdirSync(SALIDA, { recursive: true })
const foto = (n) => path.join(SALIDA, `10s7b_hotel_${n}.jpg`)

async function pasada(version) {
  const sin = version === 'gratis'
  const nom = sin ? 'sin pase' : 'con pase'
  console.log(`\nB. El hotel compartido ${nom}`)
  const a = await abrirApp(APP, { ruta: `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&version=${version}`, ancho: 390, alto: 844 })
  try {
    const ev = (js) => a.evaluar(js)
    for (let intento = 0; intento < 3; intento++) {
      for (let i = 0; i < 360 && !(await ev("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await a.esp(500)
      try {
        await ev('window.__rutaPrueba().then(() => true)')
        break
      } catch (e) {
        if (intento === 2) throw e
        await ev('location.reload()').catch(() => undefined)
        await a.esp(5000)
      }
    }
    for (let i = 0; i < 90 && !(await ev('window.__ruta?.getState().route != null').catch(() => false)); i++) await a.esp(1000)
    await a.esp(2500)
    for (let i = 0; i < 6; i++) {
      const h = await ev("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Cerrar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
      if (!h) break
      await a.esp(600)
    }
    const estado = (js) => ev(`(() => { const st = window.__ruta.getState(); return ${js} })()`)
    const textoBloque = () => ev("(document.querySelector('[data-blk=\"aloj\"]')?.innerText || '').replace(/\\s+/g, ' ')")
    const abrirBloque = async () => {
      // (V106a/V113d) El bloque y la tarjeta entran cerrados.
      if (!(await ev("Boolean(document.querySelector('[data-blk=\"aloj\"] [data-fila-despliega]'))"))) {
        await ev("(document.querySelector('[data-blk=\"aloj\"] [data-cabecera-bloque]') ?? document.querySelector('[data-blk=\"aloj\"] [data-cabecera-clara]'))?.click(); true")
        await a.esp(700)
      }
      await ev("document.querySelectorAll('[data-blk=\"aloj\"] [data-fila-despliega][aria-expanded=false]').forEach((b) => b.click()); true")
      await a.esp(700)
      // (V130r; V114d) En grupo, la lista va plegada en «Más datos».
      await ev("document.querySelectorAll('[data-blk=\"aloj\"] button').forEach((b) => { if (/^Más datos/.test(b.innerText.trim()) && b.getAttribute('aria-expanded') !== 'true') b.click() }); true")
      await a.esp(600)
    }
    // Un viaje compartido: yo (invitada «yo») y otra persona («otra»); el hotel y su reserva (compartida: SIN localizador) ya puestos.
    await ev(`(() => {
      window.__viaje.getState().poner({ gente: [{ id: 'otra', nombre: 'Marta', foto: null, esAdmin: true }, { id: 'yo', nombre: 'Ana', foto: null, esAdmin: false, esYo: true }] })
      const st = window.__ruta.getState(); const r = st.route
      window.__ruta.setState({ route: { ...r, accommodationZone: ${sin ? 'null' : "'centro'"}, accommodationAddress: ${sin ? 'null' : "'Via Marsala 5, Roma'"} } })
      st.setAccommodationHotel(r.days[0].id, { name: 'Hotel Palatino', precio: { amount: 280, currency: 'EUR' }, reserva: { direccion: 'Via Cavour 12, Roma', entrada: '2026-10-17', salida: '2026-10-20', noches: 3, horaEntrada: '15:00', horaSalida: '11:00', telefono: '+39 06 1234 5678', localizador: null } })
      return true })()`)
    const segId = await estado('st.route.days[0].id')
    await ev("window.__ruta.getState().setMode('bookings'); true")
    await a.esp(1500)
    await abrirBloque()

    // 1. Un localizador privado de OTRA persona (lo de antes de la V120d): yo veo la dirección, las fechas, las horas y el teléfono, y no ese privado.
    await ev(`window.__billete.setState({ tripId: null, datos: { alojamientos: { ${JSON.stringify(segId)}: { localizador: 'PRIV77', dueno: 'otra', actualizado: new Date().toISOString() } } } }); true`)
    await a.esp(700)
    await abrirBloque()
    const otro = await textoBloque()
    debe(/Via Cavour 12, Roma/.test(otro) && /17 → 20 oct/i.test(otro) && /3\s*noches/i.test(otro) && /\+39 06 1234 5678/.test(otro), 'compartido', `${nom}: el otro ve la dirección, las fechas y el teléfono (${otro.slice(0, 300)})`)
    debe(/15:00/.test(otro) && /11:00/.test(otro), 'compartido', `${nom}: y las horas`)
    debe(!/PRIV77/.test(otro), 'compartido', `${nom}: pero NO el localizador privado que otra persona guardó antes`)
    await ev("document.querySelector('[data-blk=\"aloj\"]')?.scrollIntoView({ block: 'center' }); true"); await a.esp(400)
    await a.captura(foto(`${version}_1_el_otro`))

    // 2. (V120d) El localizador de la reserva lo ven todos los que se alojan.
    await ev(`(() => { const st = window.__ruta.getState(); const h = st.accommodationSelections[st.route.days[0].id]; st.setAccommodationHotel(st.route.days[0].id, { ...h, reserva: { ...h.reserva, localizador: 'HX48K2' } }); window.__billete.setState({ tripId: null, datos: {} }); return true })()`)
    await a.esp(900)
    await abrirBloque()
    const todos = await textoBloque()
    debe(/HX48K2/.test(todos), 'compartido', `${nom}: (V120d) el localizador lo ven todos los que se alojan (${todos.slice(0, 300)})`)
    await a.captura(foto(`${version}_2_localizador`))
  } finally {
    await a.cerrar()
  }
}

try {
  await pasada('pago')
  await pasada('gratis')
} catch (e) {
  fallos.push({ regla: 'error', texto: String(e && e.stack ? e.stack : e) })
}
console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)
