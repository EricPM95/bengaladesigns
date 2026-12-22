import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { DayPlan, Route } from '../../../lib/types'
import { enviarFotoDeLaCamara, ubicacionDeAhora, type RespuestaDeHecho } from '../../../lib/logros'
import { esSimulada } from '../../../lib/ubicacionDelMovil'
import { borrarFoto, fotosDelSitio, listarFotos, type FotoViaje } from '../../../lib/fotosViaje'
import { haversineMeters } from '../../../lib/distanceMock'
import { avisarFallo } from '../../../lib/avisoDeFallo'
import { displayStopName } from '../../../lib/format'
import { diasQueQuedanParaReclamar, faseDeReclamo, fechasDe } from '../../../lib/reclamar'
import { abrirPase } from '../../../lib/pago'
import { nombreDelPase } from '../../../lib/nombrePase'
import { camaraExplicada, paradaDeAhora, guardarFotoSinSubir, idDeFotoSubida, marcarCamaraExplicada, modoDeCamara, moverFotoDeCamara, paradaDeLaFoto, paradasParaLaFoto, subirFotosPendientes, subirYComprobar, textoDeDistancia, useCamaraViajeStore, type FaseDelViaje, type ModoDeCamara, type ParadaDeFoto, type PedidoDeFoto, type ResultadoDeLaSubida } from '../../../lib/camaraViaje'
import { useLogrosStore } from '../../../store/useLogrosStore'
import { useMomentosUI } from '../../logros/momentos/useMomentosUI'
import { useSyncStore } from '../../../store/useSyncStore'
import { accesoLibreSabido } from '../../../lib/paseEstado'
import { useVistoStore } from '../../logros/visto/vistoStore'
import { CamaraApp } from '../../logros/visto/CamaraApp'
import { abrirGaleriaDeReclamo } from '../../logros/reclamar/Reclamar'
import { EstilosDelVisto } from '../../logros/visto/Hojas'
import { avisosDeUbicacionApagados, ponerAvisosDeUbicacionApagados, useUbicacionActivada } from '../../../lib/avisosDeUbicacion'
import { CuadradoFecha } from '../../ui/CuadradoFecha'
import { AvisoArriba } from '../../ui/AvisoArriba'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { TiradorDeHoja } from '../../ui/TiradorDeHoja'
import { tituloDeHoja } from '../../ui/tituloDeHoja'
import { HojaOpciones, ICONOS_OPCION, OpcionTarjeta } from '../../ui/HojaOpciones'
import { AZUL_PASE, CandadoRedondo, SOMBRA_PASE } from '../../pase/Candado'
import { FotoEnGrande } from '../fotos/FotoEnGrande'
import { useHuecoDePestana } from '../../flotantes/flotantes'
import { BOTON_DE_PESTANA } from '../../flotantes/PestanaFlotante'
import { BOTON_ORO, DORADO } from '../../ui/botonesOro'
import { FONDO_DE_HOJA } from '../../ui/fondoDeHoja'

/**
 * LA CÁMARA DE VIAJE EN HOY (Tanda HOY1, K1 a K4; V103i: Design «Ficha de parada» › «CÁMARA DE VIAJE» y «AVISO DE FOTO»). El botón de la pestaña se ve antes y durante el viaje y, después, mientras dure el plazo para
 * reclamar; lo que hace al tocarlo depende del momento (`modoDeCamara`). Haces la foto y el servidor mira dónde estás: en un sitio con logro (esté o no en tu ruta, también La Graciosa) sale «¡Eh! Aquí hay algo…» y
 * el logro de siempre; si no, el aviso de arriba «Guardada en {parada}» (o «Guardada en tu álbum · Día N») con [Cambiar] / [Elegir parada]; sin conexión, la foto se guarda en el móvil y se comprueba al volver la señal.
 */
const TINTA = '#1C2230'
const ORO = '#B58A2E'
const ORO_CLARO = '#F3D88F'
const SERIF = "'Instrument Serif',serif"
const MONO = "'Geist Mono',monospace"
const DEGRADADO_ORO = DORADO
const CAMARA = 'M4 8h3l2-3h6l2 3h3v11H4zM12 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z'

function Trazo({ d, tam, color = 'currentColor', grosor = 1.9 }: { d: string; tam: number; color?: string; grosor?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={grosor} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
      <path d={d} />
    </svg>
  )
}

type Resultado = { tipo: 'logro'; respuesta: RespuestaDeHecho } | { tipo: 'recuerdo'; mensaje: string | null } | { tipo: 'sin_conexion' }

const LINEAS = [
  'Haz una foto en cada parada y gana sus gemas y sus emblemas ocultos.',
  '¿Pasaste por un sitio sin hacer la foto? Súbela después desde tu galería y gana su recompensa.',
  'Y todas se guardan en tu álbum, día a día.',
]
const RELOJ = 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5V12l3 2'

/** La caja de «Cada foto suma.» con sus tres dibujos (la cámara, la gema y el emblema oculto), como en Design. */
function CajaDeLaCamara({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3" style={{ padding: 18, borderRadius: 24, background: 'linear-gradient(160deg,#FFFDF8,#FBF0D8)', border: '1.5px solid #D9BC7C', boxShadow: '0 0 0 4px rgba(243,216,143,.22)' }}>
      <div className="flex items-center gap-2.5" aria-hidden="true">
        <span className="flex flex-none items-center justify-center" style={{ width: 50, height: 50, borderRadius: 16, background: 'linear-gradient(135deg,#F6E7BE,#E2C887)', border: '1px solid #C9A04A' }}>
          <Trazo d={CAMARA} tam={22} color="#3B2A0C" />
        </span>
        <span className="flex-1" />
        <svg width="34" height="34" viewBox="0 0 40 40">
          <defs>
            <linearGradient id="camara-gema" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#F7B6C8" />
              <stop offset=".5" stopColor="#C2325A" />
              <stop offset="1" stopColor="#6E1430" />
            </linearGradient>
            <linearGradient id="camara-emblema" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#F3E2B0" />
              <stop offset=".55" stopColor="#D2B67A" />
              <stop offset="1" stopColor="#8E6820" />
            </linearGradient>
          </defs>
          <path d="M12 6h16l8 10-16 19L4 16z" fill="url(#camara-gema)" />
          <path d="M4 16h32M12 6l4 10 4 19 4-19 4-10M16 16l4-10 4 10" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1" />
        </svg>
        <svg width="34" height="34" viewBox="0 0 40 40">
          <circle cx="20" cy="20" r="17" fill="url(#camara-emblema)" />
          <circle cx="20" cy="20" r="13" fill="none" stroke="#FFF4D6" strokeWidth="1.2" opacity=".8" />
          <text x="20" y="26.5" textAnchor="middle" fontFamily="Instrument Serif,serif" fontSize="19" fill="#4A3510">
            ?
          </text>
        </svg>
      </div>
      <span data-camara-viaje="titular" style={{ font: `400 34px/1 ${SERIF}` }}>{titulo}</span>
      {children}
    </div>
  )
}

const VERDE_UBICACION = 'linear-gradient(135deg,#5A9A6E,#2F6E48)'
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const SEMANA_CORTA = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']
const PIN = 'M12 21s-7-6.2-7-11.2A7 7 0 0 1 19 9.8C19 14.8 12 21 12 21zM12 7.5a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z'

