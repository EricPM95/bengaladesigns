import { useRef, useState } from 'react'
import { ImagenConFundido } from '../../ui/ImagenConFundido'
import { avisarFallo } from '../../../lib/avisoDeFallo'
import { abrirPase } from '../../../lib/pago'
import { nombreDelPase } from '../../../lib/nombrePase'
import { borrarFoto, fotosDelSitio, subirFoto, urlParaMostrar, type FotoViaje } from '../../../lib/fotosViaje'
import { displayStopName } from '../../../lib/format'
import { usePagoActivo } from '../../../lib/pago'
import { useFotosViaje } from '../../../lib/useFotosViaje'
import { useRouteStore } from '../../../store/useRouteStore'
import { todayIso } from '../../../lib/dateRange'
import { puedeAnadirFotos } from '../../../lib/viajesPerfil'
import { HojaOpciones } from '../../ui/HojaOpciones'
import { AZUL_PASE, CandadoRedondo, SOMBRA_PASE } from '../../pase/Candado'
import { FotoEnGrande } from './FotoEnGrande'
import { DORADO } from '../../ui/botonesOro'

/**
 * «TUS RECUERDOS» EN LA FICHA DE UN SITIO (Tanda 10N6 §1f; `Piezas/Recuerdos Ficha`, propuesta A, con los textos de Eric del 27-oct).
 * Un bloque entre la cabecera de la ficha y las pestañas: sin fotos, «Tus recuerdos» + «Guarda tus fotos. Las verás también en tu álbum.» y el botón dorado [+ Añadir];
 * con fotos, sus miniaturas, «Tus recuerdos» + «3 fotos · También en tu álbum» y [Ver]. Al tocarlo se abre la hoja «Tus recuerdos».
 * (V103i, Design «Ficha de parada» › «TUS RECUERDOS») LA HOJA SOLO GUARDA FOTOS: «Tus fotos», las fotos en cuadritos y un cuadrito con «+» que abre el menú propio del móvil (Fototeca, Hacer foto, Seleccionar archivo: un selector de
 * imagen sin forzar la cámara). Se puede subir cualquier foto: no se mira ni el sitio ni la fecha, y NO da gemas ni emblemas (se ganan en HOY, con la cámara de viaje y con «Reclamar con tus fotos»).
 * Sin pase, una foto por sitio («Tus fotos · 0/1» y, con 1/1, un cuadrito con candado en lugar del «+»). En grande, papelera y cruz: borrar la quita también del álbum (son la misma foto, `trip_photos`).
 * Sale siempre; (V124f) antes de que empiece el viaje, con [+ Añadir] apagado (las fotos que ya hubiera se ven, no se borran).
 */

const ORO = DORADO
const ICONO_FOTOS = 'M8 8h12v12H8zM4 16V4h12M11 17l3-3.5 2.5 2.5 1.5-2 2 2.5'
/** Los cuadritos de la hoja (Design: 104×104, esquinas de 18). */
const CUADRITO = { width: 104, height: 104, borderRadius: 18 } as const
const CUADRITO_DE_RAYAS = { ...CUADRITO, border: '1.5px dashed rgba(142,104,32,.45)', background: '#FBF3E2' } as const

/** «1 foto» / «3 fotos». */
export const cuantasFotos = (n: number): string => `${n} ${n === 1 ? 'foto' : 'fotos'}`
/** La línea pequeña del bloque. */
export const lineaDeRecuerdos = (n: number): string => (n === 0 ? 'Guarda tus fotos. Las verás también en tu álbum.' : `${cuantasFotos(n)} · También en tu álbum`)

