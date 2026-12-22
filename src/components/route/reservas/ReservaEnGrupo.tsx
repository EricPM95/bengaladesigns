import { Avatar } from '../../ajustes/Avatar'
import { HojaAbajo } from './HojaAbajo'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { inicialDe, nombreDe, type Persona } from '../../../store/useViajeCompartido'

/**
 * (V113v; Design «Reservas en grupo · alojamiento» B y «· coche» B) LO QUE LLEVA POR DENTRO UN ALOJAMIENTO O UN COCHE EN GRUPO:
 *   · `CarasDeLaReserva`: «EN ESTE ALOJAMIENTO» / «EN ESTE COCHE» con una cara por persona (también quien no usa Jutrip, con su inicial) y su nombre debajo («Tú» para quien mira).
 *     En el bloque de OTRA persona («HOTEL DE LUIS», «COCHE DE ERIC») va sin título: solo las caras.
 *   · `HojaEsOtroSitio` (1c): «Esta reserva es del Hotel Artemide, no del Hotel Nerva del grupo · ¿Te alojas en otro sitio?» [Sí] [No, cambiar] (en el coche: «¿Vas en otro coche?»).
 * Sin consultas a Supabase (todo sale del viaje).
 */
export function CarasDeLaReserva({ gente, titulo, datos }: { gente: Persona[]; titulo: string | null; datos: 'aloj' | 'coche' }) {
  if (gente.length === 0) return null
  return (
    <div className="flex flex-col gap-2.5" data-caras-de-la-reserva={datos}>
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
              {p.esYo ? 'Tú' : nombreDe(p) || 'Alguien'}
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
