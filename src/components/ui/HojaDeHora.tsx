import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icono } from './Icono'
import { TiradorDeHoja } from './TiradorDeHoja'
import { PapeleraRoja } from '../route/reservas/BotonesDeReserva'
import { RuedaDeHora } from './RuedaDeHora'
import { TimeListWheel } from './TimeListWheel'
import { FONDO_DE_HOJA } from './fondoDeHoja'

/**
 * ELEGIR UNA HORA, SIEMPRE IGUAL EN TODA LA APP (Tanda 10S6, apartado 2; regla en `docs/REGLAS_DE_LA_APP.md`).
 *
 * `HojaDeHora` es la hoja que sube desde abajo, en su propia capa, con la rueda (como la del iPhone). Arriba a la derecha: una papelera para quitar la hora y un ✓ para guardarla.
 * El ✓ guarda SIEMPRE la hora que se ve en la rueda, se haya movido o no (10S9: con el vuelo justo a las 08:30, el ✓ sin mover la rueda guarda 08:30; V55: también con la casilla vacía y la hora gris de ejemplo, 08:30: al abrir la rueda esa hora
 * ya es la que se ve, y si Eric pulsa ✓ sin moverla, se guarda). La hora gris de ejemplo solo NO se guarda si nunca se abrió la rueda: abrir la hoja es abrir la rueda, así que no hay forma de confirmarla sin verla.
 * Tocar fuera, deslizar hacia abajo o Escape cierran SIN guardar (solo la papelera y el ✓ cambian la hora).
 *   - `valor`: «HH:MM» o null (vacía). `onElegir(h)` recibe la hora, o null si se quita; la hoja se cierra sola después (`onCerrar`).
 *   - `items`: si se pasa, la rueda es de una sola columna con esas horas (las de verdad de cada sitio ese día); si no, la de dos columnas (horas y minutos, de 5 en 5).
 *   - `inicial`: la hora con la que se abre la rueda si `valor` está vacío.
 *
 * `CampoDeHora` es la casilla que la abre: la hora puesta, o, vacía, `ejemplo` en gris (sin raya) y el reloj a la derecha. Lo usan todas las hojas (vuelo, entradas, Free Tour, excursiones…).
 */
