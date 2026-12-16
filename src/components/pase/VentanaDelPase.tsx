import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { CruzDeHoja } from '../ui/CruzDeHoja'
import { BOTON_CLARO, BOTON_ORO } from '../ui/botonesOro'
import { FONDO_DE_HOJA } from '../ui/fondoDeHoja'
import { Icono } from '../ui/Icono'
import { IconoReorganizar } from '../reorganizar/IconoReorganizar'
import { bloquearScroll } from '../../lib/capasSeguras'
import { nombreDelPase } from '../../lib/nombrePase'
import { FlechaVolverFlotante } from '../ui/FlechaVolverFlotante'
import { minutosDeGanancia, type DatosDeLaVentana, type PuntoDeLaVentana } from '../../lib/ventanaDelPase'

/**
 * (V103j, Eric; Design «Cabecera del día» › VENTANA 1-3) LA VENTANA QUE ENSEÑA EL PASE. (V105d) Nunca se abre sola: sale al tocar «Ver cómo» en la franja del día. Tres páginas que NO pasan solas:
 * se deslizan adelante y atrás (o se tocan sus botones y puntos), con flecha de volver y cruz, sin sonido, y [Ver el Pase …] y «Ahora no» fijos abajo. Los números son los del día del viajero (`ventanaDelPase.ts`). Sin consultas.
 */

/** Lo que hay que arrastrar de lado para pasar de página. */
const DESLIZAR_PX = 40

