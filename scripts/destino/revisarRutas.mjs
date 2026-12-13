// (V100, Parte A) LAS RUTAS POR DENTRO: 60 rutas (V100b; antes 200) de Roma y Lanzarote hechas con el motor de la app (el cliente de verdad llamando a la API de verdad, sin puertos ni red: _v100_motor.mjs) y
// revisadas una a una contra las reglas. Sale con código 1 si alguna rompe una regla.
//   node scripts/destino/revisarRutas.mjs [n=60] [json=ruta/salida.json] [solo=R-012] [ver=3]
import fs from 'node:fs'
import path from 'node:path'
import { arrancarMotor, salidasBloqueadas } from './_v100_motor.mjs'
import { closedOnDay, effectiveSchedule, parseHoursSessions } from '../../shared/routeEngine/openingHours.js'

const leerJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const DATOS = { Roma: leerJson('data/pipeline_v2/roma.json'), Lanzarote: leerJson('data/pipeline_v2/lanzarote.json') }
const FOTOS = { Roma: leerJson('data/dias/roma/_fotos.json'), Lanzarote: leerJson('data/dias/lanzarote/_fotos.json') }
const SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const min = (h) => (/^\d{1,2}:\d{2}$/.test(h ?? '') ? Number(h.split(':')[0]) * 60 + Number(h.split(':')[1]) : null)
const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const mas = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const llano = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

// ── Los casos ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Fechas que cubren los siete días de la semana, verano e invierno y las fechas con cierres propios (2027: Pascua 28-mar, 1.er domingo de mes, agosto, Navidad).
const FECHAS = ['2027-01-11', '2027-01-26', '2027-02-14', '2027-03-26', '2027-03-28', '2027-04-24', '2027-05-03', '2027-05-05', '2027-06-17', '2027-07-30', '2027-08-13', '2027-08-15', '2027-09-04', '2027-10-02', '2027-10-31', '2027-11-18', '2027-12-23', '2027-12-30']
const VUELOS = [[null, null], ['08:30', null], ['12:30', null], ['17:00', null], [null, '08:00'], [null, '20:30'], ['08:30', '20:30'], ['17:00', '08:00'], ['12:30', '17:00'], ['22:30', '12:00'], [null, null]]
const QUIEN = [{ companion: 'solo' }, { companion: 'couple' }, { companion: 'family', companionAdults: 2, companionChildrenAges: [6, 10] }, { companion: 'group', companionGroupSize: 4 }]
const GUSTOS = {
  Roma: [[], ['arte_museos'], ['barrios_sabores'], ['naturaleza_vistas'], ['arte_museos', 'naturaleza_vistas'], ['barrios_sabores', 'arte_museos'], ['mercadillos_navidenos']],
  Lanzarote: [[], ['arte'], ['volcanes'], ['playa_y_calma'], ['vino'], ['arte', 'vino'], ['volcanes', 'playa_y_calma']],
}
const ZONAS = ['nose', 'puerto_del_carmen', 'playa_blanca', 'costa_teguise', 'arrecife', 'el_norte', 'el_interior']
const HORAS_FT = ['10:00', '12:00', '15:00', '17:00', '21:00']

export function casos(total = 60) {
  const nRoma = Math.round(total * 0.6)
  const lista = []
  for (let i = 0; i < total; i++) {
    const destino = i < nRoma ? 'Roma' : 'Lanzarote'
    const k = i < nRoma ? i : i - nRoma
    const dias = 2 + (k % 5) // de 2 a 6: las de 1 día no se miran (Eric, V100)
    const vuelo = VUELOS[(k * 7 + Math.floor(k / 11)) % VUELOS.length]
    const gustos = GUSTOS[destino][(k * 3 + Math.floor(k / 7)) % GUSTOS[destino].length]
    const ft = destino === 'Roma' && k % 4 === 1 ? 'sin_hora' : destino === 'Roma' && k % 8 === 3 ? HORAS_FT[(k >> 3) % HORAS_FT.length] : null
    const inicio = FECHAS[(k * 5 + Math.floor(k / 18)) % FECHAS.length]
    lista.push({
      id: `R-${String(i + 1).padStart(3, '0')}`, destino, dias, inicio, llegada: vuelo[0], vuelta: vuelo[1], quien: QUIEN[(k + Math.floor(k / 4)) % 4], gustos, ft,
      excursion: dias >= 4 && k % 3 === 0 ? 'excursion' : dias >= 4 && k % 3 === 1 ? 'roma' : null,
      cronotipo: ['early', 'normal', 'night'][k % 3],
      zona: destino === 'Lanzarote' ? ZONAS[k % ZONAS.length] : null,
      coche: destino === 'Lanzarote' ? (k % 9 === 8 ? 'no' : k % 4 === 3 ? 'propio' : 'alquiler') : null,
    })
  }
  return lista
}

export const describir = (c) => `${c.destino}, ${c.dias} día(s) desde el ${c.inicio} (${SEMANA[new Date(`${c.inicio}T12:00:00Z`).getUTCDay()]}), ${c.quien.companion}, gustos [${['imprescindibles', ...c.gustos].join(', ')}]${c.ft ? `, Free Tour ${c.ft}` : ''}${c.excursion ? `, día 4 = ${c.excursion}` : ''}${c.zona ? `, zona ${c.zona}, coche ${c.coche}` : ''}, vuelos ${c.llegada ?? '—'} / ${c.vuelta ?? '—'}`

