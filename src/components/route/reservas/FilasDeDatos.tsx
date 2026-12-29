import { copiarLocalizador } from '../../../lib/localizador'
import { ICONOS as ICONOS_APP } from '../../../lib/iconos'
import type { ReactNode } from 'react'
import { precioEnVista } from '../../../lib/moneda'
import { ChapitaDelGrupo } from './BilletesEnGrupo'

/**
 * (V113p; Design «El billete, con su tarjeta de embarque» E y F) LO QUE SE VE AL ABRIR «Datos del…» en TODAS las reservas (vuelo, tren, autobús, ferry, otra, entrada, excursión, alojamiento, coche), en RESERVAS y en DÍAS.
 * Siempre en este orden y, en las listas, SOLO con lo que haya:
 *   1. `CajasGrandes`: hasta tres datos en grande. (V116b, Eric) En los billetes de vuelo, tren, autobús y ferry salen SIEMPRE los tres (`cajasDelBilleteGrandes`), también sin pase y sin documento; el que falta lleva «—».
 *   2. `ListaFinaDeDatos`: la lista fina con su icono. Lo básico, luego los «Más datos» que haya, y el PRECIO el último. Los consejos nuestros del sitio («Acceso · Hora exacta») son una fila más.
 *   3. El botón «+ Añade tu …» con el QR a la derecha (`BotonAnadirDocumento estilo="fila"`), mientras falte el documento.
 * Una pieza nueva de reservas usa estas; nunca otra caja ni otra lista.
 */

export interface FilaFina {
  clave: string
  rotulo: string
  valor: string
  /** El trazo del icono. */
  d?: string
  /** El precio: el icono es el «€». */
  eur?: boolean
  /** Una línea gris debajo del valor. */
  sub?: string | null
  /** Pulsarla hace algo (llamar al teléfono). */
  onClick?: () => void
}

/** Los trazos de iconos que solo usan las listas (los demás son `D_CAJAS`). */
export const D_FILAS = {
  compania: 'M4 8h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18',
  vuelo: ICONOS_APP.avion,
  tren: 'M7 3h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM4 11h16M8 21l2-3M16 21l-2-3M8.5 14.5h.01M15.5 14.5h.01',
  terminal: 'M4 21V9l8-5 8 5v12M9 21v-7h6v7',
  estacion: 'M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10zM12 8.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  asiento: 'M7 4h6a2 2 0 0 1 2 2v7H7zM15 13h3a2 2 0 0 1 2 2v3H9M9 18v3M18 18v3',
  duracion: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  localizador: 'M3 7h18v10H3zM9 7v10M13 10h4M13 14h3',
  personas: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14a6 6 0 0 1 3.5 5.5',
  acceso: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  zona: 'M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10zM12 8.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  entrada: 'M15 3h4a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h10',
  salida: 'M9 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4M14 8l4 4-4 4M18 12H8',
  telefono: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2',
  llave: 'M10.5 12.5L19 4M16 7l2.5 2.5M13.5 9.5L15.5 11.5M8 11.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  reloj: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
}

function IconoFino({ fila }: { fila: FilaFina }) {
  return (
    <span aria-hidden="true" className="flex h-5 w-5 flex-none items-center justify-center" style={{ color: '#B58A2E', font: "700 15px 'Geist'" }}>
      {fila.eur ? (
        '€'
      ) : (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d={fila.d ?? D_FILAS.localizador} />
        </svg>
      )}
    </span>
  )
}

/** (V129x §5) Junto a todo localizador o nº de reserva, el iconito de copiar. */
const queSeCopia = (rotulo: string) => (/localizador/i.test(rotulo) ? ('Localizador' as const) : ('Nº de reserva' as const))
function IconoCopiar() {
  return (
    <svg data-copiar className="flex-none" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8E6820" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 9h11v11H9zM5 15H4V4h11v1" />
    </svg>
  )
}

