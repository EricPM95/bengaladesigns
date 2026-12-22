import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { comoTitulo, enLista } from '../../../lib/nombresCortos'
import { createPortal } from 'react-dom'
import { displayStopName } from '../../../lib/format'
import { botonChampan } from '../../../lib/marcaBoton'
import { Trazo, TRAZO } from './trazos'
import { AvisoArriba } from '../../ui/AvisoArriba'
import { AvisoSobreLaBarra } from '../../ui/AvisoSobreLaBarra'
import { deSitio, enSitio } from '../../../lib/articulos'
import type { DestinoDeFoto, Hoja } from './vistoStore'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { TiradorDeHoja } from '../../ui/TiradorDeHoja'
import { FONDO_DE_HOJA } from '../../ui/fondoDeHoja'
import { BOTON_ORO } from '../../ui/botonesOro'
import { sonar } from '../../../lib/sonidos'
import { tituloDeHoja } from '../../ui/tituloDeHoja'
import { TarjetaDeAbajo, useIrseSola, useTurnoDeTarjeta } from '../../ui/TarjetaDeAbajo'
import { CirculoMarmol, ESTILO_CRUZ_NOCHE } from '../../ui/marmol'
import { HojaV2 } from '../../route/hoy/v2/HojasV2'
import { SitioDeLaTira } from '../../route/hoy/v2/HojaDeAyer'
import { diaYNumero } from '../../../lib/diaDePrueba'
import type { Route, Stop } from '../../../lib/types'
import { ponerAvisosDeUbicacionApagados } from '../../../lib/avisosDeUbicacion'

/**
 * LAS PANTALLAS DEL VISTO Y LAS FOTOS (Tanda 8b), dibujadas como en «Visto Fotos» y «Ayudas» (docs/diseno/proyecto/Piezas/). Solo pintan: lo que hacen lo decide `VistoFlujo.tsx`.
 * Todas las tarjetas son HOJA desde abajo con su cruz; abajo de las del Visto, «¿No estás aquí? Desmarcar visto».
 */
export const TINTA = '#1C2230'
/** El rojo de los avisos (los errores): no es el frambuesa, que queda para lo que falta y lo que se resalta. */
const ROJO = 'rgb(var(--accent-red))'
export const SERIF = "'Instrument Serif',serif"
export const MONO = "'Geist Mono',monospace"

export function EstilosDelVisto() {
  return (
    <style>{`
@keyframes vistoSheet{from{transform:translateY(100%)}to{transform:none}}
@keyframes vistoFade{from{opacity:0}to{opacity:1}}
@keyframes vistoToast{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes vistoBar{from{transform:scaleX(1)}to{transform:scaleX(0)}}
@keyframes vistoPop{0%{opacity:0;transform:scale(.4)}60%{opacity:1;transform:scale(1.08)}100%{opacity:1;transform:none}}
@keyframes vistoRays{to{transform:rotate(360deg)}}
@keyframes vistoBlink{0%,100%{opacity:1}50%{opacity:.35}}
@media (prefers-reduced-motion: reduce){[data-visto] *{animation-duration:.01ms!important;animation-iteration-count:1!important}}
`}</style>
  )
}

/** El fondo oscuro y la hoja que sube de abajo. `onCerrar` cierra con la cruz y tocando fuera. */
export function Capa({ children, onCerrar, etiqueta, z = 80 }: { children: ReactNode; onCerrar: () => void; etiqueta: string; z?: number }) {
  // (V92) La hoja de abajo que sube (Visto, cámara) suena UNA vez al subir (sonido provisional «hoja_visto» del estudio). Los avisos de abajo y de arriba, no (salen demasiadas veces).
  useEffect(() => {
    if (!(window as unknown as { __estudioVisor?: unknown }).__estudioVisor) void sonar('hoja_visto')
  }, [])
  return createPortal(
    <div data-visto="capa" role="dialog" aria-modal="true" aria-label={etiqueta} className="fixed inset-0 flex flex-col justify-end" style={{ zIndex: z }}>
      <button type="button" aria-label="Cerrar" onClick={onCerrar} className="absolute inset-0 cursor-default border-0 p-0" style={{ background: FONDO_DE_HOJA, animation: 'vistoFade .3s ease both' }} />
      <div className="relative mx-auto flex w-full max-w-[520px] flex-col gap-2.5" style={{ animation: 'vistoSheet .5s cubic-bezier(.2,.8,.2,1) both' }}>
        {children}
      </div>
    </div>,
    document.body,
  )
}