/** (V113w, Design «Tu cámara de viaje» A, B y C) «SE ACTIVA EL 24 DE DICIEMBRE · Cuando empiece tu viaje» con el cuadrado de la fecha de toda la app (solo ANTES del viaje). */
function TarjetaDeLaFecha({ inicio }: { inicio: string | null }) {
  const f = inicio ? new Date(`${inicio}T12:00:00Z`) : null
  return (
    <div data-camara-viaje="fechas" className="flex items-center gap-3" style={{ padding: 12, borderRadius: 22, background: '#FFFDF8', boxShadow: '0 8px 20px -14px rgba(60,40,10,.45), 0 0 0 1px rgba(181,138,46,.18)' }}>
      {f && <CuadradoFecha semana={SEMANA_CORTA[f.getUTCDay()]} numero={f.getUTCDate()} datos={{ 'data-fecha-camara': '1' }} />}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span style={{ font: `600 10px ${MONO}`, letterSpacing: '.14em', color: '#B58A2E' }}>{f ? `SE ACTIVA EL ${f.getUTCDate()} DE ${MESES_LARGOS[f.getUTCMonth()].toUpperCase()}` : 'SE ACTIVA CUANDO EMPIECE'}</span>
        <span style={{ font: `400 21px/1.15 ${SERIF}` }}>Cuando empiece tu viaje</span>
      </span>
    </div>
  )
}

/**
 * (V113w, Design «Tu cámara de viaje» A, B y C) Antes del viaje y la primera vez durante él: dos tarjetas. «Tus recuerdos» (con o sin ubicación; sin pase, la línea «Sin pase, una foto por sitio.») y «Tus recompensas»
 * (sin pase: candado y el nombre del pase en dorado, que lleva al pase; con pase, sin candado). Debajo, [Activar ubicación] (verde, solo activa la ubicación: NO abre la cámara) o «✓ Ubicación activada».
 */
function CuerpoNuevo({ conAcceso, pase, ubic, onVerPase }: { conAcceso: boolean; pase: string; ubic: ReturnType<typeof useUbicacionActivada>; onVerPase: () => void }) {
  return (
    <>
      <div data-camara-viaje="recuerdos" className="flex items-start gap-3" style={{ padding: 14, borderRadius: 24, background: '#FFFDF8', boxShadow: '0 8px 20px -14px rgba(60,40,10,.45), 0 0 0 1px rgba(181,138,46,.18)' }}>
        <span aria-hidden="true" className="flex flex-none items-center justify-center" style={{ width: 46, height: 46, borderRadius: 14, background: 'linear-gradient(135deg,#F6E7BE,#E2C887)', border: '1px solid #C9A04A' }}>
          <Trazo d={CAMARA} tam={21} color="#3B2A0C" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span style={{ font: `400 22px/1.1 ${SERIF}` }}>Tus recuerdos</span>
          <span style={{ font: "400 14px/1.4 'Geist'", color: '#3A3F4A' }}>Haz fotos en cada parada y se guardan en tu álbum, día a día. Con o sin ubicación.</span>
          {!conAcceso && <span data-camara-viaje="sin-pase-una-foto" style={{ font: "400 12.5px 'Geist'", color: 'rgba(28,34,48,.5)' }}>Sin pase, una foto por sitio.</span>}
        </span>
      </div>
      <div data-camara-viaje="recompensas" className="relative flex flex-col gap-3" style={{ padding: 14, borderRadius: 24, background: 'linear-gradient(160deg,#FFFDF8,#FBF0D8)', border: '1.5px solid #D9BC7C' }}>
        {!conAcceso && (
          <button type="button" onClick={onVerPase} aria-label={`Ver el ${pase}`} data-camara-viaje="candado" className="absolute border-0 bg-transparent p-0" style={{ top: -8, right: -4 }}>
            <CandadoRedondo diametro={26} />
          </button>
        )}
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="flex flex-none flex-col items-center gap-1" style={{ width: 46 }}>
            <svg width="26" height="26" viewBox="0 0 40 40">
              <defs>
                <linearGradient id="camara-gema-n" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#F7B6C8" />
                  <stop offset=".5" stopColor="#C2325A" />
                  <stop offset="1" stopColor="#6E1430" />
                </linearGradient>
              </defs>
              <path d="M12 6h16l8 10-16 19L4 16z" fill="url(#camara-gema-n)" />
              <path d="M4 16h32M12 6l4 10 4 19 4-19 4-10M16 16l4-10 4 10" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1" />
            </svg>
            <svg width="24" height="24" viewBox="0 0 40 40">
              <circle cx="20" cy="20" r="17" fill="#D2B67A" />
              <circle cx="20" cy="20" r="13" fill="none" stroke="#FFF4D6" strokeWidth="1.2" opacity=".8" />
              <text x="20" y="26.5" textAnchor="middle" fontFamily="Instrument Serif,serif" fontSize="19" fill="#4A3510">?</text>
            </svg>
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span style={{ font: `400 22px/1.1 ${SERIF}` }}>Tus recompensas</span>
            <span data-camara-viaje="texto-recompensas" style={{ font: "400 14px/1.4 'Geist'", color: '#3A3F4A' }}>
              {conAcceso ? (
                'Con la ubicación activada, tus fotos ganan gemas y emblemas ocultos.'
              ) : (
                <>
                  Con el{' '}
                  <button type="button" onClick={onVerPase} data-camara-viaje="ver-pase" className="border-0 bg-transparent p-0" style={{ font: "700 14px 'Geist'", color: '#B58A2E' }}>
                    {pase}
                  </button>{' '}
                  y la ubicación activada, tus fotos ganan gemas y emblemas ocultos.
                </>
              )}
            </span>
            <span style={{ font: "400 14px/1.4 'Geist'", color: '#3A3F4A' }}>¿Pasaste por un sitio sin foto? Súbela después desde la galería de tu móvil.</span>
          </span>
        </div>
        <div style={{ borderTop: '1px solid rgba(181,138,46,.28)' }} className="flex flex-col gap-2.5 pt-3">
          {ubic.activada ? (
            <span data-camara-viaje="ubicacion-activada" className="flex items-center gap-2" style={{ font: "700 14px 'Geist'", color: '#2F6E48' }}>
              <Trazo d="M5 12.5l4.5 4.5L19 7.5" tam={16} grosor={2.4} />
              Ubicación activada
            </span>
          ) : (
            <>
              <span style={{ font: "700 13.5px/1.3 'Geist'", color: '#6E5018' }}>Para ganar recompensas, necesitamos tu ubicación</span>
              <button type="button" onClick={() => void ubic.pedir()} disabled={ubic.pidiendo} data-camara-viaje="activar-ubicacion" className="flex items-center justify-center gap-2 disabled:opacity-60" style={{ height: 48, borderRadius: 14, border: 'none', background: VERDE_UBICACION, color: '#fff', font: "700 15px 'Geist'", cursor: 'pointer', boxShadow: '0 10px 20px -14px rgba(30,90,60,.8)' }}>
                <Trazo d={PIN} tam={17} color="#fff" grosor={2} />
                {ubic.pidiendo ? 'Buscando…' : 'Activar ubicación'}
              </button>
              {ubic.error && <span data-camara-viaje="error-ubicacion" style={{ font: "400 12.5px/1.35 'Geist'", color: 'rgb(var(--accent-red))' }}>{ubic.error}</span>}
            </>
          )}
        </div>
      </div>
    </>
  )
}

