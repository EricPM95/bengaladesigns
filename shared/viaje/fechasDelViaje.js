/**
 * (P2b, 3; P2c, 1) LAS FECHAS DEL VIAJE: UNA sola regla para la app, el servidor y la base de datos (migración 0096, `trips_comprobar_fechas`). Funciones puras: sin reloj (quien llama pasa `hoy`, AAAA-MM-DD,
 * el de HOY EN EL DESTINO), sin base de datos. Regla de Eric (2-dic):
 *   · ANTES de que empiece el viaje (su primer día es posterior a hoy): todo libre.
 *   · DURANTE (empezó hoy o antes y no ha acabado): el día de empezar ya no se cambia; se pueden AÑADIR días al final y quitar días FUTUROS; nunca quitar hoy ni un día pasado.
 *   · ACABADO (su último día ya pasó, o la persona lo cerró con [Cerrar mi viaje]): nada.
 *   · Un viaje NUEVO no puede acabar antes de hoy.
 *   · El administrador con el «Modo viajes de prueba» encendido: todo.
 * Los viajes de antes de la app («¿Dónde has estado ya?», `previos`) NO son viajes de DÍAS: no pasan por aquí y siguen funcionando igual.
 */

export const MENSAJE_FECHAS_BLOQUEADAS = 'El viaje ya ha terminado: las fechas no se pueden cambiar.'
export const MENSAJE_INICIO_FIJO = 'El viaje ya ha empezado: el día de empezar no cambia. Puedes mover el día de vuelta.'
export const MENSAJE_HOY_NO_SE_QUITA = 'No se puede quitar hoy ni un día que ya ha pasado.'
export const MENSAJE_VIAJE_PASADO = 'Un viaje no puede acabar antes de hoy.'

const esFecha = (f) => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f)

/** ¿El viaje ya ha empezado (su primer día es hoy o ya pasó)? Sin fechas, nunca. */
export function viajeEmpezado(inicio, hoy) {
  return esFecha(inicio) && esFecha(hoy) && inicio <= hoy
}

/** En qué momento está el viaje: 'sin_fechas' | 'antes' | 'durante' | 'acabado'. `cerrado`: la persona pulsó [Cerrar mi viaje] (o ya salió su resumen). */
export function faseDelViaje({ inicio, fin, hoy, cerrado = false }) {
  if (!esFecha(inicio) || !esFecha(hoy)) return 'sin_fechas'
  if (inicio > hoy) return 'antes'
  if (cerrado || (esFecha(fin) && fin < hoy)) return 'acabado'
  return 'durante'
}

/** ¿Las dos fechas (inicio y fin) son distintas de las de antes? Sin fechas de antes o de ahora cuenta como cambio si una de las dos existe. */
export function cambianLasFechas(anterior, nuevo) {
  const a = anterior && esFecha(anterior.start) && esFecha(anterior.end) ? anterior : null
  const n = nuevo && esFecha(nuevo.start) && esFecha(nuevo.end) ? nuevo : null
  if (!a && !n) return false
  if (!a || !n) return true
  return a.start !== n.start || a.end !== n.end
}

/** ¿Las fechas de este viaje NO se pueden cambiar de ninguna manera? (acabado y sin el modo de pruebas) */
export function fechasBloqueadas({ inicio, fin, hoy, cerrado = false, modoPruebas = false }) {
  return !modoPruebas && faseDelViaje({ inicio, fin, hoy, cerrado }) === 'acabado'
}

/** ¿El día de empezar está fijo y solo se puede mover la vuelta? (durante el viaje y sin el modo de pruebas) */
export function inicioFijo({ inicio, fin, hoy, cerrado = false, modoPruebas = false }) {
  return !modoPruebas && faseDelViaje({ inicio, fin, hoy, cerrado }) === 'durante'
}

/** ¿Se puede añadir un día? Siempre, salvo con el viaje acabado. */
export function puedeAnadirDia({ fase, modoPruebas = false }) {
  return modoPruebas || fase !== 'acabado'
}

/** ¿Se puede quitar el día de esa fecha? Durante el viaje, solo los futuros; acabado, ninguno. */
export function puedeQuitarDia({ fase, fechaDelDia, hoy, modoPruebas = false }) {
  if (modoPruebas) return true
  if (fase === 'acabado') return false
  if (fase !== 'durante') return true
  return esFecha(fechaDelDia) && fechaDelDia > hoy
}

/**
 * ¿Se puede GUARDAR este cambio de fechas? `anterior`: las fechas del viaje de antes (`{ start, end }`) o null si el viaje es nuevo; `nuevo`: las de ahora (`{ start, end }`) o null (sin fechas); `hoy`: AAAA-MM-DD en el destino.
 * Devuelve `{ ok: true }` o `{ ok: false, motivo, mensaje }`.
 */
export function puedeGuardarFechas({ anterior = null, nuevo = null, hoy, cerrado = false, modoPruebas = false }) {
  if (modoPruebas) return { ok: true }
  const pasado = Boolean(nuevo && esFecha(nuevo.end) && esFecha(hoy) && nuevo.end < hoy)
  if (!anterior) return pasado ? { ok: false, motivo: 'viaje_pasado', mensaje: MENSAJE_VIAJE_PASADO } : { ok: true }
  if (!cambianLasFechas(anterior, nuevo)) return { ok: true }
  const fase = faseDelViaje({ inicio: anterior.start, fin: anterior.end, hoy, cerrado })
  if (fase === 'acabado') return { ok: false, motivo: 'viaje_acabado', mensaje: MENSAJE_FECHAS_BLOQUEADAS }
  if (fase === 'durante') {
    if (!nuevo || nuevo.start !== anterior.start) return { ok: false, motivo: 'inicio_fijo', mensaje: MENSAJE_INICIO_FIJO }
    if (!esFecha(nuevo.end) || pasado) return { ok: false, motivo: 'quita_hoy_o_pasado', mensaje: MENSAJE_HOY_NO_SE_QUITA }
    return { ok: true }
  }
  return pasado ? { ok: false, motivo: 'viaje_pasado', mensaje: MENSAJE_VIAJE_PASADO } : { ok: true }
}