export function Cruz({ onCerrar, oscura = false }: { onCerrar: () => void; oscura?: boolean }) {
  return (
    <CruzDeHoja onCerrar={onCerrar} oscura={oscura} />
  )
}

function Boton({ icono, texto, onClick, estilo, disabled }: { icono: string; texto: string; onClick: () => void; estilo: CSSProperties; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="flex h-12 items-center justify-center gap-[7px] rounded-full disabled:opacity-60" style={{ font: "600 13.5px 'Geist'", ...estilo }}>
      <Trazo d={icono} tam={16} />
      {texto}
    </button>
  )
}

// (Tanda 10) El botón de la cámara, en oro (lo pidió Eric).
const BTN_CAM: CSSProperties = { ...botonChampan(), border: 'none' }
const BTN_GAL: CSSProperties = { background: '#FFFFFF', color: TINTA, border: '1px solid rgba(28,34,48,.16)' }
export const BTN_CAM_ORO: CSSProperties = { ...BOTON_ORO, border: 'none' }

// (V91 §5) La franja «Nueva gema» de encima de la hoja ya no existe: con una gema normal no sale hoja y se va directo a las pantallas grandes.

export interface AccionesDeHoja {
  onCamara: () => void
  onGaleria: () => void
  onActivarUbicacion: () => void
  onDesmarcar: () => void
  onCerrar: () => void
  /** Un fallo al pedir la ubicación («No hemos podido saber dónde estás…»). */
  errorUbicacion: string | null
  pidiendoUbicacion: boolean
}

/**
 * (V112c §3, Design «Menos pantallas en HOY», captura 05) «GUARDA UN RECUERDO» EN PEQUEÑO: la hoja pasa a ser la tarjeta pequeña de abajo (`TarjetaDeAbajo`): icono de cámara, «Guarda un recuerdo», debajo
 * «Una foto para tu álbum · Altar de la Patria» y a la derecha los dos botones redondos, cámara y galería (de 44 px, un poco más grandes que en la captura). Las reglas de cuándo sale son las de siempre
 * (`decidir.ts`: solo imprescindibles y maravillas que no dan nada, como mucho 2 al día, nunca en dos sitios seguidos, nunca en cola). Se va sola a los 9 s (sin cerrar nada: la foto se puede hacer luego desde «Tus recuerdos»).
 * «¿No estás aquí? Desmarcar visto» ya no va aquí: el Visto se quita desde el menú «···» de la parada (apuntado en DECISIONES_V112c).
 */
export const MS_DEL_RECUERDO = 9000
function TarjetaRecuerdo({ hoja, acciones }: { hoja: Hoja; acciones: AccionesDeHoja }) {
  const nombre = displayStopName(hoja.parada.nombre)
  const toca = useTurnoDeTarjeta()
  const { saliendo } = useIrseSola(MS_DEL_RECUERDO, acciones.onCerrar, !toca)
  const boton = (etiqueta: string, d: string, alTocar: () => void, dato: string) => (
    <button type="button" aria-label={etiqueta} data-recuerdo-boton={dato} onClick={alTocar} className="flex flex-none items-center justify-center rounded-full border-0 p-0" style={{ width: 46, height: 46, ...ESTILO_CRUZ_NOCHE }}>
      <Trazo d={d} tam={20} grosor={1.8} />
    </button>
  )
  return (
    <TarjetaDeAbajo toca={toca} etiqueta={`Guarda un recuerdo. Una foto para tu álbum · ${nombre}`} datos={{ 'data-visto': 'hoja-recuerdo' }} saliendo={saliendo}>
      <div className="flex items-center" style={{ gap: 12, padding: '12px 12px 12px 12px', minHeight: 76 }}>
        <CirculoMarmol lado={46}>
          <Trazo d={TRAZO.cam} tam={21} grosor={1.6} />
        </CirculoMarmol>
        <span className="flex min-w-0 flex-1 flex-col" style={{ gap: 2 }}>
          <span data-recuerdo-titulo style={{ font: "400 20px/1.1 'Instrument Serif',serif", color: TINTA }}>Guarda un recuerdo</span>
          <span data-recuerdo-sub style={{ font: "500 12px/1.3 'Geist'", color: 'rgba(28,34,48,.62)', textWrap: 'balance' as never }}>Una foto para tu álbum · {nombre}</span>
        </span>
        {boton('Hacer foto', TRAZO.cam, acciones.onCamara, 'camara')}
        {boton('De la galería', TRAZO.gal, acciones.onGaleria, 'galeria')}
      </div>
    </TarjetaDeAbajo>
  )
}

