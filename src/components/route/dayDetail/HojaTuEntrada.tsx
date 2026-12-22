/**
 * (V113g, Design «Solo por fuera» B1-B4 y C) La hoja que sale al tocar el botón rojo de la entrada de una parada de DÍAS (la que aún no tiene entrada y nadie del grupo la tiene):
 *   «TU ENTRADA · {sitio} · {categoría} · {tiempo}» con tres filas (las de siempre, `HojaOpciones` + `OpcionTarjeta`):
 *     · Reservar entrada → lo de siempre (la ficha, pestaña «Entradas»).
 *     · Ya la tengo · «Pon el día y la hora» (un reloj, no la flecha de subir) → abre la hoja de la entrada para ponerle día y hora; mientras no los tenga, no se coloca en la ruta ni cuenta como pendiente.
 *     · Solo lo veré por fuera · «Sin entrada: lo ves al pasar, unos 20 min» → el sitio se ve por fuera (su tiempo baja y lo de después se adelanta) y sale de «Por reservar».
 * Si el sitio comparte entrada con otros de la ruta (el Coliseo con el Foro y el Palatino), antes de marcarlo pregunta «¿También por fuera?» (C), con los nombres sacados de los datos del destino.
 * «Solo por fuera» solo sale si el sitio lo admite (dato `solo_por_dentro`) y a quien puede cambiar el viaje. Es la MISMA marca que en RESERVAS.
 */
import { useState } from 'react'
import { entranceTargetFor } from '../../../lib/bookings'
import { useDestinationExcursions } from '../../../lib/destinationExcursions'
import { admitePorFuera, fraseDeLaMismaEntrada, minutosPorFuera, lugaresConLaMismaEntrada } from '../../../lib/entradasPorFuera'
import { marcarSoloPorFuera } from '../../../lib/marcarPorFuera'
import { formatDuration } from '../../../lib/format'
import { precioEnVista } from '../../../lib/moneda'
import { useRouteStore } from '../../../store/useRouteStore'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { HojaOpciones, OpcionTarjeta, ICONOS_OPCION } from '../../ui/HojaOpciones'
import { useStopEntradas } from '../reservas/useStopEntradas'
import { AddReservationSheet } from '../reservas/AddReservationSheet'
import { Icono } from '../../ui/Icono'
import { ImagenConFundido } from '../../ui/ImagenConFundido'

export interface ParadaDeLaHoja {
  id: string
  name: string
  durationMinutes: number
  category?: string
  photoUrl?: string | null
  isFreeTour?: boolean
}

export function HojaTuEntrada({ stop, puedeEditar, onReservar, onCerrar }: { stop: ParadaDeLaHoja; puedeEditar: boolean; onReservar: () => void; onCerrar: () => void }) {
  const route = useRouteStore((state) => state.route)
  const info = useDestinationExcursions(route?.destination)
  const datos = useStopEntradas(stop)
  const [paso, setPaso] = useState<'filas' | 'tambien' | 'dia'>('filas')
  if (!route || !datos) return null
  const objetivo = entranceTargetFor(stop.name, info.entradas)
  const otros = lugaresConLaMismaEntrada(route, stop.name, info.entradas).filter((lugar) => !info.porFuera.soloDentro.includes(lugar))
  const puedePorFuera = puedeEditar && admitePorFuera([stop.name], info.porFuera.soloDentro, stop.isFreeTour)
  const minutos = minutosPorFuera(stop.name)
  const desde = datos.entradas.find((entrada) => entrada.desde != null)?.desde ?? null
  const corto = (stop.category ? `${stop.category} · ` : '') + formatDuration(stop.durationMinutes)
  const ponerPorFuera = (tambien: boolean) => {
    onCerrar()
    marcarSoloPorFuera(tambien ? [stop.name, ...otros] : [stop.name], objetivo.name)
  }

  if (paso === 'dia') {
    return (
      <AddReservationSheet
        route={route}
        target={{ ...datos.target }}
        onClose={() => {
          setPaso('filas')
          onCerrar()
        }}
      />
    )
  }

  if (paso === 'tambien') {
    const { texto, otrosDichos } = fraseDeLaMismaEntrada(otros, stop.name)
    const foto = route.days.flatMap((day) => day.stops).find((candidata) => otros.includes(candidata.name) && candidata.photoUrl)?.photoUrl ?? null
    return (
      <HojaOpciones etiqueta="Misma entrada" titulo="¿También por fuera?" onCerrar={onCerrar} datos="tambien-por-fuera">
        <div data-misma-entrada className="flex items-center gap-3 rounded-[18px] p-2.5" style={{ background: '#fff', border: '1px solid rgba(181,138,46,.35)' }}>
          {foto && (
            <span className="block h-12 w-12 flex-none overflow-hidden rounded-[14px]">
              <ImagenConFundido src={foto} fondo="transparent" loading="lazy" />
            </span>
          )}
          <span className="text-[13.5px] leading-snug text-text">
            {texto} <span className="sr-only">{otrosDichos}</span>
          </span>
        </div>
        <div className="mt-2 flex flex-col gap-2">
          <button type="button" data-tambien-si onClick={() => ponerPorFuera(true)} className="zona-toque flex h-[50px] w-full items-center justify-center rounded-[15px] text-[14px] font-bold" style={BOTON_ORO}>
            Sí, también
          </button>
          <button type="button" data-tambien-no onClick={() => ponerPorFuera(false)} className="zona-toque flex h-[50px] w-full items-center justify-center rounded-[15px] text-[14px] font-bold" style={BOTON_CLARO}>
            No, esos por dentro
          </button>
        </div>
      </HojaOpciones>
    )
  }

  return (
    <HojaOpciones etiqueta="Tu entrada" titulo={stop.name} onCerrar={onCerrar} datos="tu-entrada-de-la-parada" foto={stop.photoUrl || null}>
      <span className="px-1 text-[12.5px] text-text/55" data-tu-entrada-sub>
        {corto}
      </span>
      <OpcionTarjeta icono={ICONOS_OPCION.ficha} titulo="Reservar entrada" linea={desde != null ? `Elige tu día y tu hora · desde ${precioEnVista({ amount: desde, currency: 'EUR' })}` : 'Elige tu día y tu hora'} flecha datos="reservar-entrada" onClick={() => { onCerrar(); onReservar() }} />
      <OpcionTarjeta icono={<Icono nombre="reloj" size={20} />} titulo="Ya la tengo" linea="Pon el día y la hora" flecha datos="ya-la-tengo" onClick={() => { useRouteStore.getState().ponerYaLaTengo(objetivo.name, true); setPaso('dia') }} />
      {puedePorFuera && <OpcionTarjeta icono={<Icono nombre="ojo" size={20} />} titulo="Solo lo veré por fuera" linea={`Sin entrada: lo ves al pasar, unos ${minutos} min`} flecha datos="solo-por-fuera" onClick={() => (otros.length > 0 ? setPaso('tambien') : ponerPorFuera(false))} />}
    </HojaOpciones>
  )
}
