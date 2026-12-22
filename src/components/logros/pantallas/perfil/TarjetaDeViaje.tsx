import { useState, type ReactNode } from 'react'
import { usePortadaDeViaje } from '../../../../hooks/usePortadaDeViaje'
import { HojaPortada } from '../../../perfil/HojaPortada'
import { plural, type ResumenViaje } from '../../../../lib/viajesPerfil'
import { Icono } from '../../../ui/Icono'
import { CREDITO_DE_FOTO_ENTRA, ImagenConFundido } from '../../../ui/ImagenConFundido'
import { todayIso } from '../../../../lib/dateRange'
import { diasDelViaje, textoDeDias } from '../../../../lib/duracionViaje'
import type { IconoDeLogros } from '../../../../lib/medallaDelViaje'
import { Sello, type GradoDeSello } from '../../dibujos'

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

export const TEXTO_DE_ETIQUETA: Record<EtiquetaDeViaje, string> = { en_curso: 'En curso', proximo: 'Próximo', hecho: 'Ya hecho' }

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

/** «En 12 días» (Design, `Piezas/Mis Viajes Tarjeta`): la cuenta atrás hasta el primer día; «Hoy» / «Mañana»; «Próximo» si el viaje no tiene fechas. */
export function cuentaAtras(inicioIso: string | null, hoyIso: string = todayIso()): string {
  if (!inicioIso) return 'Próximo'
  const n = Math.round((Date.parse(`${inicioIso}T00:00:00Z`) - Date.parse(`${hoyIso}T00:00:00Z`)) / 86400000)
  if (!Number.isFinite(n) || n < 0) return 'Próximo'
  if (n === 0) return 'Hoy'
  return n === 1 ? 'Mañana' : `En ${n} días`
}

/** (V12, `Perfil Viajes` de Design) Una sola línea debajo de la foto, igual para todos: «5 días · 49 paradas» (los días son los de las fechas del viaje; sin noches ni fotos). `hecho` y `fotos` se quedan por compatibilidad. */
export function chipsDeViaje(v: Pick<ResumenViaje, 'dias' | 'paradas' | 'route'>, _hecho: boolean = false, _fotos: number = 0): string[] {
  const total = diasDelViaje(v.route) || v.dias
  return [...(total > 0 ? [textoDeDias(total)] : []), plural(v.paradas, 'parada', 'paradas')]
}

const ESTILO_ETIQUETA: Record<EtiquetaDeViaje, { background: string; color: string }> = {
  en_curso: { background: '#2B7F45', color: '#fff' },
  proximo: { background: '#F3E3B2', color: '#4A3510' },
  hecho: { background: 'rgba(255,253,248,.92)', color: '#1C2230' },
}


const ORO_FINO = '#A98236'
/** (V113l, Design «Mis viajes · Tus fotos») «4 días» / «44 paradas»: el número grande en Instrument Serif, la unidad pequeña, y su icono; con un punto dorado delante si no es el primero. */
function ChipDeViaje({ texto, icono, separador }: { texto: string; icono: 'dias' | 'paradas'; separador: boolean }): ReactNode {
  const m = /^(\d+)\s+(.*)$/.exec(texto)
  return (
    <span data-chip-del-viaje style={{ display: 'inline-flex', alignItems: 'center', gap: 12, whiteSpace: 'nowrap' }}>
      {separador && <span aria-hidden="true" style={{ width: 4, height: 4, borderRadius: '50%', background: '#D2B67A', flex: 'none' }} />}
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={ORO_FINO} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
          {icono === 'dias' ? <path d="M5 5h14v15H5zM5 10h14M9 3v4M15 3v4" /> : <><path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></>}
        </svg>
        {m ? (
          <span style={{ display: 'inline' }}>
            <span style={{ font: "400 26px/1 'Instrument Serif',serif", color: '#2A2418', verticalAlign: 'baseline' }}>{m[1]}</span>
            {' '}
            <span style={{ font: "600 13px 'Geist',system-ui,sans-serif", color: '#7E7462' }}>{m[2]}</span>
          </span>
        ) : (
          <span style={{ font: "600 13px 'Geist',system-ui,sans-serif", color: '#7E7462' }}>{texto}</span>
        )}
      </span>
    </span>
  )
}

const CHEVRON_ALBUM = 'm9 6 6 6-6 6'
const ARO_DE_FOTO = '0 0 0 2.5px #FFFEFB,0 6px 12px -6px rgba(70,50,15,.6)'

