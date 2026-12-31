import type { ReactNode } from 'react'
import { BotonAnadirDocumento, IconoDeDocumento, LapizDeReserva } from './BotonesDeReserva'
import { Trazo } from './PiezasDesignReservas'
import { ReservaPlegable } from './ReservaPlegable'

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

/**
 * (V113d, cambia la V108c y la V108d) LA ENTRADA DE LA FICHA ES EL BILLETE DE RESERVAS: la misma pieza (`ReservaPlegable billete`, con `BilleteMarmol`), cerrada al entrar, con la fila fina «Datos de la entrada» que se despliega.
 * Dentro, los mismos datos (`datos`), el mismo bloque del código (`codigo`) o [Sube tu entrada] y lo que pasen en `children`. Arriba a la derecha, el icono del documento y el lápiz (cambia el día y la hora).
 * Nunca se escribe otro talón ni otros mordiscos. El nombre es el corto si el sitio lo tiene (lo decide quien llama).
 */
export function TuEntrada({
  hora,
  nombre,
  fecha,
  foto = null,
  freeTour = false,
  onCambiarHora,
  onVerEntrada,
  textoVerEntrada = 'Sube tus entradas',
  datos,
  fila,
  codigo,
  onAbrirCodigo,
  onAnadirDocumento,
  siempre,
  children,
}: {
  hora: string
  /** El nombre del sitio (el corto si lo tiene). */
  nombre: string
  /** El día de la entrada, para el talón. */
  fecha: { fechaIso: string | null; dia: number | null }
  /** La foto pequeña del sitio (null = el icono sobre un degradado). */
  foto?: string | null
  freeTour?: boolean
  /** Sin esto (te cubre la entrada del dueño y no es tuya para cambiarla), el lápiz no sale. */
  onCambiarHora: (() => void) | null
  /** (V69) Sin función (null), el botón no sale: nunca un botón que no hace nada. */
  onVerEntrada: (() => void) | null
  textoVerEntrada?: string
  /** «Datos de la entrada» con sus cajitas y su lápiz: las mismas piezas de la tarjeta de RESERVAS. */
  datos?: ReactNode
  /** En grupo, la fila cerrada como en RESERVAS («✓ Tu entrada · 3 de 4»). */
  fila?: ReactNode
  /** El bloque azul noche del código de RESERVAS (QR, [Ampliar]); con él, el icono dorado de arriba. */
  codigo?: ReactNode
  onAbrirCodigo?: (() => void) | null
  /** Sin documento: lo que hace el icono gris de arriba. */
  onAnadirDocumento?: (() => void) | null
  /** Lo que tiene que estar montado aunque el billete esté cerrado (el selector de archivos y las hojas que abren los iconos de arriba). */
  siempre?: ReactNode
  children?: ReactNode
}) {
  return (
    <ReservaPlegable
      datos="ficha-entrada"
      atributos={{ 'data-ficha-seccion': 'tu-entrada' }}
      nombreDatos={{ 'data-tu-nombre': '' }}
      foto={foto}
      icono={freeTour ? 'free' : 'reservas'}
      nombre={nombre}
      linea={null}
      siempre={siempre}
      billete={{ iso: fecha.fechaIso, dayNumber: fecha.dia, rotulo: freeTour ? 'TU FREE TOUR' : 'TU ENTRADA', hora, textoAbajo: fila ?? 'Datos de la entrada', tituloAbierto: 'DATOS DE LA ENTRADA' }}
      iconos={() =>
        onAbrirCodigo || onCambiarHora || onAnadirDocumento ? (
          <span data-tu-entrada-iconos className="flex items-center" style={{ marginRight: 26 /* la pestaña oscura (54 px) tapa el borde derecho: lo que se toca queda a su izquierda */ }}>
            {onAbrirCodigo ? <IconoDeDocumento hay tipo="qr" onAbrir={onAbrirCodigo} datos="ficha" /> : onAnadirDocumento ? <IconoDeDocumento hay={false} tipo="qr" onAnadir={onAnadirDocumento} datos="ficha" /> : null}
            {onCambiarHora && <LapizDeReserva onClick={onCambiarHora} etiqueta="Cambiar el día y la hora de tu entrada" datos="ficha" />}
          </span>
        ) : null
      }
    >
      {datos && <div data-tu-entrada-datos style={{ paddingRight: 22 }}>{datos}</div>}
      {codigo ? (
        <div data-tu-entrada-codigo style={{ paddingRight: 22 }}>{codigo}</div>
      ) : (
        onVerEntrada && (
          // El mismo botón «Sube tu entrada» que en RESERVAS (con pase abre la hoja de subir; sin pase, el candado y el aviso del pase).
          <div data-tu-entrada-pie style={{ paddingRight: 22 }}>
            <span data-ver-entrada className="block">
              <BotonAnadirDocumento estilo="fila" texto={textoVerEntrada} clave="documento_entrada" datos="ficha-sin-codigo" icono={<Trazo d="entrada" size={18} color="#4A3510" grosor={1.9} />} onAnadir={onVerEntrada} />
            </span>
          </div>
        )
      )}
      {/* (V132c §4) Sin nada dentro no ocupa sitio: bajo «Entradas · 3 de 5» queda el mismo hueco que en RESERVAS. */}
      {children && <div className="empty:hidden" style={{ paddingRight: 22 }}>{children}</div>}
    </ReservaPlegable>
  )
}