// ── La generación (la misma de la app) ─────────────────────────────────────────────────────────────────────────────────────────
export async function generar(motor, caso) {
  const C = motor.cliente
  const enCoche = caso.destino === 'Lanzarote'
  const answers = {
    origin: caso.origen ?? 'Madrid', days: caso.dias, dateRange: { start: caso.inicio, end: mas(caso.inicio, caso.dias - 1) }, month: Number(caso.inicio.slice(5, 7)) - 1, ...caso.quien,
    experiences: [], experiencesPositive: ['imprescindibles', ...caso.gustos, ...(caso.ft ? ['free_tour'] : [])], experiencesNegative: [], chronotype: caso.cronotipo, budgetLevel: 'comfortable',
    ...(caso.excursion ? { diaCuatro: caso.excursion } : {}), ...(enCoche ? { coche: caso.coche } : {}),
    // (V100b) Como la app: la hora elegida del Free Tour (menos la de las 10:00) viaja en las respuestas; la de la noche va en la noche del primer día.
    ...(caso.ft && caso.ft !== 'sin_hora' && caso.ft !== '10:00' ? { freeTourDespues: { franja: caso.ft >= '19' ? 'noche' : caso.ft >= '15' ? 'tarde' : 'manana', hora: caso.ft } } : {}),
  }
  const ctx = { archetype: null, is_region: null, transport_option: caso.transporte ? { id: caso.transporte, title: caso.transporte, includes_vehicle: caso.transporte === 'own_vehicle' } : null, vehicle_type: enCoche && caso.coche !== 'no' ? 'car' : null, vehicle_ownership: enCoche ? (caso.coche === 'propio' ? 'own' : caso.coche === 'alquiler' ? 'rental' : null) : null, accommodation_mode: null, travel_mode: null, pase_dominante: null, vehiculo_altamente_recomendado: false, travel_pass_confirmed: null }
  const conHora = caso.ft && caso.ft !== 'sin_hora'
  const reservas = conHora ? [{ placeNames: [DATOS[caso.destino].default_free_tour.name], dateIso: caso.inicio, dayNumber: null, time: caso.ft }] : []
  motor.callar()
  try {
    let fin = null
    await C.runGeneration({ destination: caso.destino, answers, transportContext: ctx, mustIncludePlaces: caso.pool ?? [], aislado: { reservas, vuelo: {} } }, null, async (cp) => { if (cp.phase === 'done') fin = cp })
    let ruta = C.mapGeneratedRouteToRoute(fin.generated, caso.destino, answers, ctx)
    ruta.mustIncludePlaces = caso.pool ?? [] // (V103c) como la app (useRouteGeneration): al rehacer un día, lo elegido sigue elegido
    ruta.id = `v100-${caso.id}`
    ruta.createdAt = '2026-12-10T10:00:00.000Z'
    if (caso.zona && caso.zona !== 'nose') ruta.accommodationZone = caso.zona
    await C.enrichRoutePhotos(ruta)
    // La zona del alojamiento en un destino en coche: lo mismo que hace la app al abrir el viaje (AdaptarDiasDeCoche).
    if (ruta.accommodationZone && enCoche) {
      C.useRouteStore.setState({ destination: caso.destino, route: ruta, reservations: [], rentalVehicleBooking: null })
      await C.adaptarDiasDeCoche()
      ruta = C.useRouteStore.getState().route ?? ruta
    }
    // (V100d) La hora del Free Tour es una reserva: se guarda en RESERVAS como lo hace el viajero (crea la parada si la ruta no la lleva).
    const suyas = conHora ? [{ id: 'res-ft', kind: 'entrada', refId: 'Free Tour', name: DATOS[caso.destino].default_free_tour.name, placeNames: [DATOS[caso.destino].default_free_tour.name], dateIso: caso.inicio, dayNumber: 1, time: caso.ft, attached: true }] : []
    if (suyas.length) {
      await C.cargaDatosDeHorario(caso.destino)
      C.useRouteStore.setState({ destination: caso.destino, route: ruta, reservations: [], rentalVehicleBooking: null })
      for (const reserva of suyas) C.useRouteStore.getState().addReservation(reserva)
      ruta = C.useRouteStore.getState().route ?? ruta
      await C.enrichRoutePhotos(ruta)
    }
    const antes = ruta
    let noCaben = []
    if (caso.llegada || caso.vuelta) {
      ruta = { ...ruta, arrivalFlightTime: caso.llegada, departureFlightTime: caso.vuelta }
      // (V100b) La app pasa las reservas del viajero: la hora reservada del Free Tour tiene que sobrevivir a los vuelos.
      const propuesta = await C.propuestaDeVuelos(ruta, suyas, { pase: true, coche: null, hoy: '2000-01-01' })
      if (propuesta) {
        const cambiados = new Map(propuesta.dias.map((d) => [d.dayId, d]))
        ruta = {
          ...ruta,
          days: ruta.days.map((d) => (cambiados.has(d.id) ? { ...cambiados.get(d.id).next, originalSnapshot: null } : d)),
          ...(propuesta.planes.llegada !== undefined ? { planLlegada: propuesta.planes.llegada } : {}),
          ...(propuesta.planes.vuelta !== undefined ? { planVuelta: propuesta.planes.vuelta } : {}),
        }
        ruta = C.reapplyReservations(ruta, suyas)
        noCaben = propuesta.dias.flatMap((d) => d.noCaben ?? [])
        await C.enrichRoutePhotos(ruta)
      }
    }
    return { ruta, antes, noCaben }
  } finally {
    motor.hablar()
  }
}