/**
 * (V113l, Design «Mis viajes · Tus fotos» A, B y C) El álbum del viaje, a la derecha de la fila de cifras. UNA pieza con tres formas: sin fotos, el icono de la galería en un círculo champán con un «+» dorado (se nota que se toca);
 * con 1 foto, esa foto en redondo y la flechita; con varias, hasta 3 fotos redondas una encima de otra (como en las excursiones) y la flechita. Sin la palabra «galería». Mientras se cuenta (cuenta null) solo ocupa su hueco.
 * Las fotos son las copias ligeras (`_min`, ~40 KB), hasta 3 por viaje; el hueco de una foto que aún no ha llegado es del color de fondo.
 */
export function AlbumDelViaje({ id, destino, cuenta, urls, onAbrir, editando }: { id: string; destino: string; cuenta: number | null; urls: string[]; onAbrir: () => void; editando: boolean }): ReactNode {
  const base = { flex: 'none' as const, border: 'none', padding: 0, cursor: 'pointer', opacity: editando ? 0.45 : 1 }
  if (cuenta === null) return <span aria-hidden="true" data-album-del-viaje="cargando" style={{ flex: 'none', width: 46, height: 46 }} />
  if (cuenta === 0) {
    return (
      <button type="button" onClick={onAbrir} disabled={editando} data-recuerdos-del-viaje={id} data-album-del-viaje="vacio" className="zona-toque" aria-label={`Las fotos del viaje a ${destino}: añade la primera`} title="Tus fotos del viaje" style={{ ...base, position: 'relative', width: 46, height: 46, borderRadius: '50%', background: 'linear-gradient(135deg,#FFF6DC,#F3E2B4)', boxShadow: 'inset 0 0 0 1.5px #D9BC7C,0 8px 14px -8px rgba(110,80,24,.7)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8E6820" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
          <rect x="3" y="5" width="18" height="15" rx="2.5" />
          <circle cx="8.5" cy="10" r="1.8" />
          <path d="m21 16-5-5-9 9" />
        </svg>
        <span aria-hidden="true" style={{ position: 'absolute', right: -3, bottom: -3, width: 20, height: 20, borderRadius: '50%', background: 'linear-gradient(135deg,#F6E7BD 0%,#D9BC7C 35%,#B58A2E 62%,#E9CF8E 100%)', boxShadow: '0 0 0 2px #FFFEFB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#3E2A0C" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}><path d="M12 5v14M5 12h14" /></svg>
        </span>
      </button>
    )
  }
  const n = Math.min(3, cuenta)
  const huecos = Array.from({ length: n }, (_, i) => urls[i] ?? '')
  const lados = n === 1 ? [44] : n === 2 ? [34, 38] : [34, 34, 38]
  return (
    <button type="button" onClick={onAbrir} disabled={editando} data-recuerdos-del-viaje={id} data-album-del-viaje={n === 1 ? 'una' : 'varias'} data-album-fotos={n} className="zona-toque" aria-label={`Las fotos del viaje a ${destino}`} title="Tus fotos del viaje" style={{ ...base, minHeight: 46, background: 'transparent', display: 'flex', alignItems: 'center', gap: n === 1 ? 10 : 6 }}>
      <span style={{ display: 'flex', alignItems: 'center' }}>
        {huecos.map((u, i) => (
          <span key={i} data-album-foto style={{ position: 'relative', zIndex: i + 1, width: lados[i], height: lados[i], flex: 'none', marginLeft: i === 0 ? 0 : -14, borderRadius: '50%', overflow: 'hidden', background: '#EADFC8', boxShadow: ARO_DE_FOTO }}>
            {u && <img src={u} alt="" loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
          </span>
        ))}
      </span>
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={ORO_FINO} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}><path d={CHEVRON_ALBUM} /></svg>
    </button>
  )
}

export function TarjetaDeViaje({ viaje, etiqueta, onAbrirViaje, onRecuerdos, editando = false, onEliminar, ancho = '60%', iconoDeLogros = null, onLogros, fotosCuenta = null, fotosUrls = [] }: { viaje: ResumenViaje; etiqueta: EtiquetaDeViaje; onAbrirViaje: () => void; onRecuerdos: () => void; editando?: boolean; onEliminar?: () => void; ancho?: string; /** (V86f, P1) Solo en un viaje terminado: la medalla actual de su destino o la copa; al tocarlo, el Resumen de ESE viaje. */ iconoDeLogros?: IconoDeLogros | null; onLogros?: () => void; /** (V113l) Cuántas fotos tiene el viaje (null: aún se cuenta) y las direcciones de sus últimas (hasta 3, copias ligeras). */ fotosCuenta?: number | null; fotosUrls?: string[] }): ReactNode {
  const esInvitado = Boolean(viaje.guardado?.esInvitado)
  // La portada: la que eligió; si no, la primera foto suya al acabar el viaje; y si no, la del destino (o el degradado de siempre).
  const portada = usePortadaDeViaje(viaje.id, viaje.destino, viaje.fase === 'hecho', viaje.route)
  const [cambiandoPortada, setCambiandoPortada] = useState(false)
  const [estadoFoto, setEstadoFoto] = useState<'cargando' | 'lista' | 'fallo'>('cargando')
  const hecho = etiqueta === 'hecho'
  // (10S) La línea de fechas lleva SOLO las fechas («26 – 29 nov 2026»); los días ya van en los chips de debajo.
  const fechas = viaje.cuando
  const textoEtiqueta = etiqueta === 'proximo' ? cuentaAtras(viaje.inicioIso) : TEXTO_DE_ETIQUETA[etiqueta]
  const chips = chipsDeViaje(viaje)
  return (
    <div data-tarjeta-de-viaje={viaje.id} data-etiqueta-de-viaje={etiqueta} data-portada-origen={portada.url ? portada.origen : 'degradado'} style={{ flex: 'none', width: ancho, scrollSnapAlign: 'start', borderRadius: 26, overflow: 'hidden', background: '#FFFDF8', boxShadow: '0 12px 24px -14px rgba(28,34,48,.5)' }}>
      <div style={{ position: 'relative' }}>
        {/* (V67, P3) Con foto: mientras llega, un hueco del color de fondo (sin degradado ni autor) y la foto entra con un fundido, con el autor. Sin foto: el degradado de siempre. */}
        <div style={{ width: '100%', height: 150, background: portada.url || portada.cargando ? FONDO_DE_FOTO : degradadoDeViaje(viaje.destino), position: 'relative', overflow: 'hidden' }}>
          {portada.url ? (
            <ImagenConFundido src={portada.url} fondo={FONDO_DE_FOTO} loading="lazy" decoding="async" data-portada-foto-url={portada.url.slice(0, 80)} alEstado={setEstadoFoto} />
          ) : portada.cargando ? null : (
            <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(135deg,rgba(255,255,255,.1) 0 2px,transparent 2px 12px)' }} />
          )}
        </div>
        <button type="button" onClick={editando ? undefined : onAbrirViaje} data-viaje-del-perfil={viaje.id} aria-label={`${viaje.destino}, ${fechas}`} style={{ position: 'absolute', inset: 0, width: '100%', border: 'none', padding: 0, background: 'linear-gradient(180deg,rgba(10,12,20,.1) 25%,rgba(10,12,20,.7))', cursor: 'pointer' }} />
        {!hecho && (
          <span data-etiqueta-texto style={{ position: 'absolute', left: 14, top: 14, height: 24, padding: '0 10px', borderRadius: 999, ...ESTILO_ETIQUETA[etiqueta], display: 'flex', alignItems: 'center', font: "500 11.5px 'Geist'", letterSpacing: '.01em', pointerEvents: 'none' }}>
            {textoEtiqueta}
          </span>
        )}
        {/* (V113l, Eric) FUERA la camarita de la foto: cambiar la portada va en «Editar», al lado de la papelera (la cámara a su izquierda). */}
        {editando && (
          <button className="zona-toque" type="button" onClick={() => setCambiandoPortada(true)} data-cambiar-portada={viaje.id} aria-label={`Cambiar la portada del viaje a ${viaje.destino}`} title="Cambiar la foto de portada" style={{ position: 'absolute', right: onEliminar ? 56 : 12, top: 12, width: 38, height: 38, borderRadius: '50%', border: 'none', background: 'rgba(255,253,248,.95)', color: '#1C2230', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}>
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
            aria-label={esInvitado ? `Salir del viaje a ${viaje.destino}` : `Eliminar el viaje a ${viaje.destino}`}
            title={esInvitado ? 'Salir de este viaje' : 'Eliminar viaje'}
            style={{ position: 'absolute', right: 12, top: 12, width: 38, height: 38, borderRadius: '50%', border: 'none', background: 'rgba(255,253,248,.95)', color: 'rgb(var(--accent-red))', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <Icono nombre={esInvitado ? 'salir' : 'papelera'} size={19} />
          </button>
        )}
        <span style={{ position: 'absolute', left: 16, bottom: 12, right: 14, display: 'flex', flexDirection: 'column', gap: 3, color: '#fff', pointerEvents: 'none' }}>
          <span style={{ font: "400 34px/1 'Instrument Serif',serif", overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{viaje.destino}</span>
          <span data-fechas-del-viaje style={{ font: "500 12px 'Geist Mono',monospace", opacity: 0.9 }}>{fechas}</span>
        </span>
      </div>
      {/* (V113l) A todo el ancho (un solo viaje) todo en una fila, como en Design; en la fila deslizante (tarjetas del 60 %) las cifras van arriba y, debajo y a la derecha, la medalla y el álbum: así no se pisan. */}
      <div data-chips-del-viaje style={{ display: 'flex', flexWrap: ancho === '100%' ? 'nowrap' : 'wrap', alignItems: 'center', columnGap: 8, rowGap: 0, padding: '4px 12px 4px 0' }}>
        <button type="button" onClick={onAbrirViaje} disabled={editando} data-abrir-este-viaje aria-label={`Abrir el viaje a ${viaje.destino}`} style={{ flex: ancho === '100%' ? 1 : '1 1 100%', minWidth: 0, minHeight: 44, border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '0 0 0 16px', font: "500 14px 'Geist'", color: 'rgba(28,34,48,.62)', textAlign: 'left', opacity: editando ? 0.45 : 1 }}>
          {/* (V86f, V113l) Con el icono de logros y el álbum hay botones más en la fila: «5 días · 49 paradas» baja a dos líneas en vez de cortarse. */}
          <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4, minWidth: 0 }}>
            {chips.map((c, i) => <ChipDeViaje key={c} texto={c} icono={i === 0 && chips.length > 1 ? 'dias' : 'paradas'} separador={i > 0} />)}
          </span>
        </button>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 'none', marginLeft: 'auto', paddingBottom: ancho === '100%' ? 0 : 6 }}>
        {iconoDeLogros && onLogros && (
          <button type="button" onClick={onLogros} disabled={editando} data-logros-del-viaje={viaje.id} data-logros-del-viaje-icono={iconoDeLogros.tipo === 'medalla' ? iconoDeLogros.grado : 'copa'} className="zona-toque" aria-label={`Resumen del viaje a ${viaje.destino}`} title="Resumen del viaje" style={{ flex: 'none', width: 38, height: 38, borderRadius: '50%', border: 'none', padding: 0, background: '#F3E6C8', color: '#6E5018', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', opacity: editando ? 0.45 : 1, marginRight: -2 }}>
            {iconoDeLogros.tipo === 'medalla' && iconoDeLogros.sello && iconoDeLogros.grado ? (
              <Sello id={iconoDeLogros.sello} grado={iconoDeLogros.grado as GradoDeSello} tam={30} animado={false} etiqueta={false} />
            ) : (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-logros-del-viaje-copa="1">
                <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
              </svg>
            )}
          </button>
        )}
        <AlbumDelViaje id={viaje.id} destino={viaje.destino} cuenta={fotosCuenta} urls={fotosUrls} onAbrir={onRecuerdos} editando={editando} />
        </span>
      </div>
      {/* (V97f, Eric) El crédito de la foto del destino (las de Unsplash piden citar a su autor) ya NO va sobre la foto: línea pequeña y discreta DEBAJO, dentro de la tarjeta, sin pisar la etiqueta, la cámara ni el nombre. */}
      {portada.credito && !portada.cargando && (!portada.url || estadoFoto === 'lista') && (
        <p data-credito-portada style={{ ...(portada.url ? CREDITO_DE_FOTO_ENTRA : null), margin: 0, padding: '0 16px 9px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', font: "400 9px 'Geist Mono',monospace", letterSpacing: '.03em', color: 'rgba(28,34,48,.45)' }}>
          {portada.credito}
        </p>
      )}
      {cambiandoPortada && <HojaPortada tripId={viaje.id} destino={viaje.destino} onCerrar={() => setCambiandoPortada(false)} />}
    </div>
  )
}
