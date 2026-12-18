import type { ReactNode } from 'react'
import { CandadoRedondo } from '../../pase/Candado'
import { IconoDeDocumento, LapizDeReserva } from './BotonesDeReserva'

/**
 * LO TUYO ARRIBA DEL TODO EN LA PESTAÑA «ENTRADAS» (Tanda 10N4, `Piezas/Ficha Cabecera` 03 y 04). Dos recuadros, tal cual Design:
 *   - `EntradaDelGrupo` (03): otro del grupo ya la tiene y tú no. Azul oscuro con dorado: «Eric la tiene para el jueves 12 · 11:45», [Reservar la mía a la misma hora] y «¿Ya la tienes? Ya la tengo».
 *   - `TuEntrada` (04): ya tienes la tuya. VERDE con ✓: «Tu entrada», la hora en grande, «Museos Capitolinos · jueves 12», (V108c: ya no es así: ahora es la tarjeta con forma de entrada de la pantalla C de «Tu entrada en la ficha»).
 * Los colores y las medidas son los de Design; solo cambian los datos.
 */

const ORO = '#E9C77A'
const CREMA = '#FBF3E2'

export function EntradaDelGrupo({ quien, cuando, plural = false, texto, onReservar, onYaLaTengo }: { quien: string; cuando: string; plural?: boolean; /** Dos horas distintas: «Eric la tiene a las 9:15 · Ana a las 11:00» (sin el «para el …» dorado). */ texto?: string; onReservar: () => void; onYaLaTengo: () => void }) {
  return (
    <div data-ficha-seccion="entrada-del-grupo" data-quien-va className="flex flex-col gap-3 rounded-[20px] px-4 py-3.5" style={{ background: '#1C2230', color: CREMA }}>
      <div className="flex items-center justify-center gap-[9px]">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={ORO} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
          <path d="M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />
        </svg>
        <span className="font-display text-[21px] leading-[1.1]">
          {texto ? (
            <span data-cuando>{texto}</span>
          ) : (
            <>
              {quien} {plural ? 'la tienen' : 'la tiene'} para el <b data-cuando style={{ fontWeight: 400, color: ORO }}>{cuando}</b>
            </>
          )}
        </span>
      </div>
      <button type="button" data-reservar-la-mia onClick={onReservar} className="flex h-12 items-center justify-center rounded-[14px] text-[15px] font-bold active:scale-[.98]" style={{ background: ORO, color: '#1C2230' }}>
        Reservar la mía a la misma hora
      </button>
      <p className="text-center text-[13.5px]" style={{ color: 'rgba(251,243,226,.7)' }}>
        ¿Ya la tienes?{' '}
        <button type="button" data-ya-la-tengo onClick={onYaLaTengo} className="font-semibold underline underline-offset-[3px]" style={{ color: ORO }}>
          Ya la tengo
        </button>
      </p>
    </div>
  )
}

const SEMANA = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']
const MES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
/** (V108c) La matriz de la entrada: «LUN / 21 / DIC» (de una fecha) o, sin fechas en el viaje, «DÍA / 2». */
export function matrizDeLaEntrada(fechaIso: string | null | undefined, dia: number | null | undefined): { arriba: string; numero: string; abajo: string } {
  const m = fechaIso ? /^(\d{4})-(\d{2})-(\d{2})/.exec(fechaIso) : null
  if (m) return { arriba: SEMANA[new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay()], numero: String(Number(m[3])), abajo: MES[Number(m[2]) - 1] }
  return { arriba: 'DÍA', numero: dia != null ? String(dia) : '·', abajo: '' }
}
/** (V108c) «Montañas del Fuego (Timanfaya)» → nombre «Montañas del Fuego» y zona «Timanfaya». Sin paréntesis, sin zona (nunca se inventa una). */
export function nombreYZonaDeLaEntrada(nombre: string): { nombre: string; zona: string | null } {
  const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(nombre)
  return m ? { nombre: m[1], zona: m[2] } : { nombre, zona: null }
}

const VERDE = '#1F6B3A'
const BARRAS = [2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1]

/** El código de barras de adorno de la parte de abajo de la entrada (no se lee: no es un código). */
function BarrasDeAdorno() {
  return (
    <span aria-hidden="true" data-tu-entrada-barras className="flex flex-none items-center gap-[2px]" style={{ height: 34 }}>
      {BARRAS.map((ancho, i) => (
        <span key={i} style={{ width: ancho, height: 34, background: 'rgba(31,107,58,.55)' }} />
      ))}
    </span>
  )
}

/**
 * (V108c, Design «Tu entrada en la ficha», pantallas C y D) LA TARJETA CON FORMA DE ENTRADA, sin pase y con pase. Izquierda: la matriz con el día; línea de puntos con la muesca arriba; derecha: «TU ENTRADA», la hora, el nombre en grande y la zona en pequeño.
 * Arriba a la derecha: el icono del QR (gris con candado sin pase, gris con «+» con pase y sin subir, blanco con el documento) y el lápiz (cambia el día y la hora). Abajo, sin documento: barras de adorno y [Subir tu entrada]; con documento: el bloque claro del código (D).
 */
