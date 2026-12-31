import { desviarSiNoEsDeAqui } from '../../../lib/queEsElPapel'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'
import type { HojaDelPapel } from './SubirEnHoja'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { FONDO_DE_HOJA } from '../../ui/fondoDeHoja'
import { TiradorDeHoja } from '../../ui/TiradorDeHoja'
import { Icono } from '../../ui/Icono'
import { BotonesDeAnadir } from './HojaAnadirDocumento'
import { abrirAvisoPase } from '../../../lib/avisoPase'
import { usePaseParaDocumentos } from '../../../lib/pago'
import { avisoDeBloqueEquivocado, type BloqueDeSubida } from '../../../lib/subirReserva'
import { useSubirReservaStore } from '../../../store/useSubirReservaStore'
import { useRouteStore } from '../../../store/useRouteStore'
import { HojaAbajo } from './HojaAbajo'
import { CabeceraDeFormulario } from '../../ui/Formulario'
import type { NombreIcono } from '../../../lib/iconos'
import type { ClaveDocumento } from './BotonesDeReserva'

/**
 * (V107b; Design «Subir reserva» S1 a S4) LA PUERTA DE TODA HOJA DE AÑADIR: lo primero es subir el documento y se rellena solo (cambia la regla de la V45: antes se añadía la reserva y el documento se subía después; ahora subirlo es la PRIMERA opción y se puede seguir subiendo después).
 *   · S1 (con pase) y S2 (sin pase: candado pequeño; al tocarlo, la página del pase): arriba y grande [Subir reserva] «PDF, foto o captura · se rellena solo»; debajo, más pequeños, [Buscar vuelo] (solo en vuelos) y [Añadir a mano] (la hoja de siempre).
 *   · S3: en los demás bloques, lo mismo sin [Buscar vuelo].
 *   · S4: mientras se lee, «Leyendo tu reserva…» con el papel y la línea dorada, y «Sacamos las fechas, las horas y el localizador.». Después, la «Revisa los datos» de siempre (nada se guarda hasta [Guardar]); si no se pudo leer, la misma hoja con los campos vacíos.
 *   · Documento en el bloque equivocado: «Esto parece la reserva de un hotel · ¿La añadimos en Alojamiento?» con [Sí, en Alojamiento] y [No]. La app avisa, nunca prohíbe: con [No] se sigue aquí.
 * La puerta no lee nada por sí sola: `leer(archivo)` es de cada bloque (usa las lecturas de siempre, `billeteLeer.ts`) y devuelve qué parece el documento y qué hay que hacer con lo leído (`aplicar`: abrir «Revisa los datos»). El documento no se guarda en el servidor.
 */
export interface LecturaDeLaPuerta {
  /** Lo que parece el documento según la IA (`vuelo`, `alojamiento`…); null si no se sabe. */
  parece: string | null | undefined
  /** Lo que se hace con lo leído (abrir «Revisa los datos»). Siempre se llama aunque no se haya podido leer: la hoja sale con los campos vacíos. */
  aplicar: () => void | Promise<void>
  /** (V127a §3) El papel es de otro viaje: sale el aviso y no se rellena ni se guarda nada. */
  noVale?: HojaDelPapel | null
}

/** El icono de cada tipo de reserva (el círculo de la cabecera). */
const ICONO_DE_BLOQUE: Record<BloqueDeSubida, NombreIcono> = { vuelo: 'avion', tren: 'tren', bus: 'bus', ferry: 'barco', alojamiento: 'cama', entrada: 'reservas', excursion: 'excursion', coche: 'coche', otra: 'reservas' }

const ESTILOS_DEL_PAPEL = `
@keyframes subir-reserva-linea { 0% { top: 12%; opacity: 0 } 12% { opacity: 1 } 88% { opacity: 1 } 100% { top: 84%; opacity: 0 } }
@keyframes subir-reserva-punto { 0%, 100% { opacity: .3 } 50% { opacity: 1 } }
@media (prefers-reduced-motion: reduce) { [data-leyendo-reserva] * { animation: none !important } }
`

