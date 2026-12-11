import { Suspense, type ComponentType, type ReactNode } from 'react'
import { lazyReintentable } from '../../../lib/cargaSegura'
import { logrosActivos } from '../../../lib/logros'
import { CapaOculta } from './Capa'
import { EsperaCompleta } from '../../ui/EsperaCompleta'
import { useLogrosPantallas, type Pantalla } from './useLogrosPantallas'

/**
 * EL ANFITRIÓN DE LAS PANTALLAS DE LOS LOGROS (8C2). Pinta la de arriba de la pila (`useLogrosPantallas`); cada pantalla va en su propio archivo y se baja al abrirla, así que al abrir la app no pesan.
 * Con los logros apagados no monta nada.
 */
type Cargador<T extends Pantalla['t']> = () => Promise<{ default: ComponentType<{ pantalla: Extract<Pantalla, { t: T }> }> }>
const cargadores: { [T in Pantalla['t']]: Cargador<T> } = {
  todos: () => import('./TodosMisLogros'),
  ficha: () => import('./FichaDeLogro'),
  mi_coleccion: () => import('./MiColeccion'),
  destino: () => import('./PaginaDeDestino'),
  coleccion: () => import('./FichaDeColeccion'),
  viaje: () => import('./ViajeGuardado'),
  previos: () => import('./DondeHasEstado'),
  pasaporte: () => import('./PasaporteScreen'),
  mapa_plano: () => import('./MapaPlano'),
  sorteo: () => import('./sorteo/PaginaDelSorteo'),
  presumir: () => import('./TarjetaParaPresumir'),
  sitios_unicos: () => import('./SitiosUnicos'),
  vuelta_mundo: () => import('./VueltaAlMundo'),
}
const perezosas = Object.fromEntries(Object.entries(cargadores).map(([t, c]) => [t, lazyReintentable(c as () => Promise<{ default: ComponentType<{ pantalla: Pantalla }> }>)])) as unknown as Record<Pantalla['t'], ComponentType<{ pantalla: Pantalla }>>

export function PantallasHost(): ReactNode {
  if (!logrosActivos()) return null
  return <Encendido />
}

function Encendido(): ReactNode {
  const pila = useLogrosPantallas((s) => s.pila)
  return (
    <>
      {pila.map((p, i) => {
        const Pantalla = perezosas[p.t]
        // Solo la de arriba está a la vista; las de debajo se quedan montadas (guardan su sitio en la lista) pero ocultas.
        // (V102b §4) Cada pantalla espera SU archivo: antes un solo `Suspense` quitaba toda la pila y se veía el Perfil de debajo.
        return (
          <CapaOculta.Provider key={`${i}-${p.t}`} value={i !== pila.length - 1}>
            <Suspense fallback={i === pila.length - 1 ? <EsperaDePantalla pantalla={p} /> : null}>
              <Pantalla pantalla={p} />
            </Suspense>
          </CapaOculta.Provider>
        )
      })}
    </>
  )
}

/** Mientras se baja el archivo de la pantalla que se abre: tapa desde el primer fotograma (V102b §4) y, pasados ~0,5 s, la pantalla de carga (V97d); en marino en las zonas azules. */
const AZULES = new Set<Pantalla['t']>(['sitios_unicos', 'presumir'])
function EsperaDePantalla({ pantalla }: { pantalla: Pantalla }): ReactNode {
  const marino = AZULES.has(pantalla.t) || (pantalla.t === 'todos' && (pantalla.pestana ?? 'vitrina') === 'vitrina')
  return (
    <div data-espera-de-pantalla>
      <EsperaCompleta tono={marino ? 'marino' : 'crema'} onCerrar={() => useLogrosPantallas.getState().volver()} />
    </div>
  )
}

/**
 * (V97d) Baja en reposo los archivos de las pantallas que se abren desde el Perfil (Mis logros, ficha, pasaporte, vuelta al mundo, destino, viaje) para que al tocarlas salgan sin hueco.
 * Son archivos de la app (nada de Supabase), una sola vez por sesión.
 */
let precalentadas = false
export function precargarPantallasDeLogros(): void {
  if (precalentadas || !logrosActivos()) return
  precalentadas = true
  const pedir = () => {
    for (const t of ['todos', 'ficha', 'pasaporte', 'vuelta_mundo', 'destino', 'viaje', 'mi_coleccion', 'coleccion', 'sitios_unicos', 'presumir', 'previos', 'mapa_plano'] as const) void cargadores[t]().catch(() => undefined)
  }
  const ric = (window as unknown as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback
  if (ric) ric(pedir)
  else window.setTimeout(pedir, 1500)
}
