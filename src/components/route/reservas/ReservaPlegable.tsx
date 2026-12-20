import { useState, type ReactNode } from 'react'
import { ImagenConFundido } from '../../ui/ImagenConFundido'
import { Icono } from '../../ui/Icono'
import type { NombreIcono } from '../../../lib/iconos'
import type { Stop } from '../../../lib/types'
import { useFotoDeParada } from '../hoy/v2/useFotoDeParada'
import { TarjetaCrema } from './PiezasDesignReservas'

/**
 * (V106a §2; Design «Estados en RESERVAS» › C, cerrada y abierta) LA RESERVA GUARDADA, PLEGABLE: UNA sola pieza para entradas, Free Tour, excursiones, alojamiento y trenes, ferris, autobuses y «otra».
 * CERRADA (al abrir el bloque, siempre): foto pequeña a la izquierda (sin foto, el icono), el nombre, la línea «🕒 Lun 21 · 11:15» (`linea`), los iconos (QR, lápiz y papelera) arriba a la derecha y la flecha abajo a la derecha. Fondo verde muy suave.
 * ABIERTA: debajo, con una raya, solo lo que no está arriba (`children`): nunca se repiten la fecha ni la hora. Lo que no se puede esconder (el aviso naranja de un documento que no cuadra) va en `siempre` y se ve también cerrada.
 * Sin consultas (0 KB): la foto es la que ya tiene la parada (`useFotoDeLaEntrada`).
 */

/** (10S7) La foto del sitio de la entrada: la misma que tiene su parada en DÍAS y en su ficha (`parada.photoUrl`; si la parada viene sin ella, se pide por su nombre como en el resto de la app). Sin parada en la ruta, por el nombre del sitio (salvo el Free Tour). */
export function useFotoDeLaEntrada(parada: Stop | null | undefined, nombre: string, ciudad: string, freeTour: boolean): string {
  const base = parada ?? (freeTour ? null : ({ id: `entrada-${nombre}`, name: nombre } as Stop))
  return useFotoDeParada(base, ciudad, null)
}

function tono(nombre: string): number {
  let h = 0
  for (const c of nombre) h = (h * 31 + c.charCodeAt(0)) % 360
  return h
}

export function ReservaPlegable({
  datos,
  nombreDatos,
  foto,
  icono,
  nombre,
  linea,
  franja,
  iconos,
  siempre,
  pie,
  children,
  abiertaAlInicio = false,
  atributos,
  sinMiniatura = false,
}: {
  atributos?: Record<string, string>
  datos: string
  /** El atributo `data-*` que ya llevaba el nombre de ese tipo de tarjeta (`data-entrada-nombre`, …). */
  nombreDatos?: Record<string, string>
  /** La foto pequeña; null = el icono sobre un degradado. */
  foto: string | null
  icono: NombreIcono
  nombre: string
  /** «Lun 21 · 11:15» (con el reloj delante). */
  linea: string | null
  /** (V109b) Sustituye a la línea con el reloj: la franja amarilla de fechas y la pastilla de noches del alojamiento («21 → 23 dic» · «2 noches»). */
  franja?: ReactNode
  /** Los tres iconos: QR, lápiz y papelera. Con función, recibe `abrir` (abre la tarjeta): el QR gris «+» de una tarjeta cerrada la abre, porque su botón «Sube…» está dentro. */
  iconos: ReactNode | ((abrir: () => void) => ReactNode)
  siempre?: ReactNode
  /** (V108e) Lo último de la tarjeta, cerrada o abierta: la línea «Coincide con tu visita a…». */
  pie?: ReactNode
  children?: ReactNode
  abiertaAlInicio?: boolean
  /** (V110b, Design «Varios alojamientos» B) Sin el cuadro de la izquierda (ni foto ni icono): el alojamiento. */
  sinMiniatura?: boolean
}) {
  const [abierta, setAbierta] = useState(abiertaAlInicio)
  const h = tono(nombre)
  return (
    <TarjetaCrema datos={datos} atributos={atributos}>
      <div data-reserva-plegable={abierta ? 'abierta' : 'cerrada'} className="flex gap-3">
        {!sinMiniatura && (
          <span
            data-miniatura-reserva={foto ? 'foto' : 'icono'}
            className="relative flex w-[62px] flex-none items-center justify-center self-stretch overflow-hidden text-white"
            style={{ minHeight: 76, borderRadius: 14, background: `linear-gradient(150deg,oklch(0.72 0.07 ${h}),oklch(0.46 0.06 ${(h + 25) % 360}))` }}
          >
            {foto ? <ImagenConFundido src={foto} fondo="transparent" loading="lazy" /> : <Icono nombre={icono} size={22} />}
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-start gap-1">
            <span {...nombreDatos} className="min-w-0 flex-1 [overflow-wrap:anywhere]" style={{ font: sinMiniatura ? "400 27px/1.08 'Instrument Serif',serif" : "400 22px/1.08 'Instrument Serif',serif" }}>
              {nombre}
            </span>
            <span className="-mr-2.5 -mt-1.5 flex flex-none items-center">{typeof iconos === 'function' ? iconos(() => setAbierta(true)) : iconos}</span>
          </div>
          <div className="mt-auto flex items-center justify-between gap-2">
            {franja ? <span data-reserva-linea className="flex min-w-0 flex-wrap items-center gap-1.5">{franja}</span> : null}
            {!franja && linea && (
              <span data-reserva-linea className="flex min-w-0 items-center gap-1.5" style={{ font: "600 11.5px 'Geist Mono',monospace", letterSpacing: '.04em', color: '#6F4E37' }}>
                <Icono nombre="reloj" size={13} style={{ color: '#B58A2E' }} />
                <span className="truncate">{linea}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setAbierta((a) => !a)}
              aria-expanded={abierta}
              aria-label={abierta ? 'Cerrar la reserva' : 'Abrir la reserva'}
              data-reserva-flecha={datos}
              className="zona-toque ml-auto flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full border-none bg-[#F3EDE2]"
            >
              <Icono nombre="abajo" size={13} style={{ color: '#1C2230', transform: abierta ? 'rotate(180deg)' : 'none', transition: 'transform .25s' }} />
            </button>
          </div>
        </div>
      </div>
      {siempre}
      {abierta && (
        <div data-reserva-abierta={datos} className="flex flex-col gap-3 pt-3" style={{ borderTop: '1px dashed rgba(28,34,48,.2)' }}>
          {children}
        </div>
      )}
      {pie}
    </TarjetaCrema>
  )
}
