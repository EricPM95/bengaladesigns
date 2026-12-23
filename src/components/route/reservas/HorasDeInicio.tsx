import type { HoraDeInicio } from '../../../lib/horasDeInicio'
import { sePuedeElegir } from '../../../lib/horasDeInicio'
import { precioTiendaEnVista, useMonedaViajero } from '../../../lib/moneda'

/**
 * (V69, apartado 4; Design «Free Tour Hora» H1-H3) «HORA DE INICIO»: las horas en botones, 3 por fila. La recomendada, con el borde verde y «Te la recomendamos»; «Quedan 3» en ámbar; las agotadas y las de «No llegas», tachadas en gris y sin poder pulsarse;
 * la elegida, en azul oscuro con la hora dorada. Los colores y medidas son los del dibujo (botón de 64 px, esquinas de 16).
 */
export function HorasDeInicio({ horas, elegida, onElegir, sinPrecio = false, cargando = false }: { horas: HoraDeInicio[]; elegida: string | null; onElegir: (hora: string) => void; sinPrecio?: boolean; cargando?: boolean }) {
  useMonedaViajero() // (V108a) los precios de las horas se repintan al cambiar la moneda
  // (V114b, punto 7) Mientras llegan las horas de verdad: huecos con el alto de los botones y sin números; nunca horas que luego desaparecen.
  if (cargando) {
    return (
      <div data-horas-de-inicio data-horas-cargando className="grid grid-cols-3 gap-x-2 gap-y-3.5 pt-1.5" role="group" aria-label="Hora de inicio" aria-busy="true">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} aria-hidden="true" className="block min-h-16 rounded-2xl" style={{ background: 'rgba(28,34,48,.05)', border: '1px solid rgba(28,34,48,.06)' }} />
        ))}
      </div>
    )
  }
  return (
    <div data-horas-de-inicio className="grid grid-cols-3 gap-x-2 gap-y-3.5 pt-1.5" role="group" aria-label="Hora de inicio">
      {horas.map((h) => {
        const puede = sePuedeElegir(h)
        const sel = puede && elegida === h.hora
        const apagada = !puede
        const estilo = sel
          ? { background: '#1C2230', border: '1px solid #1C2230', color: '#F3D88F', sub: '#F3D88F' }
          : apagada
            ? { background: '#EFEAE0', border: '1px solid rgba(28,34,48,.08)', color: 'rgba(28,34,48,.35)', sub: 'rgba(28,34,48,.45)' }
            : { background: '#FFFDF8', border: '1px solid rgba(28,34,48,.14)', color: '#1C2230', sub: h.estado === 'pocas' ? '#C8641E' : 'rgba(28,34,48,.55)' }
        return (
          <button
            key={h.hora}
            type="button"
            disabled={apagada}
            aria-pressed={sel}
            onClick={() => onElegir(h.hora)}
            data-hora-boton={h.hora}
            data-hora-estado={h.estado}
            data-hora-elegida={sel ? '1' : '0'}
            className="zona-toque relative flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 py-1.5 active:scale-[.98]"
            style={{ background: estilo.background, border: estilo.border, cursor: apagada ? 'not-allowed' : 'pointer' }}
          >
            {/* (V114b, punto 7) La recomendada se pinta IGUAL que las demás; su etiqueta verde va montada en el borde de arriba, en el centro. Elegida = azul noche con ✓. */}
            {h.estado === 'recomendada' && puede && (
              <span data-hora-recomendada-etiqueta className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-2 py-px text-[9.5px] font-bold leading-[1.3]" style={{ background: '#EAF5EC', border: '1px solid #2B7F45', color: '#1F6236' }}>
                Te la recomendamos
              </span>
            )}
            {sel && (
              <svg aria-hidden="true" data-hora-marca width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#F3D88F" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', top: 6, right: 7 }}>
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            )}
            <span className="text-[17px] font-bold" style={{ color: estilo.color, textDecoration: apagada ? 'line-through' : 'none' }}>
              {h.hora}
            </span>
            {!sinPrecio && h.precio != null && puede && (
              <span data-hora-precio className="text-[11.5px] font-semibold leading-[1.2]" style={{ color: estilo.sub }}>
                {h.original != null && h.original > h.precio && (
                  <s data-hora-precio-original className="mr-1 font-medium opacity-60">
                    {precioTiendaEnVista(h.original, h.moneda ?? undefined)}
                  </s>
                )}
                {precioTiendaEnVista(h.precio, h.moneda ?? undefined)}
              </span>
            )}
            {h.texto && h.estado !== 'recomendada' && (
              <span className="text-center text-[10.5px] font-semibold leading-[1.2]" style={{ color: estilo.sub }}>
                {h.texto}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
