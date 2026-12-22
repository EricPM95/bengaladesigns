import { useRef, useState, type CSSProperties } from 'react'
import { BOTON_ORO } from '../../ui/botonesOro'
import type { Route } from '../../../lib/types'
import { useSyncStore } from '../../../store/useSyncStore'
import { usePaseEstado } from '../../../lib/paseEstado'
import { abrirPase } from '../../../lib/pago'
import { todayIso } from '../../../lib/dateRange'
import { diasEntre, diaYNumero, filaDeHoySinPase } from '../../../lib/diaDePrueba'
import { nombreDelPase } from '../../../lib/nombrePase'
import { TextoConPase } from '../../cuenta/TextoConPase'
import { Icono } from '../../ui/Icono'
import { CABECERA_DE_HOY, CAJA_PRUEBA_SIN_USAR, CAJA_PRUEBA_USADA } from '../../pase/lista/disenoLista'
import { tarjetasDeHoy2 } from '../../pase/lista/tarjetasDeHoy2'
import { CabeceraHoy, HoyAntesV2, ojoDeViaje } from './v2/HoyAntesV2'
import { AdelantoDelDia1, BarraFijaDeAbajo, FondoDeNoche, IconoRegalo, useQueNoSeCorte } from './v2/AntesDelViaje'
import type { EstadoPase } from '../../../lib/paseEstado'

/** El estado de quien no ha comprado el pase: cobro puesto, sin pase (HOY antes del viaje enseña el candado «Pase Roma» y [Ver el Pase Roma]). */
const SIN_PASE: EstadoPase = { cobro: true, conPase: false, puede: false, pruebaGastada: false }
/** El de quien tiene el pase: lo mismo sin el candado ni el botón. */
export const CON_PASE: EstadoPase = { cobro: false, conPase: true, puede: true, pruebaGastada: false }

/** HOY antes del viaje, como el diseño (App · HOY 1a con fechas y 1b sin fechas): el encabezado y `HoyAntesV2`. (Con el pase; sin él, `HoySinPase`.) */
export function HoyAntesDelDiseno({ route, startIso, simulada, pase, onPonFechas }: { route: Route; startIso: string | null; simulada: string | null; pase: EstadoPase; onPonFechas: () => void }) {
  return (
    <>
      <CabeceraHoy ojo={ojoDeViaje(route, startIso)} titulo={`Tu viaje a ${route.destination}`} />
      <HoyAntesV2 startIso={startIso} simulada={simulada} pase={pase} destino={route.destination} onPonFechas={onPonFechas} />
    </>
  )
}
void SIN_PASE

/**
 * HOY SIN EL PASE, ANTES DEL VIAJE Y EL DÍA 1 (V113h, Design «HOY antes del viaje», A; antes Tanda 10N11, `Piezas/Pase Lista` pantallas 2 y 2b). Lo que ve en la pestaña HOY quien no tiene el pase:
 *   · fondo azul noche (como todo lo del pase) y arriba «Tu modo HOY se activa dentro de 12 días con el Pase Roma» (el día 1, sin pase y sin día de prueba: «Hoy empieza tu viaje a Roma», V113b);
 *   · «HOY, tu guía del día» y su frase; «ADELANTO · TU DÍA 1» con las primeras paradas reales y su candado pequeño; «TODO LO QUE HACE HOY» en tarjetas (`pase/lista/tarjetasDeHoy2.ts`);
 *   · si toca día de prueba (desde `DIAS_ANTES_DE_LA_PRUEBA` días antes): la tarjeta dorada «El lunes 21, HOY completo y gratis» con el día REAL que elige la app (`filaDeHoySinPase`);
 *   · [Ver el Pase Roma] FIJO abajo (el único dorado) y «Ahora no» (lo suelta: pasa a ir al final de lo que se desliza). En lo primero que se ve al abrir, ninguna tarjeta queda cortada detrás del botón (`useQueNoSeCorte`).
 * Durante el viaje (del día 2 en adelante), sin fechas y después del viaje: la misma pantalla con lo de siempre arriba («Pon tus fechas», «Tu viaje ha terminado», los avisos del día de prueba) y sin «Adelanto».
 * El día de la prueba, HOY entero: `HoyView` no pasa por aquí. La lógica del día de prueba es la de siempre (src/lib/diaDePrueba.ts). Los dibujos y textos de las tarjetas salen de `pase/lista/disenoLista.ts`.
 */
