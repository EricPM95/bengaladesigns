import type { CSSProperties, ReactNode } from 'react'
import type { NombreIcono } from '../../../lib/iconos'
import { Icono } from '../../ui/Icono'
import { ESTILO_ICONO_MARMOL } from '../../ui/marmol'

/** Los colores de RESERVAS (el diseño v4): verde de lo hecho, rosa de lo que falta y la tinta de siempre. */
export const GR = 'oklch(0.55 0.11 150)'
export const RS = 'rgb(var(--accent))'
export const INK = '#1C2230'
export const VERDE_SUAVE = 'oklch(0.96 0.035 150)'
export const VERDE_LINEA = 'oklch(0.55 0.11 150 / .3)'

/**
 * Los iconos de RESERVAS: los de la familia única (`src/lib/iconos.ts`, Tanda 6z3), con los nombres cortos que ya usa esta pantalla. NO hay trazos propios aquí:
 * ferry = barco, hotel = cama (alojamiento), ticket = reservas, flag = Free Tour, excursion = mochila, shield = seguro, sim = eSIM, card = tarjeta.
 */
export const ICONOS = {
  avion: 'avion',
  tren: 'tren',
  bus: 'bus',
  ferry: 'barco',
  coche: 'coche',
  hotel: 'cama',
  ticket: 'reservas',
  flag: 'free',
  excursion: 'excursion',
  shield: 'seguro',
  sim: 'esim',
  card: 'tarjeta',
  reloj: 'reloj',
  lupa: 'lupa',
} as const satisfies Record<string, NombreIcono>

export const iconoDeMedio = (mode: 'avion' | 'tren' | 'bus' | 'ferry' | 'coche'): NombreIcono => ICONOS[mode]

/** (V111a) La sombra de la tarjeta de Design: la de `--tarjeta-sombra` (index.css). */
export const SOMBRA_BLOQUE = 'var(--tarjeta-sombra)'

/** Un bloque de RESERVAS: la tarjeta blanca de esquinas redondas del diseño v4. */
export function BloqueShell({ bloque, children, className = '' }: { bloque: string; children: ReactNode; className?: string }) {
  return (
    <div data-blk={bloque} className={`rounded-[26px] bg-[#FFFDF8] ${className}`} style={{ border: '1px solid var(--tarjeta-borde)', boxShadow: SOMBRA_BLOQUE }}>
      {children}
    </div>
  )
}

/** El círculo con el icono de la cabecera de un bloque (V111a, «Mármol y oro»: círculo crema claro con el icono fino en dorado apagado, Design A, F, M; ya no champán ni verde. Que el bloque esté hecho lo dice su estado en verde). */
export function IconoBloque({ nombre, hecho = false }: { nombre: NombreIcono; hecho?: boolean }) {
  return (
    <span data-icono-bloque={hecho ? 'hecho' : 'falta'} className="flex h-12 w-12 flex-none items-center justify-center rounded-full" style={ESTILO_ICONO_MARMOL}>
      <Icono nombre={nombre} size={22} />
    </span>
  )
}

/**
 * El estado de un bloque de RESERVAS (Tanda 6z6b): UN solo estilo para «Falta», «Falta la ida», «0 de 6 reservadas» o «✓ Hotel Artemide». Va DEBAJO del nombre del bloque, en monoespaciado pequeño:
 * frambuesa si falta algo, verde si está hecho. Ningún bloque lo pone en una píldora ni a la derecha.
 */
export function EstadoBloque({ texto, hecho, naranja = false }: { texto: string; hecho: boolean; naranja?: boolean }) {
  return (
    <span className="truncate" data-estado={hecho ? 'hecho' : 'falta'} style={{ font: "600 12.5px 'Geist Mono',monospace", color: hecho ? GR : naranja ? '#B4570F' : 'rgb(var(--frambuesa-hover))' }}>
      {texto}
    </span>
  )
}

/** La flechita redonda de un bloque que se abre y se cierra. */
export function FlechaBloque({ abierto }: { abierto: boolean }) {
  return (
    <span data-flecha-bloque={abierto ? 'abierta' : 'cerrada'} className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#F5EFE4]" aria-hidden="true">
      <Icono nombre="abajo" size={16} style={{ color: INK, transform: abierto ? 'rotate(180deg)' : 'none', transition: 'transform .35s cubic-bezier(.2,.8,.2,1)' }} />

    </span>
  )
}

