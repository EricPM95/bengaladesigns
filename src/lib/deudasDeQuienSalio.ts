/**
 * (V123d §1) LA TARJETA DE QUIEN SALIÓ («Aún le debes 70 € a ERIC», migraciones 0106 y 0107) SIGUE AL PRECIO DE AHORA: la misma cuenta que dentro del viaje. PURA.
 * La base resta de la cifra apuntada lo que se haya pagado desde que salió, así que se apunta lo pendiente de hoy MÁS esos pagos.
 */
import type { PagoMarcado, PagoPendiente } from './cuentasGrupo'
import type { SalidaDelViaje } from './salieron'

export function cuentasDeQuienSalio(id: string, salida: SalidaDelViaje, pendientes: readonly PagoPendiente[], pagos: readonly PagoMarcado[], nombreDe: (id: string) => string): { deudas: NonNullable<SalidaDelViaje['deudas']>; meDeben: NonNullable<SalidaDelViaje['meDeben']> } {
  const desde = (p: PagoMarcado) => !p.fecha || Date.parse(p.fecha) >= Date.parse(salida.en)
  const lado = (mio: 'deudorId' | 'acreedorId', suyo: 'deudorId' | 'acreedorId') => {
    const total = new Map<string, number>()
    for (const p of pendientes) if (p[mio] === id) total.set(p[suyo], (total.get(p[suyo]) ?? 0) + p.centimos)
    for (const p of pagos) if (p[mio] === id && desde(p)) total.set(p[suyo], (total.get(p[suyo]) ?? 0) + p.centimos)
    return [...total].filter(([, c]) => c > 0).sort(([a], [b]) => a.localeCompare(b))
  }
  return {
    deudas: lado('deudorId', 'acreedorId').map(([otro, centimos]) => ({ acreedor: otro, nombre: nombreDe(otro), centimos })),
    meDeben: lado('acreedorId', 'deudorId').map(([otro, centimos]) => ({ deudor: otro, nombre: nombreDe(otro), centimos })),
  }
}

/** ¿Han cambiado las cifras apuntadas? (los nombres no cuentan). */
export function cambianLasDeudas(salida: SalidaDelViaje, nuevas: ReturnType<typeof cuentasDeQuienSalio>): boolean {
  const firma = (d: SalidaDelViaje['deudas'], m: SalidaDelViaje['meDeben']) => JSON.stringify([(d ?? []).map((x) => `${x.acreedor}:${x.centimos}`).sort(), (m ?? []).map((x) => `${x.deudor}:${x.centimos}`).sort()])
  return firma(salida.deudas, salida.meDeben) !== firma(nuevas.deudas, nuevas.meDeben)
}
