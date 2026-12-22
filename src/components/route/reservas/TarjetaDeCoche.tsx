import type { ReactNode } from 'react'
import { TextoDeFilaConDocumento } from './FilasDeDatos'
import { useRouteStore } from '../../../store/useRouteStore'
import { useViajeCompartido, nombreDe } from '../../../store/useViajeCompartido'
import { quitarConDeshacer } from '../../../store/useAddFlowStore'
import { LapizDeReserva, PapeleraRoja } from './BotonesDeReserva'
import { ReservaPlegable } from './ReservaPlegable'
import { BotonAnadirReservaCoche } from './ReservaDelCoche'
import { LineaCoincideEnReservas } from './CoincideConTuVisita'
import { queEliminarCoche } from '../../../lib/queEliminar'
import { fechaCorta } from '../../../lib/nombreDeDia'
import { precioEnVista } from '../../../lib/moneda'
import { precioGuardado, type Importe } from '../../../lib/dinero'
import type { GeneralBooking } from '../../../lib/readiness'
import type { DatosReservaCocheLeida } from '../../../lib/billeteLeer'

/**
 * (V113f; Design «Reservas-Coche» 4 y 5) LA TARJETA DEL COCHE guardado, UNA sola pieza para el bloque «Coche» de los destinos de coche y para «Coche de alquiler» de los demás:
 * la del alojamiento (`ReservaPlegable lunas`) sin lunas, con el coche entre las dos fechas y «3 DÍAS»; arriba a la derecha el lápiz y la papelera; debajo, la fila fina «Datos del coche» (V113d), que despliega la recogida,
 * la devolución y «Tu reserva» con [Añade tu reserva] (con candado sin pase). «Mi coche»: solo el coche y las fechas, sin reserva, sin precio y sin desplegable.
 * Consultas a Supabase: ninguna (todo sale del viaje).
 */
const DIA_EN_MS = 86_400_000