/**
 * (V113w, Design «La ubicación y las recompensas» 3) La foto de la cámara hecha con la ubicación apagada: «Foto guardada en tu álbum · Activa tu ubicación para que tus fotos ganen recompensas» [Activar] · casilla «No volver a preguntar» · ×.
 * Sale en cada foto hasta que se marque la casilla. La casilla se guarda al cerrar (× o se va sola a los 12 s) y apaga todos los avisos de ubicación (Ajustes › Ubicación los vuelve a encender).
 */
function AvisoDeFotoSinUbicacion({ url, error, pidiendo, onActivar, onCerrar }: { url: string; error: string | null; pidiendo: boolean; onActivar: () => void; onCerrar: () => void }) {
  const [noVolver, setNoVolver] = useState(false)
  const cierre = useRef<() => void>(() => undefined)
  cierre.current = () => {
    if (noVolver) ponerAvisosDeUbicacionApagados(true)
    onCerrar()
  }
  useEffect(() => {
    const t = window.setTimeout(() => cierre.current(), 12000)
    return () => window.clearTimeout(t)
  }, [])
  return createPortal(
    <AvisoArriba z={86} onIrse={() => cierre.current()} datos={{ 'data-camara-viaje': 'sin-ubicacion' }} estilo={{ flexDirection: 'column', alignItems: 'stretch', gap: 8, borderRadius: 22, padding: 12 }}>
      <span className="flex items-start gap-2.5">
        <span className="block flex-none overflow-hidden" style={{ width: 44, height: 44, borderRadius: 12, border: '1.5px solid rgba(181,138,46,.5)', background: '#3E2E2A' }}>
          <img src={url} alt="" className="h-full w-full object-cover" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <b className="flex items-center gap-1.5" style={{ font: "700 13.5px/1.25 'Geist'" }}>
            <Trazo d="M5 12.5l4.5 4.5L19 7.5" tam={13} grosor={2.6} color="#2F6E48" />
            Foto guardada en tu álbum
          </b>
          <span data-camara-viaje="sin-ubicacion-texto" style={{ font: "400 12.5px/1.35 'Geist'", color: error ? 'rgb(var(--accent-red))' : 'rgba(28,34,48,.68)' }}>{error ?? 'Activa tu ubicación para que tus fotos ganen recompensas'}</span>
        </span>
        <button type="button" onClick={() => cierre.current()} aria-label="Cerrar" data-camara-viaje="sin-ubicacion-cerrar" className="zona-toque flex-none border-0 bg-transparent" style={{ padding: 4, color: 'var(--azul-noche)', font: "500 18px 'Geist'", lineHeight: 1 }}>
          ×
        </button>
      </span>
      <span className="flex items-center justify-between gap-2">
        <label className="flex min-h-9 cursor-pointer items-center gap-2" style={{ font: "500 13px 'Geist'", color: 'rgba(28,34,48,.72)' }}>
          <input type="checkbox" checked={noVolver} onChange={(e) => setNoVolver(e.target.checked)} data-camara-viaje="sin-ubicacion-no-volver" className="h-[18px] w-[18px]" style={{ accentColor: '#1C2230' }} />
          No volver a preguntar
        </label>
        <button type="button" onClick={onActivar} disabled={pidiendo} data-camara-viaje="sin-ubicacion-activar" className="flex items-center gap-1.5 disabled:opacity-60" style={{ ...BOTON_ORO, height: 36, padding: '0 14px', borderRadius: 12, font: "700 13px 'Geist'", border: 'none', cursor: 'pointer' }}>
          <Trazo d={PIN} tam={14} grosor={2} />
          {pidiendo ? 'Buscando…' : 'Activar'}
        </button>
      </span>
    </AvisoArriba>,
    document.body,
  )
}

/**
 * La hoja de abajo «Tu cámara de viaje» (V103i): antes del viaje (cuándo se activa + [Entendido]), la primera vez durante el viaje ([Abrir cámara]) y después, en los 30 días para reclamar (cuántos quedan + [Subir de la galería]).
 * Sin pase, la línea con candado (lleva a la página del pase); con el cobro apagado, «Con tu acceso completo, sin límite». El día de prueba no se menciona.
 */
function HojaCamara({ modo, conAcceso, destino, inicio, quedan, onCerrar, onAbrir, onSubir, onVerPase }: { modo: ModoDeCamara; conAcceso: boolean; destino: string; inicio: string | null; quedan: number | null; onCerrar: () => void; onAbrir: () => void; onSubir: () => void; onVerPase: () => void }) {
  const pase = nombreDelPase(destino)
  const BOTON = { ...BOTON_ORO, height: 54, borderRadius: 16, font: "700 16px 'Geist'", border: 'none', cursor: 'pointer' } as const
  const PASTILLA = { padding: '13px 14px', borderRadius: 18, background: '#F3E6C8', font: "600 14.5px/1.35 'Geist'" } as const
  const despues = modo === 'despues'
  const ubic = useUbicacionActivada()
  return createPortal(
    <div data-camara-viaje="hoja" data-modo={modo} data-con-pase={conAcceso ? '1' : '0'} role="dialog" aria-modal="true" aria-label="Tu cámara de viaje" className="fixed inset-0 z-[80] flex flex-col justify-end">
      <button type="button" aria-label="Cerrar" onClick={onCerrar} className="absolute inset-0 cursor-default border-0 p-0" style={{ background: FONDO_DE_HOJA, animation: 'vistoFade .3s ease both' }} />
      <div className="hoja-marmol relative mx-auto flex max-h-[92vh] w-full max-w-[520px] flex-col gap-4 overflow-y-auto px-[18px] pb-[26px] pt-2.5" style={{ borderRadius: '32px 32px 0 0', background: '#FFF8EC', boxShadow: '0 -20px 40px rgba(0,0,0,.25)', animation: 'vistoSheet .5s cubic-bezier(.2,.8,.2,1) both', color: TINTA }}>
        <span className="flex justify-center">
          <TiradorDeHoja />
        </span>
        <div className="flex items-center justify-between">
          <span data-titulo-de-hoja="1" style={tituloDeHoja(30)}>Tu cámara de viaje</span>
          <CruzDeHoja onCerrar={onCerrar} enLinea />
        </div>
        {!despues && <CuerpoNuevo conAcceso={conAcceso} pase={pase} ubic={ubic} onVerPase={onVerPase} />}
        {despues && (
        <CajaDeLaCamara titulo='¿Te falta algo?'>
          {despues ? (
            <span data-camara-viaje="texto" style={{ font: "500 16px/1.4 'Geist'", color: '#3A3F4A' }}>
              Sube tus fotos del viaje y reclámalo.
            </span>
          ) : (
            <span data-camara-viaje="texto" className="flex flex-col gap-2.5">
              {LINEAS.map((l) => (
                <span key={l} className="flex gap-2.5" style={{ font: "500 16px/1.4 'Geist'", color: '#3A3F4A' }}>
                  <span aria-hidden="true" className="flex-none" style={{ width: 7, height: 7, marginTop: 8, borderRadius: '50%', background: '#C99A44' }} />
                  <span>{l}</span>
                </span>
              ))}
            </span>
          )}
        </CajaDeLaCamara>
        )}
        {despues && !conAcceso ? (
          <button type="button" onClick={onVerPase} data-camara-viaje="ver-pase" data-linea-pase="camara" className="flex w-full items-center gap-3 text-left" style={{ padding: '13px 14px', borderRadius: 20, background: AZUL_PASE, boxShadow: SOMBRA_PASE, font: "400 14px/1.45 'Geist'", color: 'rgba(251,243,226,.88)', cursor: 'pointer', border: 'none' }}>
            <CandadoRedondo diametro={30} />
            <span className="min-w-0 flex-1">
              Sin pase, una foto por sitio y solo para tu álbum. Las recompensas, con el <b style={{ color: '#F3D88F', fontWeight: 700 }}>{pase}</b>.
            </span>
          </button>
        ) : despues && accesoLibreSabido() ? (
          // (V103c) Cobro apagado: sin nombre de pase (nadie lo ha comprado).
          <span data-camara-viaje="pase" style={{ font: "500 14px/1.45 'Geist'", color: '#3A3F4A', paddingInline: 4 }}>
            Con tu <b style={{ color: '#8E6820' }}>acceso completo</b>, sin límite
          </span>
        ) : null}
        {modo === 'antes' && <TarjetaDeLaFecha inicio={inicio} />}
        {despues && quedan !== null && (
          <div data-camara-viaje="quedan" className="flex items-center gap-2.5" style={PASTILLA}>
            <Trazo d={RELOJ} tam={18} color="#6E5018" grosor={1.9} />
            <span>{quedan === 1 ? 'Te queda 1 día' : `Te quedan ${quedan} días`}</span>
          </div>
        )}
        {/* (V113w) La primera vez durante el viaje, [Entendido] abre la cámara: si antes activó la ubicación, sus fotos la llevan; si no, se guardan sin ella. */}
        {modo === 'primera_vez' && (
          <button type="button" onClick={onAbrir} data-camara-viaje="abrir" className="flex items-center justify-center" style={BOTON}>
            Entendido
          </button>
        )}
        {modo === 'antes' && (
          <button type="button" onClick={onCerrar} data-camara-viaje="entendido" className="flex items-center justify-center" style={BOTON}>
            Entendido
          </button>
        )}
        {despues && (
          <button type="button" onClick={onSubir} data-camara-viaje="subir" className="flex items-center justify-center" style={BOTON}>
            Subir de la galería
          </button>
        )}
      </div>
    </div>,
    document.body,
  )
}