/**
 * (V113w, Design «La ubicación y las recompensas» 1, 2 y 5) La hoja que pide la ubicación para COLECCIONAR recompensas: la de HOY (sin casilla) y la del [Visto] sin ubicación (con «No volver a preguntar» y «¿No estás aquí? Desmarcar visto»).
 * Sin [Hacer foto]. Mismo aspecto que el resto de hojas (mármol, círculo, botón dorado único). La casilla apaga TODOS los avisos de ubicación (se vuelven a encender en Ajustes › Ubicación).
 */
export function HojaDeUbicacion({ etiqueta, titulo, subtitulo, error, pidiendo, onActivar, textoActivar = 'Activar ubicación', onCerrar, conCasilla = false, onDesmarcar, datos }: { etiqueta: string; titulo: string; subtitulo: string; error: string | null; pidiendo: boolean; onActivar: () => void; textoActivar?: string; onCerrar: () => void; conCasilla?: boolean; onDesmarcar?: () => void; datos: string }) {
  const [noVolver, setNoVolver] = useState(false)
  const cerrar = () => {
    if (noVolver) ponerAvisosDeUbicacionApagados(true)
    onCerrar()
  }
  return (
    <Capa onCerrar={cerrar} etiqueta={titulo}>
      <div data-visto={datos} data-ubicacion-hoja="1" className="relative flex flex-col gap-3 overflow-hidden rounded-t-[32px] hoja-marmol px-[18px] pb-8 pt-3" style={{ background: '#FFFDF8', color: TINTA, boxShadow: '0 -12px 34px -18px rgba(0,0,0,.5)' }}>
        <TiradorDeHoja oscura />
        <div className="flex justify-between">
          <CirculoMarmol lado={46}>
            <Trazo d={TRAZO.loc} tam={21} grosor={1.6} />
          </CirculoMarmol>
          <Cruz onCerrar={cerrar} />
        </div>
        <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#B58A2E' }}>{etiqueta}</span>
        <span data-titulo-de-hoja="1" style={{ ...tituloDeHoja(26), textWrap: 'balance' as never }}>{titulo}</span>
        <span data-ubicacion-sub style={{ font: "400 14px/1.45 'Geist'", color: error ? ROJO : 'rgba(28,34,48,.68)', textWrap: 'pretty' as never }}>{error ?? subtitulo}</span>
        <button type="button" onClick={onActivar} disabled={pidiendo} data-ubicacion-activar className="mt-2 flex items-center justify-center gap-2 disabled:opacity-60" style={{ ...BOTON_ORO, height: 54, borderRadius: 16, font: "700 16px 'Geist'", border: 'none', cursor: 'pointer' }}>
          <Trazo d={TRAZO.loc} tam={17} grosor={2} />
          {pidiendo ? 'Buscando…' : textoActivar}
        </button>
        <button type="button" onClick={cerrar} data-ubicacion-ahora-no className="min-h-11 self-center px-3" style={{ font: "500 14px 'Geist'", color: 'rgba(28,34,48,.6)', background: 'none', border: 'none' }}>
          Ahora no
        </button>
        {conCasilla && (
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 self-center" style={{ font: "500 14px 'Geist'", color: 'rgba(28,34,48,.72)' }}>
            <input type="checkbox" checked={noVolver} onChange={(e) => setNoVolver(e.target.checked)} data-ubicacion-no-volver className="h-5 w-5" style={{ accentColor: '#1C2230' }} />
            No volver a preguntar
          </label>
        )}
        {onDesmarcar && (
          <button type="button" onClick={onDesmarcar} className="min-h-11 self-center px-3 underline underline-offset-[3px]" style={{ font: "400 12px 'Geist'", color: 'rgba(28,34,48,.5)', background: 'none', border: 'none' }}>
            ¿No estás aquí? Desmarcar visto
          </button>
        )}
      </div>
    </Capa>
  )
}