/** S4: «Leyendo tu reserva…» (el papel con la línea dorada que lo recorre). Es una hoja de abajo sin cruz: dura lo que dure la lectura. */
export function LeyendoTuReserva({ titulo = 'Leyendo tu reserva…', qr = false, z = 125 }: { titulo?: string; /** (V131a §5) Un QR en lugar del papel, y sin el texto gris. */ qr?: boolean; z?: number } = {}) {
  return createPortal(
    <div className="fixed inset-0 flex items-end justify-center md:items-center" style={{ zIndex: z }} role="dialog" aria-modal="true" aria-label={titulo.replace('…', '')} data-leyendo-reserva>
      <style>{ESTILOS_DEL_PAPEL}</style>
      <div className="trazo-notice-backdrop absolute inset-0" style={{ background: FONDO_DE_HOJA }} />
      <div className="hoja-marmol trazo-notice-panel relative flex w-full flex-col items-center rounded-t-[32px] bg-bg-card px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-8px_40px_-12px_rgba(28,34,48,.35)] md:w-[440px] md:rounded-[28px]">
        <TiradorDeHoja />
        <div className="relative mt-9 h-[150px] w-[130px] overflow-hidden rounded-[12px] bg-white" style={{ boxShadow: '0 10px 28px -12px rgba(28,34,48,.35)' }} aria-hidden="true">
          {qr ? (
            <svg className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" width="92" height="92" viewBox="0 0 24 24" fill="#3A3428" data-leyendo-qr>
              <path d="M3 3h7v7H3zm2 2v3h3V5zM14 3h7v7h-7zm2 2v3h3V5zM3 14h7v7H3zm2 2v3h3v-3zM14 14h3v3h-3zM18 14h3v2h-3zM14 18h2v3h-2zM17 18h4v3h-4zM6 6h1v1H6zM17 6h1v1h-1zM6 17h1v1H6z" />
            </svg>
          ) : [22, 40, 58, 74].map((t, i) => (
            <span key={t} className="absolute left-[14px] h-[9px] rounded-full" style={{ top: `${t}%`, width: i === 1 ? '62%' : i === 3 ? '44%' : '72%', background: i === 1 ? '#EAD9AE' : '#F0E6CC' }} />
          ))}
          <span className="absolute inset-x-0 h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, #C9A04A, transparent)', boxShadow: '0 0 10px #C9A04A', animation: 'subir-reserva-linea 1.6s ease-in-out infinite' }} />
        </div>
        <h2 data-titulo-de-hoja="1" className="titulo-de-hoja mt-7 text-center text-[27px] leading-[1.05] text-text" data-leyendo-reserva-titulo>
          {titulo}
        </h2>
        {!qr && <p className="mt-3 text-center text-[14.5px] leading-[1.4] text-text/65">Sacamos las fechas, las horas y el localizador.</p>}
        <div className="mt-5 flex gap-2" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-[9px] w-[9px] rounded-full" style={{ background: '#C9A04A', animation: `subir-reserva-punto 1.2s ease-in-out ${i * 0.2}s infinite` }} />
          ))}
        </div>
      </div>
    </div>,
    document.body,
  )
}

type Paso = 'puerta' | 'leyendo' | 'equivocado'

