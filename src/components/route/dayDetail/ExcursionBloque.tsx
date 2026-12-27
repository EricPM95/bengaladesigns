import { tituloDeHoja } from '../../ui/tituloDeHoja'
import { useState, type ReactNode } from 'react'
import { fotoGrande, fotoPequena } from '../../../lib/fotoDeActividad'
import { createPortal } from 'react-dom'
import type { Excursion } from '../../../lib/types'
import { useRouteStore } from '../../../store/useRouteStore'
import { removeReservationWithUndo } from '../../../store/useAddFlowStore'
import { addDaysToIso, formatWeekdayAbbrEs } from '../../../lib/dateRange'
import { AddReservationSheet, type ReservationTarget } from '../reservas/AddReservationSheet'
import { RemoveReservationDialog, useExcursionReservation } from '../reservas/ReservedMarks'
import { Icono } from '../../ui/Icono'
import { useExcursionesCompletas } from '../../../lib/excursionesDatos'
import { etiquetasDeExcursion } from '../../../lib/excursionEtiquetas'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { FONDO_DE_HOJA } from '../../ui/fondoDeHoja'
import { BOTON_ORO } from '../../ui/botonesOro'

/**
 * (V18, Design «Excursion Bloque» E1 a E4) EL BLOQUE DE LA EXCURSIÓN en DÍAS, rehecho:
 *   E1 sin reservar (foto, «desde», nota y opiniones, cancelación y etiquetas; [Ver disponibilidad] y «¿Ya la has reservado? Añade tu confirmación»),
 *   E2 reservada («✓ Reservada · mié 11» y «Salida a las 08:15» con el código y [Cambiar]),
 *   E3 «¿Qué hacemos con este día?» y E4 la hoja «Más excursiones» con [Elegir esta].
 * Los datos son los de verdad de cada excursión (los datos del destino o la API): foto del operador, el «desde» real, la nota y las opiniones. Lo que no se sabe, no sale: nada de «Con guía» si la ficha no lo dice.
 */

const precio = (_e: Excursion): string => '' // (V114a) Los precios solo salen en Entradas, Civitatis y RESERVAS: nunca en DÍAS.
const nota = (e: Excursion): string | null => (e.rating ? e.rating.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : null)
const opiniones = (e: Excursion): string | null => (e.reviewCount ? `${String(e.reviewCount).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} opiniones` : null)
// (V42 §3) La grande para las tarjetas grandes (perezosa) y la pequeña para las listas.
const fotoDe = (e: Excursion): string | null => fotoGrande(e.photoUrlBig || e.photoUrl || null)
const fotoDeLista = (e: Excursion): string | null => fotoPequena(e.photoUrl || e.photoUrlBig || null)
const DEGRADADO = 'linear-gradient(120deg,#6FC0D8 0%,#2E86B0 55%,#1C5A84 100%)'

function Estrella({ t = 13 }: { t?: number }) {
  return (
    <svg width={t} height={t} viewBox="0 0 24 24" fill="#C9942E" aria-hidden="true">
      <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
    </svg>
  )
}

/** «La Graciosa» → «La <em>Graciosa</em>»: la última palabra en cursiva dorada, como el diseño. */
function TituloConEnfasis({ texto }: { texto: string }): ReactNode {
  const limpio = texto.replace(/\s*\(excursión\)\s*$/i, '').trim()
  const i = limpio.lastIndexOf(' ')
  if (i < 0) return <em style={{ color: '#8E6820' }}>{limpio}</em>
  return (
    <>
      {limpio.slice(0, i + 1)}
      <em style={{ color: '#8E6820' }}>{limpio.slice(i + 1)}</em>
    </>
  )
}

/** «mié 11», el día de ESTE bloque. */
function diaDelBloque(dayNumber: number | null): string | null {
  const route = useRouteStore.getState().route
  const inicio = route?.answers.dateRange?.start
  if (!inicio || dayNumber == null) return null
  const fecha = addDaysToIso(inicio, dayNumber - 1)
  return `${formatWeekdayAbbrEs(fecha).toLowerCase().replace('.', '')} ${Number(fecha.slice(8, 10))}`
}

