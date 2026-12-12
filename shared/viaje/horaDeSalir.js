/**
 * (V103b, Eric) TODA hora de salir («Sal del alojamiento a las…», «Sal hacia el aeropuerto a las…») se redondea hacia ABAJO al cuarto de hora: 10:13 → 10:00 · 8:27 → 8:15 · 9:46 → 9:45.
 * Así se sale un poco antes y sobra margen. Una sola cuenta para la app, el motor y los avisos.
 */
export const alCuarto = (min) => Math.floor(min / 15) * 15

/** Lo mismo sobre una hora escrita («8:27» → «8:15»). Lo que no sea una hora vuelve tal cual. */
export function horaAlCuarto(hhmm) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm ?? ''))
  if (!m) return hhmm ?? null
  const t = alCuarto(Number(m[1]) * 60 + Number(m[2]))
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}