const coma = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',').replace(/,0$/, '')
const horas = (min: number) => {
  const m = Math.round(min / 5) * 5
  return m < 60 ? `${m} min` : m % 60 === 0 ? `${m / 60} h` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`
}

const ANCHO = 340
const ALTO = 290

/** Las coordenadas de las paradas en el recuadro del mapa, sin deformar. */
function enElMapa(puntos: PuntoDeLaVentana[]) {
  const margen = 30
  const latMedia = puntos.reduce((n, p) => n + p.lat, 0) / puntos.length
  const k = Math.cos((latMedia * Math.PI) / 180)
  const xs = puntos.map((p) => p.lng * k)
  const ys = puntos.map((p) => -p.lat)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const escala = Math.min((ANCHO - 2 * margen) / Math.max(x1 - x0, 1e-6), (ALTO - 2 * margen - 16) / Math.max(y1 - y0, 1e-6))
  const [dx, dy] = [(ANCHO - (x1 - x0) * escala) / 2, (ALTO - 16 - (y1 - y0) * escala) / 2]
  return (p: PuntoDeLaVentana) => ({ x: Math.round(dx + (p.lng * k - x0) * escala), y: Math.round(dy + (-p.lat - y0) * escala) })
}

const linea = (xy: { x: number; y: number }[]) => xy.map((p) => `${p.x},${p.y}`).join(' ')

function Mapa({ datos, ordenado }: { datos: DatosDeLaVentana; ordenado: boolean }) {
  const pos = enElMapa(datos.sin)
  const sin = datos.sin.map(pos)
  const con = datos.con.map(pos)
  return (
    <svg data-mapa-del-pase={ordenado ? 'con' : 'sin'} viewBox={`0 0 ${ANCHO} ${ALTO}`} className="block w-full shrink-0 rounded-[22px]" // (En un móvil bajo el mapa encoge para que quepa todo; solo si ni así, se baja dentro de la página.)
      style={{ maxHeight: ordenado ? 'min(34vh, max(130px, 100vh - 520px))' : 'min(40vh, max(100px, 100vh - 528px))', boxShadow: 'inset 0 0 0 1px rgba(28,34,48,.08)' }} aria-hidden="true">
      <rect width={ANCHO} height={ALTO} rx="22" fill="#EFE6D3" />
      <path d="M0 95 L340 85 M0 200 L340 212 M90 0 L112 290 M238 0 L222 290" stroke="#FBF5E8" strokeWidth="5" fill="none" />
      <polyline points={linea(sin)} fill="none" stroke="#C2325A" strokeWidth="3" strokeDasharray="7 6" strokeLinejoin="round" strokeLinecap="round" className={ordenado ? 'vp-apaga' : undefined} />
      {ordenado && <polyline points={linea(con)} fill="none" stroke="#B58A2E" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" pathLength={1} className="vp-dibuja" />}
      {!ordenado &&
        datos.vueltas.map((i) => {
          const x = Math.round((sin[i - 1].x + sin[i].x) / 2)
          const y = Math.round((sin[i - 1].y + sin[i].y) / 2)
          return (
            <g key={i} data-vuelta-atras transform={`translate(${x} ${y})`}>
              <circle r="11" fill="#C2325A" stroke="#FFFDF8" strokeWidth="2" />
              <path d="M-4 -2h8l-3 -3M4 3h-8l3 3" fill="none" stroke="#FFFDF8" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )
        })}
      {datos.sin.map((p, i) => (
        <g key={i}>
          <circle cx={sin[i].x} cy={sin[i].y} r="11" fill={p.hora ? '#C99A44' : '#FFFDF8'} stroke="#1C2230" strokeWidth="2" />
          <text x={sin[i].x} y={sin[i].y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#1C2230">
            {ordenado ? p.numero : i + 1}
          </text>
        </g>
      ))}
      {/* La hora de la reserva, encima de todo: que ningún otro punto la tape. */}
      {datos.sin.map(
        (p, i) =>
          p.hora && (
            <g key={i} data-hora-de-la-reserva transform={`translate(${Math.min(ANCHO - 34, Math.max(34, sin[i].x))} ${sin[i].y + (sin[i].y > ALTO - 44 ? -26 : 26)})`}>
              <rect x="-28" y="-10" width="56" height="20" rx="7" fill="#1C2230" />
              <text y="4" textAnchor="middle" fontSize="11" fontWeight="600" fill="#F3D88F" fontFamily="'Geist Mono',monospace">
                {p.hora}
              </text>
            </g>
          ),
      )}
    </svg>
  )
}

/** Los números de las paradas: entran en el orden de ahora y se deslizan hasta el orden del pase. */
function ElOrden({ datos }: { datos: DatosDeLaVentana }) {
  const n = datos.sin.length
  const lado = Math.min(36, Math.floor((300 - (n - 1) * 4) / n))
  const paso = lado + (n > 1 ? Math.min(8, (300 - lado * n) / (n - 1)) : 0)
  const total = lado + paso * (n - 1)
  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      <span className="font-mono text-[10px] font-semibold uppercase tracking-[.16em] text-[#8A7F6C]">El orden de tus paradas</span>
      <div data-orden-de-paradas className="relative" style={{ width: total, height: lado }}>
        {datos.sin.map((p, i) => (
          <span
            key={p.numero}
            className="vp-ficha absolute left-0 top-0 flex items-center justify-center rounded-full border-2 border-text font-bold text-text"
            style={{ width: lado, height: lado, fontSize: lado < 28 ? 11 : 14, background: p.hora ? '#C99A44' : '#FFFDF8', transform: `translateX(${(p.numero - 1) * paso}px)`, ['--vp-de' as string]: `${i * paso}px` }}
          >
            {p.numero}
          </span>
        ))}
      </div>
    </div>
  )
}

const BOTON_DE_PASAR = 'zona-toque flex h-12 shrink-0 items-center gap-3 self-center rounded-full pl-5 pr-2 text-[16px] font-semibold text-text'
function Pasar({ texto, onClick }: { texto: string; onClick: () => void }) {
  return (
    <button type="button" data-pasar-pagina onClick={onClick} className={BOTON_DE_PASAR} style={{ ...BOTON_CLARO, background: '#FFFDF8' }}>
      {texto}
      <span aria-hidden="true" className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-text text-[#F3D88F]">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 5l7 7-7 7" />
        </svg>
      </span>
    </button>
  )
}

function Ventaja({ texto, icono }: { texto: string; icono: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center gap-4 rounded-[22px] bg-[#FFFDF8] p-4" style={{ border: '1px solid rgba(201,160,74,.45)', boxShadow: '0 10px 20px -16px rgba(110,80,24,.6)' }}>
      <span aria-hidden="true" className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-text text-[#F3D88F]" style={{ boxShadow: '0 0 0 1.5px #B58A2E' }}>
        {icono}
      </span>
      <span className="font-display text-[23px] leading-[1.1] text-text">{texto}</span>
    </div>
  )
}

const ESTILOS = `
.vp-apaga{opacity:.35;transition:opacity .8s}
.vp-dibuja{stroke-dasharray:1;animation:vpDibuja 1.6s ease-in-out .2s both}
.vp-ficha{animation:vpOrden 1.2s ease-in-out .6s both}
.vp-gana{animation:vpGana .5s ease-out 1.4s both}
@keyframes vpDibuja{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes vpOrden{from{transform:translateX(var(--vp-de))}}
@keyframes vpGana{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:scale(1)}}
@media (max-height:700px){[data-ventana-del-pase] h2{font-size:27px;margin-top:6px}[data-paginas-del-pase]>div{gap:8px;padding-top:4px}[data-pasar-pagina]{height:40px}[data-pie-de-pagina]{padding-bottom:2px}}
@media (prefers-reduced-motion:reduce){.vp-dibuja,.vp-ficha,.vp-gana{animation:none!important}}
`

/** La ventana en sí (también la usa el estudio de sonidos, con un día de ejemplo). */
export function VentanaDelPase({ datos, onCerrar, onVerPase }: { datos: DatosDeLaVentana; onCerrar: () => void; onVerPase: () => void }) {
  const [pagina, setPagina] = useState(0)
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
  const titulo = pagina === 0 ? 'Así ha quedado tu día' : pagina === 1 ? `Con el ${pase}, tu día se ordena solo` : 'Y no solo hoy'
  return (
    <div role="dialog" aria-modal="true" aria-label={titulo} data-ventana-del-pase={pagina + 1} className="fixed inset-0 z-[120] flex justify-center" style={{ background: FONDO_DE_HOJA }}>
      <style>{ESTILOS}</style>
      <div
        className="relative mx-2.5 flex w-full max-w-[430px] flex-col rounded-[32px] p-[18px]"
        style={{ marginTop: 'max(env(safe-area-inset-top), 14px)', marginBottom: 'max(env(safe-area-inset-bottom), 14px)', background: 'radial-gradient(120% 60% at 50% 0%,#FFFBF2,#F6EDDA 70%)', boxShadow: '0 30px 60px -20px rgba(0,0,0,.7),inset 0 0 0 1.5px rgba(201,160,74,.45)' }}
      >
        <div className="flex min-h-11 shrink-0 items-center justify-between">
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
          <h2 className="mt-3.5 shrink-0 font-display text-[33px] leading-[1.02] text-text">{titulo}</h2>
          {pagina === 0 && (
            <div className="flex flex-1 flex-col gap-3.5 pt-4">
              <Mapa datos={datos} ordenado={false} />
              <div className="flex shrink-0 flex-col items-center gap-1">
                <div data-numeros-del-dia className="flex items-baseline gap-3 whitespace-nowrap font-display leading-none text-[#9E2346]">
                  <span className={datos.enCoche ? 'text-[38px]' : 'text-[50px]'}>{`${coma(datos.km)} km`}</span>
                  <span className="text-[34px] text-[#C9B79A]">·</span>
                  <span className={datos.enCoche ? 'text-[38px]' : 'text-[50px]'}>{horas(datos.duracionMin)}</span>
                </div>
                {(datos.vueltas.length > 0 || datos.enCoche) && (
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[.16em] text-[#8A7F6C]">
                    {[datos.enCoche ? 'En coche' : null, datos.vueltas.length > 0 ? `${datos.vueltas.length} ${datos.vueltas.length === 1 ? 'vuelta atrás' : 'vueltas atrás'}` : null].filter(Boolean).join(' · ')}
                  </span>
                )}
              </div>
              <Pasar texto="Mira cómo quedaría" onClick={() => setPagina(1)} />
            </div>
          )}
          {pagina === 1 && (
            <div className="flex flex-1 flex-col gap-3.5 pt-4">
              <Mapa datos={datos} ordenado />
              <div data-ganancia className="vp-gana relative z-[1] -mt-9 flex h-[58px] shrink-0 items-center gap-3 self-center whitespace-nowrap rounded-full px-7 font-display text-[30px] leading-none text-[#3B2A0C]" style={{ background: 'linear-gradient(135deg,#FBF0D6,#F3E2B0)', boxShadow: '0 18px 30px -12px rgba(110,80,24,.9),0 0 0 5px #FFF8EC' }}>
                {datos.gananciaKm >= 0.1 && (
                  <>
                    {`−${coma(datos.gananciaKm)} km`}
                    <span className="opacity-45">·</span>
                  </>
                )}
                {`−${minutosDeGanancia(datos.gananciaMin)}`}
              </div>
              <ElOrden datos={datos} />
              <div data-pie-de-pagina className="mt-auto flex justify-center pb-3">
                <Pasar texto="Y aún hay más" onClick={() => setPagina(2)} />
              </div>
            </div>
          )}
          {pagina === 2 && (
            <div className="flex flex-1 flex-col gap-3.5 pt-4">
              <Ventaja texto="Se adapta a tus vuelos" icono={<Icono nombre="avion" size={24} />} />
              <Ventaja texto="Empieza donde duermes" icono={<Icono nombre="cama" size={24} />} />
              <Ventaja texto="Reorganiza tu día en un toque" icono={<IconoReorganizar tam={24} />} />
              <span className="mt-1 text-center font-display text-[24px] italic leading-[1.1] text-[#8E6820]">Y mucho más…</span>
            </div>
          )}
        </div>
        <div className="flex shrink-0 justify-center gap-1 pb-1">
          {[0, 1, 2].map((i) => (
            <button key={i} type="button" data-punto-de-pagina={i + 1} aria-label={`Página ${i + 1} de 3`} aria-current={i === pagina ? 'step' : undefined} onClick={() => irA(i)} className="flex h-6 w-6 items-center justify-center">
              <span className={`block h-2 rounded-full transition-all ${i === pagina ? 'w-5 bg-[#B58A2E]' : 'w-2 bg-text/[.18]'}`} />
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
