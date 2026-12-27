import '../../../../../shared/textos/idiomas/es/comun.js'
import '../../../../../shared/textos/idiomas/es/perfil.tarjeta_de_viaje.js'
import { t } from '../../../../../shared/textos/index.js'
import { useState, type ReactNode } from 'react'
import { usePortadaDeViaje } from '../../../../hooks/usePortadaDeViaje'
import { HojaPortada } from '../../../perfil/HojaPortada'
import { puedeAnadirFotos, type ResumenViaje } from '../../../../lib/viajesPerfil'
import { useRouteStore } from '../../../../store/useRouteStore'
import { Icono } from '../../../ui/Icono'
import { CREDITO_DE_FOTO_ENTRA, ImagenConFundido } from '../../../ui/ImagenConFundido'
import { todayIso } from '../../../../lib/dateRange'
import { diasDelViaje, textoDeDias } from '../../../../lib/duracionViaje'
import type { IconoDeLogros } from '../../../../lib/medallaDelViaje'
import { Sello, type GradoDeSello } from '../../dibujos'
import { momentoDelViajeDe } from '../../../../lib/momentoDelViaje'
import { EtiquetaDelMomento } from '../../../perfil/EtiquetaDelMomento'

/**
 * (TANDA V8, `Perfil Zona` de Design: sin la etiqueta «Hecho»; debajo de la foto, «11 paradas · 5 fotos» y una flecha redonda pequeña en vez de [Abrir este viaje]; TODA la tarjeta abre el viaje (como [Abrir este viaje] de antes: un viaje ya hecho, por dentro; los demás, en la app), menos la cámara.)
 * UN VIAJE DE «MIS VIAJES» EN FILA PARA DESLIZAR (Tanda 10N5, apartado 4, `Piezas/Perfil Orden` 01 a 04 y `Piezas/Mis Viajes Tarjeta`, exactamente igual): una tarjeta de 330 px con la portada arriba (142 px), la etiqueta
 * («Próximo», «En curso», «Ya hecho») arriba a la izquierda, SOLO el icono de la cámara arriba a la derecha para cambiar la portada (sin texto), el destino en grande con «26 – 29 nov 2026» abajo a la
 * izquierda y, debajo, el botón «Abrir este viaje» bien visible. Sin foto del destino, el degradado de Design (uno por destino, siempre el mismo). Fuera la pastilla de las fotos.
 * Tocar la portada abre el viaje por dentro (su álbum / su ficha); [Abrir este viaje] lo abre en la app. En el modo [Editar] la cámara pasa a ser la papelera (o «salir», si el viaje es de otra persona).
 */
/** El color del hueco mientras llega la foto (el fondo de la tarjeta y de la página, sin degradado). */
const FONDO_DE_FOTO = '#EADFC8'

export type EtiquetaDeViaje = 'en_curso' | 'proximo' | 'hecho'

export const TEXTO_DE_ETIQUETA: Record<EtiquetaDeViaje, string> = { en_curso: 'En curso', proximo: t('perfil.tarjeta_de_viaje.proximo'), hecho: 'Ya hecho' }

/** El matiz (0 a 359) del degradado de un destino: siempre el mismo para el mismo destino. */
export function matizDe(destino: string): number {
  let h = 0
  for (const c of destino) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % 360
}
/** El degradado de Design (`Perfil Orden`): `linear-gradient(150deg, oklch(0.7 0.07 H), oklch(0.46 0.06 H+25))`. */
export const degradadoDeViaje = (destino: string): string => {
  const m = matizDe(destino)
  return `linear-gradient(150deg,oklch(0.7 0.07 ${m}),oklch(0.46 0.06 ${(m + 25) % 360}))`
}

/** (V12, `Perfil Viajes` de Design) Una sola línea debajo de la foto, igual para todos: «5 días · 49 paradas» (los días son los de las fechas del viaje; sin noches ni fotos). `hecho` y `fotos` se quedan por compatibilidad. */
export function chipsDeViaje(v: Pick<ResumenViaje, 'dias' | 'paradas' | 'route'>, _hecho: boolean = false, _fotos: number = 0): string[] {
  const total = diasDelViaje(v.route) || v.dias
  return [...(total > 0 ? [textoDeDias(total)] : []), t('comun.paradas', { n: v.paradas })]
}

