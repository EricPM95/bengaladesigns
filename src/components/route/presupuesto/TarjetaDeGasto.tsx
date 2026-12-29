import type { ReactNode } from 'react'
import type { BloqueId, LineaPresupuesto } from '../../../lib/presupuesto'
import type { NombreIcono } from '../../../lib/iconos'
import { Icono } from '../../ui/Icono'
import { ESTILO_TARJETA } from '../../ui/marmol'

/**
 * (V120g §1; Design «Presupuesto») CADA GASTO, UNA LÍNEA: su icono, «Categoría · Concepto» y el importe. Sin quién lo pagó ni «cada uno»: eso está en «¿Quién debe a quién?».
 * La categoría «Alojamiento» va aparte de «Transporte» (como en la barra de colores de arriba).
 */
export type CategoriaDeGasto = BloqueId | 'alojamiento' | 'seguro' | 'entradas' | 'comida' | 'compras'

export const CATEGORIA: Record<CategoriaDeGasto, { nombre: string; color: string; fondo: string; tinta: string; icono: NombreIcono }> = {
  transporte: { nombre: 'Transporte', color: 'oklch(0.72 0.12 75)', fondo: 'oklch(0.72 0.12 75 / .16)', tinta: 'oklch(0.5 0.11 70)', icono: 'avion' },
  alojamiento: { nombre: 'Alojamiento', color: 'oklch(0.55 0.08 265)', fondo: 'oklch(0.55 0.08 265 / .13)', tinta: 'oklch(0.45 0.09 265)', icono: 'cama' },
  entradas: { nombre: 'Entradas', color: 'oklch(0.6 0.13 30)', fondo: 'oklch(0.6 0.13 30 / .13)', tinta: 'oklch(0.45 0.13 30)', icono: 'reservas' },
  ruta: { nombre: 'Ruta', color: 'rgb(var(--accent))', fondo: 'rgb(var(--accent) / .12)', tinta: 'rgb(var(--accent-hover))', icono: 'ruta' },
  seguro: { nombre: 'Seguro', color: 'oklch(0.6 0.12 320)', fondo: 'oklch(0.6 0.12 320 / .13)', tinta: 'oklch(0.45 0.12 320)', icono: 'seguro' },
  util: { nombre: 'Útil', color: 'oklch(0.66 0.1 160)', fondo: 'oklch(0.6 0.1 160 / .14)', tinta: 'oklch(0.42 0.1 160)', icono: 'maleta' },
  comida: { nombre: 'Comida', color: 'oklch(0.64 0.11 8)', fondo: 'oklch(0.62 0.11 8 / .14)', tinta: 'oklch(0.45 0.11 8)', icono: 'comida' },
  compras: { nombre: 'Compras', color: 'oklch(0.66 0.09 195)', fondo: 'oklch(0.6 0.09 195 / .15)', tinta: 'oklch(0.42 0.09 195)', icono: 'bolsa' },
  extras: { nombre: 'Extras', color: 'oklch(0.65 0.1 220)', fondo: 'oklch(0.55 0.1 220 / .14)', tinta: 'oklch(0.45 0.1 220)', icono: 'presupuesto' },
}

export const ESTILO_DE_GASTO = { ...ESTILO_TARJETA, borderRadius: 16 }

/** (V130h §2) El icono es el de lo que es (coche, avión, cama, cubiertos…), no solo el de su categoría. */
export function aspectoDelGasto(categoria: CategoriaDeGasto, nombre: string, abrir?: LineaPresupuesto['abrir']['tipo']): { icono: NombreIcono; fondo: string; tinta: string } {
  const de = (icono: NombreIcono, c: CategoriaDeGasto = categoria) => ({ icono, fondo: CATEGORIA[c].fondo, tinta: CATEGORIA[c].tinta })
  // (V130i §4) Lo elegido al apuntarlo manda; el nombre solo afina el dibujo.
  if (categoria === 'comida') return de('comida')
  if (categoria === 'compras') return de(/regalo/i.test(nombre) ? 'regalo' : /camiseta|ropa/i.test(nombre) ? 'camiseta' : 'bolsa')
  if (categoria === 'alojamiento') return de('cama')
  if (categoria === 'transporte') return de(/\btren\b/i.test(nombre) ? 'tren' : /\b(bus|autob[uú]s)\b/i.test(nombre) ? 'bus' : /\b(ferry|barco)\b/i.test(nombre) ? 'barco' : abrir === 'coche' || /\b(coche|taxi|gasolina|parking|aparcamiento|peaje)\b/i.test(nombre) ? 'coche' : 'avion')
  if (/\b(cena|comida|almuerzo|desayuno|merienda|restaurante|tapas|pizza|caf[eé]|bar)\b/i.test(nombre)) return de('comida', 'comida')
  if (/\b(tren)\b/i.test(nombre)) return de('tren', 'transporte')
  if (/\b(bus|autob[uú]s)\b/i.test(nombre)) return de('bus', 'transporte')
  if (/\b(ferry|barco)\b/i.test(nombre)) return de('barco', 'transporte')
  if (abrir === 'coche' || /\b(coche|taxi|gasolina|parking|aparcamiento|peaje)\b/i.test(nombre)) return de('coche', 'transporte')
  if (abrir === 'alojamiento' || /\b(hotel|alojamiento|apartamento|hostal)\b/i.test(nombre)) return de('cama', 'alojamiento')
  if (/\b(vuelo|avi[oó]n|billete)\b/i.test(nombre) || abrir === 'llegada' || abrir === 'vuelta') return de('avion', 'transporte')
  return de(CATEGORIA[categoria].icono)
}

export function IconoDeGasto({ categoria, aspecto }: { categoria: CategoriaDeGasto; aspecto?: { icono: NombreIcono; fondo: string; tinta: string } }) {
  const c = aspecto ?? CATEGORIA[categoria]
  return (
    <span aria-hidden="true" data-icono-gasto={c.icono} className="flex h-8 w-8 flex-none items-center justify-center rounded-[10px]" style={{ background: c.fondo, color: c.tinta }}>
      <Icono nombre={c.icono} size={16} />
    </span>
  )
}

export function TituloDeGasto({ nombre }: { nombre: string }) {
  return (
    <span data-gasto-titulo className="text-[13.5px] font-semibold leading-[1.3]">
      {nombre}
    </span>
  )
}

/** (V130h §2) La línea gris de debajo: «200 € entre 4» y la pastilla «Pagaste tú» (en la cuenta común, la pastilla delante: «Pagó ALI · entre 4»). */
export function DetalleDeGasto({ detalle, pago, pagoPrimero = false }: { detalle?: string; pago?: ReactNode; pagoPrimero?: boolean }) {
  if (!detalle && !pago) return null
  const texto = detalle ? <span data-linea-detalle>{detalle}</span> : null
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11.5px] leading-[1.3] text-text/55">
      {pagoPrimero ? pago : texto}
      {pagoPrimero ? texto : pago}
    </span>
  )
}
