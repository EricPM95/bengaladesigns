import { useEffect, useState, type ReactNode } from 'react'
import { sonar } from '../../../../lib/sonidos'
import { CruzDeHoja } from '../../../ui/CruzDeHoja'
import { guardarTitulo, useGanados, type Ganados, type ItemGanado } from './api'
import { DibujoDeItem } from './dibujo'
import { Escuchar } from '../../../route/hoy/Escuchar'
import { cuandoDe, etiquetaDe, fechaCorta } from './formato'
import { PastillaDeVitrina, PieDeFicha, useVitrinaDe } from './FichaGrande'
import './todos.css'

/**
 * (V82 §2, N2) LA FICHA AZUL: la ficha de los EXCLUSIVOS, las MARAVILLAS y los EMBLEMAS OCULTOS (la sala azul de noche, con un foco de luz sobre la pieza). Las de colección y medalla de destino son `FichaGrande`
 * (F1-F4) y las de los logros de viajero, `FichaHoja` (N2b/N2c, la hoja clara): una sola pieza por tipo. Los mismos botones con los mismos nombres: [Compartir] y [Volver a ver] abajo, «Usar como mi título» /
 * «Es tu título ✓» (solo donde se puede) y la vitrina SIEMPRE arriba, como pastilla (V93c: a la izquierda; la X, a la derecha), , y solo en lo CONSEGUIDO. (V86b) Las maravillas y los exclusivos TAMBIÉN se eligen: van al pedestal y a la balda de exclusivos de la
 * vitrina: la pastilla sale ya en «✓ En tu vitrina» (sin botón, no hay nada que elegir).
 *
 * (V96, Design «Emblemas Exclusivos», F1-F5) La ficha de un EXCLUSIVO lleva las filas «Conseguido» (solo la fecha), «Nº» (solo Edición Cero y Primeras huellas), «Destino» (solo los de destino), «Edición» (solo el del año)
 * y «Solo para»; [Compartir] dorado y [Volver a ver]. SIN «Se puede ganar» ni «Hasta el 31 dic» (la ficha solo la ve quien ya lo tiene: ya no hay ficha de un exclusivo por conseguir) y SIN «Usar como mi título».
 */
const SERIF = "'Instrument Serif',serif"
const MONO = "'Geist Mono',monospace"
const VERDE_CLARO = '#8FD7A8'

/** (V96) El sonido de cada exclusivo en el estudio (una tarjeta por cada uno). */
const SONIDO_DE_EXCLUSIVO: Record<string, string> = { fundador: 'exclusivo_fundador', probador: 'exclusivo_cero', pionero: 'exclusivo_huellas', edicion_anio: 'exclusivo_anio' }
const dosCifras = (n: number): string => String(n).padStart(2, '0')

/**
 * (V96, F1-F5) Las filas de la ficha de un exclusivo, las del dibujo: CONSEGUIDO (la fecha), Nº (Edición Cero «07 / 50», grande; Primeras huellas «37 / 100»), DESTINO («Roma, Italia»; solo los de destino), EDICIÓN (el año; solo el del año) y SOLO PARA.
 * El «Solo para» sale del propio exclusivo (sin tablas: del total de su número, del destino y del año).
 */