/** (V5, 4) Con pase y durante el viaje, el botón ofrece [Hacer foto] y [Subir de la galería] (esta usa lo de «Reclamar con tus fotos»: varias a la vez, con su resumen). */
function ElegirCamaraOGaleria({ onCamara, onGaleria, onCerrar }: { onCamara: () => void; onGaleria: () => void; onCerrar: () => void }) {
  // (V93a) El menú de siempre de la app (filas con su «›»).
  return (
    <HojaOpciones titulo="Tu cámara de viaje" onCerrar={onCerrar} datos="camara-viaje" z={80}>
      <div data-camara-viaje="elegir" className="flex flex-col gap-[9px]">
        <OpcionTarjeta icono={ICONOS_OPCION.camara} titulo="Hacer foto" atributos={{ 'data-camara-viaje': 'hacer-foto' }} onClick={onCamara} />
        <OpcionTarjeta icono={ICONOS_OPCION.galeria} titulo="Subir de la galería" atributos={{ 'data-camara-viaje': 'subir-galeria' }} onClick={onGaleria} />
      </div>
    </HojaOpciones>
  )
}

/** (V5) Sin pase, una foto por lugar: si el lugar ya tiene la suya, se pregunta antes de cambiarla. */
function PreguntaDeCambio({ pase, onPase, onCambiar, onDejar }: { pase: string; onPase: () => void; onCambiar: () => void; onDejar: () => void }) {
  return createPortal(
    <div data-camara-viaje="cambiar" role="dialog" aria-label="Una foto por lugar" className="fixed inset-0 z-[88] flex items-center justify-center px-[22px]" style={{ background: 'rgba(20,16,10,.55)', animation: 'vistoFade .3s ease both' }}>
      <div className="flex w-full max-w-[400px] flex-col gap-3.5" style={{ borderRadius: 26, background: '#FBF3E2', color: TINTA, padding: '22px 20px 18px', boxShadow: '0 30px 60px -20px rgba(0,0,0,.6)' }}>
        <span style={{ font: `400 26px/1.1 ${SERIF}` }}>Sin el Pase, una foto por parada. Esta ya tiene la suya.</span>
        <button type="button" onClick={onPase} data-camara-viaje="mas-fotos-pase" style={{ height: 50, borderRadius: 16, font: "700 15px 'Geist'", background: DEGRADADO_ORO, color: '#4A3510', border: 'none' }}>
          Más fotos con el {pase}
        </button>
        <button type="button" onClick={onCambiar} data-camara-viaje="cambiar-si" style={{ height: 50, borderRadius: 16, font: "600 15px 'Geist'", background: '#FFFDF8', color: TINTA, border: '1px solid rgba(28,34,48,.16)' }}>
          Cambiar la que tenía
        </button>
        <button type="button" onClick={onDejar} data-camara-viaje="cambiar-no" className="border-0 bg-transparent" style={{ padding: '4px 0', font: "500 13.5px 'Geist'", color: 'rgba(28,34,48,.6)', textDecoration: 'underline', textUnderlineOffset: 3 }}>
          Dejar la que tenía
        </button>
      </div>
    </div>,
    document.body,
  )
}

