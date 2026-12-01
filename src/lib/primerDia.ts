/**
 * (V86i) «TU PRIMER DÍA» EN CADA VIAJE. Antes salía una vez por cuenta (guardado en el móvil, `trazo:logros:primerdia`); ahora sale al empezar el primer día de CADA viaje («Tu primer día en Lanzarote»), una vez por viaje,
 * y se apunta DENTRO del viaje (`route.primerDiaVisto`, sin migración: es un campo más de la ruta, como `excursionesHechas` de la V86). Aquí está la decisión, pura (sin pantalla ni reloj): la usa `comprobarPrimerDia`.
 * Lo que ya se vio con la regla de antes: la primera vez que se mira después de esta versión, si el móvil tenía el aviso de antes marcado, el viaje que está abierto se da por visto (no se repite en un viaje en marcha) y se apunta que ya se hizo ese paso;
 * los viajes siguientes salen con la regla nueva.
 */
export const CLAVE_PRIMER_DIA_DE_ANTES = 'trazo:logros:primerdia'
export const CLAVE_PRIMER_DIA_MIGRADO = 'trazo:logros:primerdia:por-viaje'

export type DecisionDelPrimerDia = 'enseñar' | 'ya_visto' | 'migrar' | 'no_es_hoy'

/** Qué hacer con el viaje: `visto` = `route.primerDiaVisto`; `antiguoMarcado` = el móvil tenía el aviso de antes marcado; `migrado` = ese paso ya se hizo; `hoy`/`inicio`/`fin` = fechas AAAA-MM-DD del viaje. */
export function decidirPrimerDia({ visto, antiguoMarcado, migrado, hoy, inicio, fin }: { visto: boolean; antiguoMarcado: boolean; migrado: boolean; hoy: string; inicio: string; fin: string }): DecisionDelPrimerDia {
  if (visto) return 'ya_visto'
  if (antiguoMarcado && !migrado) return 'migrar'
  return hoy >= inicio && hoy <= fin ? 'enseñar' : 'no_es_hoy'
}
