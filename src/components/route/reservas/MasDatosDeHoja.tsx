import { useEffect, useRef, type ReactNode } from 'react'
import { Opcional } from '../../ui/MarcaDeCampo'

/**
 * (V114d) «MÁS DATOS · opcional» de TODA hoja de reserva (excursión, alojamiento, coche y «otra»; el vuelo y la entrada llevan la suya desde la V113q con este mismo aspecto).
 * Una sola pieza: el título pequeño de sección, la tarjeta plegable con su «+» y su flecha, y dentro las casillas (`CasillaDeDatos`) o la rueda de hora (`CampoDeHora`).
 * Siempre PLEGADO si no hay nada escrito y desplegado si ya hay algo (`abierto`). Sin candados: escribir es gratis.
 * Debajo va el PRECIO («¿Cuánto ha costado en total?»), siempre lo último.
 */

export const ROTULO_DE_CASILLA = { font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase' as const, color: 'rgba(28,34,48,.5)' }

/** El título pequeño de una sección de la hoja: letra de máquina dorada y una línea fina que se desvanece (la misma de «Tu vuelo»). */
export function TituloDeSeccionDeHoja({ children, datos }: { children: ReactNode; datos: string }) {
  return (
    <div className="mt-2 flex items-center gap-2.5" data-seccion={datos}>
      <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.2em', color: '#8E6820', textTransform: 'uppercase' }}>{children}</span>
      <span className="h-px flex-1" style={{ background: 'linear-gradient(90deg,rgba(181,138,46,.55),rgba(181,138,46,.1))' }} />
    </div>
  )
}

/** Una casilla blanca con su rótulo pequeño dentro (la misma de «Tu vuelo»). `grande`: ocupa dos líneas (notas). */
export function CasillaDeDatos({ rotulo, valor, onChange, ejemplo, max = 60, dato, mayusculas = false, numerica = false, grande = false, ancha = false, atributos }: { rotulo: string; valor: string; onChange: (v: string) => void; ejemplo: string; max?: number; dato: string; mayusculas?: boolean; numerica?: boolean; grande?: boolean; ancha?: boolean; /** Atributos de prueba que ya tenía la casilla antes de pasar a «Más datos» (p. ej. `data-extra-campo`). */ atributos?: Record<string, string> }) {
  const comun = { ...atributos, 'data-mas-datos-campo': dato, 'aria-label': rotulo, placeholder: ejemplo, maxLength: max, autoComplete: 'off' as const }
  return (
    <label className={`flex min-w-0 flex-col justify-center gap-0.5 rounded-[18px] campo-marmol px-3.5 ${grande ? 'py-2.5' : 'h-[60px]'} ${ancha ? 'w-full' : 'flex-1'}`}>
      <span className="whitespace-nowrap" style={ROTULO_DE_CASILLA}>{rotulo}</span>
      {grande ? (
        <textarea rows={2} value={valor} onChange={(e) => onChange(e.target.value)} {...comun} className="w-full min-w-0 resize-none bg-transparent text-[15.5px] font-medium leading-[1.3] text-text outline-none placeholder:text-[13.5px] placeholder:font-normal placeholder:text-text/35" />
      ) : (
        <input value={valor} onChange={(e) => onChange(mayusculas ? e.target.value.toUpperCase() : e.target.value)} inputMode={numerica ? 'numeric' : undefined} autoCapitalize={mayusculas ? 'characters' : 'sentences'} {...comun} className="w-full min-w-0 bg-transparent text-[15.5px] font-medium text-text outline-none placeholder:text-[13.5px] placeholder:font-normal placeholder:text-text/35" />
      )}
    </label>
  )
}

/** El bloque plegable. `resumen`: la línea gris de lo que hay dentro («Check-in, check-out, teléfono…»). */
export function MasDatosDeHoja({ abierto, onToggle, resumen, datos, children, conTitulo = true, bajarAqui = false }: { abierto: boolean; onToggle: () => void; resumen: string; datos: string; children: ReactNode; conTitulo?: boolean; /** Al abrirse desde [Escribir los datos], la hoja baja hasta aquí. */ bajarAqui?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!bajarAqui) return
    const t = window.setTimeout(() => ref.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350)
    return () => window.clearTimeout(t)
  }, [bajarAqui])
  return (
    <div ref={ref} className="mt-2" data-mas-datos={abierto ? 'abierto' : 'cerrado'} data-mas-datos-de={datos}>
      {conTitulo && <TituloDeSeccionDeHoja datos="mas-datos">Más datos</TituloDeSeccionDeHoja>}
      <div className="mt-3 rounded-[22px] p-3" style={{ background: 'linear-gradient(160deg,#FFFDF8,#FBF3E2)', border: '1.5px solid rgba(181,138,46,.45)' }}>
        <button type="button" onClick={onToggle} aria-expanded={abierto} data-mas-datos-boton className="zona-toque flex w-full items-center gap-3 border-none bg-transparent p-1 text-left">
          {!abierto && (
            <span aria-hidden="true" className="flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full" style={{ border: '1.5px solid rgba(181,138,46,.6)', color: '#8E6820' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            </span>
          )}
          <span className="flex min-w-0 flex-1 flex-col">
            <span style={{ font: "700 16px 'Geist'", color: '#1C2230' }}>Más datos<Opcional /></span>
            {!abierto && <span className="truncate" style={{ font: "400 12.5px 'Geist'", color: 'rgba(28,34,48,.55)' }}>{resumen}</span>}
          </span>
          <span aria-hidden="true" className="flex-none" style={{ color: 'rgba(28,34,48,.55)', transform: abierto ? 'rotate(180deg)' : undefined }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
          </span>
        </button>
        {abierto && (
          <div className="mt-3 flex flex-col gap-2.5" data-mas-datos-campos>
            {children}
          </div>
        )}
      </div>
    </div>
  )
}
