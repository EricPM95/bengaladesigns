import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { HojaAbajo } from './HojaAbajo'

/** (V127b §4; Design «la reserva trae un bebé») El bloque bajo «¿Quién va?» y, al tocar [+ Añadirlo], la hojita «¿Cómo se llama?». Nunca se añade a nadie sin su nombre. */
export function BloqueBebe({ paso, nombre, onNombre, onAnadirlo, onAnadir, onCerrar, onNoViaja }: { paso: 'preguntar' | 'nombre'; nombre: string; onNombre: (v: string) => void; onAnadirlo: () => void; onAnadir: () => void; onCerrar: () => void; onNoViaja: () => void }) {
  return (
    <>
      <div data-bloque-bebe className="mt-3 flex flex-col gap-2.5 rounded-[18px] p-3" style={{ background: '#FBF3E2', border: '1px solid rgba(181,138,46,.35)' }}>
        <span className="flex flex-col gap-0.5">
          <span style={{ font: "700 15px 'Geist'", color: '#1C2230' }}>La reserva incluye un bebé</span>
          <span style={{ font: "500 13px 'Geist'", color: '#8E6820' }}>¿Viaja con vosotros?</span>
        </span>
        <div className="flex gap-2.5">
          <button type="button" onClick={onAnadirlo} data-bebe-anadir className="h-11 min-w-0 flex-1 rounded-[14px] border-none text-[14px] font-bold" style={{ background: 'var(--azul-noche-degradado)', color: '#fff' }}>
            + Añadirlo
          </button>
          <button type="button" onClick={onNoViaja} data-bebe-no className="h-11 min-w-0 flex-1 rounded-[14px] text-[14px] font-bold" style={BOTON_CLARO}>
            No viaja
          </button>
        </div>
      </div>
      {paso === 'nombre' && (
        <HojaAbajo titleId="hoja-nombre-bebe" onClose={onCerrar} capa={126}>
          <form data-hoja-nombre-bebe className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); onAnadir() }}>
            <h2 data-titulo-de-hoja="1" id="hoja-nombre-bebe" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
              ¿Cómo se llama?
            </h2>
            <label className="flex flex-col gap-1.5 rounded-[16px] campo-marmol px-3.5 py-2.5">
              <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.18em', color: 'rgba(28,34,48,.55)' }}>NOMBRE</span>
              <input autoFocus value={nombre} onChange={(e) => onNombre(e.target.value)} maxLength={40} autoComplete="off" data-bebe-nombre className="w-full bg-transparent text-[16px] text-text outline-none" />
            </label>
            <button type="submit" disabled={!nombre.trim()} data-bebe-guardar className="h-[54px] w-full rounded-[18px] border-none text-[16px] font-bold disabled:opacity-40" style={BOTON_ORO}>
              Añadir
            </button>
          </form>
        </HojaAbajo>
      )}
    </>
  )
}
