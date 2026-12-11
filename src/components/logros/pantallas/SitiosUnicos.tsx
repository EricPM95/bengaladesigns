import { EsperaCompleta } from '../../ui/EsperaCompleta'
import { useEffect, type ReactNode } from 'react'
import { Capa } from './Capa'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { useGanados, useHojasDeLogros } from './todos/api'
import { SALA, sitiosUnicosConseguidos, TarjetaDePaisUnico } from './todos/Escaparates'
import { HojasDeLogros } from './todos/HojasDeLogros'
import './todos/todos.css'
import { useLogrosPantallas, type PantallaDe } from './useLogrosPantallas'

/**
 * (V96e, Design «Todos mis logros nuevo» N5) «SITIOS ÚNICOS» A PANTALLA COMPLETA: todos los sitios únicos CONSEGUIDOS, por país (tarjetas de tres en tres), sin «X de Y» (el total ya no se enseña). Se cierra solo con la cruz de arriba
 * a la derecha (V93c); tocar un sitio abre su ficha en grande (N6, `FichaAzul`, la misma pieza de siempre). Sale de lo ya ganado (`GET /api/logros/ganados`, que «Todos mis logros» ya pidió): sin consultas nuevas.
 * Copia el diseño de las demás pantallas de logros: `Capa` con el fondo azul noche de la sala de «Todos mis logros».
 */
const SERIF = "'Instrument Serif',serif"
const MONO = "'Geist Mono',monospace"

export default function SitiosUnicos(_: { pantalla: PantallaDe<'sitios_unicos'> }): ReactNode {
  const g = useGanados((s) => s.datos)
  const cargar = useGanados((s) => s.cargar)
  useEffect(() => {
    void cargar()
    return () => useHojasDeLogros.getState().limpiar()
  }, [cargar])
  const paises = g ? sitiosUnicosConseguidos(g) : []
  const n = paises.reduce((t, p) => t + p.sitios.length, 0)
  const estado = useGanados((s) => s.estado)
  if (!g) {
    return (
      <Capa etiqueta="SitiosUnicos" oscura fondo="#1C2230">
        <EsperaCompleta tono="marino" onCerrar={() => useLogrosPantallas.getState().volver()} onReintentar={estado === 'error' ? () => void cargar(true) : undefined} />
      </Capa>
    )
  }
  return (
    <Capa etiqueta="SitiosUnicos" oscura fondo={SALA}>
      <div className="vt" style={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', color: '#FFFDF8' }}>
        <div style={{ flex: 'none', display: 'flex', alignItems: 'flex-start', gap: 10, padding: '14px 12px 8px 20px' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 8 }}>
            <span data-sitios-eyebrow style={{ font: `600 10.5px ${MONO}`, letterSpacing: '.2em', color: '#F3D59A', textTransform: 'uppercase' }}>Sitios únicos · {n}</span>
            <span style={{ font: `400 34px/1.05 ${SERIF}` }}>Lugares que <em style={{ color: '#F3D59A' }}>ya has visitado</em></span>
          </div>
          <CruzDeHoja enLinea oscura onCerrar={() => useLogrosPantallas.getState().volver()} estilo={{ marginRight: 0, marginTop: 0 }} />
        </div>
        <main className="vt-oculto" data-sitios-unicos-pantalla style={{ flex: 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: '12px 16px calc(env(safe-area-inset-bottom,0px) + 32px)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 10, alignItems: 'start' }}>
            {paises.map((p) => (
              <TarjetaDePaisUnico key={p.pais} pais={p.pais} sitios={p.sitios} />
            ))}
          </div>
        </main>
        <HojasDeLogros g={g} />
      </div>
    </Capa>
  )
}
