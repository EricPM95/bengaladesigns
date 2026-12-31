// V113f: RESERVAS › Coche como el vuelo y el alojamiento (Design «Reservas-Coche», pasos 1 a 5) y el enlace de afiliado nuevo.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV113f.mjs [codigo|roma|roma-a-mano|lanza|lanza-a-mano]
//   CAPTURAS=1 deja capturas a 390 y 360 px en docs/dias/V113f_capturas/. Sin Supabase real. Un solo navegador cada vez, que se cierra.
import { quitada } from './_quitadas.mjs'
import fs from 'node:fs'
import { abrir, R } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113f_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  if (quitada(import.meta.url, regla, texto)) return
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const AFILIADO = 'https://www.discovercars.com/?a_aid=viajesbengala'

function parteCodigo() {
  console.log('1. Código')
  debe(leer('src/lib/enlacesAfiliado.ts').includes(`AFILIADO_COCHE = '${AFILIADO}'`), 'afiliado', 'AFILIADO_COCHE es el nuevo enlace')
  const todo = ['src/lib/vehicleRentalLinks.ts', 'src/components/route/reservas/CocheDeViaje.tsx', 'src/components/route/reservas/UtilParaElViaje.tsx'].map(leer).join('\n')
  debe(!/a_aid=JUTRIP/.test(todo), 'sin-enlace-viejo', 'no queda el enlace viejo en el código que lo usa')
  const t = leer('src/components/route/reservas/TarjetaDeCoche.tsx')
  debe(/Datos del coche/.test(t) && !/Datos de tu vehículo/.test(t), 'datos-del-coche', '«Datos del coche»')
  const c = leer('src/components/route/reservas/CocheDeViaje.tsx')
  debe(!/^\s*Reservar coche\s*$/m.test(c) && !/^\s*Te llevamos a/m.test(c), 'sin-reservar-coche', 'ni [Reservar coche] ni «Te llevamos a…» dentro del bloque')
  debe(/Añadir mi coche/.test(c) && /Buscar coche/.test(c) && /¿Ya tienes coche\?/.test(c) && /¿Aún no\?/.test(c), 'textos-vacio', 'los textos del bloque sin coche')
  debe(/Guardar coche/.test(leer('src/components/route/reservas/ReservaDelCoche.tsx')), 'guardar-coche', '[Guardar coche]')
}