export const tituloBloqueStyle: CSSProperties = { font: "400 27px/1 'Instrument Serif',serif" }

/**
 * (10S9 §1) LA cabecera de los bloques de RESERVAS (Llegada y vuelta, Alojamiento, Entradas y Free Tour): icono grande, título grande, el estado DEBAJO del título
 * («Falta», «Listo», «0 de 9 reservadas») y la flecha a la derecha. Un solo componente para los tres; sustituye a las pastillas de la 10S4/10S8.
 * `onClick` la hace tocable (abre o cierra el bloque); `atributos` deja a cada bloque sus `data-…` de siempre para las pruebas.
 */
export function CabeceraBloque({
  icono,
  titulo,
  estado,
  hecho,
  abierto,
  onClick,
  datos,
  atributos,
  className = '',
  naranja = false,
}: {
  icono: NombreIcono
  titulo: string
  estado: string
  hecho: boolean
  abierto: boolean
  onClick?: () => void
  datos?: string
  atributos?: Record<string, string>
  className?: string
  /** (V109d, Design «Varios alojamientos» B) El estado que falta, en naranja suave en vez de frambuesa (solo el alojamiento). */
  naranja?: boolean
}) {
  return (
    <div onClick={onClick} data-cabecera-clara={datos} data-cabecera-bloque {...atributos} className={`flex items-center gap-3.5 ${onClick ? 'cursor-pointer' : ''} ${className}`}>
      <IconoBloque nombre={icono} hecho={hecho} />
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span data-titulo-bloque style={tituloBloqueStyle}>
          {titulo}
        </span>
        <EstadoBloque texto={estado} hecho={hecho} naranja={naranja} />
      </span>
      <FlechaBloque abierto={abierto} />
    </div>
  )
}

/** «Cambiar» en cursiva subrayada, el botón de texto de las líneas hechas. */
export function CambiarBoton({ onClick, texto = 'Cambiar' }: { onClick: () => void; texto?: string }) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation()
        onClick()
      }}
      className="flex-none border-none bg-transparent px-1.5 py-2 text-ink underline underline-offset-[3px]"
      style={{ font: "italic 400 15px 'Instrument Serif',serif", color: INK }}
    >
      {texto}
    </button>
  )
}

/** El texto de borrar: en rojo, sin caja. */
export function EliminarTexto({ onClick, texto, alinear = 'centro' }: { onClick: () => void; texto: string; /** (10S4) «derecha»: al final del bloque pero pegado a la derecha, debajo de «Cambiar». */ alinear?: 'centro' | 'derecha' }) {
  return (
    <button type="button" onClick={onClick} data-eliminar={alinear} className={`${alinear === 'derecha' ? 'self-end' : 'self-center'} border-none bg-transparent px-2 py-1 text-[13.5px] font-medium`} style={{ color: 'oklch(0.52 0.19 25)' }}>
      {texto}
    </button>
  )
}

/** Una reservada, en una línea verde: «✓ Coliseo, Foro y Palatino · 11 oct · 10:00 · Cambiar». */
export function LineaReservada({ nombre, meta, onChange, nota, accion }: { nombre: string; meta: string; onChange?: () => void; nota?: string; /** (10N8) Un botón bajo la nota (p. ej. «Volver a ponerla en la ruta»). */ accion?: ReactNode }) {
  return (
    <div className="flex min-h-[46px] items-center gap-[9px] rounded-[14px] py-1.5 pl-3 pr-1.5" style={{ background: VERDE_SUAVE, border: `1px solid ${VERDE_LINEA}` }}>
      <span className="h-5 w-5 flex-none rounded-full text-center text-[10px] font-bold leading-5 text-white" style={{ background: GR }}>
        ✓
      </span>
      <span className="min-w-0 flex-1 text-[13px] font-medium leading-[1.35]" style={{ textWrap: 'pretty' as never }}>
        {nombre} ·{' '}
        <span style={{ font: "500 12px 'Geist Mono',monospace", color: 'oklch(0.38 0.08 150)' }}>{meta}</span>
        {nota && (
          <span className="mt-0.5 block text-[12px] font-normal text-text/60" data-nota-reserva>
            {nota}
          </span>
        )}
        {accion && <span className="block">{accion}</span>}
      </span>
      {onChange && <CambiarBoton onClick={onChange} />}
    </div>
  )
}
