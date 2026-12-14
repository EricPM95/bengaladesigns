import { abrirPase, avisoDelPaseSeEnsena } from './pago'

/**
 * LO QUE PASA AL TOCAR ALGO BLOQUEADO POR EL PASE (V103h §3; antes, el aviso pequeño de la 10N6). Ya no hay hoja «Desbloquéalo con el Pase …»: el candado abre DIRECTAMENTE la página del pase del destino
 * («Todo lo que incluye tu Pase Roma»), siempre igual, venga de donde venga. El porqué va en el propio botón que se toca. Con pase (comprado o con plaza de grupo), no hace nada.
 * `clave`: qué se ha tocado (`documento_*` mira solo el pase, no el cobro). `destino`: el del pase; sin él, el del viaje abierto.
 */
export function abrirAvisoPase(clave: string, opciones?: { destino?: string }): void {
  if (!avisoDelPaseSeEnsena(clave)) return
  abrirPase(opciones?.destino)
}