/** V2, V3, V4, V5 y «Guarda un recuerdo»: la hoja que sale tras el aviso de 5 segundos. */
export function HojaDelVisto({ hoja, acciones }: { hoja: Hoja; acciones: AccionesDeHoja }) {
  const { tipo } = hoja
  if (tipo === 'recuerdo') return <TarjetaRecuerdo hoja={hoja} acciones={acciones} />
  const nombre = displayStopName(hoja.parada.nombre)
  // (V113w) [Visto] sin ubicación: «Activa tu ubicación para ganar tu gema» (o «…tus recompensas»), sin [Hacer foto].
  if (tipo === 'sin_ubicacion') {
    return (
      <HojaDeUbicacion
        datos="hoja-sin_ubicacion"
        etiqueta={`${nombre.toUpperCase()} · VISTO`}
        titulo={hoja.soloRecompensas ? 'Activa tu ubicación para ganar tus recompensas' : 'Activa tu ubicación para ganar tu gema'}
        subtitulo={hoja.soloRecompensas ? 'Con tu ubicación en el destino, tus recompensas son tuyas.' : `Con tu ubicación sabemos que estás ${enSitio(nombre)}.`}
        error={acciones.errorUbicacion}
        pidiendo={acciones.pidiendoUbicacion}
        onActivar={acciones.onActivarUbicacion}
        onCerrar={acciones.onCerrar}
        conCasilla
        onDesmarcar={acciones.onDesmarcar}
      />
    )
  }
  // (V74, 29) Sin rama «oculto»: el Emblema Oculto sale con su propia hoja (`HojaDelEmblema`, en VistoFlujo) y esta nunca la recibía.
  const caja: CSSProperties = { background: '#FFFDF8', color: TINTA }
  const sub = 'rgba(28,34,48,.68)'
  let titulo = ''
  let subtitulo: string | null = null
  let icono = TRAZO.cam
  let iconoFondo = '#F1EADC'
  let iconoColor = TINTA
  let botones: ReactNode = null
  if (tipo === 'ganado') {
    titulo = `Guarda un recuerdo ${deSitio(nombre)}`
    subtitulo = 'Tu gema ya es tuya. La foto es para tu álbum.'
    botones = (
      <>
        <Boton icono={TRAZO.cam} texto="Hacer foto" onClick={acciones.onCamara} estilo={BTN_CAM} />
        <Boton icono={TRAZO.gal} texto="De la galería" onClick={acciones.onGaleria} estilo={BTN_GAL} />
      </>
    )
  } else if (tipo === 'lejos') {
    // (V5) `Parece que no estás…` pasa a preguntar si ya estuvo: lo de hoy también se puede ganar con una foto de la galería.
    titulo = `¿Ya has estado hoy ${enSitio(nombre)}?`
    subtitulo = 'Sube una foto que hiciste allí y gana tu gema.'
    icono = TRAZO.lejos
    iconoFondo = 'rgb(var(--accent-soft))'
    iconoColor = 'rgb(var(--accent))'
    botones = <Boton icono={TRAZO.gal} texto="Elegir de la galería" onClick={acciones.onGaleria} estilo={BTN_CAM} />
  } else {
    titulo = `Guarda un recuerdo ${deSitio(nombre)}`
    subtitulo = 'Una foto para tu álbum.'
    botones = (
      <>
        <Boton icono={TRAZO.cam} texto="Hacer foto" onClick={acciones.onCamara} estilo={BTN_CAM} />
        <Boton icono={TRAZO.gal} texto="De la galería" onClick={acciones.onGaleria} estilo={BTN_GAL} />
      </>
    )
  }
  return (
    <Capa onCerrar={acciones.onCerrar} etiqueta={titulo}>
      <div data-visto={`hoja-${tipo}`} className="relative flex flex-col gap-3 overflow-hidden rounded-t-[26px] hoja-marmol px-[18px] pb-8 pt-3" style={{ ...caja, boxShadow: '0 -12px 34px -18px rgba(0,0,0,.5)' }}>
        <TiradorDeHoja oscura />
        <Cruz onCerrar={acciones.onCerrar} />
        <div className="relative flex items-start gap-3.5 pr-11">
          <span className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-[14px]" style={{ background: iconoFondo, color: iconoColor }}>
            <Trazo d={icono} tam={22} grosor={1.7} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span data-titulo-de-hoja="1" style={{ ...tituloDeHoja(22), textWrap: 'balance' as never }}>{titulo}</span>
            {subtitulo && <span style={{ font: "400 13px/1.45 'Geist'", color: sub, textWrap: 'pretty' as never }}>{subtitulo}</span>}
          </span>
        </div>
        {botones && <div className="grid grid-cols-2 gap-2">{botones}</div>}
        {!hoja.deLaCamara && <button type="button" onClick={acciones.onDesmarcar} className="min-h-11 self-center px-3 underline underline-offset-[3px]" style={{ font: "400 12px 'Geist'", color: 'rgba(28,34,48,.5)', background: 'none', border: 'none' }}>
          ¿No estás aquí? Desmarcar visto
        </button>}
      </div>
    </Capa>
  )
}

