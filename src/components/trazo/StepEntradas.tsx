/**
 * (V113g, Design «Solo por fuera» D1-D3) La pregunta de antes de empezar: «¿Ya tienes alguna entrada?». Lista los sitios con entrada del destino (los de sus datos, con su foto pequeña); el viajero marca los que ya tiene.
 * Lo marcado sale en RESERVAS, en «Ya las tienes», sin contar como pendiente; mientras no tenga día y hora, no se coloca en la ruta (`route.entradasYaTengo`, dentro del viaje, sin migración).
 * «Ninguna todavía» (o seguir sin marcar nada) deja todo como antes. Va en los dos caminos («nuestra ruta» y «la hago yo»); sin datos de entradas del destino, la lista sale vacía y [Seguir] sigue igual.
 * Consulta: ninguna nueva (los datos del destino ya los trae `useDestinationExcursions`, una vez al abrir el destino).
 */
import { useDestinationExcursions } from '../../lib/destinationExcursions'
import { useFotoDeLaEntrada } from '../route/reservas/ReservaPlegable'
import { ACCENT, Cta, Em, INK, MONO, Title } from './trazoUi'
import { Icono } from '../ui/Icono'
import entradasGuardadas from '../../data/entradasParaPreguntar.json'

export interface EntradaParaPreguntar {
  /** El nombre de la entrada (el de RESERVAS: «Coliseo, Foro y Palatino»). */
  name: string
  /** El sitio de la foto. */
  lugar: string
}

/** Las entradas del destino que se preguntan: en el orden de sus datos, sin el Free Tour (se reserva aparte). Sale de `entradas_orden` y `entradas_reservas`; nada escrito a mano. */
export function entradasParaPreguntar(info: { entradas: { name: string; places: string[] }[]; entradasOrden: { arriba: string[]; mas: string[] }; entradasPorSitio: Record<string, unknown> }): EntradaParaPreguntar[] {
  const vistos = new Set<string>()
  const salida: EntradaParaPreguntar[] = []
  const cubiertos = new Set(info.entradas.flatMap((grupo) => grupo.places))
  const nombres = [...info.entradasOrden.arriba, ...info.entradasOrden.mas, ...Object.keys(info.entradasPorSitio).filter((sitio) => !cubiertos.has(sitio))]
  for (const nombre of nombres) {
    if (/^free tour\b/i.test(nombre) || vistos.has(nombre)) continue
    vistos.add(nombre)
    const grupo = info.entradas.find((candidato) => candidato.name === nombre)
    salida.push({ name: nombre, lugar: grupo?.places[0] ?? nombre })
  }
  return salida
}

function Fila({ entrada, marcada, ciudad, onToggle }: { entrada: EntradaParaPreguntar; marcada: boolean; ciudad: string; onToggle: () => void }) {
  const foto = useFotoDeLaEntrada(null, entrada.lugar, ciudad, false)
  return (
    <button
      type="button"
      data-entrada-pregunta={entrada.name}
      aria-pressed={marcada}
      onClick={onToggle}
      className="trazo-press"
      style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 8, borderRadius: 18, textAlign: 'left', cursor: 'pointer', color: INK, background: 'rgba(255,255,255,.82)', border: `1.5px solid ${marcada ? '#B58A2E' : 'rgba(28,34,48,.1)'}`, transition: 'border-color .25s' }}
    >
      <span style={{ width: 48, height: 48, flex: 'none', borderRadius: 14, overflow: 'hidden', background: 'linear-gradient(150deg,#D9C9A8,#9C8A66)' }}>{foto ? <img src={foto} alt="" loading="lazy" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : null}</span>
      <span style={{ flex: 1, minWidth: 0, font: "500 15.5px/1.2 'Geist'", overflowWrap: 'anywhere' }}>{entrada.name}</span>
      <span aria-hidden="true" style={{ width: 28, height: 28, flex: 'none', borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: marcada ? '#1C2230' : 'transparent', border: marcada ? 'none' : '1.5px solid rgba(28,34,48,.25)' }}>
        {marcada && <Icono nombre="hecho" size={15} grosor={3} style={{ color: '#F3D88F' }} />}
      </span>
    </button>
  )
}

/**
 * (V113y §10, Eric) La lista de cada destino es SIEMPRE la misma y va con la app (`src/data/entradasParaPreguntar.json`, sacada de los datos del destino con `scripts/destino/generarEntradasPreguntar.mjs`): sale al instante, nunca vacía mientras se pide ni con un texto de «no hay».
 * Un destino que no esté en el archivo usa lo que llegue de sus datos (la de antes). Una entrada que la ruta de ese viaje no lleve, simplemente no sale en RESERVAS.
 */
export function entradasDelDestino(destino: string, info: Parameters<typeof entradasParaPreguntar>[0]): EntradaParaPreguntar[] {
  const guardadas = (entradasGuardadas as Record<string, EntradaParaPreguntar[]>)[Object.keys(entradasGuardadas).find((k) => k.toLowerCase() === destino.trim().toLowerCase()) ?? '']
  return guardadas ?? entradasParaPreguntar(info)
}

export function StepEntradas({ destinationName, marcadas, onChange, onNext, contador }: { destinationName: string; marcadas: string[]; onChange: (lista: string[]) => void; onNext: () => void; contador: string }) {
  const info = useDestinationExcursions(destinationName)
  const lista = entradasDelDestino(destinationName, info)
  const alternar = (nombre: string) => onChange(marcadas.includes(nombre) ? marcadas.filter((x) => x !== nombre) : [...marcadas, nombre])
  return (
    <>
      <div data-entradas-contador style={{ font: `500 11px/1 ${MONO}`, letterSpacing: '.14em', color: ACCENT, textTransform: 'uppercase' }}>Antes de empezar · {contador}</div>
      <Title size={38}>
        ¿Ya tienes alguna <Em>entrada?</Em>
      </Title>
      <p style={{ margin: '10px 0 0', font: "400 14px/1.35 'Geist'", color: 'rgba(28,34,48,.68)' }}>Márcalas y no te pediremos reservarlas.</p>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, margin: '16px 0 12px', paddingBottom: 4 }} data-entradas-lista>
        {lista.map((entrada) => (
          <Fila key={entrada.name} entrada={entrada} marcada={marcadas.includes(entrada.name)} ciudad={destinationName} onToggle={() => alternar(entrada.name)} />
        ))}
        {lista.length > 0 && (
        <button type="button" data-ninguna-todavia onClick={() => onChange([])} className="trazo-press" style={{ border: 'none', background: 'transparent', padding: 10, font: "500 14px 'Geist'", color: ACCENT, textDecoration: 'underline', cursor: 'pointer' }}>
          Ninguna todavía
        </button>
        )}
      </div>
      <Cta onClick={onNext}>{marcadas.length > 0 ? `Seguir · ${marcadas.length} ${marcadas.length === 1 ? 'marcada' : 'marcadas'}` : 'Seguir'}</Cta>
    </>
  )
}
