import type { BloqueId } from '../../../lib/presupuesto'
import type { NombreIcono } from '../../../lib/iconos'
import { Icono } from '../../ui/Icono'
import { ESTILO_TARJETA } from '../../ui/marmol'

/**
 * (V120g §1; Design «Presupuesto») CADA GASTO, UNA LÍNEA: su icono, «Categoría · Concepto» y el importe. Sin quién lo pagó ni «cada uno»: eso está en «¿Quién debe a quién?».
 * La categoría «Alojamiento» va aparte de «Transporte» (como en la barra de colores de arriba).
 */
export type CategoriaDeGasto = BloqueId | 'alojamiento' | 'seguro' | 'entradas'

export const CATEGORIA: Record<CategoriaDeGasto, { nombre: string; color: string; fondo: string; tinta: string; icono: NombreIcono }> = {
  transporte: { nombre: 'Transporte', color: 'oklch(0.72 0.12 75)', fondo: 'oklch(0.72 0.12 75 / .16)', tinta: 'oklch(0.5 0.11 70)', icono: 'avion' },
  alojamiento: { nombre: 'Alojamiento', color: 'oklch(0.55 0.08 265)', fondo: 'oklch(0.55 0.08 265 / .13)', tinta: 'oklch(0.45 0.09 265)', icono: 'cama' },
  entradas: { nombre: 'Entradas', color: 'oklch(0.6 0.13 30)', fondo: 'oklch(0.6 0.13 30 / .13)', tinta: 'oklch(0.45 0.13 30)', icono: 'reservas' },
  ruta: { nombre: 'Ruta', color: 'rgb(var(--accent))', fondo: 'rgb(var(--accent) / .12)', tinta: 'rgb(var(--accent-hover))', icono: 'ruta' },
  seguro: { nombre: 'Seguro', color: 'oklch(0.6 0.12 320)', fondo: 'oklch(0.6 0.12 320 / .13)', tinta: 'oklch(0.45 0.12 320)', icono: 'seguro' },
  util: { nombre: 'Útil', color: 'oklch(0.66 0.1 160)', fondo: 'oklch(0.6 0.1 160 / .14)', tinta: 'oklch(0.42 0.1 160)', icono: 'maleta' },
  extras: { nombre: 'Extras', color: 'oklch(0.65 0.1 220)', fondo: 'oklch(0.55 0.1 220 / .14)', tinta: 'oklch(0.45 0.1 220)', icono: 'presupuesto' },
}

export const ESTILO_DE_GASTO = { ...ESTILO_TARJETA, borderRadius: 16 }

export function IconoDeGasto({ categoria }: { categoria: CategoriaDeGasto }) {
  const c = CATEGORIA[categoria]
  return (
    <span aria-hidden="true" className="flex h-8 w-8 flex-none items-center justify-center rounded-[10px]" style={{ background: c.fondo, color: c.tinta }}>
      <Icono nombre={c.icono} size={16} />
    </span>
  )
}

export function TituloDeGasto({ categoria, nombre }: { categoria: CategoriaDeGasto; nombre: string }) {
  return (
    <span data-gasto-titulo className="text-[13.5px] leading-[1.3]">
      <span className="font-semibold">{`${CATEGORIA[categoria].nombre} · `}</span>
      <span className="text-text/75">{nombre}</span>
    </span>
  )
}