/** V1: «Has visto la Fontana de Trevi · Deshacer» (V52: sin género), 5 segundos con su barra. */
export function AvisoDeVisto({ nombre, ms, onDeshacer }: { nombre: string; ms: number; onDeshacer: () => void }) {
  return createPortal(
    <AvisoSobreLaBarra z={85} datos={{ 'data-visto': 'aviso' }} linea={{ total: ms, clave: nombre }} className="relative overflow-hidden !px-0" estilo={{ background: TINTA, animation: 'vistoToast .35s ease both' }}>
      <div className="flex w-full items-center gap-2.5 py-1 pl-4 pr-1.5">
        <span className="flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full" style={{ background: 'oklch(0.55 0.11 150)' }}>
          <Trazo d={TRAZO.check} tam={12} grosor={3} />
        </span>
        <span className="flex-1 py-3" style={{ font: "500 13.5px 'Geist'" }}>Has visto {displayStopName(nombre)}</span>
        <button type="button" onClick={onDeshacer} className="flex h-11 items-center rounded-full px-3.5" style={{ font: "700 13px 'Geist'", color: 'oklch(0.8 0.14 70)', background: 'none', border: 'none' }}>
          Deshacer
        </button>
      </div>
    </AvisoSobreLaBarra>,
    document.body,
  )
}

/** Un mensaje corto («Foto guardada»), que se va solo. */
export function NotaCorta({ texto, onFin }: { texto: string; onFin: () => void }) {
  useEffect(() => {
    // (V45 §6) Solo informa: arriba y se va a los 5 s.
    const t = window.setTimeout(onFin, 5000)
    return () => window.clearTimeout(t)
  }, [onFin, texto])
  return createPortal(
    <AvisoArriba z={85} datos={{ 'data-visto': 'nota' }} onIrse={onFin} estilo={{ font: "500 13.5px 'Geist'" }}>
      <Trazo d={TRAZO.check} tam={14} grosor={2.4} />
      {texto}
    </AvisoArriba>,
    document.body,
  )
}

/** A1: nuestra pantalla antes de las ventanas del móvil. */
export function HojaDePermisos({ onContinuar }: { onContinuar: () => void }) {
  return createPortal(
    <div data-visto="permisos" role="dialog" aria-label="Permisos" className="fixed inset-0 z-[88] flex flex-col justify-end px-3.5 pb-7" style={{ background: FONDO_DE_HOJA, animation: 'vistoFade .3s ease both' }}>
      <div className="mx-auto flex w-full max-w-[480px] flex-col gap-3.5 rounded-[26px] bg-[#FFFDF8] px-5 pb-[18px] pt-[22px]" style={{ animation: 'vistoSheet .5s cubic-bezier(.2,.8,.2,1) both' }}>
        <div className="flex gap-2.5">
          {[TRAZO.cam, TRAZO.loc].map((d) => (
            <span key={d} className="flex h-[52px] w-[52px] items-center justify-center rounded-2xl bg-[#F1EADC]">
              <Trazo d={d} tam={24} grosor={1.7} />
            </span>
          ))}
        </div>
        <span data-titulo-de-hoja="1" style={{ ...tituloDeHoja(24), textWrap: 'pretty' as never }}>Para darte tus logros, necesitamos la cámara y saber dónde estás. Solo mientras usas la app.</span>
        <button type="button" onClick={onContinuar} className="h-[52px] rounded-full border-0 btn-champan " style={{ font: "600 15px 'Geist'" }}>
          Continuar
        </button>
      </div>
    </div>,
    document.body,
  )
}

