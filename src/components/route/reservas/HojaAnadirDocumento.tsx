import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { HojaAbajo } from './HojaAbajo'
import type { ClaveDocumento } from './BotonesDeReserva'
import { usePaseParaDocumentos } from '../../../lib/pago'
import { abrirAvisoPase } from '../../../lib/avisoPase'
import { useRouteStore } from '../../../store/useRouteStore'
import { CandadoRedondo } from '../../pase/Candado'

/**
 * (V64 §1; V120b §5) LOS DOS BOTONES DE AÑADIR, los mismos en TODAS las hojas (vuelo, el billete de otra persona, tren, hotel, coche, entrada…): [Subir billete | reserva | entrada] «Se rellena solo» (dorado;
 * sin pase, con «Con pase» y el candado: lee la IA) y [Escribir los datos] «Gratis» (blanco con borde). Sacar el QR de una tarjeta, en «Tu billete», es gratis (se hace en el móvil).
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
  clave === 'documento_vuelo' || clave === 'documento_tren' || clave === 'documento_barco' ? 'Subir billete' : clave === 'documento_entrada' || clave === 'documento_excursion' ? 'Subir entrada' : 'Subir reserva'

const CHIP = { padding: '4px 9px', borderRadius: 999, font: "700 10.5px 'Geist'", whiteSpace: 'nowrap' } as const

export function BotonesDeAnadir({ clave, sinPase, onSubir, onEscribir, datosSubir, datosEscribir }: { clave: ClaveDocumento; sinPase: boolean; onSubir: () => void; onEscribir: () => void; datosSubir: Record<string, string>; datosEscribir: Record<string, string> }) {
  return (
    <>
      <button type="button" onClick={onSubir} {...datosSubir} data-con-candado={sinPase ? '1' : '0'} className="relative flex w-full items-center gap-3 text-left" style={{ ...BOTON_ORO, border: 'none', minHeight: 68, borderRadius: 20, padding: '10px 16px' }}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#4A3510" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
          <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
        </svg>
        <span className="flex min-w-0 flex-1 flex-col">
          <span style={{ font: "700 17px 'Geist'", color: '#3A2A08' }}>{rotuloDeSubir(clave)}</span>
          <span style={{ font: "400 13px 'Geist'", color: 'rgba(58,42,8,.72)' }}>Se rellena solo</span>
        </span>
        {sinPase && (
          <span data-chip-con-pase className="flex flex-none items-center gap-1.5" style={{ ...CHIP, background: 'var(--azul-noche)', color: '#F3D88F', padding: '3px 9px 3px 3px' }}>
            <CandadoRedondo diametro={20} datos="documento" className="pointer-events-none" />
            Con pase
          </span>
        )}
      </button>
      <button type="button" onClick={onEscribir} {...datosEscribir} className="mt-1 flex w-full items-center gap-3 text-left" style={{ ...BOTON_CLARO, minHeight: 56, borderRadius: 20, padding: '10px 16px' }}>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
          <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />
        </svg>
        <span className="min-w-0 flex-1" style={{ font: "700 16px 'Geist'" }}>Escribir los datos</span>
        <span data-chip-gratis className="flex-none" style={{ ...CHIP, background: '#E4F1E6', color: '#1F6B38' }}>Gratis</span>
      </button>
    </>
  )
}

export function HojaAnadirDocumento({ clave, titulo, sobre, onSubir, onEscribir, onClose, gratis = false }: { /** (V120e) Subir un QR de entrada se lee en el móvil: sin candado. */ gratis?: boolean; clave: ClaveDocumento; /** (V65) Otro título (p. ej. «El billete de ALI», al subir el de otra persona). */ titulo?: string; /** (V120b) «IDA · VY400», encima del título. */ sobre?: string; /** Abre el selector de archivos (la hoja se cierra antes). */ onSubir: () => void; onEscribir: () => void; onClose: () => void }) {
  // (V113p) [Subir…] es del pase (con su candado sin pase: abre la página del pase); [Escribir los datos] es GRATIS, sin candado.
  const sinPase = usePaseParaDocumentos() === 'sin' && !gratis
  const destino = useRouteStore((s) => s.route?.destination) ?? ''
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
          datosSubir={{ 'data-anadir-doc-subir': '' }}
          datosEscribir={{ 'data-anadir-doc-escribir': '' }}
          onSubir={() => {
            // El selector de archivos se abre dentro del mismo toque (si no, el iPhone lo bloquea); la hoja se cierra justo después.
            if (sinPase) abrirAvisoPase(clave, { destino: destino || undefined })
            else onSubir()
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
