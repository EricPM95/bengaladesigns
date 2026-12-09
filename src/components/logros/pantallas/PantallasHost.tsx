import { Suspense, type ComponentType, type ReactNode } from 'react'
import { lazyReintentable } from '../../../lib/cargaSegura'
import { logrosActivos } from '../../../lib/logros'
import { CapaOculta } from './Capa'
import { PantallaDeCarga, useEsperaLarga } from '../../ui/PantallaDeCarga'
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
    <Suspense fallback={<EsperaDePantalla />}>
      {pila.map((p, i) => {
        const Pantalla = perezosas[p.t]
        // Solo la de arriba está a la vista; las de debajo se quedan montadas (guardan su sitio en la lista) pero ocultas.
        return (
          <CapaOculta.Provider key={`${i}-${p.t}`} value={i !== pila.length - 1}>
            <Pantalla pantalla={p} />
          </CapaOculta.Provider>
        )
      })}
    </Suspense>
  )
}

/** (V97d) Mientras se baja el archivo de la pantalla que se abre: nada los primeros ~0,5 s (si baja antes, no se ve nada) y después la pantalla de carga, en marino en las zonas azules (vitrina, sitios únicos, presumir). */
const AZULES = new Set<Pantalla['t']>(['sitios_unicos', 'presumir'])
function EsperaDePantalla(): ReactNode {
  const arriba = useLogrosPantallas((s) => s.pila[s.pila.length - 1])
  const larga = useEsperaLarga(true)
  if (!larga || !arriba) return null
  const marino = AZULES.has(arriba.t) || (arriba.t === 'todos' && (arriba.pestana ?? 'vitrina') === 'vitrina')
  return (
    <div data-espera-de-pantalla className="fixed inset-0 z-[80]">
      <PantallaDeCarga tono={marino ? 'marino' : 'crema'} />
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
    for (const t of ['todos', 'ficha', 'pasaporte', 'vuelta_mundo', 'destino', 'viaje'] as const) void cargadores[t]().catch(() => undefined)
  }
  const ric = (window as unknown as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback
  if (ric) ric(pedir)
  else window.setTimeout(pedir, 1500)
}