/** A2: la franja de «Sin conexión». */
export function FranjaSinConexion() {
  return createPortal(
    <div data-visto="sin-conexion" role="status" className="pointer-events-none fixed inset-x-3.5 bottom-[92px] z-[70] mx-auto flex max-w-[480px] items-center gap-2 rounded-xl px-3 py-[7px] text-[#FFFDF8]" style={{ background: TINTA, font: "500 12px/1.35 'Geist'" }}>
      <span style={{ animation: 'vistoBlink 2s ease-in-out infinite', display: 'flex' }}>
        <Trazo d={TRAZO.sinSenal} tam={15} />
      </span>
      Sin conexión. Tus sorpresas te esperan: saldrán al volver la señal.
    </div>,
    document.body,
  )
}

/** Antes de abrir la cámara, la línea de «dentro no se pueden hacer fotos…». */
export function HojaFotoDentro({ destino, onSeguir, onCerrar }: { destino: DestinoDeFoto; onSeguir: () => void; onCerrar: () => void }) {
  return (
    <Capa onCerrar={onCerrar} etiqueta="Antes de la foto">
      <div data-visto="foto-dentro" className="relative flex flex-col gap-3 rounded-t-[26px] hoja-marmol px-[18px] pb-8 pt-3" style={{ color: TINTA }}>
        <TiradorDeHoja />
        <Cruz onCerrar={onCerrar} />
        <div className="flex items-start gap-3.5 pr-11">
          <span className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-[14px] bg-[#F1EADC]">
            <Trazo d={TRAZO.cam} tam={22} grosor={1.7} />
          </span>
          <span className="flex flex-col gap-1">
            <span style={{ font: `600 10px ${MONO}`, letterSpacing: '.16em', textTransform: 'uppercase', color: 'rgba(28,34,48,.55)' }}>Antes de la foto · {destino.nombreSitio}</span>
            <span data-titulo-de-hoja="1" style={{ ...tituloDeHoja(20), textWrap: 'pretty' as never }}>{destino.fotoDentro}</span>
          </span>
        </div>
        <button type="button" onClick={onSeguir} className="flex h-12 items-center justify-center gap-[7px] rounded-full border-0 btn-champan " style={{ font: "600 13.5px 'Geist'" }}>
          <Trazo d={TRAZO.cam} tam={16} />
          Abrir la cámara
        </button>
      </div>
    </Capa>
  )
}

/** 9c + V7: antes de abrir la galería, las fechas del viaje; si la foto no vale, el motivo que da el servidor y [Elegir otra foto]. */
export function HojaGaleria({ nombreSitio, linea, error, subiendo, onElegir, onCerrar }: { nombreSitio: string; linea: string | null; error: string | null; subiendo: boolean; onElegir: () => void; onCerrar: () => void }) {
  return (
    <Capa onCerrar={onCerrar} etiqueta="Tu galería">
      <div data-visto="galeria" className="relative flex flex-col gap-2.5 rounded-t-[32px] hoja-marmol px-[18px] pb-[30px] pt-3" style={{ color: TINTA }}>
        <TiradorDeHoja />
        <Cruz onCerrar={onCerrar} />
        <span className="mt-1 pr-11" style={{ font: `600 10px ${MONO}`, letterSpacing: '.16em', textTransform: 'uppercase', color: 'rgba(28,34,48,.55)' }}>Tu galería</span>
        <span data-titulo-de-hoja="1" className="pr-11" style={tituloDeHoja(24)}>{nombreSitio}</span>
        {linea && (
          <div className="flex items-center gap-2.5 rounded-[14px] bg-[#F5EFE4] px-3 py-2.5">
            <Trazo d={TRAZO.gal} tam={16} />
            <span style={{ font: "500 13px 'Geist'" }}>{linea}</span>
          </div>
        )}
        {error && (
          <div role="alert" data-visto="foto-no-vale" className="flex flex-col gap-2.5 rounded-2xl p-3" style={{ background: 'rgb(var(--accent-red) / .07)', border: '1px solid rgb(var(--accent-red) / .3)' }}>
            <div className="flex items-center gap-2.5">
              <span className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full text-white" style={{ background: ROJO, font: "700 13px 'Geist'" }}>!</span>
              <span className="flex-1" style={{ font: "500 13.5px/1.4 'Geist'", textWrap: 'pretty' as never }}>{error}</span>
            </div>
          </div>
        )}
        <button type="button" onClick={onElegir} disabled={subiendo} className="flex h-12 items-center justify-center gap-[7px] rounded-full disabled:opacity-60" style={error ? { background: '#fff', color: TINTA, border: '1px solid rgba(28,34,48,.16)', font: "600 13.5px 'Geist'" } : { ...BTN_CAM, font: "600 13.5px 'Geist'" }}>
          <Trazo d={TRAZO.gal} tam={16} />
          {subiendo ? 'Comprobando la foto…' : error ? 'Elegir otra foto' : 'Abrir la galería'}
        </button>
      </div>
    </Capa>
  )
}

export interface ParadaDeAyer {
  stopId: string
  nombre: string
  fotoDentro?: string | null
  /** (V113s) El día de esa parada (AAAA-MM-DD), para el texto «Lunes 21 y martes 22: 14 sitios de tu ruta.». */
  fecha?: string | null
}

/** (V113s) «Lunes 21, martes 22 y miércoles 23» de una lista de fechas (sin repetir, en orden). */
export function diasParaElTexto(fechas: (string | null | undefined)[]): string {
  const dias = [...new Set(fechas.filter((f): f is string => Boolean(f)))].sort().map((f) => {
    const t = diaYNumero(f)
    return t.charAt(0).toUpperCase() + t.slice(1)
  })
  if (dias.length <= 1) return dias.join('')
  return `${dias.slice(0, -1).join(', ')} y ${dias[dias.length - 1].toLowerCase()}`
}

/**
 * V8: «Lo de ayer también cuenta» (V113s: con el estilo de Design «Lo que te dejaste ayer», V8: hoja clara de mármol, tira con fotos y «+N», [Subir mis fotos] y «Ahora no»). Con [Subir mis fotos] sale el flujo de reclamar; «Elegir la foto de cada sitio» (la lista) se queda como enlace pequeño.
 *   · Al empezar el día de prueba (`motivo: 'prueba'`): «TU DÍA DE PRUEBA» · «Lo de ayer también cuenta» · «Ayer tenías en tu ruta: …».
 *   · Al comprar el pase a mitad de viaje (`motivo: 'pase'`): «YA TIENES EL PASE …» · «Lo de estos días también cuenta» · «Lunes 21 y martes 22: 14 sitios de tu ruta.» (días reales).
 * La foto de cada sitio es la del viajero si la tiene en el álbum (`miniaturas`); si no, la de la app.
 */
export function HojaLoDeAyer({ paradas, plazo, miniaturas, texto, motivo = 'prueba', pase, route, onReclamar, onElegir, onCerrar }: { paradas: ParadaDeAyer[]; plazo: string | null; miniaturas: Record<string, string>; /** (V5) «Ayer tenías en tu ruta: …» durante el viaje; «En tu viaje tenías: …» después. */ texto?: string; motivo?: 'prueba' | 'pase'; /** El nombre del pase («Pase Roma»), para «YA TIENES EL PASE ROMA». */ pase?: string; route?: Route | null; onReclamar?: () => void; onElegir: (p: ParadaDeAyer) => void; onCerrar: () => void }) {
  const [lista, setLista] = useState(false)
  const nombres = paradas.slice(0, 3).map((p) => (paradas.length > 1 ? enLista(displayStopName(p.nombre)) : displayStopName(p.nombre)))
  const quedan = paradas.length - nombres.length
  const deLaApp = (id: string): Stop | null => route?.days.flatMap((d) => d.stops).find((x) => x.id === id) ?? null
  const visibles = paradas.length > 4 ? paradas.slice(0, 3) : paradas
  const mas = paradas.length - visibles.length
  const conPase = motivo === 'pase'
  const titulo = conPase ? 'Lo de estos días también cuenta' : 'Lo de ayer también cuenta'
  const cuerpo = conPase && texto?.startsWith('Ayer tenías') ? `${diasParaElTexto(paradas.map((p) => p.fecha))}: ${paradas.length} ${paradas.length === 1 ? 'sitio' : 'sitios'} de tu ruta.` : (texto ?? `Ayer tenías en tu ruta: ${nombres.join(', ')}${quedan > 0 ? ` y ${quedan} más` : ''}…`)
  const ojo = conPase ? `YA TIENES EL ${(pase ?? 'PASE').toUpperCase()}` : 'TU DÍA DE PRUEBA'
  const subir = onReclamar ?? (() => setLista(true))
  return (
    <HojaV2 onCerrar={onCerrar} etiqueta={titulo}>
      <div data-visto="lo-de-ayer" data-lo-de-ayer-motivo={motivo} className="flex flex-col gap-3">
        {!lista ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <span className="flex flex-col gap-1">
                <span data-lo-de-ayer-ojo style={{ font: "700 9.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#9A7228' }}>{ojo}</span>
                <span data-titulo-de-hoja="1" style={tituloDeHoja(30)}>{titulo}</span>
              </span>
              <CruzDeHoja onCerrar={onCerrar} enLinea />
            </div>
            <span data-visto="lo-de-ayer-texto" className="text-[14.5px] leading-[1.4] text-[#1C2230]/70">{cuerpo}</span>
            <div data-lo-de-ayer-tira className="-mr-[18px] flex gap-2 overflow-x-auto py-1 pr-[18px]" style={{ scrollbarWidth: 'none' }}>
              {visibles.map((p) => {
                const st = deLaApp(p.stopId)
                return st ? (
                  <SitioDeLaTira key={p.stopId} parada={st} ciudad={route?.destination ?? ''} suya={miniaturas[p.stopId] ?? null} visto={false} nombre={comoTitulo(enLista(displayStopName(p.nombre)))} />
                ) : null
              })}
              {mas > 0 && (
                <span data-lo-de-ayer-mas className="flex flex-none items-center justify-center" style={{ width: 70, height: 92, borderRadius: 18, background: 'rgba(233,199,122,.22)', border: '1px solid rgba(181,138,46,.3)', font: "400 24px 'Instrument Serif',serif", color: '#9A7228' }}>
                  +{mas}
                </span>
              )}
            </div>
            <span className="text-[14.5px] leading-[1.4] text-[#1C2230]/80">Sube tus fotos y descubre lo que ganaste.</span>
            {plazo && <span style={{ font: `600 11px ${MONO}`, color: '#9A7228' }}>{plazo}</span>}
            <button type="button" data-visto="lo-de-ayer-reclamar" onClick={subir} className="mt-1 flex min-h-[52px] items-center justify-center gap-2 rounded-2xl px-3 text-center text-[15px] font-bold" style={BOTON_ORO}>
              <Trazo d={TRAZO.gal} tam={17} grosor={1.9} />
              Subir mis fotos
            </button>
            {onReclamar && (
              <button type="button" data-visto="lo-de-ayer-elegir" onClick={() => setLista(true)} className="min-h-11 self-center px-3 underline underline-offset-[3px]" style={{ font: "400 12.5px 'Geist'", color: 'rgba(28,34,48,.55)', background: 'none', border: 'none' }}>
                Elegir la foto de cada sitio
              </button>
            )}
            <button type="button" data-visto="lo-de-ayer-ahora-no" onClick={onCerrar} className="min-h-11 self-center px-4 text-[13px] font-semibold text-[#1C2230]/55">Ahora no</button>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <span data-titulo-de-hoja="1" style={tituloDeHoja(30)}>{titulo}</span>
              <CruzDeHoja onCerrar={onCerrar} enLinea />
            </div>
            <span className="text-[14.5px] leading-[1.4] text-[#1C2230]/70">Elige la foto de cada sitio:</span>
            <div className="flex flex-col gap-2">
              {paradas.map((p) => (
                <div key={p.stopId} className="flex items-center gap-2.5 rounded-2xl bg-[#FFFDF8] py-2 pl-3.5 pr-2" style={{ border: '1px solid rgba(181,138,46,.35)' }}>
                  <span className="min-w-0 flex-1" style={{ font: "500 14px/1.3 'Geist'" }}>{displayStopName(p.nombre)}</span>
                  <button type="button" onClick={() => onElegir(p)} aria-label={`Elegir foto ${deSitio(displayStopName(p.nombre))}`} className="flex h-11 w-11 flex-none items-center justify-center rounded-full border-0" style={BTN_CAM_ORO}>
                    <Trazo d={TRAZO.gal} tam={17} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </HojaV2>
  )
}
