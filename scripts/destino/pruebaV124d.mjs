// V124d: la NOCHE es solo para experiencias nocturnas (una parada de día nunca pasa a la noche) y la lista de días, sin «Hecho · 1 foto» ni «Sin reservar».
//   APP_URL=http://localhost:5199 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV124d.mjs      (necesita la API en 8787)
// Roma y Lanzarote, «nuestra ruta» y «la hago yo», sin pase y con pase. Nada toca Supabase.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push(texto)
    console.log(`  FALLO [${regla}] ${texto}`)
  }
}
const CAP = 'docs/dias/V124d_capturas'
fs.mkdirSync(CAP, { recursive: true })

const SITIOS = {
  roma: { dia: [41.8892, 12.4695], parada: { nombre: 'Pirámide Cestia', c: [41.8765, 12.4808] }, noche: { nombre: 'Trastevere de noche', c: [41.8894, 12.4695] }, ft: { nombre: 'Free Tour por Roma', c: [41.9009, 12.4833] }, cena: { nombre: 'Felice a Testaccio', c: [41.877, 12.4757] } },
  lanza: { dia: [29.0, -13.5], parada: { nombre: 'Castillo de San José', c: [28.9693, -13.536] }, noche: { nombre: 'Arrecife de noche', c: [28.96, -13.55] }, ft: { nombre: 'Free Tour por Arrecife', c: [28.963, -13.5477] }, cena: { nombre: 'Restaurante de prueba', c: [28.965, -13.545] } },
}

// El día 2 de la prueba: Free Tour a las 17:00 (2 h), la cena, y detrás la parada de día (como en la captura 05).
const ponerDia = (s, hora) => `(async () => {
  const st = ${R}; const r = JSON.parse(window.__base)
  const d = r.days.find((x) => x.dayNumber === 2)
  const base = d.stops.find((x) => !x.isArrival && !x.isBreak && !x.isFreeTime && !x.passThrough && !x.isNightExperience)  ?? d.stops[0]
  const pon = (id, nombre, c, time, mas) => ({ ...base, id, name: nombre, fullName: nombre, coordinates: { lat: c[0], lng: c[1] }, time, durationMinutes: 15, franja: undefined, isNightExperience: false, isNightView: false, isSunset: false, isFreeTour: false, isZoneWalk: false, isFreeWalk: false, passThrough: false, reservedId: undefined, reservationTime: undefined, photoUrl: '', hoursData: null, trayectoCoche: null, ...mas })
  d.stops = [
    pon('ft', ${JSON.stringify(s.ft.nombre)}, ${JSON.stringify(s.ft.c)}, '17:00', { durationMinutes: 120, isFreeTour: true, reservedId: 'res-ft', reservationTime: '17:00' }),
    pon('dia', ${JSON.stringify(s.parada.nombre)}, ${JSON.stringify(s.parada.c)}, '${hora}', { franja: 'noche' }),
  ]
  const cena = d.meals.find((m) => m.mealTime === 'dinner') ?? { id: 'cena-v124d', mealTime: 'dinner' }
  d.meals = [...d.meals.filter((m) => m.mealTime !== 'dinner'), { ...cena, time: '19:45', windowEnd: '21:15', name: ${JSON.stringify(s.cena.nombre)}, coordinates: { lat: ${s.cena.c[0]}, lng: ${s.cena.c[1]} }, chosenRestaurant: { ...(cena.chosenRestaurant ?? {}), name: ${JSON.stringify(s.cena.nombre)}, coordinates: { lat: ${s.cena.c[0]}, lng: ${s.cena.c[1]} } } }]
  d.mealAfter = { dinner: 0 }; delete d.cenaAMano; delete d.comidasIncluidas; d.spareStops = []
  window.__dia2 = d.id
  // Reorganizar mira la fecha de verdad: el viaje, en el futuro.
  const f = r.answers.dateRange; if (f?.start) r.answers = { ...r.answers, dateRange: { start: '2027' + f.start.slice(4), end: '2027' + f.end.slice(4) } }
  st.setState({ route: r, reservations: [] }); st.getState().setMode('days'); st.getState().setActiveDayId(d.id)
  return d.id
})()`

