import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { CruzDeHoja } from '../ui/CruzDeHoja'
import { BOTON_ORO } from '../ui/botonesOro'
import { Icono } from '../ui/Icono'
import { IconoReorganizar } from '../reorganizar/IconoReorganizar'
import { bloquearScroll } from '../../lib/capasSeguras'
import { nombreDelPase } from '../../lib/nombrePase'
import { FlechaVolverFlotante } from '../ui/FlechaVolverFlotante'
import { ICONOS } from '../../lib/iconos'
import { ESQ_ALTO, ESQ_ANCHO, esquemaDelDia, minutosDeGanancia, type AristaDelEsquema, type DatosDeLaVentana, type EsquemaDelDia, type NodoDelEsquema } from '../../lib/ventanaDelPase'
import { ESTILO_TARJETA } from '../ui/marmol'
import { lugarCon } from '../../lib/articulos'

/**
 * (V103j, Eric; Design «Cabecera del día» › VENTANA 1-3 → V111d, Design «Mármol y oro» V1, V2 y V3) «VER CÓMO»: PANTALLA COMPLETA (mármol, con la X arriba a la derecha y la flecha de volver arriba a la izquierda desde la 2.ª pantalla). (V105d) Nunca se abre sola:
 * sale al tocar «Ver cómo» en la franja pegada a su parada. Tres pantallas que NO pasan solas (se deslizan, se tocan sus puntos), sin sonido, con [Ver el Pase …] (el único dorado) y «Ahora no» fijos abajo:
 *   1. «Así está tu día»: un mapa sencillo (el alojamiento, el centro con «N paradas» y el sitio de la entrada con su hora) con el recorrido de ahora y, debajo, los km y las horas.
 *   2. «Con el Pase …, tu día se ordena solo»: `Ahora` / `Con el pase` (interactivo): la ruta roja pasa a la dorada y sale «−0,8 km · −11 min».
 *   3. «Y no solo hoy»: las ventajas en tarjetas blancas.
 * Las cifras son las de verdad del día (`ventanaDelPase.ts`). Sin consultas.
 */

/** Lo que hay que arrastrar de lado para pasar de página. */
const DESLIZAR_PX = 40

