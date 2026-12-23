import { Icono } from '../../ui/Icono'
import { usePagoActivoEnHoy } from '../../../lib/pago'
import { abrirAvisoPase } from '../../../lib/avisoPase'
import { nombreDelPase } from '../../../lib/nombrePase'
import { Marca, ORO_PALIDO, ORO_PEQUENO } from '../../pase/Marca'
import { CandadoRedondo } from '../../pase/Candado'
import { accesoDePrueba, PRUEBA_GASTADA, useHistoriaDePrueba } from '../../../lib/historiaDePrueba'
import { useGastarHistoriaAl3s } from '../../../lib/useGastarHistoria'
import { useEscuchar } from '../../../lib/useEscuchar'
import { useAudioDeHistoria } from '../../../lib/escucharAudio'

/**
 * «Escuchar» (Tanda 6z6, solo de pago): lee en voz alta el texto del «Resumen» de una parada con la voz del navegador. Con [Pausa] y [Seguir]; se para al cambiar de parada o de pantalla.
 * Si el aparato no tiene voz en español, o no hay texto que leer, el botón no sale. `clave`: el id de lo que se lee (la parada). `oscuro`: para la tarjeta oscura de HOY.
 * `etiqueta`: lo que dice el botón pequeño («Escuchar» lee el Resumen; «Historia», en HOY, lee la historia del sitio).
 * `sitio` (Tanda 6y9, solo la historia): destino y nombre del sitio; si tiene audio guardado suena ese, si no la voz del aparato.
 * `libre` (Tanda 6y5): suena también en la gratis (la historia del Coliseo, la muestra); sin él, en la gratis la barra sale con el candado y el botón pequeño no sale.
 * `barra` (Tanda 6y4, diseño «Ficha Lugar»): la barra oscura fija de abajo de la ficha, «Escuchar historia» (Tanda 6y5: lee la historia, no el Resumen), con el botón redondo ámbar de play/pausa, lo que se lleva leído y [Parar]; `abajo`
 * sube la barra cuando la ficha lleva un botón fijo debajo («Añadir a Día 2»).
 */
/** (V111f, Design K) El reproductor de la ficha flota en azul noche, con un aro blanco fino y la sombra suave; el botón de play, en el dorado de la pestaña. */
const ESTILO_REPRODUCTOR_NOCHE = { background: 'var(--azul-noche-degradado)', boxShadow: '0 0 0 1.5px rgba(255,255,255,.9), 0 16px 30px -14px rgba(14,21,48,.7)' } as const