export function FilasDeExclusivo({ item }: { item: ItemGanado }): ReactNode {
  const ciudad = item.lugar?.split(',')[0] ?? ''
  const def = item.def ?? ''
  const conNumero = (def === 'probador' || def === 'pionero') && item.numero != null
  const soloPara =
    def === 'fundador' ? 'Quien viajó con JUTRIP en su primer año'
      : def === 'probador' ? `Los ${item.de ?? 50} probadores de JUTRIP`
        : def === 'pionero' ? `Los ${item.de ?? 100} primeros viajeros a ${ciudad}`
          : `Quien viaja a ${ciudad} en ${item.escalon}`
  const fila = (clave: string, etiqueta: string, valor: ReactNode, grande = false): ReactNode => (
    <div key={clave} data-fila-exclusivo={clave} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, padding: '9px 0', borderBottom: '1px solid rgba(243,213,154,.18)' }}>
      <span style={{ font: `600 9.5px ${MONO}`, letterSpacing: '.16em', color: '#F3D59A', whiteSpace: 'nowrap', textTransform: 'uppercase' }}>{etiqueta}</span>
      <span style={grande ? { font: `400 30px/1 ${SERIF}`, textAlign: 'right', color: '#FFFDF8' } : { font: "500 13px/1.3 'Geist'", textAlign: 'right', color: '#FFFDF8' }}>{valor}</span>
    </div>
  )
  return (
    <div data-filas-de-exclusivo={def} style={{ position: 'relative', alignSelf: 'stretch', textAlign: 'left', margin: '14px 0 0' }}>
      {fila('conseguido', 'Conseguido', fechaCorta(item.fecha))}
      {conNumero && fila('numero', 'Nº', def === 'probador' ? `${dosCifras(item.numero as number)} / ${item.de ?? 50}` : `${item.numero} / ${item.de ?? 100}`, def === 'probador')}
      {(def === 'pionero' || def === 'edicion_anio') && fila('destino', 'Destino', item.lugar)}
      {def === 'edicion_anio' && fila('edicion', 'Edición', item.escalon)}
      {fila('solo-para', 'Solo para', soloPara)}
    </div>
  )
}

export const esFichaAzul = (g: Ganados, clave: string): boolean => {
  const it = g.items.find((i) => i.clave === clave)
  return Boolean(it && (it.tipo === 'exclusivo' || it.tipo === 'maravilla' || it.tipo === 'emblema' || it.tipo === 'sitio_unico'))
}

