import type { ReactNode } from 'react'
import { BanderaDestino } from '../ui/BanderaDestino'
import { Icono } from '../ui/Icono'
import { ESTILO_FLECHA_NOCHE, ESTILO_TARJETA } from '../ui/marmol'
import { textoDeDias, textoDeNoches } from '../../lib/duracionViaje'

/**
 * (V111e §4, Design W «Ruta · tu destino») LA TARJETA DEL DESTINO de la pestaña RUTA, más visible: la bandera dentro de una medalla redonda con aro dorado, el país pequeño arriba, el destino en grande,
 * una caja con tres cifras (días · noches · fechas) y, abajo, los botones de siempre (los pone quien la usa en `pie`). TODA la tarjeta se toca y abre lo mismo que la flecha de la derecha
 * (los botones de dentro hacen lo suyo y no abren nada). Sin pastilla de «Empieza mañana» ni parecidas. Los textos y los botones son los nuestros; no se añade ninguno.
 */
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic']

/** «ITALIA» a partir de «IT»; sin código (o uno raro), nada. */
export function nombreDelPais(codigo: string | null | undefined): string | null {
  if (!codigo || !/^[a-z]{2}$/i.test(codigo)) return null
  try {
    return new Intl.DisplayNames(['es'], { type: 'region' }).of(codigo.toUpperCase()) ?? null
  } catch {
    return null
  }
}

/** La celda de las fechas: del 21 al 24 de diciembre → «21–24» y «DICIEMBRE»; entre dos meses, «28 nov – 2 dic» y «FECHAS». Sin fechas, nada. */
export function celdaDeFechas(inicio: string | null, fin: string | null): { valor: string; etiqueta: string } | null {
  if (!inicio || !/^\d{4}-\d{2}-\d{2}$/.test(inicio)) return null
  const fin_ = fin && /^\d{4}-\d{2}-\d{2}$/.test(fin) ? fin : inicio
  const di = Number(inicio.slice(8, 10))
  const df = Number(fin_.slice(8, 10))
  const mi = Number(inicio.slice(5, 7)) - 1
  const mf = Number(fin_.slice(5, 7)) - 1
  if (inicio === fin_) return { valor: String(di), etiqueta: MESES[mi].toUpperCase() }
  if (mi === mf && inicio.slice(0, 4) === fin_.slice(0, 4)) return { valor: `${di}–${df}`, etiqueta: MESES[mi].toUpperCase() }
  return { valor: `${di} ${MESES_CORTOS[mi]} – ${df} ${MESES_CORTOS[mf]}`, etiqueta: 'FECHAS' }
}

export interface ResumenDeTramo {
  dias: number
  noches: number
  inicio: string | null
  fin: string | null
}

export function TarjetaDeDestino({ ciudad, countryCode, resumen, viajeDe, onAbrir, pie, despues }: { ciudad: string; countryCode: string | null | undefined; resumen: ResumenDeTramo; viajeDe?: string | null; onAbrir: () => void; pie: ReactNode; /** (V115b §5) Con el viaje acabado: los recuerdos y el mapa, en vez de los botones. */ despues?: ReactNode }): ReactNode {
  const pais = nombreDelPais(countryCode)
  const fechas = celdaDeFechas(resumen.inicio, resumen.fin)
  const celdas: { clave: string; valor: string; etiqueta: string }[] = [
    { clave: 'dias', valor: String(resumen.dias), etiqueta: textoDeDias(resumen.dias).replace(/^\d+ /, '').toUpperCase() },
    { clave: 'noches', valor: String(resumen.noches), etiqueta: textoDeNoches(resumen.noches).replace(/^\d+ /, '').toUpperCase() },
    ...(fechas ? [{ clave: 'fechas', valor: fechas.valor, etiqueta: fechas.etiqueta }] : []),
  ]
  const largo = ciudad.length > 11
  return (
    <div
      data-tarjeta-destino={ciudad}
      onClick={(evento) => {
        // Toda la tarjeta se toca; un botón de dentro (el pase, compartir, la bombilla…) hace lo suyo.
        const tocado = evento.target as HTMLElement
        if (tocado.closest('button, a, input, [role=button], [data-despues-del-viaje]') || !evento.currentTarget.contains(tocado)) return
        onAbrir()
      }}
      className="relative flex w-full cursor-pointer flex-col overflow-hidden rounded-[28px] p-3.5"
      style={{ ...ESTILO_TARJETA, background: 'linear-gradient(135deg, var(--tarjeta-fondo) 45%, var(--marmol-crema))' }}
    >
      <div className="flex w-full min-w-0 items-center gap-3.5 pl-1 pt-1">
        <BanderaDestino countryCode={countryCode} medalla />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          {pais && (
            <span data-pais-del-destino className="truncate text-[#9A7228]" style={{ font: "600 11px 'Geist Mono',monospace", letterSpacing: '.2em' }}>
              {pais.toUpperCase()}
            </span>
          )}
          <span data-destino-grande className={`font-display leading-[1.02] text-text [overflow-wrap:anywhere] ${largo ? 'text-[30px]' : 'text-[40px]'}`}>
            {ciudad}
          </span>
          {viajeDe && (
            <span data-viaje-de className="truncate text-[12px] font-medium text-text/55">
              Viaje de {viajeDe}
            </span>
          )}
        </span>
        <button type="button" onClick={onAbrir} data-abrir-destino aria-label={`Abrir ${ciudad}`} style={ESTILO_FLECHA_NOCHE} className="zona-toque flex h-11 w-11 shrink-0 items-center justify-center self-start rounded-full">
          <Icono nombre="adelante" size={18} />
        </button>
      </div>

      {/* Las tres cifras: días, noches y fechas (nuestras cuentas: las mismas de la página del destino). */}
      <div data-cifras-del-destino className="mt-3.5 grid rounded-2xl py-2.5" style={{ gridTemplateColumns: `repeat(${celdas.length}, minmax(0, 1fr))`, background: 'rgba(255,255,255,.7)', boxShadow: 'inset 0 0 0 1px var(--tarjeta-borde)' }}>
        {celdas.map((c, i) => (
          <span key={c.clave} data-cifra-del-destino={c.clave} className={`flex min-w-0 flex-col items-center gap-[3px] px-1 ${i > 0 ? 'border-l border-[#B58A2E]/25' : ''}`}>
            <span className={`whitespace-nowrap font-display leading-none text-text ${c.clave === 'fechas' && c.valor.length > 7 ? 'text-[18px] pt-1.5' : 'text-[28px]'}`}>{c.valor}</span>
            <span className="whitespace-nowrap font-mono text-[9.5px] font-semibold uppercase tracking-[.1em] text-[#9A7228]">{c.etiqueta}</span>
          </span>
        ))}
      </div>

      {despues ? (
        <div data-despues-del-viaje className="mt-3.5 flex flex-col gap-3.5 px-1">{despues}</div>
      ) : (
        <div className="mt-3.5 flex flex-wrap items-center gap-x-1.5 gap-y-2">{pie}</div>
      )}
    </div>
  )
}
