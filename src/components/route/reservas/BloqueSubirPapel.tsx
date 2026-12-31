import { desviarSiNoEsDeAqui } from '../../../lib/queEsElPapel'
import { useRef, type ReactNode } from 'react'
import type { BloqueDeSubida } from '../../../lib/subirReserva'
import { useBotonDelPase } from '../../../lib/botonDelPase'
import { nombreDelPase } from '../../../lib/nombrePase'
import { usePaseParaDocumentos } from '../../../lib/pago'
import { useRouteStore } from '../../../store/useRouteStore'
import { DORADO } from '../../ui/botonesOro'
import { D_QR } from './BotonesDeReserva'
import { TituloDeSeccionDeHoja } from './MasDatosDeHoja'

/**
 * (V123e §1, Design «Las entradas») EL BLOQUE PARA SUBIR UN PAPEL, uno solo: «Las entradas», «Tu billete de tren» (bus, ferry), «La póliza» y «La reserva» (hotel y coche). Solo cambia el título.
 * (V129t §1) Sin papel: la tarjeta con su icono enmarcado, «Sube tu reserva», «Foto o archivo» y el [+] redondo dorado. Con papel: su miniatura y lo que se puede hacer con él.
 */
const D_DOCUMENTO = 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7'
const ESQUINAS = ['left-0 top-0 rounded-tl-[9px] border-l-2 border-t-2', 'right-0 top-0 rounded-tr-[9px] border-r-2 border-t-2', 'bottom-0 left-0 rounded-bl-[9px] border-b-2 border-l-2', 'bottom-0 right-0 rounded-br-[9px] border-b-2 border-r-2']

function Marco({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden="true" className="relative flex h-[54px] w-[54px] flex-none items-center justify-center">
      {ESQUINAS.map((e) => (
        <span key={e} className={`absolute h-[14px] w-[14px] ${e}`} style={{ borderColor: '#B58A2E' }} />
      ))}
      <span className="flex h-[42px] w-[42px] items-center justify-center overflow-hidden rounded-[8px] bg-white" style={{ boxShadow: '0 3px 8px -4px rgba(28,34,48,.35)' }}>
        {children}
      </span>
    </span>
  )
}

export function BloqueSubirPapel({
  titulo,
  seccion = false,
  icono = 'documento',
  datos,
  accept = 'image/*,application/pdf',
  varios = false,
  leyendo = false,
  textoLeyendo = 'Leyendo…',
  onPedir,
  onArchivo,
  bloque,
  puesto = null,
  atributosArchivo,
  atributosAnadir,
  children,
}: {
  titulo: string
  /** (V124a §3) En una hoja, el título va como los de sección: en dorado con su línea fina. */
  seccion?: boolean
  /** (V129t §1) DOCUMENTO en todas las reservas (vuelo, tren, bus, ferry, hotel, coche, seguro y «otra»); QR solo en entradas y excursiones. */
  icono?: 'qr' | 'documento'
  /** Para `data-bloque-papel`. */
  datos: string
  accept?: string
  /** (V131b §1) «La reserva»: se pueden elegir varias fotos o archivos de una vez. */
  varios?: boolean
  leyendo?: boolean
  textoLeyendo?: string
  /** Antes de abrir el selector: devolver `false` para no abrirlo. */
  onPedir?: () => boolean
  onArchivo: (f: File) => void
  /** (V132a §3) De qué bloque es: si el papel es claramente de otro, se manda allí en vez de guardarse aquí. */
  bloque?: BloqueDeSubida
  /** Ya hay papel: su miniatura, lo que se lee a su lado y los botones. `pedir` abre el selector. */
  puesto?: ((pedir: () => void) => { miniatura?: ReactNode; texto?: ReactNode; botones: ReactNode }) | null
  atributosArchivo?: Record<string, string>
  atributosAnadir?: Record<string, string>
  /** Debajo de la tarjeta: «Quitar», un aviso. */
  children?: ReactNode
}) {
  const archivo = useRef<HTMLInputElement>(null)
  const recibir = async (f: File) => {
    if (bloque && (await desviarSiNoEsDeAqui(f, bloque))) return
    onArchivo(f)
  }
  const pedir = () => {
    if (leyendo || onPedir?.() === false) return
    archivo.current?.click()
  }
  const lleno = puesto?.(pedir) ?? null
  const caja = { background: '#FFFDF8', border: '1px solid rgba(181,138,46,.55)' } as const
  return (
    <div className="flex flex-col gap-2.5" data-bloque-papel={datos}>
      {seccion ? <TituloDeSeccionDeHoja datos={`papel-${datos}`}>{titulo}</TituloDeSeccionDeHoja> : <span style={{ font: "600 14px 'Geist'", color: '#1C2230' }}>{titulo}</span>}
      <input ref={archivo} type="file" accept={accept} className="hidden" {...atributosArchivo} multiple={varios} onChange={(e) => { const elegidos = Array.from(e.target.files ?? []); e.target.value = ''; const f = elegidos[0]; if (!f) return; if (elegidos.length === 1) return void recibir(f); void import('../../../lib/billeteLeer').then((m) => void recibir(m.conCapturas(elegidos as unknown as FileList)!)) }} />
      {lleno ? (
        <div className="flex items-center gap-2.5 rounded-[18px] p-2.5" data-papel-puesto style={caja}>
          {lleno.miniatura ?? (
            <Marco>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1C2230" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icono === 'qr' ? D_QR : D_DOCUMENTO} /></svg>
            </Marco>
          )}
          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-text/70">{lleno.texto}</span>
          {lleno.botones}
        </div>
      ) : (
        <button type="button" onClick={pedir} disabled={leyendo} {...atributosAnadir} data-con-candado="0" className="relative flex w-full items-center gap-3 rounded-[18px] px-3 py-3 text-left" style={{ ...caja, boxShadow: '0 10px 24px -18px rgba(110,80,24,.55)' }}>
          <Marco>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#1C2230" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icono === 'qr' ? D_QR : D_DOCUMENTO} /></svg>
          </Marco>
          <span className="flex min-w-0 flex-1 flex-col">
            <span style={{ font: "700 15px 'Geist'", color: '#1C2230' }}>{leyendo ? textoLeyendo : 'Sube tu reserva'}</span>
            <span style={{ font: "500 12.5px/1.35 'Geist'", color: 'rgba(28,34,48,.55)' }}>Foto o archivo</span>
          </span>
          <span aria-hidden="true" data-papel-mas className="flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full" style={{ background: DORADO, color: '#4A3510', boxShadow: '0 8px 16px -10px rgba(110,80,24,.8),inset 0 1px 0 rgba(255,255,255,.55)' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
          </span>
        </button>
      )}
      {children}
      <LineaDeLecturaConPase />
    </div>
  )
}

/** (V129x §3) Sin pase, debajo de «Sube tu reserva»: que con el pase también se lee. «Pase Roma» se toca y abre el pase. */
function LineaDeLecturaConPase() {
  const pase = usePaseParaDocumentos()
  const destino = useRouteStore((s) => s.route?.destination ?? '')
  const { abrir } = useBotonDelPase(destino)
  if (pase !== 'sin' || !destino) return null
  return (
    <p data-linea-lectura-pase className="px-1 text-center text-[12.5px] leading-snug text-text/55">
      Con el{' '}
      <button type="button" onClick={abrir} data-abrir-pase-lectura className="border-none bg-transparent p-0 font-bold" style={{ color: '#8E6820', font: 'inherit', fontWeight: 700 }}>
        {nombreDelPase(destino)}
      </button>
      , también la leemos y rellenamos los datos.
    </p>
  )
}
