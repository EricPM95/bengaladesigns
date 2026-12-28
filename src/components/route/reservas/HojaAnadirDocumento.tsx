import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { BotonReenviarElCorreo } from './HojaReenviarCorreo'
import { HojaAbajo } from './HojaAbajo'
import type { ClaveDocumento } from './BotonesDeReserva'
import { usePaseParaDocumentos } from '../../../lib/pago'
import { abrirAvisoPase } from '../../../lib/avisoPase'
import { useRouteStore } from '../../../store/useRouteStore'
import { CandadoRedondo, LineaConPase } from '../../pase/Candado'

/**
 * (V64 §1; V120b §5) LOS DOS BOTONES DE AÑADIR, los mismos en TODAS las hojas (vuelo, el billete de otra persona, tren, hotel, coche, entrada…): (V123f) [Subir reserva] (en entradas, [Subir entradas]) «El PDF o el correo de tu compra. Lo rellenamos todo.» (dorado;
 * sin pase, con «Con pase» y el candado: lee la IA) y [Rellenar a mano] (blanco con borde). Sacar el QR de una tarjeta, en «Tu billete», es gratis (se hace en el móvil).
 */
const TITULOS: Record<ClaveDocumento, string> = {
  documento_vuelo: 'Tu tarjeta de embarque',
  documento_tren: 'Tu billete',
  documento_barco: 'Tu billete',
  documento_entrada: 'Tu entrada',
  documento_excursion: 'Tu entrada',
  documento_alojamiento: 'Tu reserva',
  documento_coche: 'Tu reserva',
}

export const rotuloDeSubir = (clave: ClaveDocumento): string =>
  // (V123f §5) Siempre «Subir reserva»; en las entradas, «Subir entradas».
  clave === 'documento_entrada' ? 'Subir entradas' : 'Subir reserva'

/** (V126a §1) Sin pase no se promete «subir y rellenamos»: el botón de añadir dice lo que se añade. */
const rotuloDeAnadir = (clave: ClaveDocumento): string =>
  clave === 'documento_vuelo' ? 'Añadir mi vuelo' : clave === 'documento_entrada' ? 'Añadir entrada' : clave === 'documento_alojamiento' ? 'Añadir mi alojamiento' : clave === 'documento_coche' ? 'Añadir mi coche' : 'Añadir reserva'

/** (V126a §1 y §2) El botón dorado de subir, con su frase (solo lo ve quien tiene pase, o quien sube un QR, que es gratis y entonces no promete nada). */
export function BotonDeSubir({ clave, onSubir, datos, sinPromesa = false }: { clave: ClaveDocumento; onSubir: () => void; datos: Record<string, string>; sinPromesa?: boolean }) {
  return (
    <button type="button" onClick={onSubir} {...datos} className="relative flex w-full items-center gap-3 text-left" style={{ ...BOTON_ORO, border: 'none', minHeight: 68, borderRadius: 20, padding: '10px 16px' }}>
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#4A3510" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
        <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
      </svg>
      <span className="flex min-w-0 flex-1 flex-col">
        <span style={{ font: "700 17px 'Geist'", color: '#3A2A08' }}>{rotuloDeSubir(clave)}</span>
        {!sinPromesa && <span style={{ font: "400 13px 'Geist'", color: 'rgba(58,42,8,.72)' }}>{clave === 'documento_entrada' ? '' : 'Capturas del correo o PDF. '}Te rellenamos todos los datos.</span>}
      </span>
    </button>
  )
}

