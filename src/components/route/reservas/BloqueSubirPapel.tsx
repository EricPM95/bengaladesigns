import { useRef, type ReactNode } from 'react'
import { DORADO } from '../../ui/botonesOro'
import { CandadoRedondo } from '../../pase/Candado'
import { D_QR } from './BotonesDeReserva'
import { TituloDeSeccionDeHoja } from './MasDatosDeHoja'

/**
 * (V123e §1, Design «Las entradas») EL BLOQUE PARA SUBIR UN PAPEL, uno solo: «Las entradas», «Tu billete de tren» (bus, ferry), «La póliza» y «La reserva» (hotel y coche). Solo cambia el título.
 * Sin papel: la tarjeta con el QR enmarcado, «Foto o archivo», «La tendrás también sin conexión» y el [+] redondo dorado. Con papel: su miniatura y lo que se puede hacer con él.
 */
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
  datos,
  accept = 'image/*,application/pdf',
  leyendo = false,
  textoLeyendo = 'Leyendo…',
  candado = false,
  onPedir,
  onArchivo,
  puesto = null,
  atributosArchivo,
  atributosAnadir,
  children,
}: {
  titulo: string
  /** (V124a §3) En una hoja, el título va como los de sección: en dorado con su línea fina. */
  seccion?: boolean
  /** Para `data-bloque-papel`. */
  datos: string
  accept?: string
  leyendo?: boolean
  textoLeyendo?: string
  /** Sin pase (las reservas de hotel y coche): el candado, y `onPedir` abre el aviso. */
  candado?: boolean
  /** Antes de abrir el selector: devolver `false` para no abrirlo. */
  onPedir?: () => boolean
  onArchivo: (f: File) => void
  /** Ya hay papel: su miniatura, lo que se lee a su lado y los botones. `pedir` abre el selector. */
  puesto?: ((pedir: () => void) => { miniatura?: ReactNode; texto?: ReactNode; botones: ReactNode }) | null
  atributosArchivo?: Record<string, string>
  atributosAnadir?: Record<string, string>
  /** Debajo de la tarjeta: «Quitar», un aviso. */
  children?: ReactNode
}) {
  const archivo = useRef<HTMLInputElement>(null)
  const pedir = () => {
    if (leyendo || onPedir?.() === false) return
    archivo.current?.click()
  }
  const lleno = puesto?.(pedir) ?? null
  const caja = { background: '#FFFDF8', border: '1px solid rgba(181,138,46,.55)' } as const
  return (
    <div className="flex flex-col gap-2.5" data-bloque-papel={datos}>
      {seccion ? <TituloDeSeccionDeHoja datos={`papel-${datos}`}>{titulo}</TituloDeSeccionDeHoja> : <span style={{ font: "600 14px 'Geist'", color: '#1C2230' }}>{titulo}</span>}
      <input ref={archivo} type="file" accept={accept} className="hidden" {...atributosArchivo} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onArchivo(f) }} />
      {lleno ? (
        <div className="flex items-center gap-2.5 rounded-[18px] p-2.5" data-papel-puesto style={caja}>
          {lleno.miniatura ?? (
            <Marco>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1C2230" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={D_QR} /></svg>
            </Marco>
          )}
          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-text/70">{lleno.texto}</span>
          {lleno.botones}
        </div>
      ) : (
        <button type="button" onClick={pedir} disabled={leyendo} {...atributosAnadir} data-con-candado={candado ? '1' : '0'} className="relative flex w-full items-center gap-3 rounded-[18px] px-3 py-3 text-left" style={{ ...caja, boxShadow: '0 10px 24px -18px rgba(110,80,24,.55)' }}>
          <Marco>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#1C2230" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={D_QR} /></svg>
          </Marco>
          <span className="flex min-w-0 flex-1 flex-col">
            <span style={{ font: "700 15px 'Geist'", color: '#1C2230' }}>{leyendo ? textoLeyendo : 'Foto o archivo'}</span>
            <span style={{ font: "500 12.5px/1.35 'Geist'", color: 'rgba(28,34,48,.55)' }}>La tendrás también sin conexión</span>
          </span>
          <span aria-hidden="true" data-papel-mas className="flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full" style={{ background: DORADO, color: '#4A3510', boxShadow: '0 8px 16px -10px rgba(110,80,24,.8),inset 0 1px 0 rgba(255,255,255,.55)' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
          </span>
          {candado && <CandadoRedondo diametro={24} datos="documento" className="pointer-events-none absolute -left-1.5 -top-2" />}
        </button>
      )}
      {children}
    </div>
  )
}