export function TusRecuerdos({ stopName, dayNumber }: { stopName: string; dayNumber: number | null }) {
  const route = useRouteStore((state) => state.route)
  const conPase = usePagoActivo()
  const { fotos } = useFotosViaje()
  const [abierta, setAbierta] = useState(false)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [grande, setGrande] = useState<FotoViaje | null>(null)
  // (V99) Lo que se borra desaparece en el toque; se borra por detrás y, si no se puede, vuelve.
  const [borradas, setBorradas] = useState<string[]>([])
  const selector = useRef<HTMLInputElement>(null)
  const simulada = useRouteStore((state) => state.dev_simulated_today_iso)
  // (V124f §1) Antes de que empiece el viaje, al tocar el [+ Añadir] apagado sale desde cuándo se puede.
  const [avisoDeFecha, setAvisoDeFecha] = useState(false)

  if (!route) return null
  const inicio = route.answers?.dateRange?.start ?? null
  const sePuede = puedeAnadirFotos(inicio, simulada ?? todayIso())
  const desde = inicio && !sePuede ? `Podrás añadirlas desde el ${new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${inicio}T12:00:00Z`))}` : ''
  /** Apagado (gris): todavía no hay nada que abrir. */
  const apagado = !sePuede
  // El día de las fotos: el de la ficha; si la ficha se abre fuera de un día (EXPLORAR), el día de la ruta donde ya está este sitio, o el primero.
  const dia =
    (dayNumber !== null ? route.days.find((d) => d.dayNumber === dayNumber) : undefined) ??
    route.days.find((d) => d.stops.some((s) => s.name === stopName)) ??
    route.days[0]
  if (!dia) return null
  void conPase
  const sinPase = false // (V114a) fotos sin límite también sin pase
  const delSitio = fotosDelSitio(fotos, dia.dayNumber, stopName).filter((f) => !borradas.includes(f.id))
  const n = delSitio.length
  const llena = sinPase && n >= 1
  const destino = route.destination
  const pase = nombreDelPase(destino)

  async function alElegir(event: React.ChangeEvent<HTMLInputElement>) {
    const elegidas = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (elegidas.length === 0 || !route || !dia || !sePuede) return
    // Sin pase, una sola por sitio (el selector ya no deja varias; por si el móvil las da igual, se guarda la primera).
    const archivos = sinPase ? elegidas.slice(0, 1) : elegidas
    setSubiendo(true)
    setError(null)
    let fallo: string | null = null
    for (const file of archivos) {
      // (V103i) Solo se guarda: ni se mira el sitio ni la fecha, ni se manda nada al servidor de los logros.
      const { error: motivo } = await subirFoto({ tripId: route.id, dayId: dia.id, dayNumber: dia.dayNumber, stopName, file }).catch(() => ({ error: 'No hemos podido guardar la foto. Inténtalo de nuevo.' }))
      if (motivo) fallo = motivo
    }
    setSubiendo(false)
    setError(fallo)
  }

  // Borrar es borrar la foto del viaje (`trip_photos`): desaparece de aquí y del álbum. Lo que ya se ganó con ella se queda.
  async function borrar(foto: FotoViaje) {
    setGrande(null)
    setBorradas((q) => [...q, foto.id])
    const motivo = await borrarFoto(foto)
    if (!motivo) return
    setBorradas((q) => q.filter((id) => id !== foto.id))
    avisarFallo(motivo)
  }

  // La página del pase se abre debajo de las hojas: se cierra la hoja antes.
  function verElPase() {
    setAbierta(false)
    abrirPase(destino)
  }

  const miniaturas = delSitio.slice(0, 3)

  return (
    <>
      <div
        data-tus-recuerdos={n > 0 ? 'con-fotos' : 'sin-fotos'}
        className="flex items-center gap-3 rounded-[20px] bg-[#FFFDF8] py-2 pl-3 pr-2.5"
        style={{ minHeight: 62, border: '1px solid rgba(181,138,46,.45)', boxShadow: '0 8px 16px -12px rgba(60,40,10,.45)' }}
      >
        {n === 0 ? (
          <span aria-hidden="true" className="flex h-10 w-10 flex-none items-center justify-center rounded-[13px]" style={{ background: '#FBF3E2' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
              <path d={ICONO_FOTOS} />
            </svg>
          </span>
        ) : (
          <span aria-hidden="true" className="flex flex-none items-center pl-2">
            {miniaturas.map((foto, i) => (
              <span key={foto.id} data-miniatura-recuerdo className="relative block h-8 w-8 flex-none overflow-hidden bg-bg-hover" style={{ borderRadius: 11, border: '2px solid #FFFDF8', marginLeft: i === 0 ? 0 : -9 }}>
                {urlParaMostrar(foto) ? <ImagenConFundido src={urlParaMostrar(foto)} fondo="transparent" /> : null}
              </span>
            ))}
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col gap-px">
          <span style={{ font: "600 14.5px 'Geist'", color: '#1C2230' }}>Tus recuerdos</span>
          <span data-recuerdos-linea style={{ font: "400 12.5px/1.3 'Geist'", color: 'rgba(28,34,48,.6)' }}>
            {n === 0 && apagado ? 'Guarda tus fotos desde el primer día del viaje. Las verás también en tu álbum.' : lineaDeRecuerdos(n)}
          </span>
          {avisoDeFecha && n === 0 && apagado && (
            <span role="status" data-recuerdos-desde style={{ font: "600 12px/1.3 'Geist'", color: '#9A7228' }}>
              {desde}
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={() => (n === 0 && apagado ? setAvisoDeFecha(true) : setAbierta(true))}
          aria-disabled={n === 0 && apagado ? true : undefined}
          data-recuerdos-abrir
          className="zona-toque flex h-[38px] flex-none items-center gap-[5px] rounded-full px-3.5 active:scale-[.98]"
          style={n === 0 && apagado ? { background: '#E9E6DF', color: '#8B867C', font: "700 13.5px 'Geist'" } : { background: ORO, color: '#4A3510', font: "700 13.5px 'Geist'", boxShadow: 'inset 0 1px 0 rgba(255,255,255,.55)' }}
        >
          {n === 0 ? (
            <>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Añadir
            </>
          ) : (
            'Ver'
          )}
        </button>
      </div>

      {abierta && (
        <HojaOpciones etiqueta={displayStopName(stopName)} titulo="Tus recuerdos" onCerrar={() => setAbierta(false)} datos="tus-recuerdos">
          <div className="flex flex-col gap-2">
            <span data-recuerdos-cuenta style={{ font: "600 12px 'Geist Mono',monospace", letterSpacing: '.2em', color: '#6F4E37', textTransform: 'uppercase' }}>
              Tus fotos · {sinPase ? `${Math.min(n, 1)}/1` : n}
            </span>
            {sinPase && n === 0 && (
              <button type="button" onClick={verElPase} data-recuerdos-pase="linea" data-linea-pase="recuerdos" className="zona-toque flex w-full items-center gap-3 border-0 text-left" style={{ padding: '13px 14px', borderRadius: 20, background: AZUL_PASE, boxShadow: SOMBRA_PASE, font: "400 14px/1.45 'Geist'", color: 'rgba(251,243,226,.88)' }}>
                <CandadoRedondo diametro={30} />
                <span className="min-w-0 flex-1">
                  Guarda recuerdos ilimitados con el <b style={{ color: '#F3D88F', fontWeight: 700 }}>{pase}</b>
                </span>
              </button>
            )}
          </div>
          <div data-recuerdos-rejilla className="flex flex-wrap gap-2.5">
            {delSitio.map((foto) => (
              <button key={foto.id} type="button" data-foto-recuerdo onClick={() => setGrande(foto)} aria-label="Ver la foto en grande" className="relative block flex-none overflow-hidden bg-bg-hover" style={{ ...CUADRITO, border: 0, boxShadow: '0 8px 16px -12px rgba(28,34,48,.5)' }}>
                {urlParaMostrar(foto) ? <ImagenConFundido src={urlParaMostrar(foto)} fondo="transparent" loading="lazy" /> : null}
              </button>
            ))}
            {llena ? (
              <button type="button" onClick={verElPase} data-recuerdos-pase="cuadrito" className="flex flex-none flex-col items-center justify-center gap-[7px] px-2 text-center" style={{ ...CUADRITO_DE_RAYAS, font: "600 12px/1.25 'Geist'", color: '#8E6820' }}>
                <CandadoRedondo diametro={30} />
                <span>
                  Más fotos con el <u>{pase}</u>
                </span>
              </button>
            ) : (
              <button type="button" onClick={() => (apagado ? setAvisoDeFecha(true) : selector.current?.click())} data-recuerdos-mas aria-label="Añadir una foto" aria-disabled={apagado ? true : undefined} disabled={subiendo} className="flex flex-none items-center justify-center disabled:opacity-60" style={apagado ? { ...CUADRITO, border: '1.5px dashed rgba(28,34,48,.25)', background: '#EFEDE8' } : CUADRITO_DE_RAYAS}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={apagado ? '#8B867C' : '#B58A2E'} strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
            )}
          </div>
          {avisoDeFecha && apagado && (
            <p role="status" data-recuerdos-desde className="px-1 text-[12.5px] font-semibold" style={{ color: '#9A7228' }}>
              {desde}
            </p>
          )}
          {subiendo && (
            <p data-recuerdos-subiendo className="px-1 text-[13px] text-text-soft">
              Subiendo…
            </p>
          )}
          {error && (
            <p role="alert" data-recuerdos-error className="px-1 text-[13px] leading-snug text-text-soft">
              {error}
            </p>
          )}
        </HojaOpciones>
      )}
      {/* El menú propio del móvil (sin `capture`): Fototeca, Hacer foto o Seleccionar archivo. */}
      <input ref={selector} type="file" accept="image/*" multiple={!sinPase} onChange={alElegir} className="hidden" data-recuerdos-entrada="foto" />
      <FotoEnGrande foto={grande} onCerrar={() => setGrande(null)} onBorrar={(f) => void borrar(f)} />
    </>
  )
}
