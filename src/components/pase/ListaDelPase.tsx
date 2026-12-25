import { tituloDeHoja } from '../ui/tituloDeHoja'
import { FONDO_DE_HOJA } from '../ui/fondoDeHoja'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import textos from '../../../data/pase/textos.json'
import preciosDelPase from '../../../data/pase/precios.json'
import { configDelPase, crearPagoDelPase, irAPagar, type ConfigPase, type PlanDePrecios } from '../../lib/pagoPase'
import { accesoLibre, usePaseEstado } from '../../lib/paseEstado'
import { nombreDeMoneda } from '../../lib/dinero'
import { guardarMoneda, monedaGuardada, monedaUsable, textoEnMoneda } from '../../lib/precioMoneda'
import { hojaCuantosSois } from '../../lib/precioPelicula'
import { monedaDelViajero, useCambio } from '../../lib/useMoneda'
import { monedaElegida } from '../../lib/moneda'
import { nombreDelPase } from '../../lib/nombrePase'
import { cargarDestinosCurados } from '../../lib/destinosCurados'
import { diaYNumero, diasEntre, DIAS_ANTES_DE_LA_PRUEBA } from '../../lib/diaDePrueba'
import { useRouteStore } from '../../store/useRouteStore'
import { fechasDelViaje, hoyLocal } from '../logros/visto/fechas'
import { PAGINAS_DEL_LIBRO } from './libro/paginasDelLibro'
import { PAIS_DE_DESTINO, paginaDelViaje, type ContextoDelLibro } from './libro/ejemplosDelDestino'
import { ANCHO_DE_DISENO, BarraDeAbajo, PaginaDelLibro, Portada, PuntosDePagina, TOTAL_DE_PAGINAS, type PrecioDeLaPortada } from './libro/PiezasDelLibro'
import { CruzDeHoja } from '../ui/CruzDeHoja'
import { TiradorDeHoja } from '../ui/TiradorDeHoja'
import { DORADO } from '../ui/botonesOro'
import { PrivacidadScreen } from '../cuenta/PrivacidadScreen'

/**
 * EL PASE, COMO UN LIBRO (V111i; Design «Pase como libro», aprobado por Eric el 21-dic). Sustituye a la lista por puntos de la 10N11: una PORTADA (la tarjeta del pase, el día de prueba si lo hay, los tres precios y «Lo que incluye») y
 * 11 PÁGINAS que se pasan deslizando de lado o con las flechas ‹ ›. Abajo, siempre, «Pase Roma · Desliza para ver más · n/12» y [Conseguir el pase · 6,99 €]; arriba, los puntos y la X (vuelve a donde se estaba).
 * Lo abre SIEMPRE todo lo que abre el pase (`abrirPase()`: candados, pastilla de RUTA, avisos, cajas…), por la portada. Los textos y los dibujos son los de Design (`libro/paginasDelLibro.ts`, generado); solo cambian el destino, el país,
 * las fechas del viaje y los ejemplos de cada destino (`libro/ejemplosDelDestino.ts`).
 *   · `desde="lista"`: el libro (las 3 primeras veces); `"compra"` (V121a §5: desde la 4.ª): directo «¿Cuántos sois?», con «Ver todo lo que incluye» para ir al libro.
 *   · Los precios (los de la portada y los de «¿Cuántos sois?») son los de la app (data/pase/precios.json, que da el servidor). [Conseguir el pase] abre «¿Cuántos sois?» con el pase elegido y [Comprar] crea el pago como siempre: ningún cobro nuevo.
 *   · Con el pase comprado: «✓ Tu Pase Roma está activo» en la portada, sin precios ni botón; las páginas se pasan igual.
 *   · El día de prueba (portada B1): el que dice el servidor (`pase.prueba`, el que elige `diaDePrueba.ts`); sin prueba, o ya usada (A), sin tarjeta. Consultas nuevas a Supabase: ninguna (la lista de destinos, solo para el país, ya la pide la app una vez: `cargarDestinosCurados`).
 */