export function HojaDeHora({
  titulo,
  valor,
  items,
  inicial = '08:30',
  etiqueta,
  quitable = true,
  onElegir,
  onCerrar,
}: {
  titulo: string
  valor: string | null
  items?: string[]
  inicial?: string
  etiqueta?: string
  quitable?: boolean
  onElegir: (hora: string | null) => void
  onCerrar: () => void
}) {
  const valida = valor && /^\d{1,2}:\d{2}$/.test(valor) ? (valor.length === 4 ? `0${valor}` : valor) : null
  const aMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
  const deMin = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
  // (V55) Lo que se ve en la rueda es lo que se guarda: si la hora de partida no es una de las de la rueda (08:32 en la de 5 en 5, una hora fuera de la lista), se parte de la que la rueda enseña (la más cercana).
  const loQueSeVe = (h: string): string => {
    const ok = /^\d{2}:\d{2}$/.test(h) ? h : '08:30'
    if (items && items.length > 0) return items.includes(ok) ? ok : items.reduce((mejor, x) => (Math.abs(aMin(x) - aMin(ok)) < Math.abs(aMin(mejor) - aMin(ok)) ? x : mejor), items[0])
    return deMin(Math.min(23 * 60 + 55, Math.round(aMin(ok) / 5) * 5))
  }
  const arranque = loQueSeVe(valida ?? inicial)
  const [elegida, setElegida] = useState(arranque)
  const tocada = useRef(false)
  const elegidaRef = useRef(elegida)
  elegidaRef.current = elegida
  const cierre = useRef(false)
  const elegir = (h: string) => {
    tocada.current = true
    setElegida(h)
  }
  const guardar = (conTick = false) => {
    if (cierre.current) return
    cierre.current = true
    // (V55) El ✓ guarda la hora que se ve en la rueda, la haya movido o no (también la de ejemplo con la casilla vacía: la rueda ya la enseña). Tocar fuera no guarda (`cerrarSinGuardar`).
    void conTick
    // Con una hora ya puesta y la rueda sin mover, se queda exactamente la que había (una hora rara, como 08:32, no se redondea sola).
    // (V103l) Si la de antes no está entre las horas de la rueda (la entrada a otro día, con otro cierre), se guarda la que se ve: fuera de rango no se puede guardar.
    onElegir(valida && !tocada.current && (!items?.length || items.includes(valida)) ? valida : elegidaRef.current)
    onCerrar()
  }
  const quitar = () => {
    if (cierre.current) return
    cierre.current = true
    onElegir(null)
    onCerrar()
  }
  // (V50) Sin la X: se cierra tocando fuera o deslizando hacia abajo (desde el asa y el título, no desde la rueda), SIN guardar. Solo la papelera y el ✓ cambian la hora.
  const cerrarSinGuardar = () => {
    if (cierre.current) return
    cierre.current = true
    onCerrar()
  }
  const inicioDeslizar = useRef<number | null>(null)
  const guardarRef = useRef(cerrarSinGuardar)
  guardarRef.current = cerrarSinGuardar
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        guardarRef.current()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])
  return createPortal(
    <div className="fixed inset-0 z-[140] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={titulo} data-hoja-de-hora>
      <div className="trazo-notice-backdrop absolute inset-0" style={{ background: FONDO_DE_HOJA }} onClick={cerrarSinGuardar} data-hoja-de-hora-fondo />
      <div className="hoja-marmol trazo-notice-panel relative flex w-full flex-col rounded-t-[32px] bg-bg-card pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_40px_-12px_rgba(28,34,48,.35)] md:w-[400px] md:rounded-[28px]">
        <div
          className="flex shrink-0 touch-none justify-center pt-2.5 pb-1"
          aria-hidden="true"
          data-hoja-de-hora-asa
          onTouchStart={(e) => {
            inicioDeslizar.current = e.touches[0].clientY
          }}
          onTouchEnd={(e) => {
            const y0 = inicioDeslizar.current
            inicioDeslizar.current = null
            if (y0 != null && e.changedTouches[0].clientY - y0 > 50) cerrarSinGuardar()
          }}
        >
          <TiradorDeHoja />
        </div>
        <div className="flex items-center justify-between gap-3 px-6 pt-3">
          <h2 data-titulo-de-hoja="1" className="titulo-de-hoja min-w-0 flex-1 text-[21px] leading-[1.15] text-text">{titulo}</h2>
          <div className="flex shrink-0 items-center gap-2">
            {quitable && (
              <PapeleraRoja enLinea sinHoja onClick={quitar} etiqueta="Quitar la hora" datos="hora" atributos={{ 'data-hoja-de-hora-quitar': '1' }} />
            )}
            <button type="button" onClick={() => guardar(true)} aria-label="Guardar la hora" data-hoja-de-hora-guardar className="zona-toque flex h-10 w-10 items-center justify-center rounded-full bg-text text-[#F3D88F]">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </button>
          </div>
        </div>
        <div className="px-6 pt-4" data-hoja-de-hora-rueda>
          {items && items.length > 0 ? <TimeListWheel items={items} value={elegida} onChange={elegir} label={etiqueta ?? titulo} /> : <RuedaDeHora value={elegida} onChange={elegir} label={etiqueta ?? titulo} />}
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** La casilla que abre la hoja de la hora. Con hora, la hora; vacía, el ejemplo en gris (sin raya) y el reloj a la derecha. */
export function CampoDeHora({
  valor,
  onChange,
  titulo,
  etiqueta,
  ejemplo = '08:30',
  items,
  quitable = true,
  className,
  datos,
}: {
  valor: string | null | undefined
  onChange: (hora: string | null) => void
  /** El título de la hoja y el nombre accesible de la casilla («Hora de entrada»). */
  titulo: string
  /** La etiqueta pequeña de encima de la casilla. Sin ella, no se pinta (la pone quien la usa). */
  etiqueta?: ReactNode
  ejemplo?: string
  items?: string[]
  quitable?: boolean
  className?: string
  datos?: string
}) {
  const [abierta, setAbierta] = useState(false)
  const hay = Boolean(valor && /^\d{1,2}:\d{2}$/.test(valor))
  const texto = hay ? (valor as string).padStart(5, '0') : ejemplo
  return (
    <>
      <button
        type="button"
        aria-label={titulo}
        aria-haspopup="dialog"
        onClick={() => setAbierta(true)}
        data-campo-de-hora={datos ?? ''}
        data-vacia={hay ? '0' : '1'}
        className={className ?? 'flex h-[60px] w-full items-center justify-between rounded-[16px] campo-marmol px-3.5 text-left'}
      >
        <span className="flex min-w-0 flex-col gap-px">
          {etiqueta && <span className="text-text/50" style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase' }}>{etiqueta}</span>}
          <span className={`text-[17px] font-medium ${hay ? 'text-text' : 'text-text/35'}`} data-campo-de-hora-texto>
            {texto}
          </span>
        </span>
        <Icono nombre="reloj" size={18} style={{ color: 'rgba(28,34,48,.45)' }} />
      </button>
      {abierta && <HojaDeHora titulo={titulo} valor={hay ? (valor as string) : null} items={items} inicial={ejemplo} quitable={quitable} onElegir={onChange} onCerrar={() => setAbierta(false)} />}
    </>
  )
}
