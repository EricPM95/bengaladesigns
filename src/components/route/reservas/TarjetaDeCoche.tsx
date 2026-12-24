import type { ReactNode } from 'react'
import { D_FILAS, ListaFinaDeDatos, TextoDeFilaConDocumento, resumenDeFilas, type FilaFina } from './FilasDeDatos'
import { MasDatosPlegable } from './BilletesEnGrupo'
import { CarasDeLaReserva } from './ReservaEnGrupo'
import { claveDeCoche, precioDeMiParte, subtituloDeGrupo, textosDeLaReserva } from '../../../lib/reservaEnGrupo'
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
const D_LOCALIZADOR = 'M3 9a2 2 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a2 2 0 0 1 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1zM14 5v14'

export function TarjetaDeCoche({
  coche,
  propio = false,
  indice = 0,
  total = 1,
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
  /** (V113v) Cuántos coches hay en el viaje (con 2 o más, «Coche 1 · Eric, Alicia, Leo»). */
  total?: number
  /** Abre la hoja del coche (con lo leído de un documento, si viene). */
  onEditar: (leidos: DatosReservaCocheLeida | null) => void
  onQuitar: () => void
  coincidencias?: Parameters<typeof LineaCoincideEnReservas>[0]['coincidencias']
  onLeida?: (leidos: DatosReservaCocheLeida) => void
}) {
  const route = useRouteStore((state) => state.route)
  const gente = useViajeCompartido((s) => s.gente)
  // (V113v) «Para quién es» de ESTE coche: el primero, `coche`; los demás, `coche:<id>`.
  const cuentasEntre = useRouteStore((state) => state.route?.cuentasEntre?.[claveDeCoche(coche, indice)] ?? null)
  if (!route) return null
  const inicio = propio ? (route.answers.dateRange?.start ?? null) : (coche?.startDate ?? null)
  const fin = propio ? (route.answers.dateRange?.end ?? null) : (coche?.endDate ?? null)
  const dias = diasDeCoche(inicio, fin)
  const precio = coche ? precioGuardado(coche) : null
  // (V113v) Quién va en este coche: los que se marcaron (o todos).
  const quienes = cuentasEntre && cuentasEntre.length > 0 ? gente.filter((p) => cuentasEntre.includes(p.id)) : gente
  const hayGrupo = gente.length >= 2 && !propio
  // (V113z) CADA UNO VE SOLO LO SUYO: el coche en el que no voy no sale.
  // (V120b §1) …salvo que lo haya puesto yo (el coche común lo pone quien administra).
  if (hayGrupo && gente.length >= 2 && !quienes.some((p) => p.esYo) && !gente.some((p) => p.esYo && p.esAdmin)) return null
  const textos = textosDeLaReserva({ tipo: 'coche', quienes: quienes.map((p) => ({ id: p.id, nombre: nombreDe(p) || '', esYo: p.esYo, esAdmin: p.esAdmin })), hayGrupo })
  const pila = (p: (typeof quienes)[number]) => nombreDe(p).trim().split(/\s+/)[0] || (p.esYo ? 'TÚ' : 'Alguien')
  const subtitulo = propio ? 'Tu propio coche' : hayGrupo && total >= 2 ? subtituloDeGrupo(`Coche ${indice + 1}`, quienes.map(pila)) : (coche?.coche ?? null)
  const precioMostrado = precioDeMiParte(precio, quienes.length, textos.mia, hayGrupo)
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
      lunas={{ entrada: inicio, salida: fin, noches: 0, horas: { entrada: propio ? null : coche?.horaRecogida, salida: propio ? null : coche?.horaDevolucion }, textoAbajo: hayGrupo ? <TextoDeFilaConDocumento tipo="coche" rotulo={textos.rotuloDeFila} detalle={textos.detalle} /> : hayReserva ? <TextoDeFilaConDocumento tipo="coche" detalle={coche?.codigo ? `Código ${coche.codigo.toUpperCase()}` : null} /> : 'Datos del coche', coche: { rotulo: hayGrupo ? textos.rotuloDeBloque : indice === 0 ? 'TU COCHE' : `COCHE ${indice + 1}`, subtitulo, dias, sinFila: propio } }}
      iconos={iconos}
      pie={coche ? <LineaCoincideEnReservas coincidencias={coincidencias ?? []} /> : undefined}
    >
      {!propio && coche && (
        <>
          {/* (V113v) Las fechas y las horas ya se ven en grande: la lista NO las repite. Lugar, localizador y, el último, el precio («Tu parte · 60 €» en grupo); con 2 o más personas, plegada en «Más datos». */}
          <div className="bloques-del-billete">
          {(() => {
            const mismoLugar = !coche.lugarDevolucion || coche.lugarDevolucion === coche.lugarRecogida
            const filas: (FilaFina | null)[] = [
              coche.lugarRecogida ? { clave: 'lugar', rotulo: mismoLugar ? 'Lugar' : 'Recogida', valor: coche.lugarRecogida, d: D_FILAS.estacion } : null,
              !mismoLugar && coche.lugarDevolucion ? { clave: 'lugar-devolucion', rotulo: 'Devolución', valor: coche.lugarDevolucion, d: D_FILAS.estacion } : null,
              coche.codigo ? { clave: 'localizador', rotulo: 'Nº de reserva', valor: coche.codigo.toUpperCase(), d: D_LOCALIZADOR } : null,
              coche.seguro ? { clave: 'seguro', rotulo: 'Seguro', valor: coche.seguro, d: D_FILAS.llave } : null,
              precioMostrado ? { clave: 'precio', rotulo: textos.rotuloDePrecio, valor: precioEnVista(precioMostrado as Importe), eur: true } : null,
            ]
            if (!filas.some(Boolean)) return null
            const lista = <ListaFinaDeDatos datos="coche" filas={filas} />
            return <div data-coche-tu-reserva data-rejilla-datos="coche">{hayGrupo ? <MasDatosPlegable resumen={resumenDeFilas(filas)}>{lista}</MasDatosPlegable> : lista}</div>
          })()}
          {hayGrupo && quienes.length > 0 && <CarasDeLaReserva gente={quienes} titulo={textos.mia ? 'EN ESTE COCHE' : null} datos="coche" />}
          </div>
          {!hayReserva && (
            <BotonAnadirReservaCoche
              año={Number(inicio?.slice(0, 4)) || undefined}
              onLeida={(leidos) => (onLeida ? onLeida(leidos) : onEditar(leidos))}
              onAMano={() => onEditar(null)}
            />
          )}
        </>
      )}
    </ReservaPlegable>
  )
}

/** [Quitar] con el aviso de siempre. */
export function quitarCocheConAviso(quitar: () => void) {
  quitarConDeshacer('Alquiler quitado del viaje', quitar)
}