async function parteDestino(lanza, aMano, pases) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, montar, clicSel, poner, hora } = x
  await ev('(window.__sinAnadirAMano = true)') // la prueba pulsa ella misma [Añadir a mano] (el montaje común lo pulsa solo)
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const cuantos = (s) => ev(`document.querySelectorAll(${JSON.stringify(s)}).length`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const alto = (s) => ev(`Math.round(document.querySelector(${JSON.stringify(s)})?.getBoundingClientRect().height ?? -1)`)
  const foto = async (nombre, ancho = 390) => {
    if (!CAPTURAS) return
    if (ancho !== 390) await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: 760, deviceScaleFactor: 1, mobile: true })
    await a.esp(500)
    await a.captura(`${DIR}/${NOM}_${nombre}${ancho !== 390 ? `_${ancho}` : ''}.jpg`)
    if (ancho !== 390) await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  }
  const pedir = async () => {
    await ev(`(${R}.getState().setMode('bookings'), true)`)
    await a.esp(600)
    await ev("(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('coche') ?? true")
    await a.esp(1600)
    if (!lanza && !(await hay('[data-coche-tarjeta]')) && (await hay('[data-cabecera-coche-alquiler]'))) await clicSel('[data-cabecera-coche-alquiler]')
    await a.esp(500)
  }
  const pulsar = async (sel) => {
    await ev(`(() => { document.querySelector(${JSON.stringify(sel)})?.click(); return true })()`)
    await a.esp(800)
  }
  const cerrarHoja = async () => {
    await ev("(() => { [...document.querySelectorAll('[role=dialog] [data-cruz-de-hoja]')].pop()?.click(); return true })()")
    await a.esp(900)
  }
  const estado = () => ev(`(async () => { const s = ${R}.getState(); return { alq: s.rentalVehicleBooking, otros: s.otrosCoches.length, coche: s.route?.answers?.coche ?? null } })()`)
  const aMano_ = async () => {
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
  }
  const gente = (dos) =>
    ev(`(async () => { const V = await import('/src/store/useViajeCompartido.ts'); V.useViajeCompartido.getState().poner({ gente: ${dos ? "[{ id: 'u1', nombre: 'Eric', foto: null, esAdmin: true, esYo: true }, { id: 'u2', nombre: 'Ana', foto: null, esAdmin: false }]" : '[]'} }); return true })()`)
  const abrirFormulario = async () => {
    if (lanza) await pulsar('[data-anadir-coche]')
    else {
      await ev("(await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirMenu() ?? true")
      await a.esp(1100)
      await pulsar('[data-casilla-anadir="coche"]')
    }
    await a.esp(1500)
  }
  try {
    for (const pase of pases) {
      const P = pase === 'gratis' ? 'sin-pase' : 'con-pase'
      const version = () => ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
      const nuevo = async () => {
        await montar({ modo: 'bookings', coche: null })
        await aMano_()
        await version()
        await gente(false)
      }
      // ── 1. Sin coche (solo Lanzarote tiene el bloque a la vista)
      await nuevo()
      await pedir()
      if (lanza) {
        const B = '[data-bloque-coche]'
        const t = await texto(B)
        debe(/¿Ya tienes coche\?/.test(t) && /Añadir mi coche/.test(t) && /¿Aún no\?/.test(t) && /Buscar coche/.test(t), `${NOM}-${P}-1-textos`, t)
        debe(!/DiscoverCars|Reservar coche|Te llevamos/.test(t), `${NOM}-${P}-1-sin-discovercars`, 'sin «Te llevamos a DiscoverCars» ni [Reservar coche]')
        debe(/¿No vas a conducir\?/.test(t) && (await hay('[data-no-conduces]')), `${NOM}-${P}-1-no-conduces`, '«¿No vas a conducir?» sigue')
        const href = await ev("document.querySelector('[data-coche-reservar]')?.getAttribute('href')")
        debe(href === AFILIADO, `${NOM}-${P}-1-afiliado`, `[Buscar coche] lleva a ${href}`)
        debe((await cuantos(`${B} input`)) === 0, `${NOM}-${P}-1-sin-campos`, 'dentro del bloque ya no van los campos')
        debe((await cuantos(`${B} a[data-coche-reservar], ${B} button[data-anadir-coche]`)) === 2, `${NOM}-${P}-1-dos-botones`, 'un botón blanco y uno dorado')
        await foto(`${P}_1_sin_coche`)
        await foto(`${P}_1_sin_coche`, 360)
      }
      // ── 2. La puerta
      await abrirFormulario()
      debe(await hay('[data-hoja-subir-reserva="coche"]'), `${NOM}-${P}-2-puerta`, 'sale la hoja «Tu coche»')
      debe((await texto('[data-hoja-subir-reserva="coche"]')).includes('Subir reserva') && (await hay('[data-subir-reserva-mano]')), `${NOM}-${P}-2-botones`, '[Subir reserva] y [Añadir a mano]')
      const cand = await ev("document.querySelector('[data-subir-reserva]')?.getAttribute('data-con-candado')")
      debe(cand === (pase === 'gratis' ? '1' : '0'), `${NOM}-${P}-2-candado`, `candado: ${cand}`)
      await foto(`${P}_2_puerta`)
      // ── 3. A mano
      await pulsar('[data-subir-reserva-mano]')
      debe(await hay('[data-reserva-coche-campos]'), `${NOM}-${P}-3-formulario`, 'sale el formulario')
      debe((await texto('#hoja-reserva-coche')) === 'Coche', `${NOM}-${P}-3-titulo`, await texto('#hoja-reserva-coche'))
      debe(lanza ? (await cuantos('[data-coche-opcion]')) === 2 : (await cuantos('[data-coche-opcion]')) === 0, `${NOM}-${P}-3-interruptor`, lanza ? '«Coche de alquiler | Mi coche» en un destino de coche' : 'Roma: sin «Mi coche»')
      debe((await cuantos('[data-dia-cuadrado]')) >= 6, `${NOM}-${P}-3-dias`, 'los días del viaje en cuadritos (recogida y devolución)')
      debe((await cuantos('[data-coche-persona]')) === 0, `${NOM}-${P}-3-solo`, 'viajando solo, sin «¿Para quién es?»')
      debe(await ev("document.querySelector('[data-reserva-coche-guardar]')?.disabled === true"), `${NOM}-${P}-3-guardar-apagado`, '[Guardar coche] apagado mientras falte lo marcado con *')
      debe((await texto('[data-reserva-coche-guardar]')) === 'Guardar coche', `${NOM}-${P}-3-boton`, await texto('[data-reserva-coche-guardar]'))
      const ph = await ev("document.querySelector('[data-reserva-coche-campo=\"lugarRecogida\"]')?.placeholder")
      debe(lanza ? ph === 'Aeropuerto de Lanzarote' : ph === 'El aeropuerto', `${NOM}-${P}-3-lugar-del-destino`, `ejemplo: ${ph}`)
      await foto(`${P}_3_formulario`)
      await foto(`${P}_3_formulario`, 360)
      await ev("(() => { document.querySelector('[data-reserva-coche-campos]')?.parentElement?.scrollTo?.(0, 9999); return true })()")
      // Rellenar
      const dias = '[data-reserva-coche-fecha="fechaRecogida"] [data-dia-cuadrado]'
      const idas = await ev(`[...document.querySelectorAll(${JSON.stringify(dias)})].map((e) => e.getAttribute('data-dia-cuadrado'))`)
      await ev(`(() => { document.querySelectorAll(${JSON.stringify(dias)})[0]?.click(); return true })()`)
      await ev("(() => { document.querySelectorAll('[data-reserva-coche-fecha=\"fechaDevolucion\"] [data-dia-cuadrado]')[3]?.click(); return true })()")
      await a.esp(300)
      await hora('[data-reserva-coche-hora="horaRecogida"] [data-campo-de-hora]')
      await hora('[data-reserva-coche-hora="horaDevolucion"] [data-campo-de-hora]')
      await poner('[data-reserva-coche-campo="lugarRecogida"]', lanza ? 'Aeropuerto de Lanzarote' : 'Aeropuerto de Ciampino')
      await poner('[data-reserva-coche-campo="lugarDevolucion"]', lanza ? 'Aeropuerto de Lanzarote' : 'Aeropuerto de Ciampino')
      await a.esp(400)
      debe(await ev("document.querySelector('[data-reserva-coche-guardar]')?.disabled === false"), `${NOM}-${P}-3-guardar-listo`, 'con todo lo marcado, [Guardar coche] se enciende')
      await foto(`${P}_3_formulario_lleno`)
      await pulsar('[data-reserva-coche-guardar]')
      await a.esp(1800)
      const s1 = await estado()
      debe(Boolean(s1.alq) && s1.alq.startDate === idas[0] && s1.alq.horaRecogida === '10:00' && s1.alq.horaDevolucion === '18:00', `${NOM}-${P}-3-guardado`, JSON.stringify(s1.alq))
      // ── 4. Guardado (cerrado y abierto)
      await ev(`(${R}.setState((q) => ({ rentalVehicleBooking: { ...q.rentalVehicleBooking, precio: { amount: 120, currency: 'EUR' } } })), true)`)
      await gente(true)
      await pedir()
      const T = '[data-coche-tarjeta="1"]'
      debe(await hay(T), `${NOM}-${P}-4-tarjeta`, 'sale la tarjeta del coche')
      const tt = await texto(T)
      debe(/TU COCHE/.test(tt) && /Coche de alquiler/.test(tt) && /RECOGIDA/.test(tt) && /DEVOLUCIÓN/.test(tt) && /3 DÍAS/.test(tt), `${NOM}-${P}-4-contenido`, tt)
      // (V113v) La tarjeta ya no lleva el subtítulo «Para Eric y Ana · 120 €»: el precio y las personas van dentro, en «Más datos» y «En este coche».
      debe((await cuantos(`${T} [data-lunas] svg`)) === 0 && (await hay(`${T} [data-coche-icono]`)), `${NOM}-${P}-4-sin-lunas`, 'sin lunas: el coche entre las dos fechas')
      debe(/^(Datos del coche|Tu reserva( \S{1,2})*)$/.test(await texto(`${T} [data-fila-despliega]`)), `${NOM}-${P}-4-fila`, await texto(`${T} [data-fila-despliega]`))
      const hf = await alto(`${T} [data-fila-despliega]`)
      debe(hf > 0 && hf <= 38, `${NOM}-${P}-4-fila-fina`, `la fila mide ${hf} px`)
      debe(!(await hay(`${T} [data-reserva-abierta]`)), `${NOM}-${P}-4-cerrada`, 'sale cerrada')
      debe((await cuantos(`${T} button[aria-label="Cambiar el coche"]`)) === 1 && (await cuantos(`${T} button[aria-label="Quitar el coche"]`)) === 1, `${NOM}-${P}-4-iconos`, 'lápiz y papelera arriba a la derecha')
      await foto(`${P}_4_guardado_cerrado`)
      await pulsar(`${T} [data-fila-despliega]`)
      const ab = await texto(`${T} [data-reserva-abierta]`)
      // (V113v) Recogida, devolución y horas van plegadas en «Más datos»; a la vista: «En este coche» y el botón de la reserva.
      debe(/Recogida/.test(ab) && !/Más datos|EN ESTE COCHE/i.test(ab) && /Añadir tu reserva|Sube tu reserva/i.test(ab), `${NOM}-${P}-4-abierta`, ab)
      // (V113v) La línea gris «Desde el PDF…» ya no va en la tarjeta guardada: queda el botón «Sube tu reserva».
      debe(/Sube tu reserva|Añadir tu reserva/i.test(ab), `${NOM}-${P}-4-linea-pdf`, 'el botón de la reserva')
      const cd = await ev(`document.querySelector('${T} [data-anadir-doc]')?.getAttribute('data-con-candado')`)
      debe(cd === (pase === 'gratis' ? '1' : '0'), `${NOM}-${P}-4-candado-reserva`, `candado de «Sube tu reserva»: ${cd}`)
      await foto(`${P}_4_guardado_abierto`)
      await foto(`${P}_4_guardado_abierto`, 360)
      // DÍAS sigue contando el coche
      await ev(`(async () => { const s = ${R}.getState(); const d = s.route.days.find((q) => !q.isReturnLeg) ; s.setActiveDayId(d.id); s.setMode('days'); return true })()`)
      await a.esp(2500)
      if (!lanza) debe((await cuantos('[data-coche-evento="recoge"]')) >= 1, `${NOM}-${P}-4-dias-recoge`, 'DÍAS: «Recoges el coche»')
      // Editar y borrar
      await pedir()
      await pulsar(`${T} button[aria-label="Cambiar el coche"]`)
      debe((await hay('[data-reserva-coche-campos]')) && (await ev("document.querySelector('[data-reserva-coche-campo=\"lugarRecogida\"]')?.value")) !== '', `${NOM}-${P}-4-editar`, 'el lápiz abre el formulario con lo guardado')
      await foto(`${P}_4_editar`)
      await cerrarHoja()
      await pulsar(`${T} button[aria-label="Quitar el coche"]`)
      await ev("(() => { const b = [...document.querySelectorAll('button')].find((e) => /Sí, eliminar/.test(e.textContent)); b?.click(); return true })()")
      await a.esp(900)
      const s2 = await estado()
      debe(!s2.alq, `${NOM}-${P}-4-borrar`, 'la papelera lo quita (con su confirmación)')
      // ── 5. Mi coche (solo destinos de coche)
      if (lanza) {
        await nuevo()
        await pedir()
        await abrirFormulario()
        await pulsar('[data-subir-reserva-mano]')
        await pulsar('[data-coche-opcion="propio"]')
        debe(await ev("document.querySelector('[data-reserva-coche-guardar]')?.disabled === false"), `${NOM}-${P}-5-guardar`, 'con «Mi coche» se puede guardar sin más')
        debe(!(await hay('[data-reserva-coche-tramo]')), `${NOM}-${P}-5-sin-tramos`, 'sin recogida ni devolución')
        await foto(`${P}_5_formulario_mi_coche`)
        await pulsar('[data-reserva-coche-guardar]')
        await a.esp(1500)
        const s3 = await estado()
        debe(s3.coche === 'propio' && !s3.alq, `${NOM}-${P}-5-guardado`, JSON.stringify({ coche: s3.coche }))
        await pedir()
        const M = '[data-coche-tarjeta="1"]'
        const tm = await texto(M)
        debe(/Mi coche/.test(tm) && /Tu propio coche/.test(tm) && /RECOGIDA/.test(tm) && /DÍAS/.test(tm), `${NOM}-${P}-5-tarjeta`, tm)
        debe(!(await hay(`${M} [data-fila-despliega]`)) && !/Datos del coche/.test(tm), `${NOM}-${P}-5-sin-desplegable`, 'sin desplegable')
        debe(!/€/.test(tm) && !/TU RESERVA/.test(tm), `${NOM}-${P}-5-sin-precio-ni-reserva`, 'sin reserva ni precio')
        debe((await texto('[data-cabecera-coche]')).includes('Listo'), `${NOM}-${P}-5-listo`, 'el bloque dice «Listo»')
        await foto(`${P}_5_mi_coche`)
        await foto(`${P}_5_mi_coche`, 360)
        // Cambiar a alquiler con el lápiz
        await pulsar(`${M} button[aria-label="Cambiar el coche"]`)
        debe((await ev("document.querySelector('[data-coche-opcion=\"propio\"]')?.getAttribute('aria-checked')")) === 'true', `${NOM}-${P}-5-editar-propio`, 'el lápiz abre «Mi coche» marcado')
        await cerrarHoja()
        // Quitar Mi coche vuelve a «sin coche»
        await pulsar(`${M} button[aria-label="Quitar el coche"]`)
        await ev("(() => { const b = [...document.querySelectorAll('button')].find((e) => /Sí, eliminar/.test(e.textContent)); b?.click(); return true })()")
        await a.esp(900)
        debe((await estado()).coche !== 'propio', `${NOM}-${P}-5-borrar`, 'quitar «Mi coche» vuelve a sin coche')
      }
      // ── Con varias personas: «¿Para quién es?»
      await nuevo()
      await gente(true)
      await pedir()
      await abrirFormulario()
      await pulsar('[data-subir-reserva-mano]')
      debe((await cuantos('[data-coche-fila="para-quien"] [data-para-quien-cuadrados] [aria-pressed="true"], [data-coche-fila="para-quien"] [data-para-quien-cuadrados] [aria-checked="true"]')) === 2, `${NOM}-${P}-6-para-quien`, 'con dos personas sale «¿Quién va en este coche?» (V120d) con las dos marcadas')
      await foto(`${P}_6_para_quien`)
      await cerrarHoja()
    }
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'roma') await parteDestino(false, false, ['gratis', 'completa'])
if (QUE === 'todo' || QUE === 'roma-a-mano') await parteDestino(false, true, ['completa'])
if (QUE === 'todo' || QUE === 'lanza') await parteDestino(true, false, ['gratis', 'completa'])
if (QUE === 'todo' || QUE === 'lanza-a-mano') await parteDestino(true, true, ['completa'])
console.log(`\npruebaV113f: ${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)