/**
 * (V106b) «Quitar esta excursión», el mismo enlace pequeño en todos los días que enseñan una excursión. SIN reserva se quita al momento (y sale «Excursión quitada · Deshacer»). YA RESERVADA se queda el
 * aviso de siempre («Quitarla de tu viaje no cancela tu reserva…»): ayuda, y al confirmar la excursión sale del día y la reserva se queda en RESERVAS.
 */
export function QuitarEstaExcursion({ excursion, onQuitar }: { excursion: Excursion; onQuitar: () => void }) {
  const reserved = Boolean(useExcursionReservation(excursion.id))
  const [preguntando, setPreguntando] = useState(false)
  return (
    <>
      <button type="button" onClick={() => (reserved ? setPreguntando(true) : onQuitar())} data-quitar-excursion data-quitar-excursion-reservada={reserved ? '1' : '0'} className="w-full pt-1 text-center text-caption text-text-muted underline transition-colors hover:text-text-soft">
        Quitar esta excursión
      </button>
      {preguntando && (
        <RemoveReservationDialog
          name={excursion.title}
          onCancel={() => setPreguntando(false)}
          onConfirm={() => {
            setPreguntando(false)
            onQuitar()
          }}
        />
      )}
    </>
  )
}

export function TarjetaDeExcursion({ excursion, dayNumber, reservada, sinQuitar = false }: { excursion: Excursion; dayNumber: number | null; reservada: boolean; /** (V106b) En un día, «Quitar esta excursión» va debajo de la tarjeta (`QuitarEstaExcursion`): aquí no sale «Quitar del viaje». */ sinQuitar?: boolean }): ReactNode {
  const route = useRouteStore((s) => s.route)
  const reserva = useExcursionReservation(excursion.id)
  const [anadiendo, setAnadiendo] = useState(false)
  const [quitando, setQuitando] = useState(false)
  const foto = fotoDe(excursion)
  const etiquetas = etiquetasDeExcursion(excursion)
  const gratis = excursion.cancellation === 'gratuita'
  const dia = diaDelBloque(dayNumber)
  const n = nota(excursion)
  const o = opiniones(excursion)
  const desde = precio(excursion)
  const objetivo: ReservationTarget | null = route
    ? { kind: 'excursion', refId: excursion.id, name: excursion.title, placeNames: [], excursion, currentDayId: route.days.find((d) => d.selectedExcursionId === excursion.id)?.id ?? route.days.find((d) => d.dayNumber === dayNumber)?.id ?? null, existing: reserva }
    : null
  return (
    <div data-excursion-tarjeta={reservada ? 'reservada' : 'sin-reservar'} style={{ position: 'relative', overflow: 'hidden', borderRadius: 22, background: '#FFFFFF', border: '1px solid rgba(181,138,46,.28)', boxShadow: '0 14px 28px -22px rgba(110,80,24,.55)' }}>
      <div style={{ position: 'relative', height: 132, overflow: 'hidden' }}>
        <div data-excursion-foto={foto ? 'operador' : 'degradado'} style={{ position: 'absolute', inset: 0, clipPath: 'polygon(0 0,100% 0,100% 100%,0 82%)', background: DEGRADADO, overflow: 'hidden' }}>
          {foto && <img src={foto} alt="" loading="lazy" decoding="async" data-foto-grande style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
        </div>
        <div style={{ position: 'absolute', inset: 0, clipPath: 'polygon(0 0,100% 0,100% 100%,0 82%)', background: 'linear-gradient(180deg,rgba(20,30,50,.3),rgba(20,30,50,0) 45%,rgba(20,30,50,.3))' }} />
        <span style={{ position: 'absolute', left: 12, top: 12, height: 26, padding: '0 11px', borderRadius: 999, background: 'rgba(255,253,248,.94)', display: 'flex', alignItems: 'center', gap: 6, font: "600 10px 'Geist Mono',monospace", letterSpacing: '.1em' }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 17l2 3h14l2-3M5 17l1-6h12l1 6M12 11V4l5 3-5 2" /></svg>
          EXCURSIÓN
        </span>
        {desde && (
          <span data-excursion-precio style={{ position: 'absolute', right: 12, top: 12, padding: '6px 11px', borderRadius: 13, background: '#1C2230', color: '#FFFDF8', display: 'flex', alignItems: 'baseline', gap: 5, whiteSpace: 'nowrap' }}>
            <span style={{ font: "500 9px 'Geist Mono',monospace", letterSpacing: '.1em', opacity: 0.7 }}>DESDE</span>
            <span style={{ font: "400 22px/1 'Instrument Serif',serif" }}>{desde}</span>
          </span>
        )}
        {reservada && (
          <span data-excursion-reservada style={{ position: 'absolute', left: 12, bottom: 20, height: 26, padding: '0 11px', borderRadius: 999, background: 'oklch(0.5 0.1 150)', color: '#fff', display: 'flex', alignItems: 'center', font: "600 11.5px 'Geist'" }}>
            ✓ Reservada{dia ? ` · ${dia}` : ''}
          </span>
        )}
      </div>
      <div style={{ padding: '10px 14px 14px', display: 'flex', flexDirection: 'column', gap: 11 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <span data-excursion-titulo style={{ font: "400 27px/1.02 'Instrument Serif',serif", letterSpacing: '-.01em' }}>
            <TituloConEnfasis texto={excursion.title} />
          </span>
          {(n || gratis || excursion.priceOrientativo) && (
            <span style={{ display: 'flex', flexDirection: 'column', gap: 5, font: "500 13px 'Geist'", color: 'rgba(28,34,48,.65)' }}>
              {n && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 10, whiteSpace: 'nowrap' }}>
                  <span data-excursion-nota style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#1C2230', fontWeight: 700 }}>
                    <Estrella />
                    {n}
                  </span>
                  {o && <span data-excursion-opiniones>{o}</span>}
                </span>
              )}
              {gratis && (
                <span data-excursion-cancelacion style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'oklch(0.45 0.1 150)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                  Cancelación gratuita
                </span>
              )}
              {desde && excursion.priceOrientativo && <span style={{ fontSize: 11.5, color: 'rgba(28,34,48,.5)' }}>Precio orientativo</span>}
            </span>
          )}
          {etiquetas.length > 0 && (
            <div data-excursion-etiquetas style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingTop: 2 }}>
              {etiquetas.map((c) => (
                <span key={c.id} data-etiqueta={c.id} style={{ display: 'flex', alignItems: 'center', gap: 6, height: 28, padding: '0 11px 0 6px', borderRadius: 999, background: '#FBF3E2', font: "600 12px 'Geist'" }}>
                  <span style={{ width: 20, height: 20, borderRadius: '50%', background: '#F3E3B2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ display: 'flex', color: '#6E5018' }}><Icono nombre={c.icono} size={11} /></span>
                  </span>
                  {c.texto}
                </span>
              ))}
            </div>
          )}
        </div>
        {reserva ? (
          <div data-excursion-salida style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 16, background: 'oklch(0.96 0.03 150)', border: '1px solid oklch(0.5 0.1 150 / .3)' }}>
            <span style={{ flex: 'none', width: 32, height: 32, borderRadius: '50%', background: 'oklch(0.5 0.1 150)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </span>
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span style={{ font: "700 14px 'Geist'" }}>{reserva.time ? `Salida a las ${reserva.time}` : 'Reservada'}</span>
              {reserva.locator && <span style={{ font: "500 12px 'Geist Mono',monospace", color: 'rgba(28,34,48,.6)' }}>{reserva.locator}</span>}
            </span>
            <button type="button" data-excursion-cambiar onClick={() => setAnadiendo(true)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', font: "italic 400 16px 'Instrument Serif',serif", textDecoration: 'underline', textUnderlineOffset: 3, color: '#6E5018', minHeight: 44, padding: '0 4px' }}>
              Cambiar
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {excursion.bookUrl && (
              <a href={excursion.bookUrl} target="_blank" rel="noopener noreferrer" data-ver-disponibilidad style={{ height: 52, borderRadius: 16, ...BOTON_ORO, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, font: "700 15.5px 'Geist'", textDecoration: 'none' }}>
                Ver disponibilidad
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
              </a>
            )}
            <button type="button" data-anadir-confirmacion onClick={() => setAnadiendo(true)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, font: "italic 400 16px 'Instrument Serif',serif", color: 'rgba(28,34,48,.7)' }}>
              <Icono nombre="reservas" size={14} />
              ¿Ya la has reservado? <u style={{ textUnderlineOffset: 3, color: '#6E5018' }}>Añade tu confirmación</u>
            </button>
          </div>
        )}
        {reserva && !sinQuitar && (
          <button type="button" onClick={() => setQuitando(true)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', minHeight: 36, font: "400 12px 'Geist'", color: 'rgba(28,34,48,.5)', textDecoration: 'underline' }}>
            Quitar del viaje
          </button>
        )}
      </div>
      {anadiendo && route && objetivo && <AddReservationSheet route={route} target={objetivo} onClose={() => setAnadiendo(false)} />}
      {quitando && reserva && (
        <RemoveReservationDialog
          name={excursion.title}
          onCancel={() => setQuitando(false)}
          onConfirm={() => {
            removeReservationWithUndo(reserva.id)
            setQuitando(false)
          }}
        />
      )}
    </div>
  )
}

/** E4: la hoja «Más excursiones» con [Elegir esta]. */
export function HojaMasExcursiones({ opciones, dia, onElegir, onCerrar }: { opciones: Excursion[]; dia: string | null; onElegir: (id: string) => void; onCerrar: () => void }): ReactNode {
  return createPortal(
    <div className="fixed inset-0 z-[95]" role="dialog" aria-modal="true" aria-label="Más excursiones" data-hoja-mas-excursiones>
      <div onClick={onCerrar} style={{ position: 'absolute', inset: 0, background: FONDO_DE_HOJA }} />
      <div className="hoja-marmol" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '86dvh', overflowY: 'auto', borderRadius: '32px 32px 0 0', background: '#FFFDF8', padding: '10px 16px calc(env(safe-area-inset-bottom,0px) + 22px)', display: 'flex', flexDirection: 'column', gap: 12, boxShadow: '0 -20px 40px -20px rgba(28,34,48,.5)' }}>
        <span style={{ alignSelf: 'center', width: 42, height: 5, borderRadius: 5, background: 'rgba(28,34,48,.18)' }} />
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {dia && <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', color: 'rgba(28,34,48,.5)', textTransform: 'uppercase' }}>{dia}</span>}
            <span data-titulo-de-hoja="1" style={{ ...tituloDeHoja(27) }}>Más excursiones</span>
          </span>
          <CruzDeHoja enLinea onCerrar={onCerrar} />
        </div>
        {opciones.map((m) => {
          const foto = fotoDeLista(m)
          const n = nota(m)
          const o = opiniones(m)
          const p = precio(m)
          const meta = [etiquetasDeExcursion(m).map((x) => x.texto).slice(0, 2).join(' · ')].filter(Boolean)[0]
          return (
            <div key={m.id} data-mas-excursion={m.id} style={{ display: 'flex', gap: 12, padding: 10, borderRadius: 22, background: '#FFFFFF', border: '1px solid rgba(28,34,48,.1)', boxShadow: '0 10px 22px -18px rgba(28,34,48,.4)' }}>
              <span style={{ flex: 'none', width: 96, borderRadius: 16, background: foto ? `url("${foto}") center/cover, ${DEGRADADO}` : DEGRADADO }} />
              <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ font: "400 21px/1.05 'Instrument Serif',serif" }}>{m.title}</span>
                {n && (
                  <span style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '2px 8px', font: "500 12px 'Geist'", color: 'rgba(28,34,48,.62)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#1C2230', fontWeight: 700 }}>
                      <Estrella t={12} />
                      {n}
                    </span>
                    {o && <span>{o}</span>}
                  </span>
                )}
                {meta && <span style={{ font: "500 12px 'Geist'", color: 'rgba(28,34,48,.62)' }}>{meta}</span>}
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 2 }}>
                  <span style={{ font: "400 20px 'Instrument Serif',serif" }}>{p ? p : ''}</span>
                  <button type="button" data-elegir-esta onClick={() => onElegir(m.id)} style={{ minHeight: 44, padding: '0 14px', borderRadius: 12, border: 'none', cursor: 'pointer', ...BOTON_ORO, font: "700 13px 'Geist'" }}>
                    Elegir esta
                  </button>
                </span>
              </span>
            </div>
          )
        })}
      </div>
    </div>,
    document.body,
  )
}

