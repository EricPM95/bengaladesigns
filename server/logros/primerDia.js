/**
 * «TU PRIMER DÍA» (V91 §6, Design L0a y L0b): lo que se puede ganar en ESTE viaje, con los datos reales y SOLO las filas que tocan. Puro: sin base de datos ni reloj (el servicio le pasa lo ya cargado).
 *
 * Orden de las filas: colecciones y secretos (siempre) · maravilla del mundo (si la hay y no la tiene) · patrimonio de la UNESCO (si es nuevo para él) · país nuevo (si lo es) · destino nuevo (si lo es) ·
 * los km para la vuelta al mundo de ESTE viaje y «Llegarás al N %» (siempre que el viaje tenga origen) · «Logros de viajero» la última: «Este viaje te da: … · y puedes ganar N más».
 * «Te da» solo lleva lo que el viaje da SEGURO por sus datos (con quién viaja, cuántas noches, fechas concretas, capital nueva); el número de «puedes ganar» sale de contar los logros de viajero que aún se pueden ganar.
 */
import { VUELTA_COMPLETA_KM, METAS_VUELTA, viajeParaLaVuelta } from '../../shared/logros/kilometros.js'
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
export function datosDelPrimerDia({ datos, viaje, items, route = null, kmAntes = 0, paisVive = null, hoyIso, cuentas = {}, edicion = {}, apagados = [], plazasHuellas = null, primerViaje = true }) {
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
      // (V111j) Con este viaje: la meta que ya tendrás (la medalla de verdad) y la siguiente con lo que falta («a 140 km de «Los primeros mil»»).
      const redondo = Math.round(total)
      const pasadas = METAS_VUELTA.filter((m) => redondo >= m.km)
      const sig = METAS_VUELTA.find((m) => redondo < m.km) ?? null
      km = { este: Math.round(r.km), pct: Math.min(100, Math.round((total / VUELTA_COMPLETA_KM) * 100)), total: redondo, actual: pasadas.length ? pasadas[pasadas.length - 1] : null, siguiente: sig ? { km: sig.km, nombre: sig.nombre, faltan: sig.km - redondo } : null }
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

  // (V111j) Los logros REALES de este viaje (país, destino y capital nuevos), con la medalla del escalón que tendrás con él y los MISMOS textos que «¡Tu colección crece!» (`src/lib/coleccionCrece.ts`).
  // `cuentas` = lo que ya tiene la cuenta SIN este viaje. Capital nueva = el destino tiene capital y es nuevo (el motor cuenta «país|ciudad»). En el propio país: «Turista en tu país».
  const esc = (id) => (datos.viajero.logros.find((v) => v.id === id)?.escalones ?? []).filter((e) => e.activo !== false).sort((a, b) => a.n - b.n)
  const fila = (id, antes, sub) => {
    const lista = esc(id)
    const despues = antes + 1
    const actual = [...lista].reverse().find((e) => e.n <= despues) ?? null
    const siguiente = lista.find((e) => e.n > despues) ?? null
    return { id, antes, despues, sub, medalla: actual ? { n: actual.n, nombre: actual.nombre } : null, primera: lista[0] ? { n: lista[0].n, nombre: lista[0].nombre } : null, siguiente: siguiente ? { n: siguiente.n, nombre: siguiente.nombre } : null }
  }
  const nuevos = []
  if (paisNuevo) nuevos.push(fila('paises', cuentas.paises ?? paisesQueTiene, paisNuevo.nombre))
  else if (pais && esSuPais && destinoNuevo && !tiene('viajero:viajero_nacional', '1') && !tiene('viajero:viajero_nacional', 1)) nuevos.push({ ...fila('viajero_nacional', 0, pais), propio: true })
  if (destinoNuevo) nuevos.push(fila('destinos', cuentas.destinos ?? destinosQueTiene, d.ciudad))
  if (capital) nuevos.push(fila('capitales', cuentas.capitales ?? 0, d.ciudad))

  // (V111j) Los emblemas exclusivos que este viaje puede dar de verdad (no apagados y no ganados ya): «Primeras huellas · Roma» (solo si quedan plazas) y el del año (el destino lo elige Eric: `edicion`).
  const exclusivos = []
  if (d.pionero?.activo && !apagados.includes('huellas') && !tiene('viajero:pionero', '', d.clave) && plazasHuellas !== null && plazasHuellas > 0) exclusivos.push({ id: 'huellas', logro: 'pionero', nombre: `Primeras huellas · ${d.ciudad}`, linea: `Solo para los primeros ${d.pionero.limite} viajeros`, plazas: plazasHuellas, destino: d.clave })
  const anio = String(viaje.inicio).slice(0, 4)
  if (edicion?.[anio] === d.clave && !apagados.includes('anio') && !tiene('viajero:edicion_anio', anio, d.clave)) exclusivos.push({ id: 'anio', logro: 'edicion_anio', nombre: `${d.ciudad} ${anio}`, linea: 'La edición del año', anio, destino: d.clave })
  const dorados = (d.dorados?.sitios ?? []).filter((x) => !x.pendiente).length

  return {
    primer_viaje: primerViaje,
    dorados,
    nuevos,
    exclusivos,
    ciudad: d.ciudad,
    medalla,
    colecciones: d.colecciones.length,
    secretos: d.emblemas.length,
    maravilla: maravillas.length ? (datos.viajero.maravillas?.[maravillas[0]]?.nombre ?? maravillas[0]) : null,
    patrimonios,
    pais: paisNuevo,
    destino: destinoNuevo,
    km,
    viajero: { da: da.map((x) => x.nombre), otros: da.filter((x) => x.id !== 'capitales').map((x) => x.nombre), mas },
    coleccion: d.colecciones[0]?.id ?? null,
  }
}