/** K2: «¡Eh! Aquí hay algo…» (la foto ha desbloqueado un logro de este sitio). */
function PantallaAlgo({ onDescubrir }: { onDescubrir: () => void }) {
  return createPortal(
    <div data-camara-viaje="algo" role="dialog" aria-label="Aquí hay algo" className="fixed inset-0 z-[85] flex items-center justify-center px-[22px]" style={{ background: 'rgba(20,16,10,.62)', animation: 'vistoFade .3s ease both' }}>
      <div className="flex w-full max-w-[420px] flex-col items-center gap-3.5 text-center" style={{ borderRadius: 30, background: TINTA, color: '#FBF3E2', padding: '26px 20px 20px', boxShadow: '0 30px 60px -20px rgba(0,0,0,.7),0 0 0 1px rgba(243,216,143,.4)' }}>
        <span className="flex items-center justify-center" style={{ width: 84, height: 84, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%,#2A3250,#10162E)', border: `2px solid ${ORO}`, boxShadow: '0 0 30px rgba(243,216,143,.45)', font: `400 52px/1 ${SERIF}`, color: ORO_CLARO }}>?</span>
        <span style={{ font: `400 32px/1.1 ${SERIF}` }}>
          ¡Eh! Aquí hay <em style={{ color: ORO_CLARO }}>algo…</em>
        </span>
        <span style={{ font: "400 14.5px/1.4 'Geist'", color: 'rgba(251,243,226,.78)' }}>Tu foto ha desbloqueado un logro de este sitio.</span>
        <button type="button" onClick={onDescubrir} data-camara-viaje="descubrirlo" className="self-stretch" style={{ height: 52, borderRadius: 16, font: "700 15.5px 'Geist'", background: DEGRADADO_ORO, color: '#4A3510', border: 'none', boxShadow: '0 10px 20px -14px rgba(110,80,24,.7),inset 0 1px 0 rgba(255,255,255,.55)' }}>
          Descubrirlo
        </button>
      </div>
    </div>,
    document.body,
  )
}

/** Lo que se sabe de la foto recién hecha, para el aviso y para «¿De qué sitio es esta foto?». */
interface FotoHecha {
  /** El id de la foto en la cola del móvil. */
  idLocal: string
  tripId: string
  dayNumber: number
  /** La parada donde se ha guardado; null = solo en el álbum del día. */
  stopName: string | null
  /** Dónde estaba el móvil al hacerla. */
  donde: { lat: number; lng: number } | null
  url: string
}

const MS_DEL_AVISO_DE_FOTO = 3000

/** (V103i, Design «AVISO DE FOTO» 1 y 3) Arriba, encima de la pantalla donde se estaba: miniatura, dónde se ha guardado y [Cambiar] / [Elegir parada]. Se va solo a los 3 segundos. La miniatura abre la foto en grande (con [Guardar en mi galería]). */
function AvisoDeFoto({ foto, sinRed, mensaje, onElegir, onVer, onFin }: { foto: FotoHecha; sinRed: boolean; mensaje: string | null; onElegir: () => void; onVer: () => void; onFin: () => void }) {
  // `onFin` por una ref: si el padre lo pasa nuevo en cada pintado, el temporizador no se reinicia.
  const finRef = useRef(onFin)
  finRef.current = onFin
  useEffect(() => {
    const t = window.setTimeout(() => finRef.current(), MS_DEL_AVISO_DE_FOTO)
    return () => window.clearTimeout(t)
  }, [foto.idLocal, foto.stopName])
  const linea = sinRed ? 'La comprobamos cuando vuelvas a tener conexión' : mensaje
  return createPortal(
    <AvisoArriba z={86} onIrse={onFin} datos={{ 'data-camara-viaje': sinRed ? 'sin-conexion' : 'recuerdo' }} estilo={{ background: TINTA, color: '#FFFDF8', border: '1px solid rgba(243,216,143,.35)', borderRadius: 20, padding: '8px 14px 8px 8px', boxShadow: '0 16px 30px -14px rgba(14,21,48,.75)', animation: 'vistoToast .35s ease both' }}>
      <button type="button" onClick={onVer} data-camara-viaje="miniatura" aria-label="Ver la foto en grande" className="zona-toque flex-none overflow-hidden p-0" style={{ width: 44, height: 44, borderRadius: 12, border: '1.5px solid rgba(255,253,248,.85)', background: '#3E2E2A' }}>
        <img src={foto.url} alt="" className="h-full w-full object-cover" />
      </button>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span style={{ font: `600 10.5px ${MONO}`, letterSpacing: '.14em', color: '#E9C77A' }}>FOTO GUARDADA</span>
        <b data-camara-viaje="donde" style={{ font: "600 14.5px/1.25 'Geist'" }}>{foto.stopName ? `Guardada en ${displayStopName(foto.stopName)}` : `Guardada en tu álbum · Día ${foto.dayNumber}`}</b>
        {linea && <span style={{ font: "400 12.5px/1.3 'Geist'", color: 'rgba(251,243,226,.7)' }}>{linea}</span>}
      </span>
      <button type="button" onClick={onElegir} data-camara-viaje="cambiar-parada" className="zona-toque flex-none border-0 bg-transparent" style={{ padding: '6px 2px', font: "600 13.5px 'Geist'", color: '#F3D88F', textDecoration: 'underline', textUnderlineOffset: 3 }}>
        {foto.stopName ? 'Cambiar' : 'Elegir parada'}
      </button>
    </AvisoArriba>,
    document.body,
  )
}

/** (V113e) Una foto que NO se ha podido guardar lo dice (nunca el aviso de «guardada» ni la foto que vuela al Perfil): «No se ha podido guardar la foto» + [Reintentar]. Se queda hasta reintentar o cerrarlo. Misma pieza (`AvisoArriba`) y mismo aspecto que «Foto guardada». */
function AvisoDeFotoFallida({ foto, trabajando, onReintentar, onCerrar }: { foto: FotoHecha; trabajando: boolean; onReintentar: () => void; onCerrar: () => void }) {
  return createPortal(
    <AvisoArriba z={86} onIrse={onCerrar} datos={{ 'data-camara-viaje': 'fallo' }} estilo={{ background: TINTA, color: '#FFFDF8', border: '1px solid rgba(243,216,143,.35)', borderRadius: 20, padding: '8px 14px 8px 8px', boxShadow: '0 16px 30px -14px rgba(14,21,48,.75)', animation: 'vistoToast .35s ease both' }}>
      <span className="block flex-none overflow-hidden" style={{ width: 44, height: 44, borderRadius: 12, border: '1.5px solid rgba(255,253,248,.85)', background: '#3E2E2A' }}>
        <img src={foto.url} alt="" className="h-full w-full object-cover" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b data-camara-viaje="fallo-texto" style={{ font: "600 14.5px/1.25 'Geist'" }}>No se ha podido guardar la foto</b>
        <span style={{ font: "400 12.5px/1.3 'Geist'", color: 'rgba(251,243,226,.7)' }}>{trabajando ? 'Probando otra vez…' : 'La tienes en tu móvil: inténtalo de nuevo.'}</span>
      </span>
      <button type="button" onClick={onReintentar} disabled={trabajando} data-camara-viaje="reintentar" className="zona-toque flex-none border-0 bg-transparent" style={{ padding: '6px 2px', font: "600 13.5px 'Geist'", color: '#F3D88F', textDecoration: 'underline', textUnderlineOffset: 3, opacity: trabajando ? 0.5 : 1 }}>
        Reintentar
      </button>
      <button type="button" onClick={onCerrar} aria-label="Cerrar" data-camara-viaje="fallo-cerrar" className="zona-toque flex-none border-0 bg-transparent" style={{ padding: 4, color: 'rgba(251,243,226,.7)', font: "500 18px 'Geist'", lineHeight: 1 }}>
        ×
      </button>
    </AvisoArriba>,
    document.body,
  )
}

const DIAS_DE_LA_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

/** (V103i, Design «AVISO DE FOTO» 2) «¿De qué sitio es esta foto?»: las paradas del día, de la más cercana a la más lejana (sin ubicación, en el orden del día), la actual marcada y, al final, «Sin parada, solo en el álbum». */
function HojaDeParadas({ foto, paradas, inicio, onElegir, onCerrar, antes = false }: { foto: FotoHecha; paradas: ParadaDeFoto[]; inicio: string | null; onElegir: (p: ParadaDeFoto | null) => void; onCerrar: () => void; /** (V113e) Sin pase, ANTES de guardar: «¿De qué parada es?» y sin la fila «Sin parada». */ antes?: boolean }) {
  const fecha = inicio ? new Date(Date.parse(`${inicio}T12:00:00Z`) + (foto.dayNumber - 1) * 86400000) : null
  const hoy = fecha ? `hoy ${DIAS_DE_LA_SEMANA[fecha.getUTCDay()]} ${fecha.getUTCDate()}` : 'hoy'
  const miniatura = (url: string | null) => (
    <span className="block flex-none overflow-hidden" style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(160deg,#E8D8B8,#A88A5E 55%,#5A4630)' }}>
      {url && <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />}
    </span>
  )
  return (
    <HojaOpciones titulo={antes ? '¿De qué parada es?' : '¿De qué sitio es esta foto?'} etiqueta={foto.donde ? `Cerca, ${hoy}` : hoy} foto={foto.url} onCerrar={onCerrar} datos="foto-parada" z={90}>
      {paradas.map((p) => (
        <OpcionTarjeta key={p.stopId} sinCirculo icono={miniatura(p.foto)} titulo={displayStopName(p.nombre)} linea={textoDeDistancia(p.metros) ?? undefined} elegida={p.nombre === foto.stopName} atributos={{ 'data-foto-parada': p.nombre }} onClick={() => onElegir(p)} />
      ))}
      {!antes && <OpcionTarjeta icono={ICONOS_OPCION.galeria} titulo="Sin parada, solo en el álbum" linea={`En tu álbum · Día ${foto.dayNumber}`} elegida={foto.stopName === null} discontinua atributos={{ 'data-foto-parada': '' }} onClick={() => onElegir(null)} />}
    </HojaOpciones>
  )
}

export interface PropsBotonCamara {
  route: Route
  fase: FaseDelViaje
  /** ¿Se puede usar? Con pase o en el día de prueba. */
  conAcceso: boolean
  /** El día de hoy del viaje (para el álbum), si lo hay. */
  day: DayPlan | null
  /** (V2) Ya no hay botón de la cama arriba: se ignora. */
  conCama?: boolean
}

/** El botón de la cámara de HOY y todo lo que abre (hoja, cámara, aviso). Un solo componente montado una vez por HoyView. */
export function BotonCamaraViaje({ route, fase, conAcceso, day }: PropsBotonCamara) {
  // (V2) FLOTANTE: la cámara de viaje es uno de los DOS botones flotantes de HOY (el otro es el de los logros, debajo). Va encima del de los logros (y de «Reorganizar» o el lápiz, si salen).
  // (V97c) La cámara es el segundo botón de la pestaña oscura (entre la medalla y el aviso): se dibuja en su hueco.
  const tripId = useSyncStore((s) => s.activeTripId) ?? route.id
  const hueco = useHuecoDePestana('camara', !(fase === 'after' && faseDeReclamo(route) === 'cerrado'))
  const [hoja, setHoja] = useState<ModoDeCamara | null>(null)
  const [camara, setCamara] = useState<PedidoDeFoto | null>(null)
  // (V72 §3b) La cámara (y su hoja de explicación) NUNCA se queda debajo de «Tus logros»: si la persona la abre, la hoja de logros se cierra y no vuelve a abrirse sola (antes, «Saltar todo» la abría 2,6 s después y tapaba la cámara y HOY).
  useEffect(() => {
    if (!camara && !hoja) return
    const u = useMomentosUI.getState()
    if (u.hojaAlFinal) useMomentosUI.setState({ hojaAlFinal: false })
    if (u.hojaLogros) u.cerrarHojaLogros()
  }, [camara, hoja])
  const [pensando, setPensando] = useState(false)
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [elegir, setElegir] = useState(false)
  const [preguntaDeCambio, setPreguntaDeCambio] = useState<((cambiar: 'pase' | 'cambiar' | 'dejar') => void) | null>(null)
  // (V113e) Sin pase, ANTES de guardar: «¿De qué parada es?» (la foto no tiene parada) y la foto que ha fallado al guardarse.
  const [preguntaDeParada, setPreguntaDeParada] = useState<{ foto: FotoHecha; resolver: (p: ParadaDeFoto | null) => void } | null>(null)
  const [fotoFallida, setFotoFallida] = useState<{ foto: FotoHecha; trabajando: boolean } | null>(null)
  const [fotoHecha, setFotoHecha] = useState<FotoHecha | null>(null)
  // (V113r) Foto de la cámara hecha SIN ubicación: se guarda en el álbum pero no gana nada; sale «Activa tu ubicación para ganar tus recompensas» con [Activar ubicación] (y, al activarla, se vuelve a comprobar).
  const [sinUbicacion, setSinUbicacion] = useState<{ tripId: string; nombre: string | null; sitio: string | null; libre: boolean; stopId: string | null; error: string | null; pidiendo: boolean } | null>(null)
  const [eligiendo, setEligiendo] = useState<FotoHecha | null>(null)
  const [verFoto, setVerFoto] = useState<FotoViaje | null>(null)
  const urls = useRef<string[]>([])
  const pedido = useCamaraViajeStore((s) => s.pedido)
  const modo = modoDeCamara({ conAcceso, fase, explicada: camaraExplicada() })
  const inicio = fechasDe(route)?.inicio ?? null
  // (V103i) Pasados los 30 días para reclamar, la cámara no sale.
  const cerrada = fase === 'after' && faseDeReclamo(route) === 'cerrado'

  // Las sorpresas esperan mientras la cámara o «¡Eh! Aquí hay algo…» están abiertas.
  const bloquea = Boolean(camara) || resultado?.tipo === 'logro'
  useEffect(() => {
    if (!bloquea) return undefined
    // (V71 §2) Por el almacén del Visto: si a la vez hay una hoja del Visto abierta, cerrar la cámara no la «desbloquea».
    useVistoStore.getState().poner({ ocupadoFuera: true })
    return () => useVistoStore.getState().poner({ ocupadoFuera: false })
  }, [bloquea])

  // Las fotos que esperaban conexión se suben al volver la señal (y al abrir HOY).
  useEffect(() => {
    void subirFotosPendientes()
    const alVolver = () => void subirFotosPendientes()
    window.addEventListener('online', alVolver)
    return () => window.removeEventListener('online', alVolver)
  }, [])

  // Quien pide la cámara desde otra tarjeta (fuera de ruta, el juego): solo con acceso y durante el viaje.
  useEffect(() => {
    if (!pedido) return
    useCamaraViajeStore.getState().limpiar()
    // (V66) Con una foto ya elegida de la galería no se abre la cámara: la foto se manda directamente.
    if (conAcceso && fase === 'during') {
      if (pedido.archivo) void hacerFoto(pedido.archivo, pedido)
      else setCamara(pedido)
    }
  }, [pedido, conAcceso, fase]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(
    () => () => {
      urls.current.forEach((u) => URL.revokeObjectURL(u))
      urls.current = []
    },
    [],
  )

  const tocar = () => {
    if (modo === 'abrir') {
      if (conAcceso && fase === 'during') setElegir(true)
      else setCamara({ sitio: null, nombre: null, oculto: false })
    }
    else setHoja(modo)
  }

  const abrirDesdeLaHoja = () => {
    marcarCamaraExplicada()
    setHoja(null)
    setCamara({ sitio: null, nombre: null, oculto: false })
  }

  // (V66, 2) Una foto hecha con la cámara flotante ESTANDO en una parada de hoy (a menos de 400 m) cuenta como la foto de esa parada: «Guarda un recuerdo» ya no le sale al pulsar [He terminado]. Solo se mira el GPS de ahora (0 consultas a Supabase).
  const anotarFotoDeLaParada = async (donde: { lat: number; lng: number } | null) => {
    const parada = paradaDeLaFoto(day, donde, (a, b) => haversineMeters(a as never, b as never))
    if (parada) useVistoStore.getState().marcarConFoto(parada.stopId)
  }

  const hacerFoto = async (archivo: File, pedidoDirecto?: PedidoDeFoto) => {
    const ped = pedidoDirecto ?? camara
    setCamara(null)
    if (!ped || !tripId) return
    setResultado(null)
    setPensando(true)
    // (V90 §4) Dónde está el móvil AHORA, al hacer la foto (con permiso; sin él, null): se guarda con la foto en el mismo guardado de siempre (`trip_photo_meta`), para que la foto sepa su sitio aunque no lo traiga.
    const dondeLaFoto = await ubicacionDeAhora(2500, ped.stopId ?? null).catch(() => null)
    const ubicacionDeLaFoto = dondeLaFoto ? { lat: dondeLaFoto.lat, lng: dondeLaFoto.lng } : null
    // (V101) Una ubicación simulada sirve para probar el logro, pero no se guarda con la foto del álbum (de ahí salen recompensas más tarde).
    const ubicacionDelAlbum = esSimulada(ubicacionDeLaFoto) ? null : ubicacionDeLaFoto
    const tomadaEn = new Date().toISOString()
    const url = URL.createObjectURL(archivo)
    urls.current.push(url)
    // (V103i) La parada de la foto: la que se ha pedido o la de hoy más cercana a menos de 400 m; sin ninguna, solo el álbum del día.
    const cercana = paradaDeLaFoto(day, dondeLaFoto, (a, b) => haversineMeters(a as never, b as never))
    const nombreParada = day?.stops.find((s) => s.id === ped.stopId)?.name ?? ped.nombre ?? cercana?.nombre ?? null
    let hecha: FotoHecha = { idLocal: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, tripId, dayNumber: day?.dayNumber ?? 1, stopName: nombreParada, donde: dondeLaFoto ?? null, url }
    // El álbum: la foto se guarda PRIMERO en el móvil (así sin conexión no se pierde) y de ahí se sube; se quita del móvil cuando ya está arriba.
    // (V113e) Devuelve qué pasó con ESTA foto (guardada en el álbum, sin conexión o fallo): el aviso de «guardada» y la foto que vuela al Perfil solo salen si de verdad se ha guardado.
    const alAlbum = (): Promise<ResultadoDeLaSubida> =>
      guardarFotoSinSubir({ id: hecha.idLocal, tripId, dayId: day?.id ?? '', dayNumber: hecha.dayNumber, stopName: hecha.stopName, blob: archivo, ubicacion: ubicacionDelAlbum, tomadaEn }).then((guardada) => (guardada ? subirYComprobar(hecha.idLocal) : { tipo: 'fallo', motivo: 'No se ha podido guardar la foto.' }))
    /** Espera el resultado hasta 6 s (la foto ya está a salvo en el móvil); si tarda más se enseña el aviso y, si luego falla, sale el de fallo. `null` = fallo ya mostrado. */
    const esperarAlAlbum = async (subida: Promise<ResultadoDeLaSubida>): Promise<'ok' | 'fallo'> => {
      const fotoDeAhora = hecha
      const pronto = await Promise.race([subida, new Promise<'lento'>((r) => setTimeout(() => r('lento'), 6000))])
      if (pronto === 'lento') {
        void subida.then((x) => x.tipo === 'fallo' && setFotoFallida({ foto: fotoDeAhora, trabajando: false }))
        return 'ok'
      }
      if (pronto.tipo === 'fallo') {
        setFotoFallida({ foto: fotoDeAhora, trabajando: false })
        return 'fallo'
      }
      return 'ok'
    }
    // (V5, 4b) SIN PASE: la cámara solo hace fotos. Una por sitio, al álbum, y NUNCA da pedazos ni emblemas (no se manda nada al servidor de los logros).
    if (!conAcceso) {
      setPensando(false)
      // (V113e) Sin pase, CADA foto va a una parada: si no se ha elegido ni hay una a menos de 400 m, se pregunta «¿De qué parada es?» (cerrar la pregunta = no guardar). Si esa parada ya tiene su foto: «Más fotos con el Pase {destino}».
      let elegidaAntes: ParadaDeFoto | null = null
      if (!hecha.stopName) {
        const paradas = paradasParaLaFoto(day, dondeLaFoto, (a, b) => haversineMeters(a as never, b as never))
        if (paradas.length > 0) {
          elegidaAntes = await new Promise<ParadaDeFoto | null>((resolver) => setPreguntaDeParada({ foto: hecha, resolver }))
          if (!elegidaAntes) return
          hecha = { ...hecha, stopName: elegidaAntes.nombre }
        }
      }
      const fotos = await listarFotos(tripId).catch(() => [])
      if (hecha.stopName && fotosDelSitio(fotos, hecha.dayNumber, hecha.stopName).length > 0) {
        const eleccion = await preguntarSiCambiarla()
        if (eleccion === 'pase') return abrirPase(route.destination)
        if (eleccion === 'dejar') return
      }
      const subida = alAlbum()
      void anotarFotoDeLaParada(dondeLaFoto)
      if ((await esperarAlAlbum(subida)) === 'fallo') return
      setFotoHecha(hecha)
      setResultado({ tipo: 'recuerdo', mensaje: null })
      return
    }
    // (V78) La ubicación se mira AHORA, al hacer la foto (al mandar la foto), no al abrir la cámara; con ella va la parada que le toca ahora en HOY (la de hoy: `day` es null fuera del viaje).
    const r = await enviarFotoDeLaCamara({ tripId, stopId: null, nombre: ped.nombre, sitio: ped.sitio, libre: !ped.sitio, paradaHoy: paradaDeAhora(day), ubicacion: ubicacionDeLaFoto })
    setPensando(false)
    const subida = alAlbum()
    setFotoHecha(hecha)
    if (!r) {
      if ((await esperarAlAlbum(subida)) === 'fallo') return
      return setResultado({ tipo: 'sin_conexion' })
    }
    if (r.valida !== false) {
      // (V71 §1) Con la parada conocida (la hoja de llegada del emblema) la foto es la de ESA parada, esté el GPS o no: ya no se pide otra al pulsar [He terminado].
      if (ped.stopId) useVistoStore.getState().marcarConFoto(ped.stopId)
      else void anotarFotoDeLaParada(dondeLaFoto)
    }
    if (!ubicacionDeLaFoto && !avisosDeUbicacionApagados()) setSinUbicacion({ tripId, nombre: ped.nombre ?? null, sitio: ped.sitio ?? null, libre: !ped.sitio, stopId: ped.stopId ?? null, error: null, pidiendo: false })
    if (r.valida !== false && r.nuevos?.length) return setResultado({ tipo: 'logro', respuesta: r })
    if ((await esperarAlAlbum(subida)) === 'fallo') return
    setResultado({ tipo: 'recuerdo', mensaje: r.valida === false ? (r.mensaje ?? null) : null })
  }

  // (V113r) [Activar ubicación] tras una foto sin ubicación: se pide ahora y, si llega, se vuelve a mandar el hecho con ella (da lo que toque, también los exclusivos).
  const activarUbicacionDeLaFoto = async () => {
    const s = sinUbicacion
    if (!s) return
    setSinUbicacion({ ...s, pidiendo: true, error: null })
    const u = await ubicacionDeAhora(5000, s.stopId)
    if (!u) return setSinUbicacion({ ...s, pidiendo: false, error: 'No hemos podido saber dónde estás. Actívala en los ajustes del móvil.' })
    setSinUbicacion(null)
    const r = await enviarFotoDeLaCamara({ tripId: s.tripId, stopId: null, nombre: s.nombre, sitio: s.sitio, libre: s.libre, paradaHoy: paradaDeAhora(day), ubicacion: { lat: u.lat, lng: u.lng } })
    if (r && r.valida !== false && r.nuevos?.length) setResultado({ tipo: 'logro', respuesta: r })
  }

  function preguntarSiCambiarla(): Promise<'pase' | 'cambiar' | 'dejar'> {
    return new Promise((resolver) =>
      setPreguntaDeCambio(() => (c: 'pase' | 'cambiar' | 'dejar') => {
        setPreguntaDeCambio(null)
        resolver(c)
      }),
    )
  }

  // (V113e) [Reintentar] de «No se ha podido guardar la foto»: la misma subida otra vez; si sale bien, el aviso de siempre.
  const reintentarFoto = async () => {
    const f = fotoFallida?.foto
    if (!f) return
    setFotoFallida({ foto: f, trabajando: true })
    const r = await subirYComprobar(f.idLocal)
    if (r.tipo === 'fallo') return setFotoFallida({ foto: f, trabajando: false })
    setFotoFallida(null)
    setFotoHecha(f)
    setResultado({ tipo: 'recuerdo', mensaje: null })
  }

  // (V103i) La foto pasa a la parada elegida (o a ninguna) y su recompensa, si la hay, se mira para la nueva parada.
  const cambiarDeParada = async (nueva: ParadaDeFoto | null) => {
    const f = eligiendo
    setEligiendo(null)
    const nombre = nueva?.nombre ?? null
    if (!f || nombre === f.stopName) return
    // Sin pase, una foto por sitio: si el nuevo ya tiene la suya, se pregunta antes de cambiarla.
    let viejas: FotoViaje[] = []
    if (!conAcceso) {
      const fotos = await listarFotos(f.tripId, { fresco: true }).catch(() => [])
      viejas = fotosDelSitio(fotos, f.dayNumber, nombre).filter((x) => x.id !== idDeFotoSubida(f.idLocal))
      if (viejas.length > 0) {
        const eleccion = await preguntarSiCambiarla()
        if (eleccion === 'pase') return abrirPase(route.destination)
        if (eleccion === 'dejar') return
      }
    }
    setFotoHecha({ ...f, stopName: nombre })
    setResultado({ tipo: 'recuerdo', mensaje: null })
    void moverFotoDeCamara(f.idLocal, nombre).then(async (error) => {
      if (error) {
        setResultado(null)
        return avisarFallo(error)
      }
      for (const v of viejas) await borrarFoto(v)
    })
    if (!nueva) return
    useVistoStore.getState().marcarConFoto(nueva.stopId)
    // Solo con ubicación: es el servidor quien comprueba que la foto se hizo de verdad en el sitio elegido.
    if (!conAcceso || !f.donde) return
    const r = await enviarFotoDeLaCamara({ tripId: f.tripId, stopId: nueva.stopId, nombre: nueva.nombre, ubicacion: f.donde })
    if (r && r.valida !== false && r.nuevos?.length) setResultado({ tipo: 'logro', respuesta: r })
  }

  const descubrir = () => {
    if (resultado?.tipo !== 'logro') return
    const r = resultado.respuesta
    setResultado(null)
    // (V71 §2) El sonido sale con su pantalla (`Reproductor`), no aquí.
    useLogrosStore.getState().recibir(r)
  }

  return (
    <>
      <EstilosDelVisto />
      {hueco &&
        createPortal(
          <button type="button" onClick={tocar} data-camara-viaje="boton" data-flotante="1" data-modo={modo} aria-label="Tu cámara de viaje" className="zona-toque transition-transform active:scale-95" style={BOTON_DE_PESTANA}>
            <Trazo d={CAMARA} tam={28} color="#F3D59A" grosor={1.8} />
          </button>,
          hueco,
        )}
      {hoja && !cerrada && (
        <HojaCamara
          modo={hoja}
          conAcceso={conAcceso}
          destino={route.destination}
          inicio={inicio}
          quedan={diasQueQuedanParaReclamar(route)}
          onCerrar={() => setHoja(null)}
          onAbrir={abrirDesdeLaHoja}
          onSubir={() => {
            setHoja(null)
            // Sin pase, las fotos no dan nada: a la página del pase (como [Reclamar con tus fotos]).
            if (conAcceso) abrirGaleriaDeReclamo()
            else abrirPase(route.destination)
          }}
          onVerPase={() => {
            setHoja(null)
            abrirPase(route.destination)
          }}
        />
      )}
      {camara && <CamaraApp nombre={camara.nombre ?? 'Tu recuerdo de hoy'} oculto={camara.oculto} alFoto={(f) => void hacerFoto(f)} alCerrar={() => setCamara(null)} />}
      {pensando && (
        <span data-camara-viaje="mirando" className="pointer-events-none fixed inset-x-0 bottom-24 z-[86] mx-auto w-fit rounded-full px-4 py-2" style={{ background: TINTA, color: '#FBF3E2', font: `600 10.5px ${MONO}`, letterSpacing: '.14em' }}>
          MIRANDO DÓNDE ESTÁS…
        </span>
      )}
      {elegir && (
        <ElegirCamaraOGaleria
          onCerrar={() => setElegir(false)}
          onCamara={() => {
            setElegir(false)
            setCamara({ sitio: null, nombre: null, oculto: false })
          }}
          onGaleria={() => {
            setElegir(false)
            abrirGaleriaDeReclamo()
          }}
        />
      )}
      {preguntaDeCambio && <PreguntaDeCambio pase={nombreDelPase(route.destination)} onPase={() => preguntaDeCambio('pase')} onCambiar={() => preguntaDeCambio('cambiar')} onDejar={() => preguntaDeCambio('dejar')} />}
      {preguntaDeParada && (
        <HojaDeParadas
          antes
          foto={preguntaDeParada.foto}
          paradas={paradasParaLaFoto(day, preguntaDeParada.foto.donde, (a, b) => haversineMeters(a as never, b as never))}
          inicio={inicio}
          onElegir={(p) => {
            preguntaDeParada.resolver(p)
            setPreguntaDeParada(null)
          }}
          onCerrar={() => {
            preguntaDeParada.resolver(null)
            setPreguntaDeParada(null)
          }}
        />
      )}
      {fotoFallida && <AvisoDeFotoFallida foto={fotoFallida.foto} trabajando={fotoFallida.trabajando} onReintentar={() => void reintentarFoto()} onCerrar={() => setFotoFallida(null)} />}
      {sinUbicacion && resultado?.tipo !== 'logro' && (
        <AvisoDeFotoSinUbicacion
          url={fotoHecha?.url ?? ''}
          error={sinUbicacion.error}
          pidiendo={sinUbicacion.pidiendo}
          onActivar={() => void activarUbicacionDeLaFoto()}
          onCerrar={() => {
            setSinUbicacion(null)
            setResultado(null)
          }}
        />
      )}
      {resultado?.tipo === 'logro' && <PantallaAlgo onDescubrir={descubrir} />}
      {resultado && resultado.tipo !== 'logro' && fotoHecha && !sinUbicacion && (
        <AvisoDeFoto
          foto={fotoHecha}
          sinRed={resultado.tipo === 'sin_conexion'}
          mensaje={resultado.tipo === 'recuerdo' ? resultado.mensaje : null}
          onElegir={() => {
            setResultado(null)
            setEligiendo(fotoHecha)
          }}
          onVer={() => {
            setResultado(null)
            setVerFoto({ id: fotoHecha.idLocal, tripId: fotoHecha.tripId, dayId: day?.id ?? '', dayNumber: fotoHecha.dayNumber, stopName: fotoHecha.stopName, storagePath: '', width: 0, height: 0, bytes: 0, createdAt: '', url: fotoHecha.url, urlMin: '' })
          }}
          onFin={() => setResultado(null)}
        />
      )}
      {eligiendo && <HojaDeParadas foto={eligiendo} paradas={paradasParaLaFoto(day, eligiendo.donde, (a, b) => haversineMeters(a as never, b as never))} inicio={inicio} onElegir={(p) => void cambiarDeParada(p)} onCerrar={() => setEligiendo(null)} />}
      <FotoEnGrande foto={verFoto} onCerrar={() => setVerFoto(null)} />
    </>
  )
}