/** El día de excursión entero (E1, E2, E3 y E4): la propuesta, «Ver más excursiones» (con [Elegir esta]) y la salida «¿Qué hacemos con este día?». */
export function ExcursionDayBloque({
  destination,
  options: opcionesDelViaje,
  selectedId,
  socialProof,
  dayNumber,
  onSelect,
  onDecline,
  hayRuta = true,
  onQuitar,
}: {
  destination: string
  options: Excursion[]
  selectedId: string | null
  socialProof?: string | null
  /** (V106b) «Quitar esta excursión» bajo la tarjeta (pasa el día a «Día libre»). */
  onQuitar?: () => void
  dayNumber: number | null
  onSelect: (id: string | null) => void
  onDecline: (fill: 'route' | 'empty') => void
  /** (V41 §5.4) ¿Hay una ruta NUESTRA para este día? Con ella salen los dos botones («Organízame este día» y «Crear mi propio día»); sin ella, solo «Crear mi propio día». */
  hayRuta?: boolean
}): ReactNode {
  // (V27) Un viaje guardado con las excursiones sin su ficha (foto vacía, sin «desde» ni nota) se completa con nuestros datos: nunca el degradado vacío.
  const options = useExcursionesCompletas(opcionesDelViaje)
  const [masAbierto, setMasAbierto] = useState(false)
  const destacada = options.find((o) => o.id === selectedId) ?? options[0] ?? null
  const reserva = useExcursionReservation(destacada?.id)
  if (!destacada) return null
  const reservada = Boolean(reserva)
  const otras = reservada ? [] : options.filter((o) => o.id !== destacada.id)
  const dia = diaDelBloque(dayNumber)

  return (
    <div data-excursion-bloque style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {socialProof && (
        <p style={{ margin: 0, borderRadius: 14, background: 'rgb(var(--accent-soft))', padding: '10px 12px', font: "500 13px/1.4 'Geist'", color: 'rgb(var(--accent-hover))' }}>{socialProof}</p>
      )}
      <TarjetaDeExcursion excursion={destacada} dayNumber={dayNumber} reservada={reservada} sinQuitar={Boolean(onQuitar)} />
      {onQuitar && <QuitarEstaExcursion excursion={destacada} onQuitar={onQuitar} />}
      {otras.length > 0 && (
        <button type="button" data-ver-mas-excursiones onClick={() => setMasAbierto(true)} style={{ display: 'flex', alignItems: 'center', gap: 12, height: 54, padding: '0 14px 0 16px', borderRadius: 18, background: '#FFFDF8', border: '1px solid rgba(28,34,48,.12)', cursor: 'pointer', textAlign: 'left' }}>
          <span style={{ display: 'flex' }} aria-hidden="true">
            {otras.slice(0, 2).map((o, k) => {
              const foto = fotoDeLista(o)
              return <span key={o.id} style={{ width: 26, height: 26, marginLeft: k ? -8 : 0, borderRadius: '50%', border: '2px solid #FFFDF8', background: foto ? `url("${foto}") center/cover, ${DEGRADADO}` : k ? 'linear-gradient(135deg,#7AD0C0,#1A7A8A)' : 'linear-gradient(135deg,#E8B070,#B8602A)' }} />
            })}
          </span>
          <span style={{ flex: 1, font: "600 14px 'Geist'" }}>
            Ver más excursiones <span style={{ color: 'rgba(28,34,48,.5)', fontWeight: 500 }}>· {otras.length}</span>
          </span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(28,34,48,.5)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      )}
      {!reservada && (
        <div data-sin-excursion style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
          {/* (V41 §5.4, Eric) «O SIN EXCURSIÓN»: los dos botones de siempre de Roma (ExcursionDayPage), para todos los destinos. «Organízame este día» solo sale si hay una ruta nuestra para ese día. */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ height: 1, flex: 1, background: 'rgba(28,34,48,.14)' }} />
            <span style={{ font: "500 10px 'Geist Mono',monospace", letterSpacing: '.16em', textTransform: 'uppercase', color: 'rgba(28,34,48,.6)' }}>O sin excursión</span>
            <span style={{ height: 1, flex: 1, background: 'rgba(28,34,48,.14)' }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: hayRuta ? '1fr 1fr' : '1fr', gap: 10 }}>
            {hayRuta && (
              <button type="button" data-organizame-dia onClick={() => onDecline('route')} style={{ minHeight: 132, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, borderRadius: 20, border: '1px solid rgba(28,34,48,.1)', background: '#FFFDF8', padding: 14, textAlign: 'left', color: '#1C2230', cursor: 'pointer' }}>
                <span style={{ width: 34, height: 34, borderRadius: 10, background: '#F1EADC', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icono nombre="casa" size={16} />
                </span>
                <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ font: "400 18px/1.12 'Instrument Serif',serif" }}>Organízame este día</span>
                  <span style={{ font: "400 11.5px/1.35 'Geist'", color: 'rgba(28,34,48,.65)' }}>Te preparamos un día por {destination}</span>
                </span>
              </button>
            )}
            <button type="button" data-crear-mi-dia onClick={() => onDecline('empty')} style={{ minHeight: hayRuta ? 132 : 96, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, borderRadius: 20, border: 'none', background: '#1C2230', padding: 14, textAlign: 'left', color: '#FFFDF8', cursor: 'pointer' }}>
              <span style={{ width: 34, height: 34, borderRadius: 10, background: '#E9C77A', color: '#1C2230', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icono nombre="explorar" size={16} />
              </span>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ font: "400 18px/1.12 'Instrument Serif',serif" }}>Crear mi propio día</span>
                <span style={{ font: "400 11.5px/1.35 'Geist'", color: 'rgba(255,253,248,.75)' }}>Elige tus sitios en el mapa</span>
              </span>
            </button>
          </div>
        </div>
      )}
      {masAbierto && (
        <HojaMasExcursiones
          opciones={otras}
          dia={dia}
          onCerrar={() => setMasAbierto(false)}
          onElegir={(id) => {
            onSelect(id)
            setMasAbierto(false)
          }}
        />
      )}
    </div>
  )
}

/** (V18, Design E5) La línea de estado del día de excursión cerrado: «● Sin reservar» (rojo) o «● Reservada · salida 08:15» (verde). */
export function ExcursionEstadoDelDia({ reserva }: { reserva: { time?: string | null } | null }): ReactNode {
  const color = reserva ? 'oklch(0.45 0.1 150)' : '#B3262E'
  return (
    <span data-estado-excursion={reserva ? 'reservada' : 'sin-reservar'} style={{ display: 'flex', alignItems: 'center', gap: 6, font: "600 11.5px 'Geist'", color }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: color }} />
      {reserva ? `Reservada${reserva.time ? ` · salida ${reserva.time}` : ''}` : 'Sin reservar'}
    </span>
  )
}