export function TuEntrada({
  hora,
  nombre,
  zona = null,
  fecha,
  onCambiarHora,
  onVerEntrada,
  textoVerEntrada = 'Subir tu entrada',
  codigo,
  onAbrirCodigo,
  onAnadirDocumento,
  sinPase = false,
  children,
}: {
  hora: string
  /** El nombre del sitio, en grande bajo la hora (sin la zona entre paréntesis ni el día: el día va en la matriz). */
  nombre: string
  /** La zona, en pequeño bajo el nombre. Sin dato, no sale. */
  zona?: string | null
  /** El día de la entrada, para la matriz de la izquierda. */
  fecha: { fechaIso: string | null; dia: number | null }
  /** Sin esto (te cubre la entrada del dueño y no es tuya para cambiarla), el lápiz no sale. */
  onCambiarHora: (() => void) | null
  /** (V69) Sin función (null), el botón no sale: nunca un botón que no hace nada. */
  onVerEntrada: (() => void) | null
  textoVerEntrada?: string
  /** (V107a §1) Con el documento subido: el bloque claro del código dentro de la tarjeta, y el icono blanco arriba a la derecha. */
  codigo?: ReactNode
  onAbrirCodigo?: (() => void) | null
  /** Sin documento: lo que hace el icono gris de arriba. */
  onAnadirDocumento?: (() => void) | null
  /** Sin pase: el botón de abajo lleva el candado pequeño. */
  sinPase?: boolean
  children?: ReactNode
}) {
  const matriz = matrizDeLaEntrada(fecha.fechaIso, fecha.dia)
  // La pestaña oscura de los botones flotantes (54 px) tapa el borde derecho de la ficha: lo que se toca queda a su izquierda.
  const libre = 24
  return (
    <div
      data-ficha-seccion="tu-entrada"
      className="relative flex flex-col overflow-hidden rounded-[22px]"
      style={{ background: 'linear-gradient(135deg,#EEF6EF,#E3F0E5)', border: '1px solid rgba(31,107,58,.35)', boxShadow: '0 14px 26px -20px rgba(31,107,58,.6)' }}
    >
      <div className="relative flex">
        <div data-tu-entrada-matriz className="flex w-[84px] flex-none flex-col items-center justify-center gap-1 py-4" style={{ background: 'rgba(31,107,58,.08)' }}>
          <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', color: VERDE }}>{matriz.arriba}</span>
          <span className="font-display" style={{ fontSize: 38, lineHeight: 1, color: '#1C2230' }}>
            {matriz.numero}
          </span>
          <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', color: VERDE, minHeight: 12 }}>{matriz.abajo}</span>
        </div>
        <div className="my-4 w-0 flex-none" style={{ borderLeft: '2px dashed rgba(31,107,58,.35)' }} aria-hidden="true" />
        <span data-tu-entrada-muesca className="absolute -top-3 h-[22px] w-[22px] rounded-full" style={{ left: 73, background: 'rgb(var(--bg))', border: '1px solid rgba(31,107,58,.35)' }} aria-hidden="true" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-4 pl-[18px]" style={{ paddingRight: libre }}>
          <div className="flex min-h-[34px] items-center justify-between">
            <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.18em', color: VERDE }}>TU ENTRADA</span>
            {(onAbrirCodigo || onCambiarHora || onAnadirDocumento) && (
              <span data-tu-entrada-iconos className="-my-2 flex flex-none items-center" style={{ marginRight: 14 /* la zona de toque de 44 px no llega a la pestaña */ }}>
                {codigo && onAbrirCodigo ? <IconoDeDocumento hay tipo="qr" onAbrir={onAbrirCodigo} datos="ficha" /> : onAnadirDocumento ? <IconoDeDocumento hay={false} tipo="qr" onAnadir={onAnadirDocumento} datos="ficha" /> : null}
                {onCambiarHora && <LapizDeReserva onClick={onCambiarHora} etiqueta="Cambiar el día y la hora de tu entrada" datos="ficha" />}
              </span>
            )}
          </div>
          <span data-tu-hora className="font-display" style={{ fontSize: 40, lineHeight: 1, color: '#1C2230' }}>
            {hora}
          </span>
          <span data-tu-nombre className="font-display" style={{ fontSize: 23, lineHeight: 1.05, color: '#1C2230' }}>
            {nombre}
          </span>
          {zona && (
            <span data-tu-zona className="text-[12px] font-medium" style={{ color: '#5F6470', marginTop: -2 }}>
              {zona}
            </span>
          )}
        </div>
      </div>
      {codigo ? (
        <div data-tu-entrada-codigo className="relative border-t p-3" style={{ borderColor: 'rgba(31,107,58,.18)' }}>
          {codigo}
        </div>
      ) : (
        onVerEntrada && (
          <div data-tu-entrada-pie className="relative flex items-center gap-3 border-t py-3 pl-[14px]" style={{ borderColor: 'rgba(31,107,58,.18)', paddingRight: 14 + libre }}>
            <BarrasDeAdorno />
            <button type="button" data-ver-entrada onClick={onVerEntrada} className="zona-toque flex h-12 min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[14px] text-[14.5px] font-bold active:scale-[.98]" style={{ background: '#1C2230', color: '#F3D88F' }}>
              {sinPase && <CandadoRedondo diametro={20} datos="subir-entrada" />}
              {textoVerEntrada}
            </button>
          </div>
        )
      )}
      {children && <div className="relative flex flex-col gap-3 px-4 pb-4 pt-1">{children}</div>}
    </div>
  )
}
