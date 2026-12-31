/**
 * (V113g, Design «Solo por fuera» B1-B4 y C) La hoja que sale al tocar el botón rojo de la entrada de una parada de DÍAS (la que aún no tiene entrada y nadie del grupo la tiene):
 * (V130g §5) La parada «Solo por fuera» conserva su botón: aquí la tercera fila es «Quiero entrar».
 *   «TU ENTRADA · {sitio} · {categoría} · {tiempo}» con tres filas (las de siempre, `HojaOpciones` + `OpcionTarjeta`):
 *     · Reservar entrada → lo de siempre (la ficha, pestaña «Entradas»).
 *     · Ya la tengo · «Pon el día y la hora» (un reloj, no la flecha de subir) → abre la hoja de la entrada para ponerle día y hora; mientras no los tenga, no se coloca en la ruta ni cuenta como pendiente.
 *     · Solo lo veré por fuera · «Sin entrada: lo ves al pasar, unos 20 min» → el sitio se ve por fuera (su tiempo baja y lo de después se adelanta) y sale de «Por reservar».
 * Si el sitio comparte entrada con otros de la ruta (el Coliseo con el Foro y el Palatino), antes de marcarlo pregunta «¿También por fuera?» (C), con los nombres sacados de los datos del destino.
 * «Solo por fuera» solo sale si el sitio lo admite (dato `solo_por_dentro`) y a quien puede cambiar el viaje. Es la MISMA marca que en RESERVAS.
 */
import { sinDeshacer } from '../../../store/useAddFlowStore'
import { useState } from 'react'
import { entranceTargetFor } from '../../../lib/bookings'
import { useDestinationExcursions } from '../../../lib/destinationExcursions'
import { admitePorFuera, fraseDeLaMismaEntrada, lugaresConLaMismaEntrada } from '../../../lib/entradasPorFuera'
import { marcarSoloPorFuera, volverAVerPorDentro } from '../../../lib/marcarPorFuera'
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

export function HojaTuEntrada({ stop, puedeEditar, onReservar, onCerrar, pasoInicial = 'filas' }: { stop: ParadaDeLaHoja; puedeEditar: boolean; onReservar: () => void; onCerrar: () => void; /** (V130c) Desde los tres puntos se entra directo a «¿También por fuera?». */ pasoInicial?: 'filas' | 'tambien' }) {
  const route = useRouteStore((state) => state.route)
  const info = useDestinationExcursions(route?.destination)
  const datos = useStopEntradas(stop)
  const [paso, setPaso] = useState<'filas' | 'tambien' | 'dia'>(pasoInicial)
  if (!route || !datos) return null
  const objetivo = entranceTargetFor(stop.name, info.entradas)
  const otros = lugaresConLaMismaEntrada(route, stop.name, info.entradas).filter((lugar) => !info.porFuera.soloDentro.includes(lugar))
  // (V130g §5) Si ya se ve «Solo por fuera», la tercera fila es «Quiero entrar»; y «Ya la tengo» también la devuelve por dentro.
  const porFuera = Boolean(route.entradasPorFuera?.includes(stop.name) || route.days.some((day) => day.stops.some((s) => s.id === stop.id && s.antesDeIrPorFuera)))
  const puedePorFuera = !porFuera && puedeEditar && admitePorFuera([stop.name], info.porFuera.soloDentro, stop.isFreeTour)
  const porDentro = () => {
    const grupo = info.entradas.find((entrada) => entrada.places.includes(stop.name))
    volverAVerPorDentro([stop.name, ...(grupo?.places ?? [])], objetivo.name)
  }
  const ponerPorFuera = (tambien: boolean) => {
    onCerrar()
    const marcar = () => marcarSoloPorFuera(tambien ? [stop.name, ...otros] : [stop.name], objetivo.name)
    // (V130n §4) Desde el menú «···» (se entra directo a la pregunta) no hay aviso con [Deshacer].
    if (pasoInicial === 'tambien') sinDeshacer(marcar)
    else marcar()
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
    const lista = otrosDichos.charAt(0).toUpperCase() + otrosDichos.slice(1)
    return (
      // (V130n §5, Design «También por fuera») Los sitios en el título, la frase gris, la foto y los dos botones lado a lado. Sin ✕ ni tirador.
      <HojaOpciones
        hayQueElegir
        titulo={
          <>
            {lista}
            <span className="block" style={{ color: '#9A7228' }}>¿También por fuera?</span>
          </>
        }
        onCerrar={onCerrar}
        datos="tambien-por-fuera"
      >
        <p data-misma-entrada className="-mt-1 text-[14px]" style={{ color: 'rgba(28,34,48,.55)' }}>
          <span className="sr-only">{lista} </span>
          {texto.slice(lista.length).trim().replace(/^./, (c) => c.toUpperCase())}
        </p>
        {foto && (
          <span data-misma-entrada-foto className="relative block h-[170px] w-full shrink-0 overflow-hidden rounded-[20px]" style={{ boxShadow: '0 14px 24px -18px rgba(28,34,48,.6)' }}>
            <ImagenConFundido src={foto} fondo="transparent" loading="lazy" />
          </span>
        )}
        <div className="mt-1 grid grid-cols-2 gap-2.5">
          <button type="button" data-tambien-no onClick={() => ponerPorFuera(false)} className="zona-toque flex h-[52px] items-center justify-center rounded-[15px] text-[14px] font-bold" style={BOTON_CLARO}>
            No, por dentro
          </button>
          <button type="button" data-tambien-si onClick={() => ponerPorFuera(true)} className="zona-toque flex h-[52px] items-center justify-center rounded-[15px] text-[14px] font-bold" style={BOTON_ORO}>
            Sí, también
          </button>
        </div>
      </HojaOpciones>
    )
  }

  return (
    <HojaOpciones etiqueta="Tu entrada" titulo={stop.name} onCerrar={onCerrar} datos="tu-entrada-de-la-parada" foto={stop.photoUrl || null}>
      {/* (V114b, punto 5) Solo los títulos y su icono: nada de categoría, tiempo, precio ni extras. */}
      <OpcionTarjeta icono={ICONOS_OPCION.ficha} titulo="Reservar entrada"  datos="reservar-entrada" onClick={() => { onCerrar(); onReservar() }} />
      <OpcionTarjeta icono={<Icono nombre="reloj" size={20} />} titulo="Ya la tengo"  datos="ya-la-tengo" onClick={() => { if (porFuera && puedeEditar) porDentro(); useRouteStore.getState().ponerYaLaTengo(objetivo.name, true); setPaso('dia') }} />
      {porFuera && puedeEditar && <OpcionTarjeta icono={<Icono nombre="ojo" size={20} />} titulo="Quiero entrar"  datos="quiero-entrar" onClick={() => { onCerrar(); porDentro() }} />}
      {puedePorFuera && <OpcionTarjeta icono={<Icono nombre="ojo" size={20} />} titulo="Solo lo veré por fuera"  datos="solo-por-fuera" onClick={() => (otros.length > 0 ? setPaso('tambien') : ponerPorFuera(false))} />}
    </HojaOpciones>
  )
}
