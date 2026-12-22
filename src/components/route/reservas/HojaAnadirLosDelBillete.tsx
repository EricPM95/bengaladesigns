import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { HojaAbajo } from './HojaAbajo'

/**
 * (V113u, atajo B; Design «¿Añadimos a Alicia y Leo?») Un billete de 3 personas subido en un viaje donde solo estás tú: «Este billete es de 3 personas · Y en tu viaje solo estás tú · ¿Añadimos a Alicia y Leo?»
 * [Añadirlos] (solo con su nombre, en «SIN JUTRIP»; se pueden invitar después) y [Solo el mío]. Nada se guarda hasta pulsar uno de los dos. La lista de nombres es la que traen los billetes.
 */
export interface PasajeroDelBillete {
  nombre: string
  /** «Tú» en el mío. */
  yo: boolean
  asiento: string | null
}

const unidos = (n: string[]): string => (n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`)

export function HojaAnadirLosDelBillete({ vuelo, pasajeros, alAnadir, alSoloMio, alCerrar }: { vuelo: string | null; pasajeros: PasajeroDelBillete[]; alAnadir: () => void; alSoloMio: () => void; alCerrar: () => void }) {
  const otros = pasajeros.filter((p) => !p.yo).map((p) => p.nombre.trim().split(/\s+/)[0])
  return (
    <HojaAbajo
      titleId="hoja-anadir-los-del-billete"
      onClose={alCerrar}
      capa={122}
      pie={
        <div className="flex flex-col gap-2.5">
          <button type="button" onClick={alAnadir} data-billete-anadirlos className="h-[54px] w-full" style={{ ...BOTON_ORO, border: 'none', borderRadius: 999, font: "700 16px 'Geist'" }}>
            Añadirlos
          </button>
          <button type="button" onClick={alSoloMio} data-billete-solo-el-mio className="h-[54px] w-full" style={{ ...BOTON_CLARO, borderRadius: 999, font: "700 16px 'Geist'" }}>
            Solo el mío
          </button>
        </div>
      }
    >
      <div data-hoja-anadir-los-del-billete>
        {vuelo && <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase', color: '#8E6820' }}>{vuelo}</span>}
        <h2 id="hoja-anadir-los-del-billete" data-titulo-de-hoja="1" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[26px] leading-[1.05] text-text">
          Este billete es de {pasajeros.length} personas
        </h2>
        <p className="mt-2 text-[14px] font-medium leading-[1.4] text-text/75">Y en tu viaje solo estás tú.</p>
        <div className="mt-3 flex flex-col gap-2">
          {pasajeros.map((p, i) => (
            <div key={i} data-pasajero-del-billete={i} className="flex items-center gap-3 rounded-[14px] px-3.5 py-2.5" style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.3)' }}>
              <span className="min-w-0 flex-1 truncate" style={{ font: "700 14.5px 'Geist'" }}>{p.yo ? `${p.nombre} · Tú` : p.nombre}</span>
              {p.asiento && <span style={{ font: "600 12px 'Geist Mono',monospace", color: 'rgba(28,34,48,.6)' }}>{p.asiento}</span>}
            </div>
          ))}
        </div>
        {otros.length > 0 && (
          <p className="mt-4 text-center" data-billete-preguntaanadir style={{ font: "600 16px 'Geist'" }}>
            ¿Añadimos a {unidos(otros)}?
          </p>
        )}
      </div>
    </HojaAbajo>
  )
}