// ── Las reglas ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const nombreVisto = (s) => s.nightViewTitle ?? s.name
const esNoche = (s) => Boolean(s.isNightExperience || s.isNightView) || /(\(noche\)|\bde noche|iluminad[oa]s?)\s*$/i.test(s.name)
const esVisita = (s) => !(s.isBreak || s.isZoneWalk || s.isFreeWalk || s.isFreeTime || s.passThrough || s.isArrival || s.saltada) && !/^desayuno/i.test(s.name)

const PROHIBIDO = [
  ['texto_sello', /\bsellos?\b/i],
  ['texto_gema', /\b(pedazos?|trozos?)\b(?! de [aá]nfora)/i],
  ['texto_obras', /(\ben obras\b|\ben restauraci[oó]n\b|\bandamios?\b|\bremodelaci[oó]n\b|cerrad[oa] por obras)/i],
  // (V100b, decisión 9) Solo los nombres de nuestros socios no salen; las bodegas, restaurantes y sitios que se visitan, sí.
  ['texto_socio', /\b(booking|civitatis|stay22)\b/i],
  ['texto_genero', /\b(bienvenid[oa]|est[aá]s (list|cansad|preparad)[oa]|(list|preparad)[oa] para|vosotras|nosotras mismas)\b/i],
  ['texto_roto', /(\bundefined\b|\bNaN\b|\{dia:|\{[a-z_]+\}|\[object|\bnull\b)/],
]
const NO_ES_TEXTO = /^(plantilla|percentPhrase|id|.*Id|.*_id|url|.*Url|.*url|photo.*|maps_url|wikipediaTitle|colorIndex|curatedId|diaEscritoId|fuente|source|interno|originalSnapshot|escrito.*|engine.*|caso|enlace|civitatis|bookUrl|hoursData|site_id|muestra|tags|category|icon|icono|mode|modo|tipo|type|motivo_interno|kind)$/

function textosDe(nodo, ruta, salida) {
  if (typeof nodo === 'string') salida.push([ruta, nodo])
  else if (Array.isArray(nodo)) nodo.forEach((x, i) => textosDe(x, `${ruta}[${i}]`, salida))
  else if (nodo && typeof nodo === 'object') for (const [k, v] of Object.entries(nodo)) if (!NO_ES_TEXTO.test(k)) textosDe(v, `${ruta}.${k}`, salida)
}

/** El lugar de los datos de una parada (por su nombre). */
function lugarDe(D, s) {
  return D.places.find((p) => p.name === s.name) ?? null
}
/** Los sitios (id) que enseña una parada nocturna. */
function muestraDe(D, s) {
  const base = s.name.replace(/\s*\(noche\)$/i, '')
  const n = (D.night_experiences ?? []).find((x) => x.name === s.name || x.name === base || x.name === `${base} (noche)`)
  if (n?.muestra?.length) return n.muestra
  const o = D.destination_config?.night_view_overrides?.[base]
  if (o?.muestra?.length) return o.muestra
  const p = D.places.find((x) => x.name === base.replace(/\s+de noche$/i, ''))
  return p ? [p.id ?? p.name] : [llano(base)]
}
const idDe = (D, s) => {
  // (una parada con título propio dentro de un sitio —«Reloj de agua del Pincio»— es otra cosa que el sitio)
  if (s.nightViewTitle && s.photoName) return llano(s.nightViewTitle)
  const p = lugarDe(D, s)
  return p ? (p.id ?? p.name) : llano(s.name)
}

export function revisarRuta(caso, { ruta, antes, noCaben }) {
  const D = DATOS[caso.destino]
  const enCoche = caso.destino === 'Lanzarote'
  const fallos = []
  const dia1Iso = caso.inicio
  const F = (regla, dia, parada, texto) => fallos.push({ regla, caso: caso.id, destino: caso.destino, dia: dia?.dayNumber ?? null, curado: dia?.curatedId ?? dia?.diaEscritoId ?? null, fecha: dia ? mas(dia1Iso, dia.dayNumber - 1) : null, parada: parada ?? null, texto })
  const dias = ruta.days
  const ciudad = dias.filter((d) => !d.isReturnLeg)

  // ── 1. Repetidos ──
  const porNombre = new Map()
  const porSitio = new Map()
  const noches = []
  const deDia = []
  for (const dia of dias) {
    for (const s of dia.stops) {
      if (!esVisita(s)) continue
      if (esNoche(s)) {
        noches.push({ dia, s, muestra: muestraDe(D, s) })
        continue
      }
      const clave = llano(nombreVisto(s))
      if (porNombre.has(clave)) F('repetido_sitio', dia, nombreVisto(s), `«${nombreVisto(s)}» sale en el día ${porNombre.get(clave).dia.dayNumber} (${porNombre.get(clave).s.time}) y en el día ${dia.dayNumber} (${s.time})`)
      else porNombre.set(clave, { dia, s })
      const id = idDe(D, s)
      const antes = porSitio.get(id)
      if (antes && antes.dia.id !== dia.id && llano(nombreVisto(antes.s)) !== clave) F('repetido_sitio_otro_nombre', dia, nombreVisto(s), `el mismo sitio como «${nombreVisto(antes.s)}» (día ${antes.dia.dayNumber}) y «${nombreVisto(s)}» (día ${dia.dayNumber})`)
      else if (!antes) porSitio.set(id, { dia, s })
      deDia.push({ dia, s, id })
    }
  }
  const nocheVista = new Map()
  // (V100b, decisión 1) El mismo sitio de día y de noche: en días distintos (seguidos vale). El mismo día solo es fallo si había OTRO paseo de noche libre y cerca (sin usar en el viaje, no visto ese día; el Janículo solo si está escrito).
  const metrosEntre = (a, b) => Math.hypot((a[0] - b[0]) * 111000, (a[1] - b[1]) * 83000)
  const habiaOtra = (n) => {
    const deLaNoche = (D.night_experiences ?? []).find((x) => llano(x.name) === llano(n.s.name)) ?? null
    const vistoEseDia = new Set(deDia.filter((d) => d.dia.id === n.dia.id).map((d) => d.id))
    const usadas = noches.flatMap((x) => x.muestra)
    return (D.night_experiences ?? []).some((x) => !/Jan[ií]culo|Pincio/.test(x.name) && !(x.muestra ?? []).some((id) => usadas.includes(id) || vistoEseDia.has(id)) && deLaNoche?.coordinates && x.coordinates && metrosEntre(deLaNoche.coordinates, x.coordinates) <= 2000)
  }
  for (const n of noches) {
    const clave = llano(n.s.name)
    if (nocheVista.has(clave)) F('repetido_noche', n.dia, n.s.name, `la nocturna «${n.s.name}» sale los días ${nocheVista.get(clave)} y ${n.dia.dayNumber}`)
    nocheVista.set(clave, n.dia.dayNumber)
    const esAtardecer = /^atardecer/i.test(n.s.name)
    for (const d of deDia) {
      if (!n.muestra.includes(d.id) || d.s === n.s) continue
      if (d.dia.dayNumber !== n.dia.dayNumber || !habiaOtra(n)) continue
      F('dia_y_noche_mismo_dia', n.dia, n.s.name, `«${nombreVisto(d.s)}» (día ${d.dia.dayNumber}, ${d.s.time}) y «${n.s.name}» (día ${n.dia.dayNumber}, ${n.s.time})${esAtardecer ? ' [atardecer]' : ''}`)
    }
  }

  // ── 2. Fotos ──
  const fotosVistas = new Map()
  for (const dia of dias) {
    for (const s of [...dia.stops, ...(dia.spareStops ?? [])]) {
      if (s.isBreak || s.isArrival || /^desayuno/i.test(s.name) || (s.isFreeWalk && !s.photoName)) continue
      if (!s.photoUrl) { F('foto_falta', dia, nombreVisto(s), `«${nombreVisto(s)}» sin foto`); continue }
      if (!s.photoUrl.startsWith('/fotos/')) { F('foto_de_fuera', dia, nombreVisto(s), `«${nombreVisto(s)}» con una foto que no está guardada: ${s.photoUrl.slice(0, 80)}`); continue }
      const archivo = decodeURIComponent(s.photoUrl.split('?')[0])
      if (!fs.existsSync(path.join('public', archivo))) F('foto_no_existe', dia, nombreVisto(s), `${archivo} no existe`)
      const base = path.basename(archivo)
      const fotoDeNoche = /^(noche_|navidad_noche_)|_noche(_p)?\.jpg$/.test(base)
      if (!esNoche(s) && !s.isSunset && !/atardecer|noche/i.test(s.name) && fotoDeNoche) F('foto_de_noche_de_dia', dia, nombreVisto(s), `parada de día «${nombreVisto(s)}» (${s.time}) con ${base}`)
      if (esNoche(s) && /^(dia_)/.test(base)) F('foto_de_dia_de_noche', dia, nombreVisto(s), `nocturna «${s.name}» con ${base}`)
    }
    for (const s of dia.stops) {
      if (!s.photoUrl || s.isBreak) continue
      const ya = fotosVistas.get(s.photoUrl)
      // (el mismo sitio con otro título —«Fontana de Trevi, sin gente»— o el Free Tour con la foto de donde empieza no es una foto equivocada)
      if (ya && llano(nombreVisto(ya.s)) !== llano(nombreVisto(s)) && ya.s.name !== s.name && s.photoName !== ya.s.name && ya.s.photoName !== s.name && !ya.s.isFreeTour && !s.isFreeTour) F('foto_repetida', dia, nombreVisto(s), `la misma foto en «${nombreVisto(ya.s)}» (día ${ya.dia.dayNumber}) y «${nombreVisto(s)}»: ${path.basename(s.photoUrl.split('?')[0])}`)
      else fotosVistas.set(s.photoUrl, { dia, s })
    }
  }

  // ── 3. Horarios, cierres y horas que se montan ──
  for (const dia of dias) {
    const iso = mas(dia1Iso, dia.dayNumber - 1)
    const semana = SEMANA[new Date(`${iso}T12:00:00Z`).getUTCDay()]
    let finAnterior = null
    let anterior = null
    for (const s of dia.stops) {
      const t = min(s.time)
      if (t === null) continue
      // (lo de «de paso» no ocupa; la madrugada de las nocturnas no cuenta como volver atrás)
      if (finAnterior !== null && !s.passThrough && !s.closedThisDay && t < finAnterior - 1 && !(t < 4 * 60)) F('horas_montadas', dia, nombreVisto(s), `«${nombreVisto(s)}» empieza a las ${s.time} y «${anterior}» acaba a las ${hhmm(finAnterior)}`)
      if (!s.passThrough && !s.closedThisDay) { finAnterior = t + (s.durationMinutes || 0); anterior = nombreVisto(s) }
      if (s.visitMode === 'fuera' || s.passThrough || s.closedThisDay || s.isFreeTour || esNoche(s) || !esVisita(s)) continue
      const p = lugarDe(D, s)
      if (!p) continue
      if (closedOnDay(p, semana, iso)) { F('cerrado_ese_dia', dia, nombreVisto(s), `«${s.name}» sale a las ${s.time} y el ${semana} ${iso} está cerrado`); continue }
      const horario = effectiveSchedule(p, { weekday: semana, dateIso: iso })
      const sesiones = parseHoursSessions(horario)
      if (sesiones.length === 0) continue
      // (un exterior con horario de parque o de barrio: solo cuenta si tiene horario de verdad)
      const dentro = sesiones.find((x) => t >= x.open - 1 && t < x.close)
      const texto = sesiones.map((x) => `${hhmm(x.open)}-${hhmm(x.close)}`).join(' y ')
      if (!dentro) F('cerrado_a_esa_hora', dia, nombreVisto(s), `«${s.name}» a las ${s.time} (${semana} ${iso}); abre ${texto}`)
      else if (t + (s.durationMinutes || 0) > dentro.close + 1) F('acaba_despues_del_cierre', dia, nombreVisto(s), `«${s.name}» de ${s.time} a ${hhmm(t + s.durationMinutes)} (${semana} ${iso}); cierra a las ${hhmm(dentro.close)}`)
    }
  }

  // ── 4. Imprescindibles ──
  const contentDays = ciudad.length
  const exigir = enCoche ? contentDays >= 5 : contentDays >= 3
  if (exigir) {
    const enRuta = new Set()
    const pendientes = new Set()
    for (const dia of dias) {
      for (const s of dia.stops) {
        enRuta.add(s.name.replace(/\s*\(noche\)$/i, ''))
        // («Cúpula de San Pedro y Basílica por dentro» es también la Basílica)
        if (s.name === 'Cúpula de San Pedro' && /Bas[ií]lica/.test(s.nightViewTitle ?? '')) enRuta.add('Basílica de San Pedro')
        if (esNoche(s)) for (const id of muestraDe(D, s)) enRuta.add(D.places.find((p) => p.id === id)?.name ?? id)
        for (const h of s.freeTourHighlights ?? []) enRuta.add(h)
        if (s.isFreeTour) for (const n of D.default_free_tour?.covers ?? []) enRuta.add(n)
      }
      for (const s of dia.spareStops ?? []) pendientes.add(s.name)
    }
    for (const n of noCaben ?? []) pendientes.add(n.nombre)
    for (const p of D.places.filter((x) => x.level === 1)) {
      if (enRuta.has(p.name)) continue
      if (pendientes.has(p.name)) F('imprescindible_en_pendientes', null, p.name, `«${p.name}» no está en ningún día: solo en «Lugares pendientes»`)
      else F('imprescindible_desaparece', null, p.name, `«${p.name}» no está en la ruta ni en «Lugares pendientes»`)
    }
  }
  for (const dia of dias) {
    for (const s of dia.stops) {
      if (s.visitMode !== 'fuera') continue
      const p = lugarDe(D, s)
      if (p?.level === 1 && p.type === 'interior' && s.outsideKind && s.outsideKind !== 'a_proposito' && !s.outsideReason) F('por_fuera_sin_motivo', dia, nombreVisto(s), `«${s.name}» por fuera (${s.outsideKind}) sin decir por qué`)
    }
  }

  // ── 5. Comida y cena ──
  for (const dia of dias) {
    for (const comida of dia.meals ?? []) {
      const t = min(comida.time)
      if (t === null) continue
      // (V100b, decisión 3: la hora de la comida no es un fallo, ni antes ni después.)
      if (comida.mealTime === 'dinner' && t > 22 * 60 + 30) F('cena_tarde', dia, 'cena', `la cena empieza a las ${comida.time}`)
    }
  }

  // ── 6. Llegada y vuelta ──
  if (caso.llegada && dias[0]) {
    const llega = min(caso.llegada)
    // La hora útil, sin el trayecto (que depende de la zona): aterrizar + 45 + 1 h si recoge coche + instalarse (60 en todos los destinos: V100d).
    const util = llega + 45 + (enCoche && caso.coche === 'alquiler' ? 60 : 0) + 60
    for (const s of dias[0].stops) {
      const t = min(s.time)
      if (t === null || s.isArrival || s.passThrough || s.reservedId) continue
      if (t >= 4 * 60 && t < util && !s.isFreeTour) F('antes_de_llegar', dias[0], nombreVisto(s), `llegas a las ${caso.llegada} y «${nombreVisto(s)}» es a las ${s.time}`)
      const p = lugarDe(D, s)
      if (p?.level === 1 && p.type === 'interior' && s.visitMode === 'dentro' && D.entradas_reservas?.[p.name] && llega >= 12 * 60) F('entrada_el_dia_de_llegada', dias[0], nombreVisto(s), `llegando a las ${caso.llegada}, «${s.name}» (con entrada) a las ${s.time}`)
    }
    for (const comida of dias[0].meals ?? []) {
      const t = min(comida.time)
      if (t !== null && t < llega + 30 && t >= 4 * 60) F('comida_antes_de_llegar', dias[0], comida.mealTime, `llegas a las ${caso.llegada} y la ${comida.mealTime === 'lunch' ? 'comida' : 'cena'} es a las ${comida.time}`)
    }
  }
  if (caso.vuelta && dias.length > 1) {
    const sale = min(caso.vuelta)
    const ultimo = dias.at(-1)
    for (const s of ultimo.stops) {
      const t = min(s.time)
      if (t === null || s.passThrough || s.reservedId) continue
      if (t + (s.durationMinutes || 0) > sale - 90) F('despues_de_la_vuelta', ultimo, nombreVisto(s), `el vuelo sale a las ${caso.vuelta} y «${nombreVisto(s)}» va de ${s.time} a ${hhmm(t + (s.durationMinutes || 0))}`)
      if (esNoche(s)) F('despues_de_la_vuelta', ultimo, nombreVisto(s), `nocturna «${s.name}» el día de la vuelta (vuelo ${caso.vuelta})`)
    }
    for (const comida of ultimo.meals ?? []) {
      const t = min(comida.time)
      if (t !== null && t > sale - 90) F('comida_despues_de_la_vuelta', ultimo, comida.mealTime, `el vuelo sale a las ${caso.vuelta} y hay ${comida.mealTime === 'lunch' ? 'comida' : 'cena'} a las ${comida.time}`)
    }
    if (ultimo.isReturnLeg && sale >= 18 * 60 && ultimo.stops.length === 0) F('vuelta_vacia', ultimo, null, `vuelo a las ${caso.vuelta} y el día de vuelta sin ninguna parada`)
  }
  // Un día de ruta (ni vuelta, ni excursión, ni libre) sin paradas.
  for (const dia of ciudad) {
    const libre = dia.dayType === 'manual' || dia.dayType === 'excursion' || dia.isExcursionDay || dia.userAdded
    const deViaje = (dia === dias[0] && caso.llegada && min(caso.llegada) >= (enCoche ? 17 : 19) * 60) || (dia === dias.at(-1) && caso.vuelta)
    if (!libre && !deViaje && dia.stops.length === 0 && caso.dias > 1 && dia.dayNumber <= (enCoche ? 6 : 5)) F('dia_vacio', dia, null, `el día ${dia.dayNumber} («${dia.title}») no tiene paradas`)
  }

  // ── 7. El orden de los días (sin vuelos, 3 días o más) ──
  if (!enCoche && !caso.llegada && !caso.vuelta && !caso.ft && contentDays >= 3) {
    const diaDe = (nombre) => dias.find((d) => d.stops.some((s) => s.name === nombre && s.visitMode !== 'fuera'))?.dayNumber ?? null
    const coliseo = diaDe('Coliseo')
    const museos = diaDe('Museos Vaticanos y Capilla Sixtina')
    if (coliseo && coliseo !== 1) F('orden_fuerte_no_primero', dias[coliseo - 1], 'Coliseo', `el Coliseo va el día ${coliseo} (${mas(dia1Iso, coliseo - 1)}), no el 1`)
    if (museos && museos === contentDays) F('orden_rigido_ultimo', dias[museos - 1], 'Museos Vaticanos', `los Museos Vaticanos van el último día de ruta (${museos} de ${contentDays})`)
  }

  // ── 8. Excursiones ──
  for (const dia of dias) {
    if (dia.dayType === 'excursion' && !dia.curatedTitle && dia.stops.some((s) => esVisita(s) && !esNoche(s))) F('excursion_con_sitios', dia, dia.stops[0]?.name, `día de excursión con paradas: ${dia.stops.map((s) => s.name).join(', ')}`)
  }

  // ── 9. Free Tour: pasar por un sitio no lo quita de su día ──
  const tour = dias.flatMap((d) => d.stops.map((s) => ({ d, s }))).filter((x) => x.s.isFreeTour || x.s.name === D.default_free_tour?.name)
  if (tour.length > 1) F('free_tour_dos_veces', tour[1].d, tour[1].s.name, `el Free Tour sale ${tour.length} veces`)
  if (tour.length === 1 && contentDays >= 3) {
    for (const nombre of D.default_free_tour?.covers ?? []) {
      const p = D.places.find((x) => x.name === nombre)
      if (!p || (p.level ?? 3) > 1) continue
      const suelto = dias.some((d) => d.stops.some((s) => s !== tour[0].s && s.name.replace(/\s*\(noche\)$/i, '') === nombre))
      if (!suelto) F('free_tour_quita_su_sitio', tour[0].d, nombre, `con Free Tour, «${nombre}» no tiene parada propia en ningún día`)
    }
  }

  // (V100b, decisiones 7 y 8) El día del Free Tour no repite lo que el guía enseña si otro día lo lleva; y en un viaje con Free Tour de mañana, el Panteón y Piazza Navona tienen su parada en el día de la Roma antigua.
  if (tour.length === 1) {
    const cubre = D.default_free_tour?.covers ?? []
    const deDiaFuera = deDia.filter((d) => d.dia.id !== tour[0].d.id)
    const franjaTarde = min(tour[0].s.time) >= 15 * 60
    for (const d of deDia.filter((x) => x.dia.id === tour[0].d.id && x.s !== tour[0].s && cubre.includes(x.s.name))) {
      if (!d.s.reservedId && !franjaTarde && deDiaFuera.some((o) => o.s.name === d.s.name)) F('free_tour_dia_repite', d.dia, nombreVisto(d.s), `«${d.s.name}» sale el día del Free Tour y también otro día`)
    }
    const antigua = dias.find((d) => (d.curatedId ?? d.diaEscritoId) === 'D1-FT')
    if (antigua) for (const nombre of ['Panteón', 'Piazza Navona']) {
      if (![...antigua.stops, ...(antigua.spareStops ?? [])].some((s) => s.name === nombre) && !deDiaFuera.some((o) => o.s.name === nombre)) F('free_tour_sin_su_dia', antigua, nombre, `«${nombre}» no tiene parada fuera del día del Free Tour`)
    }
  }
  // Una reserva del viajero se mantiene siempre (aquí, la hora reservada del Free Tour).
  // (V100d, Eric 11-dic) Un Free Tour reservado sale SIEMPRE como parada, en su día (aquí, el primero) y a su hora, en cualquier duración y destino.
  if (caso.ft && caso.ft !== 'sin_hora') {
    const suyo = dias[0]?.stops.find((s) => s.isFreeTour)
    if (!suyo || suyo.time !== caso.ft) F('reserva_perdida', dias[0] ?? null, D.default_free_tour?.name, `el Free Tour reservado a las ${caso.ft} no está en su día a su hora (${suyo ? suyo.time : 'no está'})`)
  }
  // (V100d) Aterrizando a las 22:30 o más tarde, el día 1 lleva solo la llegada y las reservas: ni paradas, ni comidas, ni paseo de noche.
  if (caso.llegada && caso.llegada >= '22:30' && dias[0]) {
    const sobran = [...dias[0].stops.filter((s) => !s.reservedId && !(caso.ft && s.isFreeTour)).map((s) => s.name), ...(dias[0].meals ?? []).map((m) => m.mealTime)]
    if (sobran.length) F('llegada_muy_tarde', dias[0], null, `llegando a las ${caso.llegada} el día 1 lleva ${sobran.join(', ')}`)
  }

  // ── Un día en coche con el nombre de otro (los vuelos movieron las paradas pero no el título, la comida ni los km) ──
  if (enCoche && antes) {
    for (const dia of ciudad) {
      const era = antes.days.find((d) => d.id === dia.id)
      const mias = dia.stops.filter(esVisita)
      if (!era || mias.length < 3 || /llegada/i.test(dia.title ?? '') || dia.title !== era.title) continue
      const propias = mias.filter((s) => era.stops.some((x) => x.name === s.name)).length
      if (propias / mias.length < 0.4) F('dia_con_titulo_de_otro', dia, null, `el día se llama «${dia.title}» y lleva ${mias.map((s) => s.name).join(', ')}`)
    }
  }

  // ── 10. Textos ──
  const textos = []
  textosDe({ ...ruta, days: dias.map((d) => ({ ...d, originalSnapshot: null, curatedAlternative: d.curatedAlternative })) }, 'ruta', textos)
  const dichos = new Set()
  for (const [donde, texto] of textos) {
    for (const [regla, re] of PROHIBIDO) {
      // ({dia:3} lo cambia la pantalla por el nombre del día: src/lib/resumenDeVuelo.ts)
      const m = re.exec(texto.replace(/\{dia:\d+\}/g, 'el día'))
      if (!m || /https?:\/\//.test(texto)) continue
      const clave = `${regla}|${texto}`
      if (dichos.has(clave)) continue
      dichos.add(clave)
      const idx = /ruta\.days\[(\d+)\]/.exec(donde)
      F(regla, idx ? dias[Number(idx[1])] : null, null, `${donde.replace(/\[(\d+)\]/g, '[$1]')}: «${texto.slice(Math.max(0, m.index - 60), m.index + 60)}»`)
    }
  }

  // ── 11. En coche ──
  if (enCoche) {
    for (const dia of dias) {
      const c = dia.coche
      if (!c?.activo || dia.dayType === 'excursion' || dia.stops.length === 0) continue
      let minutos = (c.ida?.minutos ?? 0) + (c.vuelta?.minutos ?? 0)
      let anterior = null
      for (const s of dia.stops) {
        const tr = s.trayectoCoche
        if (tr) {
          if (!(tr.minutos > 0) || !(tr.km >= 0)) F('coche_trayecto_raro', dia, nombreVisto(s), `trayecto ${tr.minutos} min · ${tr.km} km`)
          else if (tr.km / tr.minutos > 2 || (tr.km > 5 && tr.km / tr.minutos < 0.25)) F('coche_trayecto_raro', dia, nombreVisto(s), `${tr.km} km en ${tr.minutos} min`)
          if (anterior) minutos += tr.minutos
        } else if (anterior && s.coordinates && anterior.coordinates) {
          const km = Math.hypot((s.coordinates.lat - anterior.coordinates.lat) * 111, (s.coordinates.lng - anterior.coordinates.lng) * 97)
          // (con la comida en medio, el trayecto va por el restaurante)
          const comeEnMedio = (dia.meals ?? []).some((m) => min(m.time) !== null && min(m.time) >= min(anterior.time) && min(m.time) <= min(s.time))
          if (km > 3 && !comeEnMedio) F('coche_sin_trayecto', dia, nombreVisto(s), `de «${nombreVisto(anterior)}» a «${nombreVisto(s)}» hay ${km.toFixed(0)} km y no dice trayecto`)
        }
        anterior = s
      }
      if (typeof c.coche_min === 'number' && c.coche_min > 0 && minutos - c.coche_min > 20) F('coche_minutos_no_cuadran', dia, null, `el día dice ${c.coche_min} min de coche; ida + tramos + vuelta suman ${minutos}`)
      if (typeof c.tope_min === 'number' && c.coche_min > c.tope_min && !c.aviso_tope) F('coche_tope_sin_aviso', dia, null, `${c.coche_min} min de coche (tope ${c.tope_min}) sin aviso`)
      if (dia.isReturnLeg && caso.vuelta && c.vuelta?.limite_t1 && min(c.vuelta.llegas) !== null && min(c.vuelta.llegas) > min(c.vuelta.limite_t1) + 1) F('coche_llega_tarde_t1', dia, null, `llegas a la T1 a las ${c.vuelta.llegas}, límite ${c.vuelta.limite_t1}`)
    }
  }
  return fallos
}

export async function revisar({ n = 60, solo = null, progreso = false, aparte = [] } = {}) {
  const motor = await arrancarMotor()
  const fallos = []
  const rutas = []
  const errores = []
  let todos = [...casos(n), ...aparte]
  if (solo) todos = todos.filter((c) => solo.split(',').includes(c.id))
  for (const caso of todos) {
    try {
      const hecha = await generar(motor, caso)
      const f = revisarRuta(caso, hecha)
      fallos.push(...f)
      rutas.push({ caso, hecha, fallos: f })
      if (progreso && rutas.length % 40 === 0) process.stdout.write(`  ${rutas.length}/${todos.length}…\n`)
    } catch (error) {
      motor.hablar()
      errores.push({ caso: caso.id, texto: `${describir(caso)}: ${error?.stack ?? error}` })
    }
  }
  motor.limpiar()
  return { casos: todos, rutas, fallos, errores, bloqueadas: salidasBloqueadas }
}

export function resumen({ casos: todos, rutas, fallos, errores }, ver = 3) {
  const porRegla = new Map()
  for (const f of fallos) porRegla.set(f.regla, [...(porRegla.get(f.regla) ?? []), f])
  const lineas = [`${todos.length} rutas (${todos.filter((c) => c.destino === 'Roma').length} Roma, ${todos.filter((c) => c.destino === 'Lanzarote').length} Lanzarote) · ${rutas.length} generadas · ${errores.length} con error · ${new Set(fallos.map((f) => f.caso)).size} con algún aviso`]
  for (const [regla, lista] of [...porRegla].sort((a, b) => b[1].length - a[1].length)) {
    lineas.push(`\n== ${regla}: ${lista.length} (${new Set(lista.map((f) => f.caso)).size} rutas)`)
    const grupos = new Map()
    for (const f of lista) {
      const k = `${f.destino}|${f.parada}`
      grupos.set(k, [...(grupos.get(k) ?? []), f])
    }
    for (const [k, g] of [...grupos].sort((a, b) => b[1].length - a[1].length).slice(0, ver)) lineas.push(`   [${g.length}] ${k} · ${g[0].caso} día ${g[0].dia} ${g[0].curado ?? ''} · ${g[0].texto}`)
    if (grupos.size > ver) lineas.push(`   … y ${grupos.size - ver} grupos más`)
  }
  for (const e of errores.slice(0, 5)) lineas.push(`ERROR ${e.caso}: ${e.texto.slice(0, 600)}`)
  return lineas.join('\n')
}

if (process.argv[1] && /revisarRutas\.mjs$/.test(process.argv[1])) {
  const args = Object.fromEntries(process.argv.slice(2).map((x) => x.split(/=(.*)/s).slice(0, 2)))
  const r = await revisar({ n: Number(args.n ?? 60), solo: args.solo ?? null, progreso: true })
  console.log(resumen(r, Number(args.ver ?? 4)))
  if (args.json) fs.writeFileSync(args.json, JSON.stringify({ casos: r.casos.map((c) => ({ ...c, texto: describir(c) })), fallos: r.fallos, errores: r.errores, rutas: r.rutas.map((x) => ({ id: x.caso.id, dias: x.hecha.ruta.days.map((d) => ({ n: d.dayNumber, id: d.curatedId ?? d.diaEscritoId ?? null, tipo: d.dayType ?? null, vuelta: Boolean(d.isReturnLeg), paradas: d.stops.map((s) => `${s.time} ${s.nightViewTitle ?? s.name} (${s.durationMinutes}${s.visitMode ? ` ${s.visitMode}` : ''})`), comidas: d.meals.map((m) => `${m.time} ${m.mealTime}`), pendientes: (d.spareStops ?? []).map((s) => s.name) })) })) }))
  if (r.bloqueadas.length) console.log(`Salidas a la red bloqueadas: ${r.bloqueadas.length} (${[...new Set(r.bloqueadas)].slice(0, 3).join(', ')})`)
  process.exit(r.fallos.length || r.errores.length ? 1 : 0)
}