export function BotonesDeAnadir({ clave, sinPase, onSubir, onEscribir, datosSubir, datosEscribir, sinPromesa = false }: { sinPromesa?: boolean; clave: ClaveDocumento; sinPase: boolean; onSubir: () => void; onEscribir: () => void; datosSubir: Record<string, string>; datosEscribir: Record<string, string> }) {
  const destino = useRouteStore((s) => s.route?.destination) ?? ''
  // (V129r §1) Mientras no se sabe si hay pase, NUNCA las opciones del pase (ni el candado): solo escribir a mano; en cuanto contesta el servidor, se repinta.
  const pendiente = usePaseParaDocumentos() === 'pendiente'
  if (pendiente && !sinPromesa)
    return (
      <button type="button" onClick={onEscribir} {...datosEscribir} data-anadir-sin-saber className="flex w-full items-center justify-center gap-2" style={{ ...BOTON_CLARO, minHeight: 56, borderRadius: 20, padding: '10px 16px' }}>
        <span style={{ font: "700 16px 'Geist'" }}>{rotuloDeAnadir(clave)}</span>
      </button>
    )
  // (V126a §1) SIN pase: un solo botón, que abre la hoja para escribir los datos, y debajo el bloque del pase.
  if (sinPase)
    return (
      <>
        <button type="button" onClick={onEscribir} {...datosEscribir} data-anadir-sin-pase className="flex w-full items-center justify-center gap-2" style={{ ...BOTON_CLARO, minHeight: 56, borderRadius: 20, padding: '10px 16px' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span style={{ font: "700 16px 'Geist'" }}>{rotuloDeAnadir(clave)}</span>
        </button>
        <button type="button" onClick={() => abrirAvisoPase(clave, { destino: destino || undefined })} data-anadir-bloque-pase className="flex w-full items-center gap-3 border-none text-left" style={{ background: 'var(--azul-noche-degradado)', color: '#fff', borderRadius: 20, padding: '12px 14px' }}>
          <CandadoRedondo diametro={32} datos="documento" className="pointer-events-none flex-none" />
          <span className="min-w-0 flex-1" style={{ font: "500 14px/1.35 'Geist'" }}>
            <LineaConPase texto="Con el {pase}, te rellenamos todos los datos." destino={destino} />
          </span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F3D88F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </>
    )
  return (
    <>
      <BotonDeSubir clave={clave} onSubir={onSubir} datos={datosSubir} sinPromesa={sinPromesa} />
      {/* (V128b §1) Con pase: reenviar el correo de la compra. */}
      {!sinPromesa && <BotonReenviarElCorreo />}
      <button type="button" onClick={onEscribir} {...datosEscribir} className="mt-1 flex w-full items-center gap-3 text-left" style={{ ...BOTON_CLARO, minHeight: 56, borderRadius: 20, padding: '10px 16px' }}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
          <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />
        </svg>
        <span className="min-w-0 flex-1" style={{ font: "700 16px 'Geist'" }}>Escribir los datos a mano</span>
      </button>
    </>
  )
}

export function HojaAnadirDocumento({ clave, titulo, sobre, onSubir, onEscribir, onClose, gratis = false }: { /** (V120e) Subir un QR de entrada se lee en el móvil: sin candado. */ gratis?: boolean; clave: ClaveDocumento; /** (V65) Otro título (p. ej. «El billete de ALI», al subir el de otra persona). */ titulo?: string; /** (V120b) «IDA · VY400», encima del título. */ sobre?: string; /** Abre el selector de archivos (la hoja se cierra antes). */ onSubir: () => void; onEscribir: () => void; onClose: () => void }) {
  // (V113p) [Subir…] es del pase (con su candado sin pase: abre la página del pase); [Rellenar a mano] es gratis, sin candado.
  const pase = usePaseParaDocumentos()
  const sinPase = pase === 'sin' && !gratis
  return (
    <HojaAbajo titleId="hoja-anadir-documento" onClose={onClose} capa={118}>
      <div data-hoja-anadir-documento={clave} className="flex flex-col gap-3">
        {sobre && (
          <span data-anadir-doc-sobre style={{ font: "700 11.5px 'Geist Mono',monospace", letterSpacing: '.12em', color: '#8E6820' }} className="-mb-1">
            {sobre.toUpperCase()}
          </span>
        )}
        <h2 data-titulo-de-hoja="1" id="hoja-anadir-documento" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
          {titulo ?? TITULOS[clave]}
        </h2>
        <BotonesDeAnadir
          clave={clave}
          sinPase={sinPase}
          sinPromesa={gratis && pase === 'sin'}
          datosSubir={{ 'data-anadir-doc-subir': '' }}
          datosEscribir={{ 'data-anadir-doc-escribir': '' }}
          onSubir={() => {
            // El selector de archivos se abre dentro del mismo toque (si no, el iPhone lo bloquea); la hoja se cierra justo después.
            onSubir()
            onClose()
          }}
          onEscribir={() => {
            onClose()
            onEscribir()
          }}
        />
      </div>
    </HojaAbajo>
  )
}
