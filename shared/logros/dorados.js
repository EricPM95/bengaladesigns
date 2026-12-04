/**
 * (V95a) LOS DORADOS: las distancias, los textos de los metros y la zona de búsqueda. UNA sola cuenta para la app y para el servidor (funciones puras).
 * A pie: la tarjeta sale a unos 300 m, [¡Lo tengo delante!] a 40 m o menos y se gana solo a unos 25 m. En coche (destinos de coche): sale a unos 2 km,
 * [¡Lo hemos visto al pasar!] a menos de 100 m y se gana solo al pasar a unos 30 m. «Solo» siempre con buena precisión del GPS.
 */
export const REGLAS_DORADO = {
  pie: { aviso_m: 300, boton_m: 40, solo_m: 25 },
  coche: { aviso_m: 2000, boton_m: 100, solo_m: 30 },
}

/** «Buena precisión»: el móvil dice que se equivoca como mucho esto. Sin dato de precisión, no es buena. */
export const PRECISION_BUENA_M = 30
/** Una vez a la vista, la tarjeta aguanta un poco más allá de la distancia de aviso (el GPS baila). */
export const HOLGURA_AL_SALIR = 1.15

export const reglasDe = (enCoche) => (enCoche ? REGLAS_DORADO.coche : REGLAS_DORADO.pie)

export function metrosEntre(a, b) {
  const R = 6371000
  const rad = (g) => (g * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x))
}

export const buenaPrecision = (precision) => Number.isFinite(precision) && precision >= 0 && precision <= PRECISION_BUENA_M

/** ¿Se gana solo, sin tocar nada? */
export const ganaSolo = (metros, precision, enCoche) => metros <= reglasDe(enCoche).solo_m && buenaPrecision(precision)

/** ¿Sale ya el botón? A pie «a 40 m o menos»; en coche «a menos de 100 m». */
export const puedeBoton = (metros, enCoche) => (enCoche ? metros < REGLAS_DORADO.coche.boton_m : metros <= REGLAS_DORADO.pie.boton_m)

/**
 * Los metros que se leen. A pie: de 50 en 50 hasta 100 (300·250·200·150·100), de 20 en 20 después (80·60) y, a 40 o menos, «¡Está aquí al lado!».
 * En coche: «A unos 2 km», «A unos 500 m», «¡Lo tienes al lado!».
 */
export function textoDeDistancia(metros, enCoche) {
  if (puedeBoton(metros, enCoche)) return enCoche ? '¡Lo tienes al lado!' : '¡Está aquí al lado!'
  const m = Math.min(metros, reglasDe(enCoche).aviso_m)
  if (!enCoche) {
    const redondo = m >= 90 ? Math.max(100, Math.round(m / 50) * 50) : Math.max(60, Math.round(m / 20) * 20)
    return `A unos ${redondo} m`
  }
  if (m < 950) return `A unos ${Math.max(100, Math.round(m / 100) * 100)} m`
  const km = Math.max(1, Math.round(m / 500) / 2)
  return `A unos ${String(km).replace('.', ',')} km`
}

const semilla = (texto) => {
  let h = 2166136261
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619)
  return h >>> 0
}

/**
 * LA ZONA DE BÚSQUEDA (DR4): un círculo que contiene el Dorado pero cuyo centro NUNCA es el punto exacto. Se estrecha al acercarse. El desvío del centro va siempre
 * hacia el mismo lado para el mismo Dorado (no baila).
 */
export function zonaDeBusqueda(punto, metros, enCoche, id) {
  const [factor, minimo, maximo] = enCoche ? [0.4, 80, 800] : [0.5, 40, 160]
  const radio_m = Math.round(Math.min(maximo, Math.max(minimo, metros * factor)))
  const rumbo = ((semilla(String(id)) % 360) * Math.PI) / 180
  const desvio = radio_m * 0.55
  const lat = punto.lat + (desvio * Math.cos(rumbo)) / 111320
  const lng = punto.lng + (desvio * Math.sin(rumbo)) / (111320 * Math.cos((punto.lat * Math.PI) / 180))
  return { lat, lng, radio_m }
}

/** El Dorado que toca enseñar: de los que no se han encontrado (ni escondido hoy) y están a tiro, el MÁS CERCANO. null si ninguno. */
export function doradoCercano({ lista, posicion, enCoche, escondidos = [], visibleId = null }) {
  if (!posicion || !Array.isArray(lista)) return null
  const { aviso_m } = reglasDe(enCoche)
  let mejor = null
  for (const d of lista) {
    if (d.hallado || escondidos.includes(d.id)) continue
    const metros = metrosEntre(posicion, d)
    if (metros > aviso_m * (d.id === visibleId ? HOLGURA_AL_SALIR : 1)) continue
    if (!mejor || metros < mejor.metros) mejor = { dorado: d, metros }
  }
  return mejor
}