const CREMA = '#FBF3E2'
const MONO = "'Geist Mono',monospace"
const SERIF = "'Instrument Serif',serif"

const sinMovimiento = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function ListaDelPase({ destino, tripId, desde, onCerrar, configInicial = null }: { destino: string; tripId: string | null; desde: 'lista' | 'compra'; onCerrar: () => void; configInicial?: ConfigPase | null }) {
  const [config, setConfig] = useState<ConfigPase | null>(configInicial)
  const [error, setError] = useState<string | null>(null)
  const route = useRouteStore((st) => st.route)
  const cambio = useCambio()
  const [codigoMoneda, setCodigoMoneda] = useState<string>(() => monedaElegida() ?? monedaGuardada() ?? monedaDelViajero(route))
  const moneda = monedaUsable(codigoMoneda, cambio?.tasas)
  const [hoja, setHoja] = useState<'' | 'buy' | 'cur'>(desde === 'compra' ? 'buy' : '')
  // (V121a §5) Abierto directo en los precios: la × y tocar fuera cierran todo (no enseñan el libro); al libro se va con «Ver todo lo que incluye».
  const [soloPrecios, setSoloPrecios] = useState(desde === 'compra')
  const cerrarPrecios = () => (soloPrecios ? onCerrar() : setHoja(''))
  const [n, setN] = useState(4)
  const [pagina, setPagina] = useState(0)
  const [elegido, setElegido] = useState<PrecioDeLaPortada['id']>('uno')
  const [ancho, setAncho] = useState(375)
  const [paisDeLaLista, setPaisDeLaLista] = useState<string | null>(null)
  const pase = usePaseEstado(tripId)
  // La pantalla «Privacidad y condiciones», abierta desde la línea legal, por encima de la hoja de compra; al cerrarla se vuelve a ella.
  const [legal, setLegal] = useState<'' | 'condiciones' | 'privacidad'>('')
  const ocupado = useRef(false)
  const libro = useRef<HTMLDivElement | null>(null)
  const raiz = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (configInicial) return undefined
    let vivo = true
    void configDelPase().then((c) => {
      if (vivo) setConfig(c)
    })
    return () => {
      vivo = false
    }
  }, [configInicial])

  // El país de «JUTRIP · ITALIA»: los de la app, al momento; otro destino, de la lista de destinos (ya pedida por la app: una sola vez, sin consulta nueva).
  useEffect(() => {
    if (PAIS_DE_DESTINO[destino.trim().toLowerCase()]) return undefined
    let vivo = true
    void cargarDestinosCurados()
      .then((l) => vivo && setPaisDeLaLista(l.find((d) => d.nombre.toLowerCase() === destino.trim().toLowerCase())?.pais ?? null))
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [destino])

  // El libro se ve igual en todos los móviles: Design lo dibujó a 343 px de ancho útil y aquí se ajusta (zoom) al ancho real.
  useEffect(() => {
    const el = raiz.current
    if (!el) return undefined
    const medir = () => setAncho(el.clientWidth || 375)
    medir()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null
    ro?.observe(el)
    return () => ro?.disconnect()
  }, [])

  const planes = config?.precios?.planes ?? []
  const planesVista: PlanDePrecios[] = planes.length > 0 ? planes : (preciosDelPase.planes as PlanDePrecios[])
  const nombre = nombreDelPase(destino)
  // (V103c) Con el cobro apagado (Edición Cero) no hay nada que comprar ni pase comprado: «Acceso completo».
  const libre = accesoLibre(pase)
  const conPase = pase.conPase || libre

  const comprar = async (plan: 'uno' | 'duo' | 'grupo', personas: number) => {
    if (ocupado.current || planes.length === 0) return
    ocupado.current = true
    setError(null)
    const r = await crearPagoDelPase({ destino, plan, personas, tripId })
    if (r.url) {
      irAPagar(r.url)
      return // (la app sale a la página de pago; al volver, PagoHost recoge el resultado)
    }
    ocupado.current = false
    setError(r.error)
  }

  const cuantos = hojaCuantosSois(planesVista, n, moneda)

  const monedas = ['EUR', ...Object.keys(cambio?.tasas ?? {}).sort()]
  if (codigoMoneda && !monedas.includes(codigoMoneda)) monedas.unshift(codigoMoneda)
  const activa = moneda?.codigo ?? 'EUR'
  // La elegida arriba del todo (con su borde de oro), luego el euro y el resto por orden.
  monedas.sort((x, y) => (x === activa ? -1 : y === activa ? 1 : x === 'EUR' ? -1 : y === 'EUR' ? 1 : x.localeCompare(y)))

  const redondo: CSSProperties = { width: 42, height: 42, borderRadius: '50%', background: '#FFFDF8', border: '1px solid rgba(28,34,48,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: "500 24px/1 'Geist'", cursor: 'pointer', color: '#1C2230' }

  // --- El libro ---
  const f = route && route.destination?.trim().toLowerCase() === destino.trim().toLowerCase() ? fechasDelViaje(route) : null
  const ctx: ContextoDelLibro = { destino, pais: PAIS_DE_DESTINO[destino.trim().toLowerCase()] ?? paisDeLaLista, inicio: f?.inicio ?? null, fin: f?.fin ?? null, accesoCompleto: libre }
  const paginas = PAGINAS_DEL_LIBRO.map((p) => paginaDelViaje(p, ctx))
  const en = (v: number) => textoEnMoneda(v, moneda)
  const uno = planesVista.find((p) => p.id === 'uno')
  const duo = planesVista.find((p) => p.id === 'duo')
  const grupo = planesVista.find((p) => p.id === 'grupo')
  const precios: PrecioDeLaPortada[] = [
    ...(uno ? [{ id: 'uno' as const, etiqueta: '1 PERSONA', precio: en(uno.precio_total ?? 0), sub: '' }] : []),
    ...(duo ? [{ id: 'duo' as const, etiqueta: 'DÚO', precio: en(duo.precio_total ?? 0), sub: '2 personas' }] : []),
    ...(grupo ? [{ id: 'grupo' as const, etiqueta: 'GRUPO', precio: en(grupo.precio_por_persona ?? 0), sub: 'por persona · todo el viaje' }] : []),
  ]
  const delElegido = precios.find((p) => p.id === elegido) ?? precios[0]
  const textoDelBoton = delElegido ? `Conseguir el pase · ${delElegido.precio}${delElegido.id === 'grupo' ? ' por persona' : ''}` : 'Conseguir el pase'
  // (B1) El día de prueba sin usar, de ESTE viaje y que aún no ha pasado: «El lunes 21, HOY completo y gratis.» (el día lo elige la app, diaDePrueba.ts). Sin él (A), sin tarjeta.
  const prueba = pase.prueba
  const diaDePrueba = !conPase && prueba?.estado === 'pendiente' && prueba.fecha && (!prueba.tripId || !tripId || prueba.tripId === tripId) && prueba.fecha.slice(0, 10) >= hoyLocal() && !(f?.inicio && diasEntre(hoyLocal(), f.inicio) > DIAS_ANTES_DE_LA_PRUEBA) ? `El ${diaYNumero(prueba.fecha.slice(0, 10))}, HOY completo y gratis.` : null

  const irA = (i: number) => {
    const el = libro.current
    const p = Math.max(0, Math.min(TOTAL_DE_PAGINAS - 1, i))
    setPagina(p)
    if (el) el.scrollTo({ left: p * el.clientWidth, behavior: sinMovimiento() ? 'auto' : 'smooth' })
  }
  const alDeslizar = () => {
    const el = libro.current
    if (!el || el.clientWidth === 0) return
    setPagina(Math.max(0, Math.min(TOTAL_DE_PAGINAS - 1, Math.round(el.scrollLeft / el.clientWidth))))
  }
  const alConseguir = () => {
    setN(elegido === 'uno' ? 1 : elegido === 'duo' ? 2 : Math.max(cuantos.desde, 3))
    setHoja('buy')
  }
  const zoom = Math.max(0.8, Math.min(1.15, (Math.min(ancho, 480) - 32) / ANCHO_DE_DISENO))
  const activo = conPase ? (
    <span data-pase-activo="1" style={{ minHeight: 52, borderRadius: 18, background: 'rgba(43,127,69,.12)', border: '1px solid #4FAE6B', color: '#1F6B3A', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 14px', font: "600 15px 'Geist'" }}>{libre ? '✓ Tienes acceso completo' : `✓ Tu ${nombre} está activo`}</span>
  ) : null

  useEffect(() => {
    const alTeclado = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && legal) return setLegal('')
      if (hoja || legal) return
      if (e.key === 'ArrowRight') irA(pagina + 1)
      else if (e.key === 'ArrowLeft') irA(pagina - 1)
      else if (e.key === 'Escape') onCerrar()
    }
    window.addEventListener('keydown', alTeclado)
    return () => window.removeEventListener('keydown', alTeclado)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagina, hoja, legal])

  return createPortal(
    <div ref={raiz} className="bg-marmol" data-lista-del-pase={desde} data-libro-del-pase="1" data-libro-pagina-actual={pagina} data-moneda={moneda?.codigo ?? 'EUR'} role="dialog" aria-modal="true" aria-label={libre ? 'Acceso completo' : nombre} style={{ position: 'fixed', inset: 0, /* (V103h) Por encima de las pantallas de logros (9000-9100): los candados de dentro abren esta página directamente. */ zIndex: 9400, color: '#1C2230', fontFamily: "'Geist',sans-serif" }}>
      <div style={{ position: 'absolute', inset: 0, maxWidth: 480, margin: '0 auto' }}>
        <div ref={libro} data-libro-paginas="1" onScroll={alDeslizar} style={{ position: 'absolute', inset: 0, display: 'flex', overflowX: 'auto', overflowY: 'hidden', scrollSnapType: 'x mandatory', scrollbarWidth: 'none', overscrollBehaviorX: 'contain', WebkitOverflowScrolling: 'touch' }}>
          {Array.from({ length: TOTAL_DE_PAGINAS }, (_, i) => (
            <section key={i} data-libro-pagina={i} aria-hidden={i === pagina ? undefined : true} style={{ flex: '0 0 100%', width: '100%', scrollSnapAlign: 'start', scrollSnapStop: 'always', overflowY: 'auto', overscrollBehavior: 'contain', padding: 'calc(env(safe-area-inset-top, 0px) + 68px) 0 calc(190px + env(safe-area-inset-bottom, 0px))', boxSizing: 'border-box' }}>
              <div style={{ width: ANCHO_DE_DISENO, margin: '0 auto', zoom, display: 'flex', flexDirection: 'column', gap: 14 }}>
                {i === 0 ? <Portada ctx={ctx} pase={nombre} diaDePrueba={diaDePrueba} precios={precios} elegido={elegido} onElegir={setElegido} activo={activo} irA={irA} /> : <PaginaDelLibro pagina={paginas[i - 1]!} />}
              </div>
            </section>
          ))}
        </div>
        {/* El borde del libro (Design): una sombra fina a la derecha, como las hojas que quedan por pasar. */}
        <span aria-hidden="true" style={{ position: 'absolute', right: 0, top: 340, width: 10, height: 90, borderRadius: '8px 0 0 8px', background: 'linear-gradient(90deg,rgba(255,254,251,0),rgba(255,254,251,.95))', boxShadow: '-4px 0 10px -6px rgba(70,50,15,.4)', pointerEvents: 'none', zIndex: 5 }} />
        <div style={{ position: 'absolute', left: 16, top: 'calc(env(safe-area-inset-top, 0px) + 29px)', zIndex: 10 }}>
          <PuntosDePagina actual={pagina} />
        </div>
        <CruzDeHoja onCerrar={onCerrar} estilo={{ right: 10, top: 'calc(env(safe-area-inset-top, 0px) + 8px)' }} datos={{ 'data-pelicula-cerrar': '1' }} />
        {/* (V121a §5) Con los precios abiertos, la barra del libro no se pone encima (tapaba el botón de pagar y «Ver todo lo que incluye»). */}
        {!(hoja && !conPase) && <BarraDeAbajo pagina={pagina} nombre={libre ? 'Acceso completo' : nombre} boton={conPase ? null : textoDelBoton} alAnterior={() => irA(pagina - 1)} alSiguiente={() => irA(pagina + 1)} alConseguir={alConseguir} />}
      </div>
      {hoja && !conPase && (
        <>
          <div onClick={cerrarPrecios} style={{ position: 'absolute', inset: 0, background: FONDO_DE_HOJA, zIndex: 15 }} />
          <div data-hoja-cuantos-sois="1" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 16, maxWidth: 480, margin: '0 auto', borderRadius: '32px 32px 0 0', background: CREMA, color: '#1C2230', padding: '14px 20px max(26px, env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 12, boxShadow: '0 -20px 40px rgba(0,0,0,.35)', maxHeight: '88%', overflowY: 'auto' }}>
            <TiradorDeHoja />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span data-titulo-de-hoja="1" style={tituloDeHoja(28)}>{hoja === 'cur' ? 'Moneda' : '¿Cuántos sois?'}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {hoja === 'buy' && (
                  <span className="zona-toque" role="button" onClick={() => setHoja('cur')} style={{ height: 32, padding: '0 11px 0 13px', borderRadius: 999, background: '#FFFDF8', border: '1px solid rgba(181,138,46,.5)', display: 'flex', alignItems: 'center', gap: 5, font: `700 12.5px ${MONO}`, letterSpacing: '.04em', color: '#6E5018', cursor: 'pointer' }}>
                    {activa}
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </span>
                )}
                <CruzDeHoja enLinea onCerrar={() => (hoja === 'cur' ? setHoja('buy') : cerrarPrecios())} />
              </span>
            </div>

            {hoja === 'cur' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '2px 2px 16px' }}>
                {monedas.map((k) => (
                  <div
                    key={k}
                    role="button"
                    data-moneda-opcion={k}
                    onClick={() => {
                      setCodigoMoneda(k)
                      guardarMoneda(k)
                      setHoja('buy')
                    }}
                    style={{ borderRadius: 16, padding: '13px 16px', display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', background: k === activa ? '#FBF3E2' : '#FFFDF8', border: k === activa ? '2px solid #B58A2E' : '1px solid rgba(28,34,48,.12)' }}
                  >
                    <b style={{ font: `700 14px ${MONO}`, minWidth: 42 }}>{k}</b>
                    <span style={{ flex: 1, font: "500 14.5px 'Geist'" }}>{nombreDeMoneda(k)}</span>
                    {k === activa && (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8E6820" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12l5 5 9-10" />
                      </svg>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, padding: '2px 0 6px' }}>
                  <span role="button" aria-label="Menos" onClick={() => setN(Math.max(1, n - 1))} style={redondo}>
                    −
                  </span>
                  <span style={{ minWidth: 90, textAlign: 'center', font: `400 40px/1 ${SERIF}` }}>{cuantos.personasTxt}</span>
                  <span role="button" aria-label="Más" onClick={() => setN(Math.min(cuantos.hasta, n + 1))} style={redondo}>
                    +
                  </span>
                </div>
                {cuantos.filas.map((f, k) => (
                  <div
                    key={f.plan}
                    role="button"
                    onClick={() => setN(k === 0 ? 1 : k === 1 ? 2 : Math.max(cuantos.desde, n))}
                    style={{ borderRadius: 18, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', background: k === cuantos.elegida ? '#FBF3E2' : '#FFFDF8', border: k === cuantos.elegida ? '2px solid #B58A2E' : '1px solid rgba(28,34,48,.12)' }}
                  >
                    <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <b style={{ font: "600 14.5px 'Geist'" }}>{f.t}</b>
                      <span style={{ font: "600 12px 'Geist'", color: '#6F4E37' }}>{f.sub}</span>
                      {f.save && <span style={{ font: "600 11.5px 'Geist'", color: '#2B7F45' }}>{f.save}</span>}
                    </span>
                    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1, flex: 'none' }}>
                      {f.old && <s style={{ font: "400 12px 'Geist'", color: 'rgba(28,34,48,.45)' }}>{f.old}</s>}
                      <b style={{ font: `400 21px/1.1 ${SERIF}`, whiteSpace: 'nowrap' }}>{f.p}</b>
                      {moneda && (
                        <span style={{ font: "500 11px 'Geist'", color: 'rgba(28,34,48,.5)', whiteSpace: 'nowrap' }}>
                          {f.old && <s>{f.olde}</s>} {f.pe}
                        </span>
                      )}
                    </span>
                  </div>
                ))}
                {textos.linea_legal_compra && (
                  <p data-linea-legal="1" style={{ margin: 0, textAlign: 'center', font: "400 11.5px/1.5 'Geist'", color: 'rgba(28,34,48,.55)' }}>
                    {textos.linea_legal_compra.split(/(Términos|Política de privacidad)/).map((trozo, i) =>
                      i % 2 === 0 ? (
                        trozo
                      ) : (
                        <button key={trozo} type="button" data-enlace-legal={trozo === 'Términos' ? 'condiciones' : 'privacidad'} onClick={() => setLegal(trozo === 'Términos' ? 'condiciones' : 'privacidad')} style={{ padding: 0, border: 'none', background: 'transparent', cursor: 'pointer', font: 'inherit', color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 2 }}>
                          {trozo}
                        </button>
                      ),
                    )}
                  </p>
                )}
                <span role="button" data-comprar="1" onClick={() => void comprar(cuantos.plan, cuantos.personas)} style={{ height: 50, borderRadius: 15, background: DORADO, color: '#4A3510', display: 'flex', alignItems: 'center', justifyContent: 'center', font: "700 15px 'Geist'", cursor: 'pointer', boxShadow: '0 10px 20px -12px rgba(110,80,24,.7),inset 0 1px 0 rgba(255,255,255,.55)' }}>
                  {cuantos.comprarTxt}
                </span>
                <span style={{ textAlign: 'center', font: "400 12px 'Geist'", color: 'rgba(28,34,48,.6)' }}>Se paga una vez y no caduca</span>
                {soloPrecios && (
                  <button
                    type="button"
                    data-ver-todo-lo-que-incluye="1"
                    onClick={() => {
                      setSoloPrecios(false)
                      setHoja('')
                    }}
                    style={{ alignSelf: 'center', minHeight: 36, padding: '0 14px', border: 'none', background: 'transparent', cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3, font: "600 13.5px 'Geist'", color: '#6E5018' }}
                  >
                    Ver todo lo que incluye
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}
      {legal && <PrivacidadScreen onVolver={() => setLegal('')} apartado={legal === 'condiciones' ? 'condiciones' : undefined} zIndex={9500} />}
      {error && (
        <p role="alert" data-error-compra style={{ position: 'absolute', left: 16, right: 16, bottom: 'max(16px, env(safe-area-inset-bottom))', zIndex: 30, margin: 0, padding: '10px 14px', borderRadius: 14, background: '#FBF3E2', color: '#B3261E', font: "500 13px/1.4 'Geist'", textAlign: 'center' }}>
          {error}
        </p>
      )}
    </div>,
    document.body,
  )
}
