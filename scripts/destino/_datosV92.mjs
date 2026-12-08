// V92: los datos de las pruebas y capturas de la tanda V92, calculados por el MISMO código del servidor sobre un repo en memoria (ningún Supabase):
//   · `construirPompeya()` → «Todos mis logros» con Pompeya conseguida (su ficha lleva la historia) y la clave de la ficha.
//   · `pasaporteConFlorencia()` → las páginas del pasaporte de una viajera que hizo la excursión a Florencia desde Roma (su punto sale en el mapa, sin sello).
import { cargarDatos, cargarCatalogo, datosVisiblesPara } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { construirGanados } from '../../server/logros/pantallas/ganados.js'
import { viajesAcabados } from '../../server/logros/exp.js'
import { catalogoDePaises, paginasDelPasaporte, resumenDePasaporte } from '../../server/logros/pantallas/previos.js'
import { repoEnMemoria } from './_repoMemoriaV91.mjs'

export const datos0 = datosVisiblesPara(cargarDatos(), new Set(['lanzarote']), false)
export const catalogos = { roma: cargarCatalogo('roma') }
export const reloj = new Date('2026-06-01T12:00:00Z')
const parada = (nombre, lat, lng) => ({ id: `p-${nombre}`, name: nombre, coordinates: { lat, lng } })
export const rutaRoma = (id, excursiones) => ({
  id,
  destination: 'Roma',
  answers: { dateRange: { start: '2026-03-10', end: '2026-03-14' }, originPlace: { name: 'Madrid, España', countryCode: 'ES', coordinates: { lat: 40.4168, lng: -3.7038 } } },
  days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [parada('Coliseo', 41.8902, 12.4922)] }],
  excursionesHechas: excursiones,
})
const FLORENCIA = { id: 'florencia_tren', dayId: 'd4', fecha: '2026-03-12', nombre: 'Florencia', sitios: ['Florencia'] }
const POMPEYA = { id: 'pompeya_sorrento', dayId: 'd3', fecha: '2026-03-11', nombre: 'Pompeya', sitios: ['Pompeya', 'Sorrento'] }

export async function construirPompeya() {
  const r = repoEnMemoria()
  r.e.viajes.push({ id: 'trip-v92', traveler_id: 'u', route: rutaRoma('trip-v92', [POMPEYA]) })
  const s = crearServicioLogros({ repo: r, datos: datos0, catalogos, ahora: () => reloj, cobro: false, azar: () => 0 })
  await s.visto('u', { trip_id: 'trip-v92', nombre: 'Pompeya', stop_id: 'excursion:pompeya_sorrento:2026-03-11:0', instante: '2026-03-11T10:00:00Z', recibido_en: '2026-03-11T10:00:00Z', ubicacion: { lat: 40.7497, lng: 14.4869 } })
  const c = await s.cargar('u')
  const g = construirGanados({ datos: datos0, catalogos, items: s.aItems(c.logros), cuentan: [], viajes: c.viajes, ahora: reloj, excursiones: c.excursiones })
  return { g, clavePompeya: g.items.find((x) => x.tipo === 'sitio_unico')?.clave ?? null }
}

export async function pasaporteConFlorencia({ conExcursiones = true } = {}) {
  const r = repoEnMemoria()
  r.e.viajes.push({ id: 'trip-v92', traveler_id: 'u', route: rutaRoma('trip-v92', conExcursiones ? [FLORENCIA, POMPEYA] : []) })
  // Un sitio visto en Roma (el viaje cuenta como acabado) y la excursión a Florencia.
  const s = crearServicioLogros({ repo: r, datos: datos0, catalogos, ahora: () => reloj, cobro: false, azar: () => 0 })
  // (V97a, cambiado a propósito) Florencia cuenta solo con la prueba de haber estado (ubicación cerca o foto ese día): se siembra la prueba de la excursión.
  if (conExcursiones) r.e.hechos.push({ id: 'ex-florencia', user_id: 'u', trip_id: 'trip-v92', destino: '_excursion', tipo: 'visto', sitio: 'florencia', stop_id: 'excursion:florencia:2026-03-12', instante: '2026-03-12T12:00:00Z', recibido_en: '2026-03-12T12:00:00Z', ubic: 'cerca', valido: true, inicio: '2026-03-10', fin: '2026-03-14', deshecho_en: null, motivo: null })
  await s.visto('u', { trip_id: 'trip-v92', nombre: 'Coliseo', stop_id: 'p-Coliseo', instante: '2026-03-10T10:00:00Z', recibido_en: '2026-03-10T10:00:00Z', ubicacion: { lat: 41.8902, lng: 12.4922 } })
  const c = await s.cargar('u')
  const base = await s.pasaporteDe('u')
  const acabados = viajesAcabados({ datos: datos0, hechos: c.hechos, viajes: c.viajes, ahora: reloj })
  const paginas = paginasDelPasaporte({ datos: datos0, base, previos: c.perfil.previos, catalogo: catalogoDePaises(), hechos: c.hechos, viajes: c.viajes, acabados, excursiones: c.excursiones })
  return { c, base, paginas, numeros: resumenDePasaporte({ base, paginas }) }
}