/** La lista fina: icono, nombre del dato a la izquierda y el valor, en negrita, a la derecha. Sin filas, no pinta nada. */
export function ListaFinaDeDatos({ filas, datos }: { filas: (FilaFina | null | false | undefined)[]; datos?: string }) {
  const lista = filas.filter((f): f is FilaFina => Boolean(f) && Boolean((f as FilaFina).valor?.trim()))
  if (lista.length === 0) return null
  return (
    <div className="flex flex-col" data-lista-fina={datos} data-billete-filas>
      {lista.map((f, i) => {
        const copiable = f.clave === 'localizador'
        const alTocar = f.onClick ?? (copiable ? () => copiarLocalizador(f.valor, queSeCopia(f.rotulo)) : undefined)
        const cuerpo = (
          <>
            <IconoFino fila={f} />
            <span className="flex-none" style={{ font: "500 14.5px 'Geist'", color: '#6F6A60' }}>
              {f.rotulo}
            </span>
            <span className="min-w-0 flex-1 text-right [overflow-wrap:anywhere]" style={{ font: "700 14.5px/1.25 'Geist'", color: '#1C2230' }}>
              {f.valor}
              {f.sub && <span className="block" style={{ font: "400 12px/1.25 'Geist'", color: 'rgba(28,34,48,.6)' }}>{f.sub}</span>}
            </span>
            {copiable && <IconoCopiar />}
          </>
        )
        const estilo = { borderTop: i === 0 ? undefined : '1px dotted rgba(181,138,46,.35)' }
        const clase = 'flex w-full items-center gap-2.5 py-2.5 text-left'
        return alTocar ? (
          <button key={f.clave} type="button" onClick={alTocar} data-fila-fina={f.clave} data-billete-fila={f.clave} className={`${clase} border-none bg-transparent`} style={estilo}>
            {cuerpo}
          </button>
        ) : (
          <div key={f.clave} data-fila-fina={f.clave} data-billete-fila={f.clave} className={clase} style={estilo}>
            {cuerpo}
          </div>
        )
      })}
    </div>
  )
}

export interface CajaGrande {
  clave: string
  rotulo: string
  valor: string
}

/** (V116b) Los TRES datos grandes de todo billete, siempre en este orden: avión TERMINAL · VUELO · ASIENTO; tren COCHE · TREN · ASIENTO; autobús COCHE · AUTOBÚS · ASIENTO; ferry PUERTO · BARCO · ASIENTO. El que no se sabe, con «—». */
export function cajasDelBilleteGrandes(modo: string, d: { terminal?: string | null; numero?: string | null; coche?: string | null; puerto?: string | null; asiento?: string | null }): CajaGrande[] {
  const o = (t: string | null | undefined, sin?: RegExp) => (t ?? '').trim().replace(sin ?? /^$/, '') || '—'
  const primera: CajaGrande =
    modo === 'avion' ? { clave: 'terminal', rotulo: 'TERMINAL', valor: o(d.terminal) } : modo === 'ferry' ? { clave: 'puerto', rotulo: 'PUERTO', valor: o(d.puerto) } : { clave: 'coche', rotulo: 'COCHE', valor: o(d.coche, /^coche\s*/i) }
  const rotulo = modo === 'avion' ? 'VUELO' : modo === 'tren' ? 'TREN' : modo === 'bus' ? 'AUTOBÚS' : 'BARCO'
  return [primera, { clave: 'numero', rotulo, valor: o(d.numero).toUpperCase() }, { clave: 'asiento', rotulo: 'ASIENTO', valor: o(d.asiento, /^asiento\s*/i) }]
}

/** (V116b) Lo que dice «Más datos» cerrado: los nombres de lo que de verdad hay dentro («Localizador, equipaje…»). */
export function resumenDeFilas(filas: (FilaFina | null | false | undefined)[]): string {
  const nombres = filas.filter((f): f is FilaFina => Boolean(f) && Boolean((f as FilaFina).valor?.trim())).map((f, i) => (i === 0 ? f.rotulo : f.rotulo.charAt(0).toLowerCase() + f.rotulo.slice(1)))
  return nombres.slice(0, 2).join(', ') + (nombres.length > 2 ? '…' : '')
}

