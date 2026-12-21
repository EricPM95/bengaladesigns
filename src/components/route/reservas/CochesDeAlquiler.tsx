import { useEffect, useState } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { useAnadirReservaStore } from '../../../store/useAnadirReservaStore'
import { quitarConDeshacer } from '../../../store/useAddFlowStore'
import { LineaCoincideEnReservas, useCoincidencias } from './CoincideConTuVisita'
import { adaptarDiasDeCoche } from '../../../lib/adaptarVuelos'
import { listaDeCoches } from '../../../lib/cochesDelViaje'
import { queEliminarCoche } from '../../../lib/queEliminar'
import { fechaCorta } from '../../../lib/nombreDeDia'
import { precioEnVista, useMonedaViajero } from '../../../lib/moneda'
import { precioGuardado, type Importe } from '../../../lib/dinero'
import { textoGuardados } from '../../../lib/reservasExtra'
import { BloqueShell, EstadoBloque, FlechaBloque, IconoBloque, ICONOS, tituloBloqueStyle } from './BloqueReservas'
import { IconoDeDocumento, LapizDeReserva, PapeleraRoja } from './BotonesDeReserva'
import { CajaDeDato } from './PiezasDesignReservas'
import { ReservaPlegable } from './ReservaPlegable'
import { D_CAJAS } from './TarjetaBillete'
import { HojaReservaCoche } from './ReservaDelCoche'

/**
 * (V106c, punto 2) EL BLOQUE «COCHE DE ALQUILER» DE RESERVAS EN UN DESTINO SIN COCHE (Roma), al final, como Tren, Ferry y Otras reservas: antes el coche se guardaba pero no salía en ningún sitio (el bloque «Coche» de Lanzarote solo
 * existe en los destinos de coche). Una tarjeta por coche, cerrada como las demás (V106a, `ReservaPlegable`): nombre, «Recogida Lun 21 · 10:00», QR (de la reserva), lápiz y papelera; abierta, la devolución, los sitios, el precio y el código.
 * La ruta NO pasa a ir en coche. Sale solo si hay algún coche guardado; en un destino de coche, su bloque de siempre (`CocheDeViaje`).
 * Consultas a Supabase: ninguna (todo sale del viaje).
 */
const fechaYHora = (iso: string, hora: string | null | undefined) => [/^\d{4}-\d{2}-\d{2}$/.test(iso) ? fechaCorta(iso) : null, hora].filter(Boolean).join(' · ')

