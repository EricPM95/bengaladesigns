// La prueba de la Tanda 10N, parte D1 (§8): RESERVAS del invitado = la misma pantalla que la del dueño, sin poder tocar lo que comparte el grupo; las entradas, de cada uno; «¿Para quién es?»;
// antes → ahora → decisión de Eric (10S10, 1-nov): en alojamiento y entradas la etiqueta del precio pasa de «¿Cuánto ha costado en total?» a «Precio»; el vuelo y los gastos la conservan.
// «Reservada ✓» / «Comprar entrada» en DÍAS; los avisos de la campana; la entrada del invitado que no cuadra con la ruta.
// Hace falta el servidor y la app (abre un Chrome sin ventana: scripts/destino/_enLaApp.mjs). Guarda las capturas en docs/dias/capturas_jutrip/10n_reservas_*.jpg.
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/pruebaTanda10N_reservas.mjs
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'

let comprobaciones = 0
const fallos = []
const debe = (c, regla, texto) => {
  comprobaciones++
  if (!c) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const SALIDA = path.resolve('docs/dias/capturas_jutrip')
fs.mkdirSync(SALIDA, { recursive: true })

/* ───────────────────────── 1. Lo que se ve en el código ───────────────────────── */
{
  const hoja = sinComentarios(leer('src/components/route/reservas/AddReservationSheet.tsx'))
  debe(!/Lo que pagaste en total/.test(hoja), 'formulario', 'fuera «Lo que pagaste en total, todas las personas.» del formulario de la entrada')
  debe(/BloqueDinero/.test(hoja) && /paraQuienVisible/.test(hoja) && /paraQuienVisible = grupo\.compartido\s*$/m.test(hoja), 'formulario', '«¿Para quién es?» solo en un viaje compartido (10N5: lo ve también quien no es el dueño, para sus entradas)')
  debe(/btn-champan|BOTON_ORO|DORADO/.test(hoja.slice(hoja.indexOf('data-guardar-reserva') - 200, hoja.indexOf('data-guardar-reserva') + 900)), 'formulario', 'el botón [Guardar · …] del formulario es el dorado de Design (V43: BOTON_ORO; antes btn-champan)')
  debe(/BloqueDinero/.test(hoja) && /PersonasCuadradas/.test(sinComentarios(leer('src/components/route/presupuesto/BloqueDinero.tsx'))), 'formulario', '(10N10) «¿Para quién son las entradas?» va en cuadrados (azul oscuro con su ✓ dorado)')
  const panel = sinComentarios(leer('src/components/route/ReservasPanel.tsx'))
  debe(!/ReservasSoloVer/.test(panel), 'misma_pantalla', '(V120b) RESERVAS del invitado es la misma pantalla (ReservasPanel)')
  debe(!fs.existsSync('src/components/route/ReservasSoloVer.tsx'), 'misma_pantalla', 'la pantalla pobre «ReservasSoloVer» ya no existe')
  const todo = ['src/components/route/ReservasPanel.tsx', 'src/components/route/reservas/EntradasYFreeTour.tsx', 'src/components/route/reservas/ZonaGris.tsx'].map(leer).join('\n')
  debe(!/Aquí solo se mira/.test(todo), 'misma_pantalla', 'fuera «Esto es lo que ha reservado Eric. Aquí solo se mira.»')
  const mig = leer('supabase/migrations/0038_reservas_para_quien.sql')
  debe(/reservas_invitado/.test(mig) && /row level security/.test(mig) && !/avisos_tipo_check/.test(mig), 'migracion', 'la 0038 crea reservas_invitado con RLS y no toca la lista de tipos de aviso (es de la 0035)')
  const textos = await import('../../shared/avisos/textos.js')
  const dentro = textos.textoDelAviso({ tipo: 'reserva_grupo', payload: { quien: 'Eric', sitio: 'el Coliseo', dia: 'jueves 26', hora: '08:00', incluido: true } })
  const fuera = textos.textoDelAviso({ tipo: 'reserva_grupo', payload: { quien: 'Eric', sitio: 'el Coliseo', dia: 'jueves 26', hora: '08:00', incluido: false } })
  // Tanda 10N4 (§4b2): frase entera, sin dos puntos ni coma.
  debe(dentro === 'ERIC ha reservado el Coliseo para ti · jueves 26 · 8:00', 'avisos', `aviso del incluido: «${dentro}»`)
  debe(fuera === 'ERIC ha reservado el Coliseo · jueves 26 · 8:00. ¿Reservas la tuya a la misma hora?', 'avisos', `aviso del no incluido: «${fuera}»`)
}

/* ───────────────────────── 2. La app ───────────────────────── */
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))
const preparar = async (a) => {
  for (let intento = 0; intento < 3; intento++) {
    for (let i = 0; i < 120 && !(await a.evaluar("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await a.esp(500)
    try {
      await a.evaluar('window.__rutaPrueba().then(() => true)')
      break
    } catch (e) {
      if (intento === 2) throw e
      await a.evaluar('location.reload()').catch(() => undefined)
      await a.esp(5000)
    }
  }
  for (let i = 0; i < 80 && !(await a.evaluar("import('/src/store/useRouteStore.ts').then((m) => Boolean(m.useRouteStore.getState().route))")); i++) await a.esp(500)
  await a.evaluar("Promise.all([import('/src/store/useResumenVueloStore.ts'), import('/src/store/useViajeCompartido.ts'), import('/src/store/useMisReservas.ts')]).then(() => true)")
  await a.esp(2500)
  for (let i = 0; i < 6; i++) {
    const hecho = await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
    if (!hecho) break
    await a.esp(600)
  }
}
const GENTE = [
  { id: 'p-eric', nombre: 'Eric', foto: null, esAdmin: true, permiso: 'admin' },
  { id: 'p-ana', nombre: 'Ana', foto: null, esAdmin: false, permiso: 'recomendar' },
  { id: 'p-luis', nombre: 'Luis', foto: null, esAdmin: false, permiso: 'recomendar' },
  { id: 'p-marta', nombre: 'Marta', foto: null, esAdmin: false, permiso: 'recomendar' },
]
/** Quién soy: 'eric' (dueño) o 'ana' / 'luis' (invitados); [] = viaje sin compartir. */
const ponerGente = (a, yo) =>
  a.evaluar(`(async () => {
    const yo = ${JSON.stringify(yo)}
    const g = ${JSON.stringify(GENTE)}.map((p) => ({ ...p, esYo: p.id === 'p-' + yo }))
    sessionStorage.removeItem('trazo:invitado')
    sessionStorage.removeItem('trazo:permiso')
    if (yo && yo !== 'eric') { sessionStorage.setItem('trazo:invitado', '1'); sessionStorage.setItem('trazo:permiso', 'recomendar') }
    // (Vite recarga módulos si otro edita a la vez: se pone en la tienda de la ventana y en la que importa la app ahora.)
    const urls = [...new Set(performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('store/useViajeCompartido.ts')))]
    const tiendas = [window.__viaje]
    for (const u of urls) tiendas.push((await import(/* @vite-ignore */ u)).useViajeCompartido)
    for (const st of new Set(tiendas)) {
      st.setState({ cargar: async () => {} })
      st.getState().poner({ gente: yo ? g : [] })
    }
    // (10N7) Con 3-4 personas en un viaje «couple» saldría cuenta conjunta: esta prueba mira «Cada uno lo suyo».
    if (yo) window.__modoCuentas?.poner('cada_uno', 4)
    // (V120g) La forma de las cuentas la decide «¿Con quién viajas?»: amigos = cuenta del grupo.
    if (yo) { const r = window.__ruta.getState().route; if (r) window.__ruta.setState({ route: { ...r, answers: { ...r.answers, companion: 'friends' } } }) }
    return true
  })()`)
const irAReservas = async (a) => {
  await a.evaluar("window.__ruta.getState().setMode('bookings'); true")
  await a.esp(1500)
}
const irA = async (a, modo) => {
  await a.evaluar(`window.__ruta.getState().setMode('${modo}'); true`)
  await a.esp(1500)
}
// antes → ahora → decisión de Eric (10S10, 1-nov): se hacía clic en el primer hijo del bloque (la envoltura de la cabecera, que ya no recibe el clic) y solo si el bloque tenía menos de 2 hijos; ahora se toca la cabecera de verdad y solo si la flecha dice «cerrada».
const abrirBloque = async (a, bloque) => {
  for (let n = 0; n < 40; n++) {
    const hecho = await a.evaluar(`(() => { const b = document.querySelector('[data-blk="${bloque}"]'); const cab = b && (b.querySelector('[data-cabecera-bloque]') ?? b.firstElementChild); if (!cab) return false; const f = b.querySelector('[data-flecha-bloque]'); if (f ? f.getAttribute('data-flecha-bloque') === 'cerrada' : b.children.length < 2) cab.click(); return true })()`)
    if (hecho) return true
    await a.esp(500)
  }
  return false
}
const esperarAnadela = async (a) => {
  for (let n = 0; n < 40; n++) {
    const hay = await a.evaluar(`(() => { const bloque = document.querySelector('[data-blk="entradas"]'); if (!bloque) return false; return Array.from(bloque.querySelectorAll('button')).some((x) => /Añádela/.test(x.textContent || '') && /Coliseo/.test(x.closest('[class*="min-h-"]')?.textContent || '')) })()`)
    if (hay) return true
    await a.esp(500)
  }
  return false
}
const botonConTexto = (re, dentro = 'document') => `(() => { const raiz = ${dentro}; if (!raiz) return false; const b = Array.from(raiz.querySelectorAll('button')).find((x) => ${re}.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()`

const a = await abrirApp('http://localhost:5173', { ruta: '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0' })
try {
  await preparar(a)
  await a.evaluar('window.__errs = []; const oe = console.error; console.error = (...x) => { window.__errs.push(x.map((y) => (y && y.stack) || String(y)).join(" ").slice(0, 700)); oe(...x) }; true')
  const nombreColiseo = await a.evaluar(`(async () => {
    const { buildEntradasBloque } = await import('/src/lib/bookings.ts')
    const { fetchDestinationExcursions } = await import('/src/lib/destinationExcursions.ts').catch(() => ({}))
    return null
  })()`).catch(() => null)
  void nombreColiseo

  /* — Dueño, viaje SIN compartir: el formulario es el de siempre — */
  await ponerGente(a, '')
  await irAReservas(a)
  await abrirBloque(a, 'entradas')
  await a.esp(1200)
  const filaColiseo = await a.evaluar(`(() => {
    const bloque = document.querySelector('[data-blk="entradas"]')
    const botones = Array.from(bloque?.querySelectorAll('button') ?? []).filter((b) => /Añádela/.test(b.textContent || ''))
    const tarjeta = (b) => b.closest('[class*="min-h-"]')
    const c = botones.find((b) => /Coliseo/.test(tarjeta(b)?.textContent || ''))
    return c ? (tarjeta(c)?.textContent || '').slice(0, 80) : null
  })()`)
  debe(Boolean(filaColiseo), 'app', `en RESERVAS aparece la entrada del Coliseo (${filaColiseo})`)
  await esperarAnadela(a)
  // antes → ahora → decisión de Eric (10S10, 1-nov): «Entradas y Free Tour» entra cerrado; la prueba lo abre tocando su cabecera.
  await a.evaluar(`(() => { const b = document.querySelector('[data-blk="entradas"]'); const cab = b?.querySelector('[data-cabecera-clara]'); if (cab && !Array.from(b.querySelectorAll('button')).some((x) => /Añádela/.test(x.textContent || ''))) cab.click(); return true })()`)
  await a.esp(1200)
  await a.evaluar(`(() => { const bloque = document.querySelector('[data-blk="entradas"]'); const b = Array.from(bloque.querySelectorAll('button')).filter((x) => /Añádela/.test(x.textContent || '')).find((x) => /Coliseo/.test(x.closest('[class*="min-h-"]')?.textContent || '')); b.click(); return true })()`)
  await a.esp(1500)
  const sinCompartir = await a.evaluar(`(() => {
    const hoja = document.querySelector('#add-reservation-heading')?.closest('[role="dialog"]')
    if (!hoja) return null
    const g = hoja.querySelector('[data-guardar-reserva]')
    const est = g ? getComputedStyle(g) : null
    return { paraQuien: Boolean(hoja.querySelector('[data-para-quien], [data-siguiente-paso]')), pagaste: /Lo que pagaste en total/.test(hoja.textContent || ''), precio: /Precio/.test(hoja.textContent || ''), fondo: est?.backgroundImage ?? '', color: est?.color ?? '' }
  })()`)
  debe(sinCompartir && sinCompartir.paraQuien === false, 'sin_compartir', 'en un viaje sin compartir NO sale «¿Para quién es?»')
  debe(sinCompartir && sinCompartir.pagaste === false && sinCompartir.precio === true, 'sin_compartir', 'sin «Lo que pagaste en total, todas las personas.» pero con «Precio»')
  debe(sinCompartir && /linear-gradient/.test(sinCompartir.fondo) && /(111, 78, 55|74, 53, 16)/.test(sinCompartir.color), 'champan', `el botón Guardar está en el dorado (V43: texto #4A3510) (${sinCompartir?.fondo?.slice(0, 40)} · ${sinCompartir?.color})`)
  await a.captura(path.join(SALIDA, '10n_reservas_dueno_sin_compartir.jpg'))
  await a.evaluar("document.querySelector('[aria-labelledby=\"add-reservation-heading\"] button[aria-label=\"Cerrar\"]')?.click(); true")
  await a.esp(600)

  /* — Dueño, viaje compartido (4 personas): «¿Para quién es?» — */
  await ponerGente(a, 'eric')
  await a.esp(800)
  await esperarAnadela(a)
  await a.evaluar(`(() => { const bloque = document.querySelector('[data-blk="entradas"]'); const b = Array.from(bloque.querySelectorAll('button')).filter((x) => /Añádela/.test(x.textContent || '')).find((x) => /Coliseo/.test(x.closest('[class*="min-h-"]')?.textContent || '')); b.click(); return true })()`)
  await a.esp(1500)
  const pq = () =>
    a.evaluar(`(() => {
      const hoja = document.querySelector('#add-reservation-heading')?.closest('[role="dialog"]')
      const bloque = hoja?.querySelector('[data-para-quien]')
      if (!bloque) return null
      const pastillas = Array.from(bloque.querySelectorAll('[data-persona-cuadrada]'))
      const todo = Array.from(hoja.querySelectorAll('*'))
      const orden = (sel) => todo.indexOf(hoja.querySelector(sel))
      return {
        cuenta: String(pastillas.filter((p) => p.dataset.elegida === '1').length) + ' de ' + pastillas.length,
        nombres: pastillas.map((p) => (p.textContent || '').trim()),
        marcadas: pastillas.filter((p) => p.dataset.elegida === '1').map((p) => (p.textContent || '').trim().slice(1)),
        fondoMarcada: getComputedStyle(pastillas.find((p) => p.dataset.elegida === '1')).backgroundColor,
        despuesDeLaDisponibilidad: orden('[data-aviso="disponibilidad"]') < orden('[data-para-quien]'),
        antesDelPrecio: orden('[data-para-quien]') < todo.indexOf(Array.from(hoja.querySelectorAll('span')).find((s) => /Precio/.test(s.textContent || ''))),
        pagaste: /Lo que pagaste en total/.test(hoja.textContent || ''),
        filas: new Set(pastillas.map((p) => Math.round(p.getBoundingClientRect().top))).size,
      }
    })()`)
  // (V45 §4) En grupo la hoja va en DOS pasos: la «¿Para quién es?» de cuatro pastillas ya no está en la hoja de la entrada: el paso 2 («Casi lista») pregunta «¿A qué cuenta lo sumamos?» ([Mi cuenta] / [Cuenta conjunta]).
  // antes → ahora → decisión de Eric (V45 §4): cuatro pastillas con «1 de 4» → [Mi cuenta] / [Cuenta conjunta]; «¿Quién la ha pagado?» solo con la cuenta conjunta.
  await a.evaluar(`(async () => { const hoja = document.querySelector('#add-reservation-heading').closest('[role="dialog"]'); const fichas = Array.from(hoja.querySelectorAll('[role="group"] button')).filter((b) => !b.disabled); ;(fichas[1] ?? fichas[0]).click(); await new Promise((r) => setTimeout(r, 1500)); const c = hoja.querySelector('[data-campo-de-hora="anadir"]'); if (c && c.getAttribute('data-vacia') === '1') { c.click(); await new Promise((r) => setTimeout(r, 600)); /* (V49) el ✓ no inventa la hora: se elige una en la rueda */ (() => { const os = Array.from(document.querySelectorAll('[data-hoja-de-hora] [role="option"]')); (os.find((x) => /^10/.test(x.textContent.trim())) ?? os.at(-1))?.click() })(); await new Promise((r) => setTimeout(r, 300)); document.querySelector('[data-hoja-de-hora-guardar]')?.click(); await new Promise((r) => setTimeout(r, 500)) } for (let i = 0; i < 30 && hoja.querySelector('[data-siguiente-paso]')?.disabled; i++) await new Promise((r) => setTimeout(r, 300)); return Boolean(hoja.querySelector('[data-siguiente-paso]')) })()`)
  const paso1 = await a.evaluar(`(() => { const h = document.querySelector('#add-reservation-heading').closest('[role="dialog"]'); return { siguiente: Boolean(h.querySelector('[data-siguiente-paso]')), guardar: Boolean(h.querySelector('[data-guardar-reserva]')), cuenta: Boolean(h.querySelector('[data-a-que-cuenta]')) } })()`)
  debe(paso1.siguiente && !paso1.guardar && !paso1.cuenta, 'para_quien', `en grupo el paso 1 tiene [Siguiente] y no [Guardar] (${JSON.stringify(paso1)})`)
  await a.evaluar(`document.querySelector('[data-siguiente-paso]').click(); true`)
  await a.esp(900)
  const paso2 = await a.evaluar(`(() => { const h = document.querySelector('#add-reservation-heading').closest('[role="dialog"]'); const opc = Array.from(h.querySelectorAll('[data-cuenta-opcion]')).map((b) => (b.textContent || '').trim()); return { casi: /Casi lista/.test(h.textContent || ''), opc, guardar: Boolean(h.querySelector('[data-guardar-reserva]')), pagado: /Quién la ha pagado/.test(h.textContent || ''), pastillas: h.querySelectorAll('[data-persona-cuadrada]').length } })()`)
  debe(paso2.casi && paso2.opc.join('|') === 'Mi cuenta|Cuenta del grupo' && paso2.guardar, 'para_quien', `el paso 2: «Casi lista», [Mi cuenta] / [Cuenta del grupo] y [Guardar] (${JSON.stringify(paso2)})`)
  debe(paso2.pagado === true, 'para_quien', '(V120b) con varios marcados, «¿Quién la ha pagado?» se pregunta también con «Mi cuenta»')
  await a.evaluar(`document.querySelector('[data-cuenta-opcion="comun"]').click(); true`)
  await a.esp(500)
  debe(await a.evaluar(`/Quién la ha pagado/.test(document.querySelector('#add-reservation-heading').closest('[role="dialog"]').textContent || '')`), 'para_quien', 'con la cuenta del grupo SÍ sale «¿Quién la ha pagado?»')
  await a.captura(path.join(SALIDA, '10n_reservas_dueno_para_quien.jpg'))
  // El día y la hora de la entrada (el primer día del viaje que no esté cerrado y las 08:00 o la primera hora de la rueda).
  const guardada = await a.evaluar(`(async () => {
    const hoja = document.querySelector('#add-reservation-heading').closest('[role="dialog"]')
    // (V45) El día, la hora, [Siguiente] y la cuenta conjunta ya se han puesto arriba.
    const g = hoja.querySelector('[data-guardar-reserva]')
    const texto = g.textContent
    for (let i = 0; i < 30 && g.disabled; i++) await new Promise((r) => setTimeout(r, 300))
    g.click()
    await new Promise((r) => setTimeout(r, 1200))
    // (V69 §2) antes la entrada se guardaba y movía los días sola → ahora sale antes la hoja «Cambiar los días / Solo mover la entrada» (decisión de Eric, V69): la prueba elige [Cambiar los días], que es lo que pasaba antes.
    if (document.querySelector('[data-mover-dias-cambiar]')) { document.querySelector('[data-mover-dias-cambiar]').click(); await new Promise((r) => setTimeout(r, 1200)) }
    const ok = Array.from(document.querySelectorAll('button')).find((b) => /^De acuerdo$/.test((b.textContent || '').trim()))
    ok?.click()
    await new Promise((r) => setTimeout(r, 2500))
    const reservas = window.__ruta.getState().reservations
    return { texto, reservas: reservas.map((r) => ({ id: r.id, refId: r.refId, placeNames: r.placeNames, dateIso: r.dateIso, time: r.time, paraQuien: r.paraQuien })) }
  })()`)
  const ownerRes = guardada.reservas.find((r) => /Coliseo/.test(r.refId))
  debe(Boolean(ownerRes) && ownerRes.paraQuien?.length === 4 && ownerRes.paraQuien.includes('p-eric') && ownerRes.paraQuien.includes('p-ana'), 'para_quien', `con la cuenta del grupo, la entrada del Coliseo queda para los cuatro (${JSON.stringify(ownerRes?.paraQuien)})`)
  // (V45: la hoja ya no deja elegir dos de cuatro) Para el resto de la prueba (Ana incluida, Luis no) se deja la entrada para Eric y Ana, como antes.
  await a.evaluar(`window.__ruta.setState((s) => ({ reservations: s.reservations.map((x) => (/Coliseo/.test(x.refId) ? { ...x, paraQuien: ['p-eric', 'p-ana'] } : x)) })); true`)
  const nReservasDueno = guardada.reservas.length
  const [h, m] = (ownerRes?.time ?? '00:00').split(':')
  const horaOwner = `${Number(h)}:${m}`
  const diaOwner = await a.evaluar(`(async () => { const { diaProsa } = await import('/src/lib/nombreDeDia.ts'); const { dayOfReservation } = await import('/src/lib/bookings.ts'); const r = window.__ruta.getState().route; const res = window.__ruta.getState().reservations.find((x) => /Coliseo/.test(x.refId)); return diaProsa(r, dayOfReservation(r, res).dayNumber) })()`)

  await irAReservas(a)
  await a.esp(1000)
  // (V106a) las tarjetas guardadas entran cerradas: la línea «Personas / Para quién» está dentro; se abre antes de leerla.
  const abrirColiseo = async () => { await a.evaluar(`document.querySelectorAll('[data-entrada-fila*="Coliseo"] [data-reserva-flecha][aria-expanded="false"]').forEach((b) => b.click())`); await a.esp(500) }
  await abrirColiseo()
  const lineaDueno = await a.evaluar(`document.querySelector('[data-entrada-fila*="Coliseo"]')?.textContent ?? null`)
  // (V65, 25-nov) La tarjeta de la entrada lleva cajas (PRECIO / LOCALIZADOR / PERSONAS / ACCESO): «PERSONAS 2 · Eric y Ana» para el dueño y «Tú y Eric · La compró Eric» para Ana. Antes → ahora → decisión de Eric (10S8, 31-oct): la línea «Para Eric, Ana» → las iniciales con «Tú · Ana» (para quién, en redondo, E1); «Cambiar» → la tarjeta propia con sus lápices y [Añadir tu entrada]. Misma información, otra forma.
  debe(lineaDueno && /Tu reserva\s*EA(?![A-Z])/.test(lineaDueno), 'para_quien', `el dueño ve en su tarjeta las caras de Eric y Ana (V120d) (${lineaDueno})`)
  await a.captura(path.join(SALIDA, '10n_reservas_dueno_entradas.jpg'))

  /* — Ana (incluida): la misma pantalla, en gris, y «Reservada ✓» — */
  await ponerGente(a, 'ana')
  await a.esp(1500)
  await irAReservas(a)
  await a.esp(1200)
  // (Tanda 10N5 §6c) Ya no hay zona en gris para Llegada y Alojamiento: el invitado de un viaje compartido ve «lo de cada uno» (su vuelo y su alojamiento, con «Lo ha puesto Eric · …» o «Falta»/«Tuyo») y los pone él.
  const gris = await a.evaluar(`(() => {
    const zonas = Array.from(document.querySelectorAll('[data-solo-lectura]'))
    const bloques = zonas.map((z) => z.querySelector('[data-blk]')?.dataset.blk)
    return { bloques, llegada: Boolean(document.querySelector('[data-blk="llegada"]')), hotel: Boolean(document.querySelector('[data-blk="aloj"]')), cadaUno: Boolean(document.querySelector('[data-lo-de-cada-uno]')), vuelo: Boolean(document.querySelector('[data-tarjeta-vuelo], [data-falta-tarjeta="vuelo"]')), aloj: Boolean(document.querySelector('[data-tarjeta-aloj], [data-falta-tarjeta="alojamiento"]')), titulo: Array.from(document.querySelectorAll('span')).some((s) => /^Reservas$/.test((s.textContent || '').trim())), solo: /Aquí solo se mira/.test(document.body.textContent || ''), entradas: Boolean(document.querySelector('[data-blk="entradas"]')) }
  })()`)
  debe(gris.llegada && gris.hotel, 'cada_uno', `(V120b) quien solo recomienda ve los mismos bloques de Llegada y Alojamiento (sin nada puesto, en gris) (${JSON.stringify(gris)})`)
  debe(gris.titulo && gris.entradas && !gris.solo, 'misma_pantalla', 'el invitado ve la misma pantalla Reservas (con su bloque de Entradas) y sin «Aquí solo se mira»')
  await a.captura(path.join(SALIDA, '10n_reservas_invitado_gris.jpg'))

  await abrirBloque(a, 'entradas')
  await a.esp(1000)
  await abrirColiseo()
  const filaAna = await a.evaluar(`(() => { const f = document.querySelector('[data-entrada-fila*="Coliseo"]'); return f ? { texto: f.textContent, cambiar: Array.from(f.querySelectorAll('button')).some((b) => /Cambiar/.test(b.textContent)) } : null })()`)
  debe(filaAna && /Tu reserva\s*EA(?![A-Z])/.test(filaAna.texto) && !filaAna.cambiar, 'incluida', `Ana (incluida) ve el Coliseo reservado, «Eric la ha reservado para ti», sin Cambiar (${filaAna?.texto})`)
  await a.captura(path.join(SALIDA, '10n_reservas_invitada_incluida.jpg'))
  // DÍAS: «Reservada ✓»
  await irA(a, 'days')
  const etq = await a.evaluar(`(async () => {
    const { useRouteStore } = await import('/src/store/useRouteStore.ts')
    const r = useRouteStore.getState().route
    const res = useRouteStore.getState().reservations.find((x) => /Coliseo/.test(x.refId))
    const { dayOfReservation } = await import('/src/lib/bookings.ts')
    useRouteStore.getState().setActiveDayId?.(dayOfReservation(r, res).id)
    return true
  })()`)
  void etq
  const etiquetaAna = await etiquetaDeLaParada(a)
  debe(etiquetaAna === 'tengo', 'dias', `en DÍAS, Ana ve el botón de la entrada en verde con ✓, sin palabras (Tanda 10N4) (${etiquetaAna})`)
  await a.captura(path.join(SALIDA, '10n_reservas_dias_etiqueta_incluida.jpg'))
  // La campana de Ana
  const campanaAna = await leerCampana(a)
  debe(campanaAna.some((t) => t === `ERIC ha reservado el Coliseo para ti · ${diaOwner} · ${horaOwner}`), 'campana', `la campana de Ana: «Eric ha reservado el Coliseo para ti el ${diaOwner} a las ${horaOwner}.» (${JSON.stringify(campanaAna)})`)
  const botonesAna = await a.evaluar(`Array.from(document.querySelectorAll('[role="dialog"] button')).map((b) => (b.textContent || '').trim())`)
  debe(!botonesAna.includes('Reservar la mía a la misma hora') && !botonesAna.includes('Ya la tengo'), 'campana', 'al incluido no le salen los botones de comprar la suya')
  await cerrarCampana(a)

  /* — Luis (no incluido): «Comprar entrada» y su aviso — */
  await ponerGente(a, 'luis')
  await a.esp(1500)
  const etiquetaLuis = await etiquetaDeLaParada(a)
  debe(etiquetaLuis === 'grupo', 'dias', `en DÍAS, Luis (no incluido) ve el botón de la entrada en frambuesa con el numerito de cuántos la tienen (Tanda 10N4) (${etiquetaLuis})`)
  const colorLuis = await a.evaluar(`getComputedStyle(document.querySelector('[data-boton-entrada="grupo"]')).backgroundImage`)
  const colorAna = 'rgb(65, 134, 87)'
  void colorAna
  debe(!/63, 160, 102/.test(colorLuis) && /oklch|rgb/.test(colorLuis), 'dias', `y en frambuesa (${colorLuis})`)
  await a.captura(path.join(SALIDA, '10n_reservas_dias_etiqueta_no_incluido.jpg'))
  const campanaLuis = await leerCampana(a)
  debe(campanaLuis.some((t) => t === `ERIC y ANA han reservado el Coliseo · ${diaOwner} · ${horaOwner}. ¿Reservas la tuya a la misma hora?`), 'campana', `la campana de Luis (10N6, plural con los nombres): «Eric y Ana han reservado el Coliseo · ${diaOwner} · ${horaOwner}. ¿Reservas la tuya a la misma hora?» (${JSON.stringify(campanaLuis)})`)
  const botonesLuis = await a.evaluar(`Array.from(document.querySelectorAll('[role="dialog"] button')).map((b) => (b.textContent || '').trim())`)
  debe(botonesLuis.includes('Reservar la mía a la misma hora') && botonesLuis.includes('Ya la tengo'), 'campana', 'y lleva [Reservar la mía a la misma hora] y [Ya la tengo]')
  await a.captura(path.join(SALIDA, '10n_reservas_campana_no_incluido.jpg'))
  // Contar / leer
  const cuenta = () => a.evaluar(`(() => { const b = document.querySelector('[data-campana-cuenta], [aria-label*="aviso" i] [class*="rounded-full"]'); return document.body.innerHTML.length })()`)
  void cuenta
  const leido = await a.evaluar(`(async () => {
    const { useNoticesStore } = await import('/src/store/useNoticesStore.ts')
    const id = Array.from(window.__ruta.getState().reservations).map((r) => 'reserva-grupo:' + r.id).find((x) => x)
    const antes = useNoticesStore.getState().readIds.includes(id)
    const marcar = document.querySelector('[role="dialog"] [data-fila-aviso^="a:reserva-grupo"]') // (10N4: tocar el aviso lo da por leído; ya no hay botón «Marcar como leído» por aviso)
    marcar?.click()
    await new Promise((r) => setTimeout(r, 400))
    const despues = useNoticesStore.getState().readIds.includes(id)
    const sigue = /ha(n)? reservado el Coliseo/.test(document.querySelector('[role="dialog"]')?.textContent || '')
    return { antes, despues, sigue }
  })()`)
  debe(leido.antes === false && leido.despues === true && leido.sigue === true, 'campana', 'al leerlo deja de contar (queda en leídos) y se queda en la lista')
  await cerrarCampana(a)

  // (V120e) En RESERVAS ya no se persigue a nadie: a quien le falta, en su «Por reservar», «(caras) Ya entran a las HH:MM». [Reservar la mía a la misma hora] sigue en la campana y en la ficha.
  await irAReservas(a)
  await abrirBloque(a, 'entradas')
  await a.esp(1000)
  const filaLuis = await a.evaluar(`(() => { const e = document.querySelector('[data-blk="entradas"] [data-ya-entran]'); return e ? { hora: e.getAttribute('data-ya-entran'), texto: e.textContent.trim(), boton: /Reservar la mía/.test(document.querySelector('[data-blk="entradas"]').textContent) } : null })()`)
  debe(filaLuis && filaLuis.hora === horaOwner && new RegExp(`Ya entran a las ${horaOwner}`).test(filaLuis.texto) && !filaLuis.boton, 'misma_hora', `en RESERVAS, el Coliseo de Luis dice «Ya entran a las ${horaOwner}», sin botón que persiga (${JSON.stringify(filaLuis)})`)
  await a.captura(path.join(SALIDA, '10n_reservas_invitado_misma_hora_tarjeta.jpg'))
  await leerCampana(a)
  await a.evaluar(botonConTexto('/Reservar la mía a la misma hora/'))
  await a.esp(1800)
  const abierta = await a.evaluar(`(() => {
    const hoja = document.querySelector('#add-reservation-heading')?.closest('[role="dialog"]')
    if (!hoja) return null
    const marcado = Array.from(hoja.querySelectorAll('[role="group"] button')).find((b) => b.getAttribute('aria-pressed') === 'true')
    const rueda = hoja.querySelector('[data-time-wheel], [role="listbox"]')
    const g = hoja.querySelector('[data-guardar-reserva]')
    return { igual: hoja.querySelector('[data-igual-que]')?.textContent ?? null, dia: marcado?.textContent ?? null, boton: g?.textContent ?? null, paraQuien: Boolean(hoja.querySelector('[data-para-quien]')), modo: g?.dataset.guardarReserva }
  })()`)
  debe(abierta && new RegExp(`ERIC( y ANA)? van? el ${diaOwner} a las ${horaOwner}`).test(abierta.igual ?? ''), 'misma_hora', `la compra se abre diciendo lo del dueño (${abierta?.igual})`)
  debe(abierta && /^Ir a comprar$/.test(abierta.boton ?? '') && abierta.modo === 'comprar', 'misma_hora', `con la hora ya elegida (${abierta?.boton})`)
  const numDiaOwner = diaOwner.split(' ')[1]
  debe(abierta && new RegExp(`(^|\\D)${numDiaOwner}(\\D|$)`).test(abierta.dia ?? ''), 'misma_hora', `y el día ya elegido (${abierta?.dia} · el del dueño es el ${diaOwner})`)
  debe(abierta && abierta.paraQuien === true, 'misma_hora', '(10N5) quien compra la suya también ve «¿Para quién es?» (la reserva es suya y decide para quién)')
  await a.captura(path.join(SALIDA, '10n_reservas_invitado_misma_hora_compra.jpg'))
  // Abrir la compra y guardarla: es suya, no cambia las reservas del dueño.
  await a.evaluar(`(() => { window.open = () => null; return true })()`)
  await a.evaluar(`document.querySelector('[data-guardar-reserva]').click(); true`)
  await a.esp(800)
  // (10N8, §8) Tras abrir la compra la hoja sigue siendo la misma: al volver a la app pregunta «¿Has comprado la entrada…?» y [Sí, guardarla] la apunta.
  await a.evaluar(`document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); true`)
  await a.esp(800)
  const trasAbrir = await a.evaluar(`document.querySelector('[data-pregunta-compra]') ? 'guardar' : null`)
  debe(trasAbrir === 'guardar', 'misma_hora', '(10N8) al volver de abrir la compra sale «¿Has comprado la entrada…?»')
  await a.evaluar(`document.querySelector('[data-compra-si]').click(); true`)
  await a.esp(1200)
  const propias = await a.evaluar(`(async () => { const { useMisReservas } = await import('/src/store/useMisReservas.ts'); return { mias: useMisReservas.getState().lista.map((r) => ({ refId: r.refId, dateIso: r.dateIso, time: r.time, paraQuien: r.paraQuien })), dueno: window.__ruta.getState().reservations.length } })()`)
  debe(propias.mias.length === 1 && /Coliseo/.test(propias.mias[0].refId) && propias.mias[0].time === ownerRes.time && propias.mias[0].dateIso === ownerRes.dateIso, 'misma_hora', `la entrada de Luis queda en SU lista con el mismo día y hora (${JSON.stringify(propias.mias)})`)
  debe(propias.dueno === nReservasDueno, 'misma_hora', 'y NO entra en las reservas del dueño (el viaje sigue con las mismas)')
  await abrirColiseo()
  const lineaLuis = await a.evaluar(`document.querySelector('[data-entrada-fila*="Coliseo"]')?.textContent ?? null`)
  debe(lineaLuis && /Tu reserva\s*[A-Z]*L/.test(lineaLuis), 'misma_hora', `Luis ve ahora SU entrada del Coliseo como reservada, con su cara (${lineaLuis})`)
  await a.captura(path.join(SALIDA, '10n_reservas_invitado_la_suya.jpg'))
  const etiquetaLuis2 = await (async () => { await irA(a, 'days'); return etiquetaDeLaParada(a) })()
  debe(etiquetaLuis2 === 'tengo', 'dias', `con la suya comprada, Luis pasa a ver el botón verde con ✓ (${etiquetaLuis2})`)

  /* — La de Luis no cuadra con la ruta — */
  await a.evaluar(`(async () => {
    const { useMisReservas } = await import('/src/store/useMisReservas.ts')
    const r = window.__ruta.getState().route
    const orig = useMisReservas.getState().lista[0]
    const otroDia = r.days.filter((d) => !d.isReturnLeg).find((d) => d.dayNumber !== window.__ruta.getState().reservations.find((x) => /Coliseo/.test(x.refId)) && true)
    const { addDaysToIso } = await import('/src/lib/dateRange.ts')
    const fecha = addDaysToIso(orig.dateIso, 1)
    useMisReservas.getState().anadir({ ...orig, id: 'res-luis-otro-dia', dateIso: fecha })
    return true
  })()`)
  await irAReservas(a)
  await abrirBloque(a, 'entradas')
  await a.esp(1200)
  const noCuadra = await a.evaluar(`document.querySelector('[data-entrada-no-cuadra]')?.textContent ?? null`)
  debe(noCuadra && /^Tu entrada del Coliseo es el .+, y en la ruta está el .+\.$/.test(noCuadra) && noCuadra.includes(diaOwner), 'no_cuadra', `si la entrada del invitado cae otro día, se le avisa en RESERVAS (${noCuadra})`)
  await a.captura(path.join(SALIDA, '10n_reservas_invitado_no_cuadra.jpg'))
  const campanaNoCuadra = await leerCampana(a)
  debe(campanaNoCuadra.some((t) => /^Tu entrada del Coliseo es el .+, y en la ruta está el .+\.$/.test(t)), 'no_cuadra', `y en la campana (${JSON.stringify(campanaNoCuadra)})`)
  await cerrarCampana(a)

  /* — El dueño no ve las entradas del invitado — */
  await ponerGente(a, 'eric')
  await irAReservas(a)
  await abrirBloque(a, 'entradas')
  await a.esp(900)
  const mismasDueno = await a.evaluar(`window.__ruta.getState().reservations.length`)
  debe(mismasDueno === nReservasDueno, 'suya', 'lo que compra el invitado es suyo: las reservas del dueño siguen siendo las mismas')
  await abrirColiseo()
  const lineaDueno2 = await a.evaluar(`document.querySelector('[data-entrada-fila*="Coliseo"]')?.textContent ?? null`)
  debe(lineaDueno2 && !/Cambiar.*Cambiar/.test(lineaDueno2) && /Tu reserva\s*EA(?![A-Z])/.test(lineaDueno2), 'suya', `y su RESERVAS sigue con Eric y Ana, sin rastro de la entrada de Luis (${lineaDueno2})`)
} catch (e) {
  console.log('ERRS', await a.evaluar('JSON.stringify(window.__errs)').catch(() => '?'))
  throw e
} finally {
  a.cerrar()
}

async function etiquetaDeLaParada(a) {
  // Abre el día del Coliseo en DÍAS y lee la etiqueta corta de esa parada.
  await a.evaluar("window.__ruta.getState().setMode('days'); true")
  await a.esp(1200)
  for (let i = 0; i < 25; i++) {
    const t = await a.evaluar(`(() => { const e = document.querySelector('[data-boton-entrada]'); return e ? e.dataset.botonEntrada : null })()`)
    if (t) return t
    // Abre la pestaña DÍAS y el día de la reserva
    await a.evaluar(`(() => {
      const tab = Array.from(document.querySelectorAll('button, a')).find((b) => /^(Días|DÍAS|Itinerario)$/i.test((b.textContent || '').trim()))
      tab?.click()
      return true
    })()`)
    await a.esp(500)
    await a.evaluar(`(async () => {
      const { useRouteStore } = await import('/src/store/useRouteStore.ts')
      const { dayOfReservation } = await import('/src/lib/bookings.ts')
      const s = useRouteStore.getState()
      const res = s.reservations.find((x) => /Coliseo/.test(x.refId))
      const dia = res ? dayOfReservation(s.route, res) : null
      if (dia) s.setActiveDayId?.(dia.id)
      return true
    })()`)
    await a.esp(700)
  }
  return null
}
async function leerCampana(a) {
  await a.evaluar(`(() => { const b = document.querySelector('button[aria-label^="Avisos"]'); b?.click(); return Boolean(b) })()`)
  await a.esp(1200)
  return a.evaluar(`Array.from(document.querySelectorAll('[role="dialog"] [data-aviso-texto], [role="dialog"] [data-aviso-texto] + span, [role="dialog"] .font-display, [role="dialog"] p')).map((e) => (e.textContent || '').trim())`)
}
async function cerrarCampana(a) {
  await a.evaluar(`document.querySelector('[role="dialog"][aria-labelledby="notices-heading"] button[aria-label="Cerrar"]')?.click(); true`)
  await a.esp(500)
}

/* ───────────────────────── Resultado ───────────────────────── */
for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
console.log(`\nPrueba de la Tanda 10N (D1, RESERVAS del invitado): ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)