/** Los días entre la recogida y la devolución (como mínimo 1). */
export function diasDeCoche(inicio: string | null | undefined, fin: string | null | undefined): number {
  if (!inicio || !fin) return 1
  const a = Date.parse(`${inicio}T12:00:00Z`)
  const b = Date.parse(`${fin}T12:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b)) return 1
  return Math.max(1, Math.round((b - a) / DIA_EN_MS))
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
/** «Mié 23 dic» (Design). */
const diaCorto = (iso: string) => `${fechaCorta(iso).slice(0, 3)} ${Number(iso.slice(8, 10))} ${MESES[Number(iso.slice(5, 7)) - 1] ?? ''}`
const fechaYHora = (iso: string | null | undefined, hora: string | null | undefined) => [iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? diaCorto(iso) : null, hora].filter(Boolean).join(' · ')

function Llave() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#B58A2E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="8" cy="15" r="3.5" />
      <path d="M10.5 12.5L19 4M16 7l2.5 2.5M13.5 9.5L15.5 11.5" />
    </svg>
  )
}

function FilaDeTramo({ rotulo, cuando, lugar, datos }: { rotulo: string; cuando: string; lugar: string | null | undefined; datos: string }) {
  return (
    <div className="flex items-start gap-3" data-coche-tramo={datos}>
      <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full" style={{ background: '#FBF3E2', border: '1px solid rgba(181,138,46,.3)' }}>
        <Llave />
      </span>
      <span className="flex min-w-0 flex-col gap-px">
        <span style={{ font: "700 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#8E6820' }}>{rotulo}</span>
        <span style={{ font: "600 15.5px 'Geist'", color: '#1C2230' }}>{cuando || '—'}</span>
        {lugar && <span style={{ font: "400 13.5px/1.3 'Geist'", color: '#6F6A60' }}>{lugar}</span>}
      </span>
    </div>
  )
}

export function TarjetaDeCoche({
  coche,
  propio = false,
  indice = 0,
  onEditar,
  onQuitar,
  coincidencias,
  onLeida,
}: {
  /** El alquiler guardado (null con «Mi coche»). */
  coche: GeneralBooking | null
  propio?: boolean
  /** 0 = el primero (el único que lleva «¿Para quién es?»). */
  indice?: number
  /** Abre la hoja del coche (con lo leído de un documento, si viene). */
  onEditar: (leidos: DatosReservaCocheLeida | null) => void
  onQuitar: () => void
  coincidencias?: Parameters<typeof LineaCoincideEnReservas>[0]['coincidencias']
  onLeida?: (leidos: DatosReservaCocheLeida) => void
}) {
  const route = useRouteStore((state) => state.route)
  const gente = useViajeCompartido((s) => s.gente)
  const cuentasEntre = useRouteStore((state) => state.route?.cuentasEntre?.coche ?? null)
  if (!route) return null
  const inicio = propio ? (route.answers.dateRange?.start ?? null) : (coche?.startDate ?? null)
  const fin = propio ? (route.answers.dateRange?.end ?? null) : (coche?.endDate ?? null)
  const dias = diasDeCoche(inicio, fin)
  const precio = coche ? precioGuardado(coche) : null
  // «Para Eric y Ana»: solo si viajan varios y es el primer coche (el que lleva «¿Para quién es?»).
  const marcadas = cuentasEntre && cuentasEntre.length > 0 ? gente.filter((p) => cuentasEntre.includes(p.id)) : gente
  const nombres = marcadas.map((p) => (nombreDe(p) || (p.esYo ? 'Tú' : 'Alguien')))
  const paraQuien = !propio && indice === 0 && gente.length >= 2 && nombres.length > 0 ? `Para ${nombres.length === 1 ? nombres[0] : `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`}` : null
  const subtitulo = propio ? 'Tu propio coche' : [paraQuien, precio ? precioEnVista(precio as Importe) : null].filter(Boolean).join(' · ') || null
  const nombre = propio ? 'Mi coche' : ([coche?.provider, coche?.coche].filter(Boolean).join(' · ') || 'Coche de alquiler')
  const hayReserva = Boolean(coche?.codigo)
  const iconos: ReactNode = (
    <>
      <LapizDeReserva onClick={() => onEditar(null)} etiqueta="Cambiar el coche" datos={`coche-${indice + 1}-arriba`} />
      <PapeleraRoja onClick={onQuitar} etiqueta="Quitar el coche" que={queEliminarCoche()} datos={`coche-${indice + 1}`} />
    </>
  )
  return (
    <ReservaPlegable
      datos="coche"
      atributos={{ 'data-coche-tarjeta': String(indice + 1), 'data-coche-id': coche?.id ?? '', 'data-coche-tipo': propio ? 'propio' : 'alquiler' }}
      nombreDatos={{ 'data-coche-nombre': '' }}
      foto={null}
      sinMiniatura
      icono="coche"
      nombre={nombre}
      linea={[fechaYHora(inicio, coche?.horaRecogida), fechaYHora(fin, coche?.horaDevolucion)].filter(Boolean).join(' → ') || null}
      lunas={{ entrada: inicio, salida: fin, noches: 0, textoAbajo: hayReserva ? <TextoDeFilaConDocumento tipo="coche" detalle={coche?.codigo ? `Código ${coche.codigo.toUpperCase()}` : null} /> : 'Datos del coche', coche: { rotulo: indice === 0 ? 'TU COCHE' : `COCHE ${indice + 1}`, subtitulo, dias, sinFila: propio } }}
      iconos={iconos}
      pie={coche ? <LineaCoincideEnReservas coincidencias={coincidencias ?? []} /> : undefined}
    >
      {!propio && coche && (
        <>
          <FilaDeTramo rotulo="RECOGIDA" cuando={fechaYHora(coche.startDate, coche.horaRecogida)} lugar={coche.lugarRecogida} datos="recogida" />
          <FilaDeTramo rotulo="DEVOLUCIÓN" cuando={fechaYHora(coche.endDate, coche.horaDevolucion)} lugar={coche.lugarDevolucion} datos="devolucion" />
          <div className="flex flex-col gap-2" data-coche-tu-reserva>
            <span style={{ font: "700 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#8E6820' }}>TU RESERVA</span>
            {hayReserva ? (
              <span data-coche-reserva className="rounded-[14px] px-3.5 py-2.5" style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.25)', font: "600 14.5px/1.35 'Geist'", color: '#1C2230' }}>
                {[coche.provider, coche.coche, `Código ${coche.codigo?.toUpperCase()}`].filter(Boolean).join(' · ')}
              </span>
            ) : (
              <BotonAnadirReservaCoche
                año={Number(inicio?.slice(0, 4)) || undefined}
                onLeida={(leidos) => (onLeida ? onLeida(leidos) : onEditar(leidos))}
                onAMano={() => onEditar(null)}
              />
            )}
          </div>
        </>
      )}
    </ReservaPlegable>
  )
}

/** [Quitar] con el aviso de siempre. */
export function quitarCocheConAviso(quitar: () => void) {
  quitarConDeshacer('Alquiler quitado del viaje', quitar)
}