export function CochesDeAlquiler({ abierto, onAbrir, onToggle }: { abierto: boolean; onAbrir: () => void; onToggle: () => void }) {
  useMonedaViajero()
  const route = useRouteStore((state) => state.route)
  const principal = useRouteStore((state) => state.rentalVehicleBooking)
  const otros = useRouteStore((state) => state.otrosCoches)
  const cambiarCocheEn = useRouteStore((state) => state.cambiarCocheEn)
  const quitarCocheEn = useRouteStore((state) => state.quitarCocheEn)
  const [editando, setEditando] = useState<number | null>(null)
  const coincide = useCoincidencias()
  const recien = useAnadirReservaStore((s) => s.recien)
  const coches = listaDeCoches(principal, otros)
  // Lo recién guardado abre el bloque una vez (el resto de las veces entra cerrado, como todos).
  useEffect(() => {
    if (!recien || !coches.some((c) => c.id === recien)) return
    onAbrir()
    useAnadirReservaStore.getState().guardada(null)
  }, [recien, coches.length]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!route || coches.length === 0) return null
  const enHoja = editando != null ? (coches[editando] ?? null) : null
  return (
    <BloqueShell bloque="coche" className="p-3.5">
      <div onClick={onToggle} data-cabecera-bloque data-cabecera-coche-alquiler className="flex cursor-pointer items-center gap-3.5 px-0.5">
        <IconoBloque nombre={ICONOS.coche} hecho />
        <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <span data-titulo-bloque style={tituloBloqueStyle}>
            Coche de alquiler
          </span>
          <EstadoBloque texto={textoGuardados(coches.length)} hecho />
        </span>
        <FlechaBloque abierto={abierto} />
      </div>
      {abierto && (
        <div className="mt-3 flex flex-col gap-3" data-coches-lista>
          {coches.map((c, i) => {
            const precio = precioGuardado(c)
            const nombre = [c.provider, c.coche].filter(Boolean).join(' · ') || 'Coche de alquiler'
            return (
              <ReservaPlegable
                key={c.id ?? i}
                datos="coche-alquiler"
                atributos={{ 'data-coche-tarjeta': String(i + 1), 'data-coche-id': c.id ?? '' }}
                nombreDatos={{ 'data-coche-nombre': '' }}
                pie={<LineaCoincideEnReservas coincidencias={coincide.delCoche(c.id ?? `coche-${i + 1}`)} />}
                foto={null}
                icono={ICONOS.coche}
                nombre={nombre}
                linea={`Recogida ${fechaYHora(c.startDate, c.horaRecogida)}`.trim()}
                iconos={() => (
                  <>
                    <IconoDeDocumento hay={Boolean(c.codigo)} tipo="reserva" onAbrir={() => setEditando(i)} onAnadir={() => setEditando(i)} datos={`coche-alquiler-${i + 1}`} />
                    <LapizDeReserva onClick={() => setEditando(i)} etiqueta="Cambiar la reserva del coche" datos={`coche-alquiler-${i + 1}`} />
                    <PapeleraRoja onClick={() => quitarConDeshacer('Alquiler quitado del viaje', () => quitarCocheEn(i))} etiqueta="Quitar la reserva del coche" que={queEliminarCoche()} datos={`coche-alquiler-${i + 1}`} />
                  </>
                )}
              >
                <div className="grid grid-cols-2 gap-2" data-coche-datos>
                  <CajaDeDato rotulo="DEVOLUCIÓN" icono={{ d: D_CAJAS.duracion }} datos="devolucion">
                    {fechaYHora(c.endDate, c.horaDevolucion ? `antes de las ${c.horaDevolucion}` : null) || '—'}
                  </CajaDeDato>
                  {c.lugarRecogida && (
                    <CajaDeDato rotulo="RECOGES EN" icono={{ d: D_CAJAS.estacion }} datos="recoges-en">
                      {c.lugarRecogida}
                    </CajaDeDato>
                  )}
                  {c.lugarDevolucion && (
                    <CajaDeDato rotulo="DEVUELVES EN" icono={{ d: D_CAJAS.estacion }} datos="devuelves-en">
                      {c.lugarDevolucion}
                    </CajaDeDato>
                  )}
                  {c.codigo && (
                    <CajaDeDato rotulo="CÓDIGO" icono={{ d: D_CAJAS.localizador }} datos="codigo">
                      {c.codigo.toUpperCase()}
                    </CajaDeDato>
                  )}
                  {precio && (
                    <CajaDeDato rotulo="PRECIO" icono={{ eur: true }} datos="precio">
                      {precioEnVista(precio as Importe)}
                    </CajaDeDato>
                  )}
                </div>
              </ReservaPlegable>
            )
          })}
        </div>
      )}
      {enHoja && (
        <HojaReservaCoche
          key={`coche-${editando}`}
          reserva={enHoja}
          leidos={null}
          fechasDelViaje={{ start: route.answers.dateRange?.start ?? '', end: route.answers.dateRange?.end ?? '' }}
          onGuardar={(reserva) => {
            const cambiaLaHora = editando === 0 && (reserva.horaRecogida !== (principal?.horaRecogida ?? null) || reserva.horaDevolucion !== (principal?.horaDevolucion ?? null))
            cambiarCocheEn(editando as number, reserva)
            setEditando(null)
            if (cambiaLaHora) void adaptarDiasDeCoche({ cambioDeCoche: true })
          }}
          onQuitar={() => {
            const i = editando as number
            setEditando(null)
            quitarConDeshacer('Alquiler quitado del viaje', () => quitarCocheEn(i))
          }}
          onClose={() => setEditando(null)}
        />
      )}
    </BloqueShell>
  )
}