const ORO_FINO = '#A98236'
/** (V113l, Design «Mis viajes · Tus fotos») «4 días» / «44 paradas»: el número grande en Instrument Serif, la unidad pequeña, y su icono; con un punto dorado delante si no es el primero. */
function ChipDeViaje({ texto, icono, separador }: { texto: string; icono: 'dias' | 'paradas'; separador: boolean }): ReactNode {
  const m = /^(\d+)\s+(.*)$/.exec(texto)
  return (
    <span data-chip-del-viaje style={{ display: 'inline-flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
      {separador && <span aria-hidden="true" style={{ width: 4, height: 4, borderRadius: '50%', background: '#D2B67A', flex: 'none' }} />}
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={ORO_FINO} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
          {icono === 'dias' ? <path d="M5 5h14v15H5zM5 10h14M9 3v4M15 3v4" /> : <><path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></>}
        </svg>
        {m ? (
          <span style={{ display: 'inline' }}>
            <span style={{ font: "400 clamp(17px,9.6cqw,23px)/1 'Instrument Serif',serif", color: '#2A2418', verticalAlign: 'baseline' }}>{m[1]}</span>
            {' '}
            <span style={{ font: "600 clamp(10px,5.2cqw,12px) 'Geist',system-ui,sans-serif", color: '#7E7462' }}>{m[2]}</span>
          </span>
        ) : (
          <span style={{ font: "600 13px 'Geist',system-ui,sans-serif", color: '#7E7462' }}>{texto}</span>
        )}
      </span>
    </span>
  )
}

/** (V118a §2) Los dos botones «hermanos» de la tarjeta (álbum y copa): mismo tamaño, fondo champán, contorno dorado y color del icono. */
const SOMBRA_DEL_CIRCULO = '0 8px 14px -8px rgba(110,80,24,.7)'
const CONTORNO_DE_FOTO = `0 0 0 1.5px #D9BC7C,${SOMBRA_DEL_CIRCULO}`
const CIRCULO_DE_LA_TARJETA = { width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg,#FFF6DC,#F3E2B4)', boxShadow: `inset 0 0 0 1.5px #D9BC7C,${SOMBRA_DEL_CIRCULO}`, display: 'flex', alignItems: 'center', justifyContent: 'center' } as const
const COLOR_DEL_ICONO = '#8E6820'

/** El «+» dorado pequeño de la esquina del álbum. */
function MasDorado(): ReactNode {
  return (
    <span aria-hidden="true" data-mas-del-album style={{ position: 'absolute', zIndex: 5, right: -3, bottom: -3, width: 16, height: 16, borderRadius: '50%', background: 'linear-gradient(135deg,#F6E7BD 0%,#D9BC7C 35%,#B58A2E 62%,#E9CF8E 100%)', boxShadow: '0 0 0 2px #FFFEFB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg aria-hidden="true" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#3E2A0C" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}><path d="M12 5v14M5 12h14" /></svg>
    </span>
  )
}

/**
 * (V113l; V118a §2) El álbum del viaje, a la derecha de la fila de cifras: sin fotos, el icono de la galería en un círculo champán con un «+» dorado; con fotos, la última en redondo con el mismo «+».
 * Sin la palabra «galería». Mientras se cuenta (cuenta null) solo ocupa su hueco. La foto es la copia ligera (`_min`, ~40 KB).
 */
export function AlbumDelViaje({ id, destino, cuenta, urls, onAbrir, editando, conMas = true }: { id: string; destino: string; cuenta: number | null; urls: string[]; onAbrir: () => void; editando: boolean; /** (V116a; V124f) Si ya se pueden añadir fotos. Sin ninguna foto y antes de empezar no hay círculo; SIEMPRE que hay círculo, lleva su «+». */ conMas?: boolean }): ReactNode {
  const base = { flex: 'none' as const, border: 'none', padding: 0, cursor: 'pointer', opacity: editando ? 0.45 : 1 }
  // (V121a §1) Antes de empezar el viaje no hay fotos que añadir: sin círculo (solo se queda si ya tiene alguna).
  if (!conMas && !cuenta) return null
  if (cuenta === null) return <span aria-hidden="true" data-album-del-viaje="cargando" style={{ flex: 'none', width: 36, height: 36 }} />
  if (cuenta === 0) {
    return (
      <button type="button" onClick={onAbrir} disabled={editando} data-recuerdos-del-viaje={id} data-album-del-viaje="vacio" className="zona-toque" aria-label={conMas ? t('perfil.tarjeta_de_viaje.las_fotos_del_viaje_a', { destino }) : t('perfil.tarjeta_de_viaje.las_fotos_del_viaje_a_2', { destino })} title={t('perfil.tarjeta_de_viaje.tus_fotos_del_viaje')} style={{ ...base, ...CIRCULO_DE_LA_TARJETA, position: 'relative' }}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={COLOR_DEL_ICONO} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
          <rect x="3" y="5" width="18" height="15" rx="2.5" />
          <circle cx="8.5" cy="10" r="1.8" />
          <path d="m21 16-5-5-9 9" />
        </svg>
        <MasDorado />
      </button>
    )
  }
  // (V118a §2) Con 1 foto o más, UNA sola (la última), en redondo y con el MISMO «+» dorado: así caben el álbum y la medalla o la copa.
  return (
    <button type="button" onClick={onAbrir} disabled={editando} data-recuerdos-del-viaje={id} data-album-del-viaje={cuenta === 1 ? 'una' : 'varias'} data-album-fotos={1} className="zona-toque" aria-label={t('perfil.tarjeta_de_viaje.las_fotos_del_viaje_a_2', { destino })} title={t('perfil.tarjeta_de_viaje.tus_fotos_del_viaje')} style={{ ...base, position: 'relative', width: 36, height: 36, borderRadius: '50%', background: 'transparent' }}>
      <span data-album-foto style={{ display: 'block', width: 36, height: 36, borderRadius: '50%', overflow: 'hidden', background: '#EADFC8', boxShadow: CONTORNO_DE_FOTO }}>
        {urls[0] && <img src={urls[0]} alt="" loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
      </span>
      <MasDorado />
    </button>
  )
}

export function TarjetaDeViaje({ viaje, etiqueta, onAbrirViaje, onRecuerdos, editando = false, onEliminar, ancho = '72%', iconoDeLogros = null, onLogros, fotosCuenta = null, fotosUrls = [] }: { viaje: ResumenViaje; etiqueta: EtiquetaDeViaje; onAbrirViaje: () => void; onRecuerdos: () => void; editando?: boolean; onEliminar?: () => void; ancho?: string; /** (V86f, P1) Solo en un viaje terminado: la medalla actual de su destino o la copa; al tocarlo, el Resumen de ESE viaje. */ iconoDeLogros?: IconoDeLogros | null; onLogros?: () => void; /** (V113l) Cuántas fotos tiene el viaje (null: aún se cuenta) y las direcciones de sus últimas (hasta 3, copias ligeras). */ fotosCuenta?: number | null; fotosUrls?: string[] }): ReactNode {
  const esInvitado = Boolean(viaje.guardado?.esInvitado)
  // La portada: la que eligió; si no, la primera foto suya al acabar el viaje; y si no, la del destino (o el degradado de siempre).
  const portada = usePortadaDeViaje(viaje.id, viaje.destino, viaje.fase === 'hecho', viaje.route)
  const [cambiandoPortada, setCambiandoPortada] = useState(false)
  const hoySimulado = useRouteStore((s) => s.dev_simulated_today_iso)
  const [estadoFoto, setEstadoFoto] = useState<'cargando' | 'lista' | 'fallo'>('cargando')
  // (10S) La línea de fechas lleva SOLO las fechas («26 – 29 nov 2026»); los días ya van en los chips de debajo.
  const fechas = viaje.cuando
  // (V120a §3) La MISMA etiqueta que dentro de la página del viaje.
  const momento = momentoDelViajeDe(viaje.route, hoySimulado)
  // Con dos viajes o más la tarjeta es estrecha: se parte el texto de la izquierda; los círculos se quedan a la derecha, en la misma fila.
  const estrecha = ancho !== '100%'
  const chips = chipsDeViaje(viaje)
  return (
    <div data-tarjeta-de-viaje={viaje.id} data-etiqueta-de-viaje={etiqueta} data-portada-origen={portada.url ? portada.origen : 'degradado'} style={{ flex: 'none', width: ancho, scrollSnapAlign: 'start', borderRadius: 26, overflow: 'hidden', containerType: 'inline-size', background: '#FFFDF8', boxShadow: '0 12px 24px -14px rgba(28,34,48,.5)' }}>
      <div style={{ position: 'relative' }}>
        {/* (V67, P3) Con foto: mientras llega, un hueco del color de fondo (sin degradado ni autor) y la foto entra con un fundido, con el autor. Sin foto: el degradado de siempre. */}
        <div style={{ width: '100%', height: 136, background: portada.url || portada.cargando ? FONDO_DE_FOTO : degradadoDeViaje(viaje.destino), position: 'relative', overflow: 'hidden' }}>
          {portada.url ? (
            <ImagenConFundido src={portada.url} fondo={FONDO_DE_FOTO} loading="lazy" decoding="async" data-portada-foto-url={portada.url.slice(0, 80)} alEstado={setEstadoFoto} />
          ) : portada.cargando ? null : (
            <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(135deg,rgba(255,255,255,.1) 0 2px,transparent 2px 12px)' }} />
          )}
        </div>
        <button type="button" onClick={editando ? undefined : onAbrirViaje} data-viaje-del-perfil={viaje.id} aria-label={`${viaje.destino}, ${fechas}`} style={{ position: 'absolute', inset: 0, width: '100%', border: 'none', padding: 0, background: 'linear-gradient(180deg,rgba(10,12,20,.1) 25%,rgba(10,12,20,.7))', cursor: 'pointer' }} />
        <span data-etiqueta-texto style={{ position: 'absolute', left: 12, top: 12, pointerEvents: 'none' }}>
          <EtiquetaDelMomento momento={momento} pequena />
        </span>
        {/* (V113l, Eric) FUERA la camarita de la foto: cambiar la portada va en «Editar», al lado de la papelera (la cámara a su izquierda). */}
        {editando && (
          <button className="zona-toque" type="button" onClick={() => setCambiandoPortada(true)} data-cambiar-portada={viaje.id} aria-label={t('perfil.tarjeta_de_viaje.cambiar_la_portada_del_viaje', { destino: viaje.destino })} title={t('perfil.tarjeta_de_viaje.cambiar_la_foto_de_portada')} style={{ position: 'absolute', right: onEliminar ? 56 : 12, top: 12, width: 38, height: 38, borderRadius: '50%', border: 'none', background: 'rgba(255,253,248,.95)', color: '#1C2230', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#1C2230" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
              <path d="M4 8h3l2-3h6l2 3h3v11H4zM12 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" />
            </svg>
          </button>
        )}
        {editando && onEliminar && (
          <button className="zona-toque"
            type="button"
            onClick={onEliminar}
            data-eliminar-viaje={viaje.id}
            aria-label={esInvitado ? t('perfil.tarjeta_de_viaje.salir_del_viaje_a', { destino: viaje.destino }) : t('perfil.tarjeta_de_viaje.eliminar_el_viaje_a', { destino: viaje.destino })}
            title={esInvitado ? t('perfil.tarjeta_de_viaje.salir_de_este_viaje') : t('perfil.tarjeta_de_viaje.eliminar_viaje')}
            style={{ position: 'absolute', right: 12, top: 12, width: 38, height: 38, borderRadius: '50%', border: 'none', background: 'rgba(255,253,248,.95)', color: 'rgb(var(--accent-red))', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <Icono nombre={esInvitado ? 'salir' : 'papelera'} size={19} />
          </button>
        )}
        <span style={{ position: 'absolute', left: 16, bottom: 18, right: 14, display: 'flex', flexDirection: 'column', gap: 3, color: '#fff', pointerEvents: 'none' }}>
          <span style={{ font: "400 34px/1 'Instrument Serif',serif", overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{viaje.destino}</span>
          <span data-fechas-del-viaje style={{ font: "500 12px 'Geist Mono',monospace", opacity: 0.9 }}>{fechas}</span>
        </span>
        {/* (V113y §2, Design D, E y F) El crédito de la foto, pequeño DENTRO de la imagen, abajo (las de Unsplash piden citar al autor). */}
        {portada.credito && !portada.cargando && (!portada.url || estadoFoto === 'lista') && (
          <p data-credito-portada style={{ ...(portada.url ? CREDITO_DE_FOTO_ENTRA : null), position: 'absolute', left: 16, right: 14, bottom: 4, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', font: "400 8px 'Geist Mono',monospace", letterSpacing: '.03em', color: 'rgba(255,255,255,.78)', pointerEvents: 'none' }}>
            {portada.credito}
          </p>
        )}
      </div>
      {/* (V120a §3, dibujos M) La foto del álbum y la copa o la medalla van SIEMPRE a la derecha, en la misma fila que las cifras; en la tarjeta estrecha «8 días» va arriba y «56 paradas» abajo. */}
      <div data-chips-del-viaje style={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', columnGap: 6, padding: '4px 12px 4px 0' }}>
        <button type="button" onClick={onAbrirViaje} disabled={editando} data-abrir-este-viaje aria-label={t('perfil.tarjeta_de_viaje.abrir_el_viaje_a', { destino: viaje.destino })} style={{ flex: '1 1 auto', minWidth: 0, minHeight: 44, border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '0 0 0 14px', font: "500 14px 'Geist'", color: 'rgba(28,34,48,.62)', textAlign: 'left', opacity: editando ? 0.45 : 1 }}>
          <span style={{ display: 'flex', flexDirection: estrecha ? 'column' : 'row', flexWrap: 'nowrap', alignItems: estrecha ? 'flex-start' : 'center', columnGap: 8, rowGap: 3, minWidth: 0 }}>
            {chips.map((c, i) => <ChipDeViaje key={c} texto={c} icono={i === 0 && chips.length > 1 ? 'dias' : 'paradas'} separador={i > 0 && !estrecha} />)}
          </span>
        </button>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 'none', marginLeft: 'auto' }}>
        {iconoDeLogros && onLogros && (
          <button type="button" onClick={onLogros} disabled={editando} data-logros-del-viaje={viaje.id} data-logros-del-viaje-icono={iconoDeLogros.tipo === 'medalla' ? iconoDeLogros.grado : 'copa'} className="zona-toque" aria-label={t('perfil.tarjeta_de_viaje.resumen_del_viaje_a', { destino: viaje.destino })} title={t('perfil.tarjeta_de_viaje.resumen_del_viaje')} style={{ ...CIRCULO_DE_LA_TARJETA, flex: 'none', border: 'none', padding: 0, color: COLOR_DEL_ICONO, cursor: 'pointer', opacity: editando ? 0.45 : 1 }}>
            {iconoDeLogros.tipo === 'medalla' && iconoDeLogros.sello && iconoDeLogros.grado ? (
              <Sello id={iconoDeLogros.sello} grado={iconoDeLogros.grado as GradoDeSello} tam={26} animado={false} etiqueta={false} />
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-logros-del-viaje-copa="1">
                <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
              </svg>
            )}
          </button>
        )}
        <AlbumDelViaje id={viaje.id} destino={viaje.destino} cuenta={fotosCuenta} urls={fotosUrls} onAbrir={onRecuerdos} editando={editando} conMas={puedeAnadirFotos(viaje.inicioIso, hoySimulado ?? todayIso())} />
        </span>
      </div>
      {cambiandoPortada && <HojaPortada tripId={viaje.id} destino={viaje.destino} onCerrar={() => setCambiandoPortada(false)} />}
    </div>
  )
}