const coma = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',').replace(/,0$/, '')
const horas = (min: number) => {
  const m = Math.round(min / 5) * 5
  return m < 60 ? `${m} min` : m % 60 === 0 ? `${m / 60} h` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`
}
const conMayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const sinArticulo = (t: string) => conMayuscula(t.replace(/^(el|la|los|las) /i, ''))

const ROJO = '#C2325A'
const ORO = '#B58A2E'

/** Un camino entre dos nodos; si el mismo par se recorre otra vez, se curva para no taparse. */
function trazo(a: { x: number; y: number }, b: { x: number; y: number }, veces: number): { d: string; medio: { x: number; y: number } } {
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2
  if (veces === 0) return { d: `M${a.x} ${a.y} L${b.x} ${b.y}`, medio: { x: mx, y: my } }
  const dx = b.x - a.x
  const dy = b.y - a.y
  const largo = Math.max(1, Math.hypot(dx, dy))
  const lado = veces % 2 === 1 ? 1 : -1
  const desvio = 56 * Math.ceil(veces / 2) * lado
  const cx = mx + (-dy / largo) * desvio
  const cy = my + (dx / largo) * desvio
  return { d: `M${a.x} ${a.y} Q${cx} ${cy} ${b.x} ${b.y}`, medio: { x: (a.x + 2 * cx + b.x) / 4, y: (a.y + 2 * cy + b.y) / 4 } }
}

/** El mapa sencillo de Design V1 y V2 (dibujo; las posiciones salen de las paradas reales del día). */
function MapaSencillo({ esquema, modo }: { esquema: EsquemaDelDia; modo: 'ahora' | 'con' }) {
  const { nodos } = esquema
  const aristas: AristaDelEsquema[] = modo === 'ahora' ? esquema.sin : esquema.con
  const fantasma = modo === 'con' ? esquema.sin.filter((a) => a.etiqueta === 'y otra vez' || a.etiqueta === 'vuelves') : []
  const color = modo === 'ahora' ? ROJO : ORO
  const E = nodos.E!
  const C = nodos.C!
  const sitioLargo = sinArticulo(esquema.sitio)
  const sitio = sitioLargo.length > 16 ? `${sitioLargo.slice(0, 15).trimEnd()}…` : sitioLargo
  return (
    <svg data-mapa-del-pase={modo} viewBox={`0 0 ${ESQ_ANCHO} ${ESQ_ALTO}`} className="block w-full shrink-0 rounded-[28px]" style={{ maxHeight: 'min(40vh, max(120px, 100vh - 520px))', ...ESTILO_TARJETA, background: 'var(--marmol-crema)' }} aria-hidden="true">
      <path d="M-10 70 C 40 90, 70 60, 110 120 S 80 240, 70 320" fill="none" stroke="#CFE2EB" strokeWidth="22" strokeLinecap="round" />
      <path d="M0 215 L340 235 M0 110 L340 98 M205 0 L222 300 M110 0 L96 300" stroke="#EFE4CF" strokeWidth="9" fill="none" />
      {fantasma.map((a, i) => {
        const [A, B] = [nodos[a.de], nodos[a.a]]
        return A && B ? <path key={`f${i}`} d={trazo(A, B, a.veces).d} fill="none" stroke={ROJO} strokeOpacity=".3" strokeWidth="2.6" strokeDasharray="6 6" strokeLinecap="round" /> : null
      })}
      {aristas.map((a, i) => {
        const [A, B] = [nodos[a.de], nodos[a.a]]
        if (!A || !B) return null
        const t = trazo(A, B, a.veces)
        return modo === 'ahora' ? (
          <path key={i} data-camino="ahora" d={t.d} fill="none" stroke={color} strokeWidth="3" strokeDasharray="7 6" strokeLinecap="round" />
        ) : (
          <path key={i} data-camino="con" d={t.d} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" pathLength={1} className="vp-dibuja" />
        )
      })}
      {aristas.map((a, i) => {
        const [A, B] = [nodos[a.de], nodos[a.a]]
        if (!A || !B || !a.etiqueta) return null
        const m = trazo(A, B, a.veces).medio
        const texto = a.etiqueta === 'vuelves' ? '↩ vuelves' : a.etiqueta === 'y otra vez' ? '↩ y otra vez' : a.etiqueta === 'vas' ? '↗ vas' : 'una sola vez'
        const ancho = texto.length * 6.6 + 18
        return (
          <g key={`e${i}`} data-etiqueta-de-camino={a.etiqueta} transform={`translate(${Math.round(m.x)} ${Math.round(m.y)})`}>
            <rect x={-ancho / 2} y="-11" width={ancho} height="22" rx="11" fill={modo === 'ahora' ? '#FBE0E6' : '#FBF2DA'} />
            <text y="4.5" textAnchor="middle" fontSize="12" fontWeight="700" fill={modo === 'ahora' ? ROJO : '#8E6820'}>
              {texto}
            </text>
          </g>
        )
      })}
      {nodos.H && <Nodo tipo="H" p={nodos.H} />}
      <Nodo tipo="C" p={C} etiqueta={String(esquema.paradas)} />
      <Nodo tipo="E" p={E} etiqueta={esquema.hora ?? ''} sitio={sitio} />
    </svg>
  )
}

function Nodo({ tipo, p, etiqueta, sitio }: { tipo: NodoDelEsquema; p: { x: number; y: number }; etiqueta?: string; sitio?: string }) {
  if (tipo === 'C')
    return (
      <g data-nodo-centro transform={`translate(${p.x} ${p.y})`}>
        <circle r="36" fill="#FFFDF9" stroke="#E7D6A8" strokeWidth="2.5" />
        <text y="4" textAnchor="middle" fontSize="30" fill="#1C2230" fontFamily="'Fraunces','Georgia',serif">
          {etiqueta}
        </text>
        <text y="21" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#8E6820">
          {Number(etiqueta) === 1 ? 'parada' : 'paradas'}
        </text>
        <text x="46" y="4" fontSize="12.5" fontWeight="700" fill="#4A3510">
          Centro
        </text>
      </g>
    )
  if (tipo === 'H')
    return (
      <g data-nodo-hotel transform={`translate(${p.x} ${p.y})`}>
        <circle r="21" fill="#FFFDF9" stroke="#E7D6A8" strokeWidth="2" />
        <g transform="translate(-10 -10) scale(.84)" fill="none" stroke="#A98543" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d={ICONOS.cama} />
        </g>
        <text y="38" textAnchor="middle" fontSize="12" fontWeight="700" fill="#4A3510">
          Hotel
        </text>
      </g>
    )
  return (
    <g data-nodo-entrada transform={`translate(${p.x} ${p.y})`}>
      <circle r="26" fill="#C99A44" stroke="#FFFDF9" strokeWidth="3.5" />
      <g transform="translate(-11 -11) scale(.92)" fill="none" stroke="#4A3510" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d={ICONOS.reservas} />
      </g>
      {etiqueta && (
        <g data-hora-de-la-reserva transform="translate(0 44)">
          <rect x="-30" y="-11" width="60" height="22" rx="7" fill="#1C2230" />
          <text y="4.5" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#F3D88F" fontFamily="'Geist Mono',monospace">
            {etiqueta}
          </text>
        </g>
      )}
      {sitio && (
        <text y="73" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#4A3510">
          {sitio}
        </text>
      )}
    </g>
  )
}

function Ventaja({ titulo, linea, icono }: { titulo: string; linea: string; icono: ReactNode }) {
  return (
    <div data-ventaja className="flex shrink-0 items-center gap-3.5 rounded-[26px] px-4 py-3.5" style={ESTILO_TARJETA}>
      <span aria-hidden="true" className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full" style={{ background: 'var(--marmol-icono-fondo)', boxShadow: 'inset 0 0 0 1px var(--marmol-icono-linea)', color: 'var(--marmol-icono)' }}>
        {icono}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-display text-[21px] leading-[1.1] text-text">{titulo}</span>
        <span className="text-[13.5px] font-medium leading-[1.25] text-[#6B6F78]">{linea}</span>
      </span>
    </div>
  )
}

const ESTILOS = `
.vp-dibuja{stroke-dasharray:1;animation:vpDibuja 1.4s ease-in-out .1s both}
.vp-gana{animation:vpGana .5s ease-out .5s both}
@keyframes vpDibuja{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes vpGana{from{opacity:0;transform:scale(.8)}to{opacity:1;transform:scale(1)}}
@media (max-height:700px){[data-ventana-del-pase] h2{font-size:27px;margin-top:6px}[data-paginas-del-pase]>div{gap:8px;padding-top:4px}[data-ventaja]{padding-top:9px;padding-bottom:9px}}
@media (prefers-reduced-motion:reduce){.vp-dibuja,.vp-gana{animation:none!important}}
`

/** La pantalla en sí (también la usa el estudio de sonidos, con un día de ejemplo). */
export function VentanaDelPase({ datos, onCerrar, onVerPase }: { datos: DatosDeLaVentana; onCerrar: () => void; onVerPase: () => void }) {
  const [pagina, setPagina] = useState(0)
  const [modo, setModo] = useState<'ahora' | 'con'>('con')
  useEffect(() => bloquearScroll(), [])
  const irA = (n: number) => setPagina(Math.max(0, Math.min(2, n)))
  // Deslizar de lado: adelante o atrás. Tocar la página sigue pasando a la siguiente, como antes.
  const desde = useRef<{ x: number; y: number } | null>(null)
  const deslizado = useRef(false)
  const alBajar = (e: PointerEvent) => {
    desde.current = { x: e.clientX, y: e.clientY }
    deslizado.current = false
  }
  const alSubir = (e: PointerEvent) => {
    const d = desde.current
    desde.current = null
    if (!d) return
    const dx = e.clientX - d.x
    if (Math.abs(dx) < DESLIZAR_PX || Math.abs(dx) < Math.abs(e.clientY - d.y)) return
    deslizado.current = true
    irA(pagina + (dx < 0 ? 1 : -1))
  }
  const pase = nombreDelPase(datos.ciudad)
  const esquema = esquemaDelDia(datos)
  const titulo = pagina === 0 ? 'Así está tu día' : pagina === 1 ? `Con el ${pase}, tu día se ordena solo` : 'Y no solo hoy'
  const sitio = datos.sitio ?? 'la entrada'
  const plural = /^(los|las) /i.test(sitio)
  return (
    <div role="dialog" aria-modal="true" aria-label={titulo} data-ventana-del-pase={pagina + 1} data-pantalla-completa className="bg-marmol fixed inset-0 z-[120] flex justify-center overflow-hidden">
      <style>{ESTILOS}</style>
      <div className="relative flex w-full max-w-[430px] flex-col px-5" style={{ paddingTop: 'max(env(safe-area-inset-top), 14px)', paddingBottom: 'max(env(safe-area-inset-bottom), 14px)' }}>
        <div className="flex min-h-12 shrink-0 items-center justify-between">
          {pagina > 0 ? <FlechaVolverFlotante datos="ventana-del-pase" onClick={() => irA(pagina - 1)} /> : <span />}
          <CruzDeHoja enLinea onCerrar={onCerrar} />
        </div>
        {/* Deslizando (o tocando) se pasa de página. Sin scroll; solo si en un móvil pequeño no cabe, se baja dentro de la página. */}
        <div
          data-paginas-del-pase
          className="flex min-h-0 flex-1 touch-pan-y select-none flex-col overflow-y-auto"
          onPointerDown={alBajar}
          onPointerUp={alSubir}
          onClick={(e) => {
            // Un deslizamiento no cuenta como toque, y los botones ya hacen lo suyo.
            if (deslizado.current || (e.target as HTMLElement).closest('button')) return
            irA(pagina + 1)
          }}
        >
          <h2 className="mt-2 shrink-0 font-display text-[36px] leading-[1.02] text-text">{titulo}</h2>
          {pagina === 0 && (
            <div className="flex flex-1 flex-col gap-3.5 pt-3">
              <p data-subtitulo-del-pase className="shrink-0 text-[16px] font-medium leading-[1.3] text-[#6B6F78]">
                {`${conMayuscula(sitio)} ${plural ? 'tienen' : 'tiene'} hora fija${esquema.hora ? ', a las ' : '.'}`}
                {esquema.hora && <b className="text-text">{esquema.hora}</b>}
                {esquema.hora && '.'}
                {datos.vueltas.length > 0 ? ' Tu ruta tiene que ir y volver.' : ''}
              </p>
              <MapaSencillo esquema={esquema} modo="ahora" />
              <div className="flex shrink-0 flex-col items-center gap-2">
                <div data-numeros-del-dia className="flex items-baseline gap-3 whitespace-nowrap font-display leading-none" style={{ color: ROJO }}>
                  <span className={datos.enCoche ? 'text-[38px]' : 'text-[46px]'}>{`${coma(datos.km)} km`}</span>
                  <span className="text-[30px] text-[#C9B79A]">·</span>
                  <span className={datos.enCoche ? 'text-[38px]' : 'text-[46px]'}>{horas(datos.duracionMin)}</span>
                </div>
                {(datos.vueltas.length > 0 || datos.enCoche) && (
                  <span data-vueltas-atras className="flex items-center gap-1 rounded-full px-3 py-1.5 text-[14px] font-bold" style={{ background: '#FBE0E6', color: ROJO }}>
                    {[datos.enCoche ? 'En coche' : null, datos.vueltas.length > 0 ? `↩ ${datos.vueltas.length} ${datos.vueltas.length === 1 ? 'vuelta atrás' : 'vueltas atrás'}` : null].filter(Boolean).join(' · ')}
                  </span>
                )}
              </div>
            </div>
          )}
          {pagina === 1 && (
            <div className="flex flex-1 flex-col gap-3.5 pt-3">
              <div data-alternar-ahora-con className="flex shrink-0 rounded-full p-1" style={{ background: '#FFFFFF', boxShadow: 'var(--tarjeta-sombra)' }}>
                {(['ahora', 'con'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    data-modo-del-mapa={m}
                    aria-pressed={modo === m}
                    onClick={() => setModo(m)}
                    className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full text-[16px] font-bold"
                    style={modo === m ? { background: 'var(--azul-noche-degradado)', color: 'var(--oro-sobre-noche)' } : { color: '#8A8F98' }}
                  >
                    {modo === m && m === 'con' && <Icono nombre="hecho" size={15} grosor={2.4} />}
                    {m === 'ahora' ? 'Ahora' : 'Con el pase'}
                  </button>
                ))}
              </div>
              <MapaSencillo key={modo} esquema={esquema} modo={modo} />
              {modo === 'con' ? (
                <>
                  <div data-ganancia className="vp-gana relative z-[1] flex h-[58px] shrink-0 items-center gap-3 self-center whitespace-nowrap rounded-full px-7 font-display text-[30px] leading-none text-[#3B2A0C]" style={{ background: 'linear-gradient(135deg,#FBF0D6,#F3E2B0)', boxShadow: '0 14px 26px -14px rgba(110,80,24,.8),0 0 0 4px #FFF8EC' }}>
                    {datos.gananciaKm >= 0.1 && (
                      <>
                        {`−${coma(datos.gananciaKm)} km`}
                        <span className="opacity-45">·</span>
                      </>
                    )}
                    {`−${minutosDeGanancia(datos.gananciaMin)}`}
                  </div>
                  <p className="shrink-0 text-center text-[15px] font-medium leading-[1.3] text-[#6B6F78]">
                    {datos.vueltas.length > 0 ? `Vas ${/^el /i.test(sitio) ? sitio.replace(/^el /i, 'al ') : `a ${sitio}`} ` : 'Tu día queda '}
                    <b className="text-[#8E6820]">{datos.vueltas.length > 0 ? 'una sola vez' : 'en el orden que mejor encaja'}</b>
                    {datos.vueltas.length > 0 ? ', sin volver atrás.' : '.'}
                  </p>
                </>
              ) : (
                <div className="flex shrink-0 flex-col items-center gap-1">
                  <div className="flex items-baseline gap-3 whitespace-nowrap font-display leading-none" style={{ color: ROJO }}>
                    <span className="text-[34px]">{`${coma(datos.km)} km`}</span>
                    <span className="text-[26px] text-[#C9B79A]">·</span>
                    <span className="text-[34px]">{horas(datos.duracionMin)}</span>
                  </div>
                  <span className="text-[14px] font-medium text-[#6B6F78]">Tu día, como está ahora</span>
                </div>
              )}
            </div>
          )}
          {pagina === 2 && (
            <div className="flex flex-1 flex-col gap-3 pt-3">
              <p className="shrink-0 text-[16px] font-medium text-[#6B6F78]">{`Con el ${pase}, todo el viaje:`}</p>
              <Ventaja titulo="Se adapta a tus vuelos" linea="Llegues a la hora que llegues" icono={<Icono nombre="avion" size={22} />} />
              <Ventaja titulo="Empieza donde duermes" linea="Tu ruta sale de tu hotel" icono={<Icono nombre="cama" size={22} />} />
              <Ventaja titulo="Reorganiza tu día en un toque" linea="Si cambias algo, se recoloca solo" icono={<IconoReorganizar tam={22} />} />
              <Ventaja titulo="Escucha la historia de cada sitio" linea="Todas las historias, sin límite" icono={<Icono nombre="seguir" size={20} />} />
              {/* (V112b, Eric) Las 5 tarjetas de Design: vuelve «Gana todas tus gemas» (es del pase). */}
              <Ventaja titulo="Gana todas tus gemas" linea={`Y la medalla ${lugarCon('de', datos.ciudad)}`} icono={<Icono nombre="gema" size={22} />} />
              <span className="mt-1 text-center font-display text-[24px] italic leading-[1.1] text-[#8E6820]">Y mucho más…</span>
            </div>
          )}
        </div>
        <div className="flex shrink-0 justify-center gap-1 pb-1 pt-1">
          {[0, 1, 2].map((i) => (
            <button key={i} type="button" data-punto-de-pagina={i + 1} aria-label={`Página ${i + 1} de 3`} aria-current={i === pagina ? 'step' : undefined} onClick={() => irA(i)} className="flex h-6 w-6 items-center justify-center">
              <span className={`block h-2 rounded-full transition-all ${i === pagina ? 'w-5' : 'w-2 bg-text/[.18]'}`} style={i === pagina ? { background: 'var(--dorado-pestana)' } : undefined} />
            </button>
          ))}
        </div>
        <button type="button" data-ver-el-pase onClick={onVerPase} className="h-14 shrink-0 rounded-[18px] text-[16.5px] font-bold transition-transform active:scale-[.98]" style={{ ...BOTON_ORO, border: 'none' }}>
          {`Ver el ${pase}`}
        </button>
        <button type="button" data-ahora-no onClick={onCerrar} className="mt-1 h-[42px] shrink-0 text-[14.5px] font-semibold text-[#6B6F78]">
          Ahora no
        </button>
      </div>
    </div>
  )
}