// Lo que se ve del día abierto, en orden: las cabeceras de franja y las paradas.
const LINEA = `(() => [...document.querySelectorAll('[data-period-header], [data-stop-id]')].map((e) => e.dataset.periodHeader ? '#' + e.dataset.periodHeader : e.dataset.stopId).filter((x, i, l) => l.indexOf(x) === i))()`

async function probar(lanza, aMano, conPase) {
  const s = SITIOS[lanza ? 'lanza' : 'roma']
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}${conPase ? '-con-pase' : '-sin-pase'}`
  console.log(`· ${NOM}`)
  const { a, ev } = await abrirViaje(lanza, { rutaApp: `/?cuentas=off&logros=off&apertura=0&hoy2=on&version=${conPase ? 'pago' : 'gratis'}` })
  try {
    if (aMano) await a.evaluar(`(() => { const r = JSON.parse(window.__base); r.days = r.days.map((z) => ({ ...z, dayType: 'manual' })); window.__base = JSON.stringify(r); return true })()`)
    await a.evaluar(ponerDia(s, '20:00'))
    await a.esp(2500)
    const linea = await a.evaluar(LINEA)
    const noche = linea.indexOf('#noche')
    debe(linea.includes('dia') && (noche < 0 || linea.indexOf('dia') < noche), 'noche', `${NOM}: la parada de día no sale bajo «Noche» (${linea.join(' ')})`)
    // La cena, detrás de la parada de día: la tarjeta de la cena va después en la pantalla.
    const orden = await a.evaluar(`(() => { const p = document.querySelector('[data-stop-id=dia]'); const cena = [...document.querySelectorAll('span, p, h3, button')].find((x) => x.childElementCount === 0 && x.textContent.includes(${JSON.stringify(s.cena.nombre)})); return p && cena ? Boolean(p.compareDocumentPosition(cena) & Node.DOCUMENT_POSITION_FOLLOWING) : null })()`)
    debe(orden === true, 'cena', `${NOM}: la cena va detrás de la parada de día (${orden})`)
    await a.evaluar("(() => { document.querySelector('[data-stop-id=dia]')?.scrollIntoView({ block: 'center' }); return true })()")
    await a.esp(400)
    await a.captura(`${CAP}/${NOM}_tarde.jpg`)

    // Una experiencia de noche sí va en la NOCHE; y el viaje ya creado con la parada de día detrás de ella se limpia.
    const limpio = JSON.parse(await a.evaluar(`(async () => { const m = await import('/src/lib/franjaDelDia.ts'); const r = ${'JSON.parse(window.__base)'}; const d = r.days[1]; const base = { time: '21:00', name: 'x', durationMinutes: 20 }
      d.stops = [{ ...base, id: 'n', name: ${JSON.stringify(s.noche.nombre)}, isNightExperience: true }, { ...base, id: 'p', name: ${JSON.stringify(s.parada.nombre)}, time: '21:40', franja: 'noche' }]; delete d.cenaAMano
      const out = m.conLaNocheSoloDeNoche(r)
      return JSON.stringify({ orden: out.days[1].stops.map((x) => x.id), franja: out.days[1].stops.find((x) => x.id === 'p').franja, igual: m.conLaNocheSoloDeNoche(out) === out, nocturna: m.esNocturna(d.stops[0]), dia: m.esNocturna(d.stops[1]) }) })()`))
    debe(limpio.orden.join() === 'p,n' && limpio.franja === 'tarde' && limpio.igual && limpio.nocturna && !limpio.dia, 'limpieza', `${NOM}: el viaje ya creado vuelve a su franja (${JSON.stringify(limpio)})`)

    // Con pase, Reorganizar: si cabe, antes de cenar; si no cabe (cena más tarde de la hora tardía), a otro día. Nunca a la noche.
    if (conPase) {
      await a.evaluar(ponerDia(s, '21:45'))
      await a.evaluar(`(async () => { const st = ${R}; const r = st.getState().route; st.setState({ route: { ...r, days: r.days.map((d) => d.id !== window.__dia2 ? d : { ...d, stops: d.stops.map((x) => x.id === 'dia' ? { ...x, durationMinutes: 120 } : x) }) } }); return true })()`)
      await a.esp(1500)
      const res = JSON.parse(await a.evaluar(`(async () => { const m = await import('/src/lib/reorganizarDia.ts'); const c = await m.reorganizarDias([window.__dia2]); const r = ${R}.getState().route; const d = r.days.find((x) => x.id === window.__dia2)
        return JSON.stringify({ cambios: c.length, aqui: d.stops.map((x) => x.name), otros: r.days.filter((x) => x.id !== d.id && x.stops.some((p) => p.name === ${JSON.stringify(s.parada.nombre)})).map((x) => x.dayNumber), pendientes: (d.spareStops ?? []).map((x) => x.name), cena: d.meals.find((x) => x.mealTime === 'dinner')?.time, horas: d.stops.filter((p) => p.name === ${JSON.stringify(s.parada.nombre)}).map((p) => p.time) }) })()`))
      const fuera = !res.aqui.includes(s.parada.nombre)
      // En coche (Lanzarote) no se mueven paradas sueltas de zona.
      const despues = await a.evaluar(LINEA)
      const sinNoche = despues.indexOf('#noche') < 0 || despues.indexOf('dia') < despues.indexOf('#noche')
      if (lanza) debe(sinNoche && res.aqui.includes(s.parada.nombre) && res.horas.every((h) => h < '21:00'), 'reorganizar', `${NOM}: en coche se queda en su día, antes de cenar (${JSON.stringify(res)})`)
      else debe(sinNoche && fuera && (res.otros.length === 1 || res.pendientes.includes(s.parada.nombre)) && res.cena <= '22:00', 'reorganizar', `${NOM}: no cabe antes de cenar y pasa a otro día (${JSON.stringify(res)})`)
      await a.esp(1200)
      await a.captura(`${CAP}/${NOM}_reorganizado.jpg`)
    }

    // La lista de días cerrados.
    await a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(window.__base); r.days[0].stops = r.days[0].stops.map((x) => ({ ...x, checkedInAt: '2026-10-17T10:00:00Z' })); st.setState({ route: r, reservations: [] }); st.getState().setDevSimulatedTodayIso('${lanza ? '2026-11-09' : '2026-10-18'}'); st.getState().setActiveDayId(null); st.getState().setMode('days'); return true })()`)
    await a.esp(2000)
    await a.evaluar("(() => { document.querySelector('[data-cabecera-del-dia=abierta]')?.click(); return true })()")
    await a.esp(1500)
    const lista = await a.evaluar(`(() => [...document.querySelectorAll('[data-cabecera-del-dia=plegada]')].map((e) => { const t = e.querySelector('[data-titulo-del-dia], [data-ponle-nombre]'); return { texto: e.innerText.replace(/\\s+/g, ' '), titulo: t?.textContent ?? null, letra: t ? getComputedStyle(t).fontFamily : '', tam: t ? parseFloat(getComputedStyle(t).fontSize) : 0, sobra: e.scrollWidth - e.clientWidth } }))()`)
    debe(lista.length >= 3, 'lista', `${NOM}: se ve la lista de días (${lista.length})`)
    debe(lista.every((d) => !/Hecho|Ya pasó|Ver tu día|Sin reservar|Reservada|Añade tus sitios|vuelta a /.test(d.texto)), 'lista', `${NOM}: bajo el título no sale nada de más (${lista.map((d) => d.texto).join(' | ')})`)
    debe(lista.every((d) => d.titulo && /Instrument Serif/.test(d.letra) && d.tam >= 23 && d.sobra <= 0), 'letra', `${NOM}: títulos en Instrument Serif, más grandes y sin salirse (${lista.map((d) => d.tam).join(',')})`)
    await a.captura(`${CAP}/${NOM}_lista.jpg`)
  } finally {
    a.cerrar()
  }
}

for (const lanza of [false, true]) {
  await probar(lanza, false, false)
  await probar(lanza, true, false)
  await probar(lanza, false, true)
  await probar(lanza, true, true)
}

console.log(`\nPrueba V124d: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)