export function HoySinPase({ route, startIso = null, fase = null, simulada = null, onPonFechas }: { route: Route; startIso?: string | null; fase?: 'before' | 'during' | 'after' | null; simulada?: string | null; onPonFechas?: () => void }) {
  const tripId = useSyncStore((s) => s.activeTripId)
  const pase = usePaseEstado(tripId)
  const destino = route.destination
  const usada = (pase.prueba?.estado ?? (pase.pruebaGastada ? 'gastada' : 'pendiente')) === 'gastada'
  const caja = usada ? CAJA_PRUEBA_USADA : CAJA_PRUEBA_SIN_USAR
  // (10N12 §3) Arriba de «HOY, tu guía del día»: sin fechas «Pon tus fechas»; antes, la cuenta atrás; después, «Tu viaje ha terminado»; y los avisos del día de prueba cuando tocan.
  const hoyIso = simulada ?? todayIso()
  const conFechas = Boolean(startIso) && fase !== null
  const fila = filaDeHoySinPase({ fase: startIso ? fase : null, hoyIso, inicioIso: startIso, prueba: pase.prueba ?? { estado: pase.pruebaGastada ? 'gastada' : 'pendiente' }, tripId, destino })
  const faltan = conFechas && startIso ? Math.max(0, diasEntre(hoyIso, startIso)) : 0
  const antes = conFechas && fase === 'before'
  const diaUno = conFechas && fase === 'during' && Boolean(startIso) && hoyIso === startIso
  // (V113h) Desde 3 días antes, con la prueba sin usar: la tarjeta dorada con el día REAL de la prueba (no el texto largo de antes).
  const pruebaDeAntes = antes && (fila.tipo === 'prueba_primer_dia' || fila.tipo === 'prueba_otro_dia')
  const diaDeLaPrueba = (pase.prueba?.fecha ?? '').slice(0, 10)
  // (V113s) Cuántos días faltan para el de prueba (no para el viaje: puede ser el día 2).
  const faltaParaLaPrueba = diaDeLaPrueba ? Math.max(1, diasEntre(hoyIso, diaDeLaPrueba)) : 0
  const avisoDePrueba = fila.texto && fila.tipo !== 'viaje_terminado' && fila.tipo !== 'hoy_es_prueba' && !pruebaDeAntes ? fila.texto : null
  // Antes del viaje con la prueba sin usar: solo la tarjeta dorada (y solo desde 3 días antes); con la prueba ya usada o durante el viaje, la caja de siempre.
  const verCaja = !(antes && !usada)
  const d = (t: string) => t.replace(/Roma/g, destino)
  const [suelta, setSuelta] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  const barra = useRef<HTMLDivElement>(null)
  useQueNoSeCorte(raiz, barra, !suelta)
  const pase1 = nombreDelPase(destino)
  const caja2: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, padding: '16px 18px', borderRadius: 20, background: 'linear-gradient(135deg,rgba(233,199,122,.16),rgba(233,199,122,.05))', border: '1px solid rgba(233,199,122,.5)' }
  const pastilla: CSSProperties = { position: 'relative', alignSelf: 'center', maxWidth: 300, padding: '8px 16px', borderRadius: 18, background: 'rgba(255,255,255,.08)', boxShadow: 'inset 0 0 0 1px rgba(233,199,122,.45)', display: 'flex', alignItems: 'center', gap: 9, font: "600 12.5px/1.35 'Geist',system-ui,sans-serif", color: '#F3D88F' }
  return (
    <div
      ref={raiz}
      data-hoy-sin-pase
      data-hoy-prueba={usada ? 'usada' : 'sin_usar'}
      className="relative flex flex-col"
      style={{ flex: '1 0 auto', padding: '20px 16px 0', gap: 18, borderRadius: '30px 30px 0 0', background: 'radial-gradient(120% 50% at 50% 0%,#2E3A5E 0%,#1C2230 45%,#12162A 100%)', boxShadow: '0 -10px 30px -10px rgba(10,13,26,.5)', color: '#FBF3E2' }}
    >
      <FondoDeNoche />
      <div data-hoy-arriba={!conFechas ? 'sin_fechas' : fase === 'after' ? 'terminado' : fase === 'before' ? 'cuenta_atras' : 'durante'} className="relative flex flex-col" style={{ gap: 10 }}>
        {!conFechas ? (
          <div data-hoy-pon-fechas style={caja2}>
            <span style={{ font: "400 24px/1.1 'Instrument Serif',serif", color: '#F7E8BC' }}>Tu modo <span style={{ color: '#E9C77A' }}>Hoy</span> se activa el primer día de tu viaje</span>
            <span style={{ font: "400 13.5px/1.4 'Geist'", color: 'rgba(251,243,226,.78)' }}>Pon tus fechas y lo dejamos listo.</span>
            <button type="button" onClick={onPonFechas} style={{ marginTop: 4, height: 44, alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 8, padding: '0 18px 0 14px', borderRadius: 999, background: '#FBF3E2', color: '#1C2230', font: "600 14px 'Geist'" }}>
              <Icono nombre="dias" size={16} grosor={1.8} />
              Pon tus fechas
            </button>
          </div>
        ) : fase === 'after' ? (
          <div data-hoy-viaje-terminado style={caja2}>
            <span style={{ font: "400 24px/1.1 'Instrument Serif',serif", color: '#F7E8BC' }}>Tu viaje ha terminado</span>
            <span style={{ font: "400 13.5px/1.4 'Geist'", color: 'rgba(251,243,226,.78)' }}>{`La próxima vez, con el Pase ${destino}, te acompañamos todo el viaje.`}</span>
          </div>
        ) : pruebaDeAntes && diaDeLaPrueba ? (
          // (V113s, Design «HOY antes del viaje, con el día de prueba») ARRIBA del todo el regalo, en vez de «Tu modo HOY se activa dentro de N días con el Pase …» (que da a entender que hay que pagar). Día y «dentro de N días» reales (`elegirDiaDePrueba`, V113j).
          <div data-hoy-regalo-arriba data-hoy-cuenta-atras={faltan} data-hoy-aviso-prueba={fila.tipo} data-hoy-caja-prueba="sin_usar" style={{ borderRadius: 24, background: 'linear-gradient(135deg,#FFF6DC,#F1DC9C 55%,#E3C27A)', boxShadow: '0 14px 24px -14px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.7)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ width: 56, height: 56, flex: 'none', borderRadius: '50%', background: '#1C2230', color: '#F3D88F', boxShadow: '0 0 0 3px rgba(255,255,255,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IconoRegalo size={26} />
            </span>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
              <span style={{ font: "700 9.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#6E4A12' }}>TU DÍA DE PRUEBA</span>
              <span style={{ font: "400 22px/1.08 'Instrument Serif',serif", color: '#3E2A0C' }}>
                El {diaYNumero(diaDeLaPrueba)}, <b style={{ color: '#8E1E42', fontWeight: 400 }}>HOY</b> completo y gratis
              </span>
              <span data-hoy-regalo-dentro style={{ font: "500 11.5px/1.35 'Geist',system-ui,sans-serif", color: '#5A4216' }}>
                {faltaParaLaPrueba === 1 ? 'Mañana' : `Dentro de ${faltaParaLaPrueba} días`} · no tienes que hacer nada, solo entrar a la pestaña <b style={{ color: '#8E1E42' }}>HOY</b>
              </span>
            </span>
          </div>
        ) : antes ? (
          <div data-hoy-cuenta-atras={faltan} style={pastilla}>
            <Icono nombre="candado" size={14} grosor={2} style={{ flex: 'none' }} />
            <span>
              Tu modo <b style={{ color: '#FFFDF8' }}>HOY</b> se activa {faltan === 1 ? <span data-hoy-faltan={1}>mañana</span> : <>dentro de <span data-hoy-faltan={faltan}>{faltan}</span> días</>} con el {pase1}
            </span>
          </div>
        ) : diaUno ? (
          // (V113b) El día 1 sin pase (y sin el día de prueba, que abre HOY entero): sin «Tu primer día», directo a HOY sin pase y, arriba, «Hoy empieza tu viaje a …» en lugar de «Se activa…».
          <div data-hoy-empieza-viaje style={{ ...pastilla, maxWidth: 320, font: "600 14px/1.35 'Geist',system-ui,sans-serif" }}>
            <span>
              Hoy empieza tu viaje a <span style={{ color: '#FFFDF8' }}>{destino}</span>
            </span>
          </div>
        ) : null}
        {avisoDePrueba && (
          <div data-hoy-aviso-prueba={fila.tipo} style={{ padding: '14px 18px', borderRadius: 20, background: 'linear-gradient(110deg,#F7E6BE,#FBF3E2)', border: '1px solid rgba(166,124,82,.35)', color: '#1C2230', font: "500 14px/1.4 'Geist'" }}>
            <TextoConPase texto={avisoDePrueba} />
          </div>
        )}
      </div>
      <div className="relative flex flex-col items-center text-center" style={{ gap: 8 }}>
        <span style={{ font: "400 34px/1 'Instrument Serif',serif", color: '#FFFDF8', whiteSpace: 'nowrap' }}>
          <span style={{ color: '#E9C77A' }}>HOY</span>, tu guía del día
        </span>
        <span style={{ font: "500 13.5px/1.45 'Geist',system-ui,sans-serif", color: 'rgba(255,253,248,.72)', maxWidth: 300 }}>
          {d(CABECERA_DE_HOY).split('HOY').map((t, i, a) => (
            <span key={i}>
              {t}
              {i < a.length - 1 && <b style={{ color: '#E9C77A' }}>HOY</b>}
            </span>
          ))}
        </span>
        <span style={{ width: 110, height: 1, marginTop: 4, background: 'linear-gradient(90deg,transparent,#E9C77A,transparent)' }} />
      </div>
      {(antes || diaUno) && <AdelantoDelDia1 route={route} startIso={startIso} esDePrueba={pruebaDeAntes && Boolean(startIso) && diaDeLaPrueba === startIso} />}
      <span data-corte-titulo className="relative flex flex-col items-center" style={{ gap: 6, marginTop: 6 }}>
        <span style={{ font: "700 10px 'Geist Mono',monospace", letterSpacing: '.18em', color: '#E9C77A' }}>
          TODO LO QUE HACE <span style={{ color: '#FFFDF8' }}>HOY</span>
        </span>
      </span>
      <div className="relative" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 10 }}>
        {tarjetasDeHoy2(destino).map((t) => (
          <div key={t.titulo} data-corte-tarjeta data-hoy-sin-pase-punto={t.titulo} style={{ display: 'flex', flexDirection: 'column', gap: 9, padding: '13px 12px 14px', borderRadius: 20, background: 'linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.02))', boxShadow: 'inset 0 0 0 1px rgba(233,199,122,.28)' }}>
            <span style={{ width: 44, height: 44, borderRadius: 14, background: 'linear-gradient(150deg,#FFF6DC,#F1DC9C 55%,#D9B65E)', boxShadow: '0 0 0 3px rgba(233,199,122,.18),0 8px 14px -8px rgba(0,0,0,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              <span aria-hidden="true" style={{ display: 'flex', transform: 'scale(.8)' }} dangerouslySetInnerHTML={{ __html: t.icono }} />
            </span>
            <span style={{ font: "400 18px/1.08 'Instrument Serif',serif", color: '#FFFDF8' }}>{d(t.titulo)}</span>
            <span style={{ font: "500 11.5px/1.35 'Geist',system-ui,sans-serif", color: 'rgba(255,253,248,.62)' }}>{d(t.linea)}</span>
          </div>
        ))}
      </div>
      {/* (V113s) El bloque dorado «Tu día de prueba» de aquí abajo ya no sale: el regalo va arriba del todo. */}
      {verCaja && (
        <div data-hoy-caja-prueba={usada ? 'usada' : 'sin_usar'} className="relative" style={caja2}>
          <span style={{ font: "400 21px/1.12 'Instrument Serif',serif", color: '#F7E8BC' }}>{d(caja.titulo)}</span>
          <span style={{ font: "400 13.5px/1.4 'Geist'", color: 'rgba(251,243,226,.78)' }}>{d(caja.linea)}</span>
        </div>
      )}
      <BarraFijaDeAbajo fondo="noche" suelto={suelta} barraRef={barra} datos={{ 'data-hoy-barra-abajo': suelta ? 'suelta' : 'fija' }}>
        <button type="button" onClick={abrirPase} data-hoy-ver-pase className="flex h-[52px] items-center justify-center text-[16px] font-bold" style={{ ...BOTON_ORO, borderRadius: 18 }}>
          {`Ver el Pase ${destino}`}
        </button>
        {!suelta && (
          <button type="button" onClick={() => setSuelta(true)} data-hoy-ahora-no className="min-h-11 self-center px-4 text-[13px] font-semibold" style={{ color: 'rgba(255,253,248,.7)' }}>
            Ahora no
          </button>
        )}
      </BarraFijaDeAbajo>
    </div>
  )
}