/** Hasta tres datos en grande, centrados y separados por una raya fina (Design «El billete abierto»). */
export function CajasGrandes({ cajas, datos }: { cajas: (CajaGrande | null | false | undefined)[]; datos?: string }) {
  const lista = cajas.filter((c): c is CajaGrande => Boolean(c) && Boolean((c as CajaGrande).valor?.trim())).slice(0, 3)
  if (lista.length === 0) return null
  return (
    <div className="grid gap-2 py-1" style={{ gridTemplateColumns: `repeat(${lista.length}, minmax(0, 1fr))` }} data-cajas-grandes={datos}>
      {lista.map((c) => (
        <span key={c.clave} data-caja-grande={c.clave} onClick={c.clave === 'localizador' && c.valor !== '—' ? () => copiarLocalizador(c.valor, queSeCopia(c.rotulo)) : undefined} className="flex min-w-0 flex-col items-center gap-1 px-1.5 py-1.5 text-center" style={{ borderLeft: c === lista[0] ? undefined : '1px solid rgba(181,138,46,.35)' }}>
          <span className="max-w-full [overflow-wrap:anywhere]" style={{ font: "400 28px/1.05 'Instrument Serif',serif", color: '#1C2230' }}>
            {c.valor}
          </span>
          <span className="flex items-center gap-1" style={{ font: "600 9px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#8E6820' }}>{c.rotulo}{c.clave === 'localizador' && c.valor !== '—' && <IconoCopiar />}</span>
        </span>
      ))}
    </div>
  )
}

/** (V113p) El nombre del documento de cada tipo de reserva, el MISMO en el botón «+ Añade …» y en la fila cerrada «✓ …». */
export type TipoDeDocumento = 'vuelo' | 'tren' | 'bus' | 'ferry' | 'alojamiento' | 'coche' | 'entrada' | 'excursion' | 'otra'
export function nombreDelDocumento(tipo: TipoDeDocumento): string {
  if (tipo === 'vuelo') return 'tarjeta de embarque'
  if (tipo === 'tren' || tipo === 'bus' || tipo === 'ferry') return 'billete'
  if (tipo === 'alojamiento' || tipo === 'coche' || tipo === 'otra') return 'reserva'
  return 'entrada'
}
/** «Añade tu tarjeta de embarque» / «Añade tu billete» / «Añade tu reserva» / «Añade tu entrada». */
export const textoAnadir = (tipo: TipoDeDocumento) => (tipo === 'entrada' || tipo === 'excursion' ? 'Sube tus entradas' : `Sube tu ${nombreDelDocumento(tipo)}`)
/** «Tarjeta de embarque» (vuelo; como Design) o «Tu billete» / «Tu reserva» / «Tu entrada»: lo que dice la fila cerrada con el documento subido. */
export const rotuloDeFilaCerrada = (tipo: TipoDeDocumento) => (tipo === 'vuelo' || tipo === 'tren' || tipo === 'bus' || tipo === 'ferry' ? 'Tu billete' : `Tu ${nombreDelDocumento(tipo)}`)

/** La fila cerrada con el documento subido: «✓ Tarjeta de embarque · Asiento 14C» (sin el detalle si no hay). */
export function TextoDeFilaConDocumento({ tipo, detalle, chapita, rotulo, caras, sinCheck = false }: { /** (V120e) Sin el ✓: aún falta algo («Entradas · 3 de 4»). */ sinCheck?: boolean; /** (V120d) Las caras de quien va, detrás del rótulo. */ caras?: ReactNode; tipo: TipoDeDocumento; detalle?: string | null; /** (V113t) «3 de 4»: solo con más de una persona en ese tramo. */ chapita?: string | null; /** (V113v) «Reserva de Luis» en vez de «Tu reserva». */ rotulo?: string }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2" data-fila-con-documento={tipo}>
      {!sinCheck && (
        <span aria-hidden="true" data-fila-check className="flex h-[19px] w-[19px] flex-none items-center justify-center rounded-full" style={{ background: 'linear-gradient(145deg,#E9C77A,#B58A2E)' }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#4A3510" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      )}
      <span className="min-w-0" style={{ font: "600 14.5px 'Geist'", color: '#1C2230' }}>
        {rotulo ?? rotuloDeFilaCerrada(tipo)}
        {detalle ? <span style={{ font: "600 13px 'Geist'", color: '#8E6820' }}> · {detalle}</span> : null}
      </span>
      {chapita ? <ChapitaDelGrupo texto={chapita} /> : null}
      {caras}
    </span>
  )
}

/** La fila del precio, siempre la última de la lista. */
export function filaDePrecio(precio: Parameters<typeof precioEnVista>[0] | null | undefined, rotulo = 'Precio'): FilaFina | null {
  if (precio == null || precio === ('' as never)) return null
  return { clave: 'precio', rotulo, valor: precioEnVista(precio), eur: true }
}