export function FichaAzul({ g, clave, cerrar }: { g: Ganados; clave: string; cerrar: () => void }): ReactNode {
  const cargar = useGanados((s) => s.cargar)
  const [ocupado, setOcupado] = useState(false)
  const item: ItemGanado | null = g.items.find((i) => i.clave === clave) ?? null
  const vitrina = useVitrinaDe(g, item)
  // (V96) Un exclusivo suena UNA vez al abrir su ficha, con SU sonido del estudio (fundador, cero, huellas o año; provisionales). Las maravillas, los emblemas y los sitios únicos no.
  const sonidoDelExclusivo = item?.tipo === 'exclusivo' ? (SONIDO_DE_EXCLUSIVO[item.def ?? ''] ?? null) : null
  useEffect(() => {
    if (sonidoDelExclusivo && !(window as unknown as { __estudioVisor?: unknown }).__estudioVisor) void sonar(sonidoDelExclusivo)
  }, [sonidoDelExclusivo, clave])
  if (!item) return null
  const esTitulo = g.titulo?.clave === item.clave
  const ponerTitulo = async () => {
    if (ocupado) return
    setOcupado(true)
    const ok = await guardarTitulo(esTitulo ? null : item.clave)
    if (ok) await cargar(true)
    setOcupado(false)
  }
  const nombre = item.nombre
  const ojo = etiquetaDe(item)
  const esExclusivo = item.tipo === 'exclusivo'
  // La pastilla de la vitrina: solo en lo conseguido. Maravillas y exclusivos: fija en «En tu vitrina»; emblemas: la de elegir hueco.
  const pastilla = item.balda ? <PastillaDeVitrina vitrina={vitrina} /> : <PastillaDeVitrina fija />
  return (
    <>
      {/* (V93c §1) A pantalla completa: la vitrina a la izquierda y la X a la derecha. */}
      <div role="dialog" aria-modal="true" aria-label={nombre} data-ficha={clave} data-ficha-azul style={{ position: 'fixed', inset: 0, zIndex: 41, paddingTop: 'env(safe-area-inset-top,0px)', background: 'radial-gradient(ellipse 120% 70% at 50% 0%,#232B52 0%,#10142A 55%,#0A0D1C 100%)', color: '#FFFDF8', display: 'flex', flexDirection: 'column', animation: 'vtFade .25s ease both', overflow: 'hidden' }}>
        <div style={{ flex: 'none', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '4px 12px 0 14px' }}>
          {pastilla ?? <span />}
          <CruzDeHoja onCerrar={cerrar} enLinea oscura estilo={{ marginRight: 0, marginTop: 0 }} />
        </div>
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', position: 'relative', padding: '0 18px 18px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
          <span aria-hidden style={{ position: 'absolute', left: '50%', top: -20, width: 320, height: 330, marginLeft: -160, background: 'radial-gradient(ellipse 50% 80% at 50% 0%,rgba(255,226,170,.38),rgba(255,226,170,.06) 60%,transparent 75%)', clipPath: 'polygon(38% 0,62% 0,100% 100%,0 100%)', animation: 'vtSpot 5s ease-in-out infinite', pointerEvents: 'none' }} />
          <span data-dibujo-de-ficha-azul style={{ position: 'relative', marginTop: 10, display: 'flex', filter: 'drop-shadow(0 10px 22px rgba(0,0,0,.5))' }}>
            <DibujoDeItem item={item} tam={esExclusivo ? 250 : 200} vivo />
          </span>
          <span style={{ position: 'relative', font: `600 10.5px ${MONO}`, letterSpacing: '.18em', textTransform: 'uppercase', color: '#F3D59A' }}>{ojo}</span>
          <span style={{ position: 'relative', font: `400 38px/1.02 ${SERIF}`, textWrap: 'balance' as never }}>{nombre}</span>
          {item.linea && <span style={{ position: 'relative', font: `italic 400 20px/1.2 ${SERIF}`, color: 'rgba(255,253,248,.72)', textWrap: 'balance' as never }}>{item.linea}</span>}
          {esExclusivo ? (
            <FilasDeExclusivo item={item} />
          ) : (
            <>
              <span style={{ position: 'relative', alignSelf: 'stretch', textAlign: 'left', margin: '14px 0 0', font: `600 10px ${MONO}`, letterSpacing: '.14em', textTransform: 'uppercase', color: VERDE_CLARO }}>Conseguido</span>
              <span data-conseguido-de-ficha="1" style={{ position: 'relative', alignSelf: 'stretch', textAlign: 'left', padding: '12px 16px', borderRadius: 18, background: 'rgba(255,253,248,.07)', border: '1px solid rgba(143,215,168,.35)', display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span style={{ font: `400 21px/1.1 ${SERIF}` }}>{item.lugar}</span>
                <span style={{ font: "600 12.5px 'Geist'", color: 'rgba(255,253,248,.62)' }}>{cuandoDe(item)}</span>
              </span>
            </>
          )}
          {/* (V92 §3) La historia de un sitio único (Pompeya): el texto y [Escuchar] con la voz del móvil (como las demás historias; cuando haya audio de ElevenLabs sonará ese). Se ve tras ganarlo. */}
          {item.tipo === 'sitio_unico' && item.historia && (
            <div data-historia-del-sitio={item.sitio_unico ?? ''} style={{ position: 'relative', alignSelf: 'stretch', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 10, margin: '10px 0 0' }}>
              <span style={{ font: `600 10px ${MONO}`, letterSpacing: '.14em', textTransform: 'uppercase', color: 'rgba(243,213,154,.8)' }}>Su historia</span>
              <div style={{ alignSelf: 'flex-start' }}>
                <Escuchar texto={item.historia} clave={`sitio_unico:${item.sitio_unico ?? item.clave}`} oscuro libre />
              </div>
              {item.historia.split('\n').filter((p) => p.trim()).map((p, i) => (
                <p key={i} style={{ margin: 0, font: "500 14.5px/1.45 'Geist'", color: 'rgba(255,253,248,.82)' }}>{p}</p>
              ))}
            </div>
          )}
        </div>
        <div style={{ flex: 'none', padding: '12px 18px calc(env(safe-area-inset-bottom,0px) + 20px)', background: 'rgba(10,13,28,.9)', boxShadow: '0 -10px 18px -12px rgba(0,0,0,.6)' }}>
          <PieDeFicha oscuro momento={item.momento} titulo={item.titulable && !esExclusivo ? { es: esTitulo, ocupado, alternar: () => void ponerTitulo() } : null} />
        </div>
      </div>
    </>
  )
}