export function Escuchar({ texto, clave, oscuro = false, barra = false, abajo = false, enFlujo = false, etiqueta: nombreBoton = 'Escuchar', libre = false, sitio, destino }: { texto: string; clave: string; oscuro?: boolean; barra?: boolean; abajo?: boolean; /** (V48) La barra va EN el flujo, encima del botón fijo de abajo, en lugar de flotar sobre él: nunca lo tapa. */ enFlujo?: boolean; etiqueta?: string; libre?: boolean; sitio?: { destino: string; nombre: string }; destino?: string }) {
  // `sitio` (solo la historia): si ese sitio tiene su audio guardado, suena ese; si no, la voz del aparato. Lo decide useEscuchar.
  const audio = useAudioDeHistoria(sitio)
  const { hayVoz, estado, progreso, escuchar, pausar, seguir, parar } = useEscuchar(texto, clave, audio)
  const pidioPago = false // (Tanda 10N6 §1g) el aviso del pase ya lo explica; la línea cambiante «Incluido con…» ya no se usa.
  // Tanda 10P: la historia (con `sitio`) sin pase: la de prueba del destino es la que el viajero elija («Gratis · 0/1»); se gasta a los 3 s y esa se queda suya; las demás, con candado.
  const mapaDePrueba = useHistoriaDePrueba((s) => s.mapa)
  const conPase = usePagoActivoEnHoy()
  const pruebaDelSitio = sitio && !conPase ? accesoDePrueba(mapaDePrueba, sitio.destino, sitio.nombre) : null
  const enPrueba = pruebaDelSitio === 'abierta'
  useGastarHistoriaAl3s(sitio?.destino, sitio?.nombre, estado, enPrueba)
  // (sin voz en español no hay nada que escuchar: ni el botón ni su candado)
  if (texto.trim().length === 0 || !hayVoz) return null
  // `libre`: la historia que suena gratis para todos (la muestra). El resto es de pago (Tanda 10H): sin el pase, el MISMO botón de siempre, con su diseño, y el candado dorado en el extremo derecho, dentro del botón, sobre marfil
  // (como los demás cerrados). Al tocarlo dice «Incluido con el Pase Roma» y abre el pase (`abrirPase`, la única función). Sin voz en el aparato no hace falta: no suena nada, solo invita.
  const permitido = conPase || (sitio ? pruebaDelSitio !== 'cerrada' : libre)
  const nombreDelPaseDelSitio = nombreDelPase(sitio?.destino ?? destino ?? '')
  const candadoDentro = (
    <span data-candado-dentro className="flex flex-none">
      <CandadoRedondo diametro={30} datos="escuchar" />
    </span>
  )
  const alTocarCerrado = () => {
    // (Tanda 10N6 §1g) Sin pase y con la historia de prueba ya gastada: el aviso pequeño del pase (el [Ver] lleva a la película).
    abrirAvisoPase('escuchar_historia', { destino: sitio?.destino ?? destino ?? undefined })
  }
  // (V103h) La de prueba ya se gastó en otro sitio: se dice en el propio botón.
  const gastada = pruebaDelSitio === 'cerrada'
  if (!permitido && barra) {
    return (
      <div data-escuchar="candado" data-escuchar-barra className={`pointer-events-auto z-[6] ${enFlujo ? 'relative mx-3 mb-2 shrink-0' : `absolute inset-x-3 ${abajo ? 'bottom-[76px]' : 'bottom-[max(1rem,env(safe-area-inset-bottom))]'}`}`}>
        <button
          type="button"
          onClick={alTocarCerrado}
          aria-label={`Escuchar historia${gastada ? `. ${PRUEBA_GASTADA}` : ''}. Todas las historias, con el ${nombreDelPaseDelSitio}`}
          className="flex min-h-[62px] py-2 w-full items-center gap-3 rounded-full pl-2 pr-3 text-left text-[#FFFDF8]"
          style={ESTILO_REPRODUCTOR_NOCHE}
        >
          <span className="flex h-[46px] w-[46px] flex-none items-center justify-center rounded-full text-[#4A3510]" style={{ background: 'var(--dorado-pestana)' }}>
            <Icono nombre="seguir" size={17} grosor={2} relleno />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
            <span className="font-display text-[21px] leading-none">Escuchar historia</span>
            {gastada && (
              <span data-escuchar-gastada className="flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium leading-tight text-[#FFFDF8]/85">
                {PRUEBA_GASTADA}
                <span className="rounded-[6px] px-1.5 py-0.5 font-mono text-[10.5px]" style={{ background: 'rgba(233,199,122,.16)', color: '#F3D88F' }}>1/1</span>
              </span>
            )}
            {pidioPago ? (
              <span data-escuchar-incluido className="font-mono text-[11px] font-medium leading-none">
                Incluido con el <Marca oscuro>{nombreDelPaseDelSitio}</Marca>
              </span>
            ) : (
              <span data-escuchar-todas className="font-mono text-[11px] font-medium leading-none text-[#FFFDF8]/70">
                Todas las historias, con el <Marca oscuro>{nombreDelPaseDelSitio}</Marca>
              </span>
            )}
          </span>
          {candadoDentro}
        </button>
      </div>
    )
  }
  if (!permitido) {
    return (
      <div className="flex flex-none items-center gap-2" data-escuchar="candado">
        <button
          type="button"
          onClick={alTocarCerrado}
          aria-label={`${nombreBoton}${gastada ? `. ${PRUEBA_GASTADA}` : ''}, incluido con el ${nombreDelPaseDelSitio}`}
          className={`${oscuro ? 'zona-toque flex h-9 flex-none items-center gap-1.5 rounded-full pl-3 pr-1.5 text-[12.5px] font-semibold text-[#FFFDF8] hover:bg-[#FFFDF8]/20' : 'zona-toque flex h-9 flex-none items-center gap-1.5 rounded-full border border-text/15 bg-white pl-3 pr-1.5 text-[12.5px] font-semibold text-text hover:bg-bg-hover'}`}
          style={oscuro ? { background: 'rgba(255,253,248,.12)' } : undefined}
        >
          <Icono nombre="altavoz" size={15} />
          {pidioPago ? (
            <span data-escuchar-incluido>
              Incluido con el <Marca oscuro={oscuro}>{nombreDelPaseDelSitio}</Marca>
            </span>
          ) : (
            <>
              {nombreBoton}
              <span data-escuchar-con-pase className="text-[11px] font-medium opacity-80">
                · {gastada ? '1/1 · ' : ''}con el Pase
              </span>
            </>
          )}
          {candadoDentro}
        </button>
      </div>
    )
  }
  if (barra) {
    const alPulsar = estado === 'parado' ? escuchar : estado === 'hablando' ? pausar : seguir
    const etiqueta = estado === 'parado' ? 'Escuchar historia' : estado === 'hablando' ? 'Pausar' : 'Seguir escuchando'
    const estadoTexto = estado === 'hablando' ? 'Leyendo…' : estado === 'pausa' ? 'En pausa' : null
    return (
      <div
        data-escuchar={estado}
        data-escuchar-barra
        style={ESTILO_REPRODUCTOR_NOCHE}
        className={`pointer-events-auto z-[6] flex h-[64px] items-center gap-3.5 rounded-[22px] pl-2 pr-3 text-[#FFFDF8] ${enFlujo ? 'relative mx-3 mb-2 shrink-0' : `absolute inset-x-3 ${abajo ? 'bottom-[76px]' : 'bottom-[max(1rem,env(safe-area-inset-bottom))]'}`}`}
      >
        <button type="button" onClick={alPulsar} aria-label={etiqueta} className="flex h-[46px] w-[46px] flex-none items-center justify-center rounded-full text-[#4A3510]" style={{ background: 'var(--dorado-pestana)' }}>
          <Icono nombre={estado === 'hablando' ? 'pausa' : 'seguir'} size={estado === 'hablando' ? 18 : 17} grosor={estado === 'hablando' ? 2.4 : 2} relleno={estado !== 'hablando'} />
        </button>
        <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
          <span className="flex items-baseline justify-between gap-2">
            <span className="font-display text-[17px] leading-none">Escuchar historia</span>
            {estadoTexto && <span className="font-mono text-[11px] font-medium text-[#FFFDF8]/60">{estadoTexto}</span>}
          </span>
          {enPrueba && estado === 'parado' ? (
            <span data-escuchar-prueba className="font-mono text-[11px] font-medium leading-none text-[#FFFDF8]/70">
              <span style={{ color: ORO_PALIDO, fontWeight: 600 }}>Gratis</span>, tu historia de prueba · 0/1
            </span>
          ) : (
            // (V40D, Design «Entradas Ficha Pestaña») Sin barra de progreso: a la derecha, las ondas doradas (se mueven mientras lee).
            <span hidden data-progreso={Math.round(progreso * 100)} />
          )}
        </span>
        <span data-escuchar-ondas aria-hidden="true" className="flex h-7 flex-none items-center gap-[3px] pr-2.5">
          <style>{'@keyframes escOnda{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}@media (prefers-reduced-motion:reduce){[data-escuchar-ondas] span{animation:none!important}}'}</style>
          {[10, 18, 26, 14, 22, 12, 20, 8, 16].map((h, i) => (
            <span key={i} style={{ width: 3, height: h, borderRadius: 3, background: '#F3D88F', opacity: 0.85, transformOrigin: 'center', animation: estado === 'hablando' ? `escOnda ${(1.1 + i * 0.13).toFixed(2)}s ease-in-out infinite` : 'none' }} />
          ))}
        </span>
        {estado !== 'parado' && (
          <button type="button" onClick={parar} aria-label="Parar" className="zona-toque flex h-9 w-9 flex-none items-center justify-center rounded-full text-[#FFFDF8]/80 hover:bg-[#FFFDF8]/10">
            <Icono nombre="cerrar" size={15} />
          </button>
        )}
      </div>
    )
  }
  const claseBoton = oscuro
    ? 'zona-toque flex h-9 flex-none items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold text-[#FFFDF8] hover:bg-[#FFFDF8]/20'
    : 'zona-toque flex h-9 flex-none items-center gap-1.5 rounded-full border border-text/15 bg-white px-3 text-[12.5px] font-semibold text-text hover:bg-bg-hover'
  const fondo = oscuro ? { background: 'rgba(255,253,248,.12)' } : undefined
  return (
    <div className="flex flex-none items-center gap-2" data-escuchar={estado}>
      {estado === 'parado' ? (
        <button type="button" onClick={escuchar} className={claseBoton} style={fondo}>
          <Icono nombre="altavoz" size={15} />
          {nombreBoton}
          {enPrueba && (
            <span data-escuchar-prueba className="text-[11px] font-medium opacity-80">
              · <span style={{ color: oscuro ? ORO_PALIDO : ORO_PEQUENO, fontWeight: 600 }}>Gratis</span> · 0/1
            </span>
          )}
        </button>
      ) : (
        <>
          {estado === 'hablando' ? (
            <button type="button" onClick={pausar} className={claseBoton} style={fondo}>
              <Icono nombre="pausa" size={15} />
              Pausa
            </button>
          ) : (
            <button type="button" onClick={seguir} className={claseBoton} style={fondo}>
              <Icono nombre="seguir" size={15} />
              Seguir
            </button>
          )}
          <button type="button" onClick={parar} aria-label="Parar" className={claseBoton} style={fondo}>
            <Icono nombre="cerrar" size={14} />
            Parar
          </button>
        </>
      )}
    </div>
  )
}