export function PuertaSubirReserva({
  bloque,
  clave,
  kicker,
  titulo,
  buscar,
  onMano,
  leer,
  alIrAOtroBloque,
  onClose,
  extra,
}: {
  /** El bloque en el que se está subiendo: lo que se compara con lo que parece el documento. */
  bloque: BloqueDeSubida
  /** Para el aviso del pase (la clave del documento de ese bloque). */
  clave: ClaveDocumento
  /** «LLEGADA Y VUELTA», «ALOJAMIENTO»… (la etiqueta pequeña de arriba). */
  kicker: string
  /** «Tu vuelo», «Tu tren», «Tu alojamiento»… */
  titulo: string
  /** Solo en vuelos: [Buscar vuelo] (abre el buscador). */
  buscar?: () => void
  /** [Añadir a mano]: la hoja de siempre. La puerta se cierra antes. */
  onMano: () => void
  leer: (archivo: File) => Promise<LecturaDeLaPuerta>
  /** «Sí, en …»: el documento se manda al bloque que toca. */
  alIrAOtroBloque?: (bloque: BloqueDeSubida, archivo: File) => void
  onClose: () => void
  /** Algo más debajo de los botones (p. ej. el aviso de «ya está»). */
  extra?: ReactNode
}) {
  const estado = usePaseParaDocumentos()
  const destino = useRouteStore((s) => s.route?.destination) ?? ''
  const [paso, setPaso] = useState<Paso>('puerta')
  const [guardada, setGuardada] = useState<{ archivo: File; lectura: LecturaDeLaPuerta } | null>(null)
  const ref = useRef<HTMLInputElement>(null)
  const [noVale, setNoVale] = useState<HojaDelPapel | null>(null)
  const viva = useRef(true)
  useEffect(() => {
    viva.current = true
    return () => {
      viva.current = false
    }
  }, [])
  const cerrado = estado === 'sin'
  const aviso = guardada ? avisoDeBloqueEquivocado(bloque, guardada.lectura.parece) : null

  const procesar = async (archivo: File) => {
    setPaso('leyendo')
    let lectura: LecturaDeLaPuerta
    try {
      lectura = await leer(archivo)
    } catch {
      // Nunca se queda colgada: sin lectura, «Revisa los datos» vacía.
      lectura = { parece: null, aplicar: onMano }
    }
    if (!viva.current) return
    if (lectura.noVale) {
      setNoVale(lectura.noVale)
      return
    }
    if (avisoDeBloqueEquivocado(bloque, lectura.parece)) {
      setGuardada({ archivo, lectura })
      setPaso('equivocado')
      return
    }
    // (V125e §2) «Leyendo tu reserva…» se queda hasta que lo siguiente está listo para enseñarse: sin hueco en medio.
    await lectura.aplicar()
    onClose()
  }

  // El archivo que llega de otro bloque («Sí, en Alojamiento»): se lee sin volver a pedirlo.
  useEffect(() => {
    const llegado = useSubirReservaStore.getState().recoger(bloque)
    if (llegado) void procesar(llegado)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const subir = () => {
    if (cerrado) {
      abrirAvisoPase(clave, { destino: destino || undefined })
      return
    }
    // El selector de archivos se abre dentro del mismo toque (si no, el iPhone lo bloquea).
    if (ref.current) {
      ref.current.value = ''
      ref.current.click()
    }
  }

  // El input vive fuera de la hoja para que siga montado mientras se lee.
  const input = <input ref={ref} type="file" accept="application/pdf,image/*" multiple hidden data-subir-reserva-archivo={bloque} onChange={(e) => { const elegidos = e.target.files; if (elegidos?.[0]) void import('../../../lib/billeteLeer').then(async (m) => { const f = m.conCapturas(elegidos)!; if (!(await desviarSiNoEsDeAqui(f, bloque))) procesar(f) }) }} />

  if (noVale) return <>{input}<HojaPapelNoCuadra datos="puerta" titulo={noVale.titulo} gris={noVale.gris} lineas={noVale.lineas} onClose={onClose} /></>

  if (paso === 'leyendo') return <>{input}<LeyendoTuReserva /></>

  if (paso === 'equivocado' && aviso && guardada) {
    return (
      <>
        {input}
        <HojaAbajo titleId="hoja-reserva-equivocada" onClose={() => { guardada.lectura.aplicar(); onClose() }} capa={125}>
          <div data-hoja-reserva-equivocada={aviso.tipo} className="flex flex-col gap-3">
            <h2 data-titulo-de-hoja="1" id="hoja-reserva-equivocada" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.1] text-text">
              {aviso.frase}
            </h2>
            <p className="m-0 text-[15px] leading-[1.45] text-text/70">{aviso.pregunta}</p>
            <div className="mt-2 flex gap-2.5">
              <button type="button" data-equivocada-si onClick={() => { const a = guardada.archivo; onClose(); alIrAOtroBloque?.(aviso.tipo, a) }} className="h-[54px] min-w-0 flex-1 rounded-[18px] px-2 text-[15px] font-bold" style={{ ...BOTON_ORO, border: 'none' }}>
                {aviso.si}
              </button>
              <button type="button" data-equivocada-no onClick={() => { guardada.lectura.aplicar(); onClose() }} className="h-[54px] min-w-0 flex-1 rounded-[18px] px-2 text-[15px] font-bold" style={BOTON_CLARO}>
                No
              </button>
            </div>
          </div>
        </HojaAbajo>
      </>
    )
  }

  return (
    <>
      {input}
      <HojaAbajo titleId="hoja-subir-reserva" onClose={onClose} capa={118}>
        <div data-hoja-subir-reserva={bloque} className="flex flex-col gap-3.5">
          {/* (V111c, Design S) El círculo de mármol con el icono del tipo, la etiqueta en dorado y el título. */}
          <CabeceraDeFormulario icono={ICONO_DE_BLOQUE[bloque]} kicker={kicker} titulo={titulo} id="hoja-subir-reserva" tamano={26} />
          <BotonesDeAnadir clave={clave} sinPase={cerrado} datosSubir={{ 'data-subir-reserva': '' }} datosEscribir={{ 'data-subir-reserva-mano': '' }} onSubir={subir} onEscribir={() => { onMano(); onClose() }} />
          {buscar && (
            <button type="button" onClick={() => { buscar(); onClose() }} data-subir-reserva-buscar className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[18px] px-2 text-[15px] font-bold" style={BOTON_CLARO}>
              <Icono nombre="lupa" size={15} />
              Buscar vuelo
            </button>
          )}
          {extra}
        </div>
      </HojaAbajo>
    </>
  )
}
