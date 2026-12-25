/**
 * (Tanda 10N10; V123b §3) QUÉ HACE EL MÓVIL CUANDO OTRA PERSONA CAMBIA EL VIAJE: pone la ruta nueva al momento y vuelve a pedir la lista de avisos. YA NO dice «Han cambiado el viaje» por su cuenta:
 * esa línea salía también al unirse alguien (cambia la fila del viaje sin que nadie toque la ruta). El aviso de verdad lo pone la base de datos, solo cuando alguien cambia la ruta o una reserva,
 * y sale junto con los demás cambios cuando esa persona lleva 5 minutos sin tocar (lib/politicaDeAvisos.ts).
 * Pura (sin React ni red): la usa CompartidoHost.
 */
export type ResultadoDeRefresco = 'cambiado' | 'igual' | 'fuera' | 'sin_datos'

export interface OpcionesDelAnfitrion {
  /** Vuelve a pedir el viaje a la nube y dice qué pasó. */
  refrescar: () => Promise<ResultadoDeRefresco>
  /** Vuelve a pedir la lista de avisos (anuncia en la franja los nuevos). */
  cargarAvisos: () => Promise<void>
  /** Dice una línea sencilla de la propia app (solo «Ya no formas parte del viaje»). */
  decir: (titulo: string, clave: string) => void
  /** Te han quitado del viaje. */
  alQuitado: () => void
  tripId: string
  /** Un momento para agrupar las ráfagas de Realtime antes de pedir el viaje (600 ms). */
  esperaMs?: number
}

export function crearAnfitrionDeCambios(o: OpcionesDelAnfitrion) {
  const espera = o.esperaMs ?? 600
  let vivo = true
  let t1: ReturnType<typeof setTimeout> | undefined

  const refrescar = (conAvisos: boolean) => {
    clearTimeout(t1)
    t1 = setTimeout(() => {
      void o.refrescar().then((r) => {
        if (!vivo) return
        if (r === 'fuera') {
          o.decir('Ya no formas parte del viaje', `quitado:${o.tripId}`)
          o.alQuitado()
          return
        }
        if (conAvisos) void o.cargarAvisos()
      })
    }, espera)
  }

  return {
    /** Llegó el cambio de la fila del viaje. */
    alViaje() {
      refrescar(true)
    },
    /** Llegó un aviso de cambio del viaje. */
    alAvisoDeCambio() {
      void o.cargarAvisos()
      refrescar(false)
    },
    /** El sondeo de siempre (por si Realtime no está) encontró el viaje cambiado. */
    async alSondeo() {
      await o.cargarAvisos()
    },
    parar() {
      vivo = false
      clearTimeout(t1)
    },
  }
}
