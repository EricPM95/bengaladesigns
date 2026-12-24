import { Avatar } from '../../ajustes/Avatar'
import { HojaAbajo } from './HojaAbajo'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { inicialDe, nombreDe, type Persona } from '../../../store/useViajeCompartido'
import { Check } from './BilletesEnGrupo'
import { esNino } from '../../../lib/quienVa'

/**
 * (V113v; Design «Reservas en grupo · alojamiento» B y «· coche» B) LO QUE LLEVA POR DENTRO UN ALOJAMIENTO O UN COCHE EN GRUPO:
 *   · `CarasDeLaReserva`: «EN ESTE ALOJAMIENTO» / «EN ESTE COCHE» con una cara por persona (también quien no usa Jutrip, con su inicial) y su nombre debajo («Tú» para quien mira).
 *     En el bloque de OTRA persona («HOTEL DE LUIS», «COCHE DE ERIC») va sin título: solo las caras.
 *   · `HojaEsOtroSitio` (1c): «Esta reserva es del Hotel Artemide, no del Hotel Nerva del grupo · ¿Te alojas en otro sitio?» [Sí] [No, cambiar] (en el coche: «¿Vas en otro coche?»).
 * Sin consultas a Supabase (todo sale del viaje).
 */
export function CarasDeLaReserva({ gente, titulo, datos }: { gente: Persona[]; titulo: string | null; datos: 'aloj' | 'coche' | 'entrada' }) {
  if (gente.length === 0) return null
  return (
    <div className="flex flex-col gap-2.5 py-2" data-caras-de-la-reserva={datos}>
      {titulo && (
        <span data-en-este-titulo style={{ font: "700 10.5px 'Geist Mono',monospace", letterSpacing: '.18em', color: '#8E6820' }}>
          {titulo}
        </span>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-3">
        {gente.map((p) => (
          <span key={p.id} data-cara-de={p.id} data-cara-sin-jutrip={p.sinJutrip ? '' : undefined} className="flex w-[58px] flex-col items-center gap-1">
            <Avatar foto={p.foto ?? null} inicial={inicialDe(p) || '·'} tam={50} encuadre={p.encuadre ?? null} fondo={p.sinJutrip ? '#F3E7CF' : '#1C2230'} color={p.sinJutrip ? '#6E5018' : '#FFFDF8'} />
            <span className="max-w-full truncate" style={{ font: "600 13px 'Geist'", color: '#1C2230' }}>
              {p.esYo ? 'TÚ' : nombreDe(p) || 'Alguien'}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

/** (1c) El documento es de otro hotel (u otro coche) que el del grupo: ¿es que esa persona va por su lado? */
export function HojaEsOtroSitio({ tipo, delDocumento, delGrupo, onSi, onNo, onClose }: { tipo: 'alojamiento' | 'coche'; delDocumento: string; delGrupo: string; onSi: () => void; onNo: () => void; onClose: () => void }) {
  return (
    <HojaAbajo
      titleId="hoja-otro-sitio"
      onClose={onClose}
      capa={122}
      pie={
        <div className="flex gap-2.5">
          <button type="button" onClick={onSi} data-otro-sitio-si className="h-[54px] flex-1" style={{ ...BOTON_ORO, border: 'none', borderRadius: 999, font: "700 15px 'Geist'" }}>
            Sí
          </button>
          <button type="button" onClick={onNo} data-otro-sitio-no className="h-[54px] flex-1" style={{ ...BOTON_CLARO, borderRadius: 999, font: "700 15px 'Geist'" }}>
            No, cambiar
          </button>
        </div>
      }
    >
      <h2 id="hoja-otro-sitio" data-titulo-de-hoja="1" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
        {tipo === 'alojamiento' ? '¿Te alojas en otro sitio?' : '¿Vas en otro coche?'}
      </h2>
      <p className="mt-2 text-[14px] font-medium leading-[1.4] text-text/75" data-otro-sitio-texto>
        Esta reserva es de {delDocumento}, no de {delGrupo} del grupo.
      </p>
    </HojaAbajo>
  )
}

/**
 * (V113x, F) Las caras pequeñas de quien va a una parada con entrada, en DÍAS: la foto del perfil de cada uno (o su inicial), SIN los nombres, una encima de otra.
 * Sin consultas: sale de la reserva y de las personas del viaje.
 */
export function CarasPequenas({ gente, tam = 20 }: { gente: Persona[]; tam?: number }) {
  if (gente.length === 0) return null
  return (
    <span className="flex items-center" data-caras-pequenas={gente.length} aria-label={gente.map((p) => (p.esYo ? 'TÚ' : nombreDe(p) || 'Alguien')).join(', ')}>
      {gente.map((p, i) => (
        <span key={p.id} data-cara-pequena={p.id} className="flex rounded-full" style={{ marginLeft: i === 0 ? 0 : -6, boxShadow: '0 0 0 1.5px #FFFDF8' }}>
          <Avatar foto={p.foto ?? null} inicial={inicialDe(p) || '·'} tam={tam} encuadre={p.encuadre ?? null} fondo={p.sinJutrip ? '#F3E7CF' : '#1C2230'} color={p.sinJutrip ? '#6E5018' : '#FFFDF8'} />
        </span>
      ))}
    </span>
  )
}

export interface FilaDeEntradaDeOtro {
  persona: Persona
  tiene: boolean
  /** Puedo subir o escribir la suya. */
  puedo: boolean
  /** (V120e) Soy yo: va primero, como «TÚ». */
  yo?: boolean
}

/**
 * (V113x, A) Los de cada uno de una entrada (o excursión) con un QR por persona: los demás (nunca tú), con ✓ si ya tienen la suya o «+ Añadir la de Leo» (V116b: sin texto gris). Toda la fila con ✓ abre su QR en grande.
 * V119b: sin título y sin «Cambiar mi entrada» (la papelera pregunta «¿solo la tuya o para todos?»). Mismo aspecto que los del billete (V113t).
 */
export function LosDeCadaUnoDeLaEntrada({ filas, palabra, datos, onAbrir, onAnadir }: { filas: FilaDeEntradaDeOtro[]; palabra: 'entrada' | 'reserva'; datos: string; onAbrir: (personaId: string) => void; onAnadir: () => void }) {
  if (filas.length === 0) return null
  return (
    <div data-los-de-cada-uno={datos} className="flex flex-col">
      {filas.map((f, i) => {
        const pila = f.yo ? 'TÚ' : nombreDe(f.persona).trim().split(/\s+/)[0] || 'esa persona'
        return (
          <div key={f.persona.id} data-de-cada-uno={f.persona.id} data-de-cada-uno-yo={f.yo ? '1' : undefined} data-de-cada-uno-tiene={f.tiene ? 'si' : 'no'} className="flex items-center gap-3 py-2.5" style={{ borderTop: i === 0 ? undefined : '1px dotted rgba(181,138,46,.35)' }}>
            <Avatar foto={f.persona.foto ?? null} inicial={inicialDe(f.persona) || '·'} tam={36} encuadre={f.persona.encuadre ?? null} fondo={f.yo ? 'var(--azul-noche)' : '#F3E7CF'} color={f.yo ? '#F3D88F' : '#6E5018'} />
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <span className="truncate" style={{ font: "700 15px 'Geist'", color: '#1C2230' }}>
                {pila}
              </span>
              {esNino(f.persona) && (
                <span data-etiqueta-nino className="flex-none rounded-full px-2 py-0.5" style={{ background: '#F1EEE6', color: '#6F6A60', font: "700 10.5px 'Geist'" }}>
                  Niño
                </span>
              )}
            </span>
            {f.tiene ? (
              <button type="button" onClick={() => onAbrir(f.persona.id)} className="flex flex-none items-center border-none bg-transparent p-0" data-de-cada-uno-abrir={f.persona.id} aria-label={`${palabra === 'entrada' ? 'Entrada' : 'Reserva'} de ${pila}`}>
                <Check />
              </button>
            ) : f.puedo ? (
              <button type="button" onClick={onAnadir} data-anadir-la-de={f.persona.id} className="flex-none" style={{ height: 34, padding: '0 12px', borderRadius: 999, background: '#FFFDF8', border: '1px solid rgba(181,138,46,.55)', font: "700 12.5px 'Geist'", color: '#8E6820' }}>
                {f.yo ? '+ Añadir' : `+ Añadir la de ${pila}`}
              </button>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
