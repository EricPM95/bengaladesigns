/**
 * «TU PRIMER DÍA» (V91 §6, Design L0a y L0b): lo que se puede ganar en ESTE viaje, con los datos reales y SOLO las filas que tocan. Puro: sin base de datos ni reloj (el servicio le pasa lo ya cargado).
 *
 * Orden de las filas: colecciones y secretos (siempre) · maravilla del mundo (si la hay y no la tiene) · patrimonio de la UNESCO (si es nuevo para él) · país nuevo (si lo es) · destino nuevo (si lo es) ·
 * los km para la vuelta al mundo de ESTE viaje y «Llegarás al N %» (siempre que el viaje tenga origen) · «Logros de viajero» la última: «Este viaje te da: … · y puedes ganar N más».
 * «Te da» solo lleva lo que el viaje da SEGURO por sus datos (con quién viaja, cuántas noches, fechas concretas, capital nueva); el número de «puedes ganar» sale de contar los logros de viajero que aún se pueden ganar.
 */
import { VUELTA_COMPLETA_KM, viajeParaLaVuelta } from '../../shared/logros/kilometros.js'
import { GLOBAL, clave, diasEntre, mismoPais, paisDeLaPersona, sumarDias } from './motor.js'

const NOMBRE_CON_QUIEN = { solo: 'Viajando solo', pareja: 'En pareja', amigos: 'Con amigos', familia: 'En familia' }

/** ¿Ya tiene este logro de viajero entero (todos sus escalones, o el único)? */
function logroCompleto(def, items) {
  const suyos = [...items.values()].filter((it) => it.logro === `viajero:${def.id}`)
  if (suyos.length === 0) return false
  return Array.isArray(def.escalones) && def.escalones.length > 0 ? suyos.length >= def.escalones.length : true
}

/**
 * @param {object} e
 * @param {object} e.datos      los datos de logros (destinos, viajero…)
 * @param {object} e.viaje      el viaje (contextoDeViaje): { destino, inicio, fin, con_quien, origen_pais… }
 * @param {Map}    e.items      lo ya ganado (aItems)
 * @param {object|null} e.route la ruta guardada del viaje (para los km)
 * @param {number} e.kmAntes    los km de los viajes ya acabados (sin este)
 * @param {string|null} e.paisVive
 * @param {string} e.hoyIso
 */
export function datosDelPrimerDia({ datos, viaje, items, route = null, kmAntes = 0, paisVive = null, hoyIso }) {
  const d = datos.destinos[viaje.destino]
  if (!d) return null
  const tiene = (logro, escalon, destino = GLOBAL) => items.has(clave(destino, logro, escalon))
  const sitios = Object.values(d.sitios ?? {})

  // Medalla del destino: la actual (el grado más alto que ya tiene) o «por ganar».
  const sello = d.sellos.find((s) => s.id === d.sello_principal)
  const grados = (sello?.grados ?? []).filter((g) => tiene('sello', `${sello.id}:${g.grado}`, d.clave))
  const medalla = { id: d.sello_principal, grado: grados.length ? grados[grados.length - 1].grado : null }

  const maravillas = [...new Set(sitios.map((s) => s.maravilla).filter(Boolean))].filter((m) => !tiene('maravilla', m))
  // Los Patrimonios del destino que aún no tiene (sus sitios están en `patrimonios[id].sitios`, no en cada sitio).
  const patrimonios = Object.entries(d.patrimonios ?? {}).filter(([id]) => !tiene('patrimonio', id)).map(([id, p]) => p?.nombre ?? id)
  const pais = d.pais_defecto ?? sitios.find((s) => s.pais)?.pais ?? null
  const paisesQueTiene = [...items.values()].filter((it) => it.logro === 'pais').length
  const esSuPais = pais ? mismoPais(pais, paisDeLaPersona(viaje, paisVive)) : false
  const paisNuevo = pais && !esSuPais && !tiene('pais', pais) ? { nombre: pais, n: paisesQueTiene + 1 } : null
  const destinosQueTiene = [...items.values()].filter((it) => it.logro === 'destino_nuevo').length
  const destinoNuevo = !tiene('destino_nuevo', d.clave) ? { nombre: d.ciudad, n: destinosQueTiene + 1 } : null

  // Los km de ESTE viaje (en línea recta, la misma cuenta de siempre) y a qué parte de la vuelta al mundo llegará.
  let km = null
  if (route) {
    const r = viajeParaLaVuelta(route, hoyIso > viaje.inicio ? hoyIso : viaje.inicio, true)
    if (r && r.km > 0) {
      const total = kmAntes + r.km
      km = { este: Math.round(r.km), pct: Math.min(100, Math.round((total / VUELTA_COMPLETA_KM) * 100)) }
    }
  }

  // Logros de viajero: lo que el viaje da seguro y cuántos más se pueden ganar.
  const defs = datos.viajero.logros.filter((def) => def.activo !== false && def.grupo !== 'exclusivos')
  const noches = diasEntre(viaje.inicio, viaje.fin)
  const dias = []
  for (let k = 0; k <= noches; k++) dias.push(sumarDias(viaje.inicio, k).slice(5))
  const da = []
  const capital = sitios.some((s) => s.capital) && Boolean(destinoNuevo)
  if (capital) da.push({ id: 'capitales', nombre: 'Capital nueva' })
  for (const def of defs) {
    if (logroCompleto(def, items)) continue
    if (def.tipo === 'con_quien' && viaje.con_quien && def.valor === viaje.con_quien) da.push({ id: def.id, nombre: NOMBRE_CON_QUIEN[def.valor] ?? def.nombre })
    else if (def.tipo === 'noches' && noches >= def.min && noches <= def.max) da.push({ id: def.id, nombre: def.nombre })
    else if (def.tipo === 'fecha_concreta' && (def.dias ?? []).some((x) => dias.includes(x))) da.push({ id: def.id, nombre: def.nombre })
  }
  const ganables = defs.filter((def) => !logroCompleto(def, items))
  const mas = Math.max(0, ganables.length - da.filter((x) => ganables.some((g) => g.id === x.id)).length)

  return {
    ciudad: d.ciudad,
    medalla,
    colecciones: d.colecciones.length,
    secretos: d.emblemas.length,
    maravilla: maravillas.length ? (datos.viajero.maravillas?.[maravillas[0]]?.nombre ?? maravillas[0]) : null,
    patrimonios,
    pais: paisNuevo,
    destino: destinoNuevo,
    km,
    viajero: { da: da.map((x) => x.nombre), mas },
  }
}
