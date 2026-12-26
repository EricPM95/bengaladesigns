import { useEffect, useState } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { useAnadirReservaStore } from '../../../store/useAnadirReservaStore'
import { quitarConDeshacer } from '../../../store/useAddFlowStore'
import { useCoincidencias } from './CoincideConTuVisita'
import { adaptarDiasDeCoche } from '../../../lib/adaptarVuelos'
import { listaDeCoches } from '../../../lib/cochesDelViaje'
import { useMonedaViajero } from '../../../lib/moneda'
import { textoGuardados } from '../../../lib/reservasExtra'
import { BloqueShell, EstadoBloque, FlechaBloque, IconoBloque, ICONOS, tituloBloqueStyle } from './BloqueReservas'
import { HojaReservaCoche } from './ReservaDelCoche'
import { TarjetaDeCoche } from './TarjetaDeCoche'
import { CochesMios, useCochesMios } from './CocheMio'
import { claveDeCoche } from '../../../lib/reservaEnGrupo'
import type { DatosReservaCocheLeida } from '../../../lib/billeteLeer'

/**
 * (V106c, punto 2) EL BLOQUE «COCHE DE ALQUILER» DE RESERVAS EN UN DESTINO SIN COCHE (Roma), al final, como Tren, Ferry y Otras reservas: antes el coche se guardaba pero no salía en ningún sitio (el bloque «Coche» de Lanzarote solo
 * existe en los destinos de coche). Una tarjeta por coche, cerrada como las demás (V106a, `ReservaPlegable`): nombre, «Recogida Lun 21 · 10:00», QR (de la reserva), lápiz y papelera; abierta, la devolución, los sitios, el precio y el código.
 * La ruta NO pasa a ir en coche. Sale solo si hay algún coche guardado; en un destino de coche, su bloque de siempre (`CocheDeViaje`).
 * Consultas a Supabase: ninguna (todo sale del viaje).
 */
export function CochesDeAlquiler({ abierto, onAbrir, onToggle }: { abierto: boolean; onAbrir: () => void; onToggle: () => void }) {
  useMonedaViajero()
  const route = useRouteStore((state) => state.route)
  const principal = useRouteStore((state) => state.rentalVehicleBooking)
  const otros = useRouteStore((state) => state.otrosCoches)
  const cambiarCocheEn = useRouteStore((state) => state.cambiarCocheEn)
  const quitarCocheEn = useRouteStore((state) => state.quitarCocheEn)
  const [editando, setEditando] = useState<number | null>(null)
  const [leidos, setLeidos] = useState<DatosReservaCocheLeida | null>(null)
  const coincide = useCoincidencias()
  const recien = useAnadirReservaStore((s) => s.recien)
  const coches = listaDeCoches(principal, otros)
  const mios = useCochesMios()
  // Lo recién guardado abre el bloque una vez (el resto de las veces entra cerrado, como todos).
  useEffect(() => {
    if (!recien || !coches.some((c) => c.id === recien)) return
    onAbrir()
    useAnadirReservaStore.getState().guardada(null)
  }, [recien, coches.length]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!route || coches.length + mios.length === 0) return null
  const enHoja = editando != null ? (coches[editando] ?? null) : null
  return (
    <BloqueShell bloque="coche" className="p-3.5">
      <div onClick={onToggle} data-cabecera-bloque data-cabecera-coche-alquiler className="flex cursor-pointer items-center gap-3.5 px-0.5">
        <IconoBloque nombre={ICONOS.coche} hecho />
        <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <span data-titulo-bloque style={tituloBloqueStyle}>
            Coche de alquiler
          </span>
          <EstadoBloque texto={textoGuardados(coches.length + mios.length)} hecho />
        </span>
        <FlechaBloque abierto={abierto} />
      </div>
      {abierto && (
        <div className="mt-3 flex flex-col gap-3" data-coches-lista>
          {coches.map((c, i) => (
            <TarjetaDeCoche
              key={c.id ?? i}
              coche={c}
              indice={i}
              total={coches.length}
              onEditar={(l) => { setLeidos(l); setEditando(i) }}
              onQuitar={() => quitarConDeshacer('Alquiler quitado del viaje', () => quitarCocheEn(i))}
              coincidencias={coincide.delCoche(c.id ?? `coche-${i + 1}`)}
            />
          ))}
          <CochesMios />
        </div>
      )}
      {enHoja && (
        <HojaReservaCoche
          key={`coche-${editando}-${leidos ? 'leida' : 'manual'}`}
          reserva={enHoja}
          leidos={leidos}
          conParaQuien
          claveDePara={claveDeCoche(enHoja, editando as number)}
          fechasDelViaje={{ start: route.answers.dateRange?.start ?? '', end: route.answers.dateRange?.end ?? '' }}
          onGuardar={(reserva) => {
            const cambiaLaHora = editando === 0 && (reserva.horaRecogida !== (principal?.horaRecogida ?? null) || reserva.horaDevolucion !== (principal?.horaDevolucion ?? null))
            cambiarCocheEn(editando as number, reserva)
            setEditando(null); setLeidos(null)
            if (cambiaLaHora) void adaptarDiasDeCoche({ cambioDeCoche: true })
          }}
          onQuitar={() => {
            const i = editando as number
            setEditando(null); setLeidos(null)
            quitarConDeshacer('Alquiler quitado del viaje', () => quitarCocheEn(i))
          }}
          onClose={() => { setEditando(null); setLeidos(null) }}
        />
      )}
    </BloqueShell>
  )
}
