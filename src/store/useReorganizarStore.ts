import { create } from 'zustand'
import type { NoCabe, PropuestaDeVuelos } from '../lib/adaptarVuelos'
import type { CambioDeUnDia } from '../lib/reorganizarDia'
import { useAddFlowStore } from './useAddFlowStore'

/**
 * EL BOTÓN «REORGANIZAR» DEL PASE (Tanda 10S7, apartado 2; `Piezas/Reorganizar` R1-R3). Estado de pantalla (no se guarda con el viaje):
 *  - `dias`: los días en los que reorganizar CAMBIARÍA algo (ya calculado). Con alguno, sale el botón flotante.
 *  - `alerta`: la alerta «¿Reorganizamos tu día?» abierta.
 *  - `iluminadas`: los ids de las paradas que se acaban de mover (se iluminan un momento).
 * (LZ3, Eric 4-nov) «Ahora no» cierra la alerta pero DEJA el botón redondo: sigue hasta que el viajero reorganice o hasta que el día deje de necesitarlo (p. ej. si quita la parada que lo hizo salir; lo recalcula `ReorganizarHost`),
 * igual que el aviso de los vuelos. Reorganizar (`terminar`) sí lo deja a cero.
 */
interface ReorganizarState {
  dias: string[]
  /** (V55) Lo que cambiaría en cada uno de esos días (ya calculado al vigilar), para enseñar una tarjeta por cada sitio que se mueve en la alerta. */
  cambios: CambioDeUnDia[]
  /** Suma (o cambia) lo calculado de unos días. */
  sumarCambios: (cambios: CambioDeUnDia[]) => void
  alerta: boolean
  trabajando: boolean
  iluminadas: string[]
  /** (10S7b) La alerta «¿Adaptamos tu primer y tu último día a tus vuelos?» abierta, con los días que cambiarían. null = no hay. */
  vuelos: PropuestaDeVuelos | null
  /** (10S7c) Los imprescindibles que no caben tras adaptar un día al vuelo: se avisan debajo de la franja con [Pasarlo a otro día]. Solo cuenta el que SIGUE en «Si te sobra tiempo» de su día (Deshacer o pasarlo lo quita solo). */
  noCaben: NoCabe[]
  ponerNoCaben: (lista: NoCabe[]) => void
  quitarNoCaben: (stopId: string) => void
  /** (10S8) [Ver] de «Y N sitios más pasan a “Si te sobra tiempo”.»: el día cuya sección «Si te sobra tiempo» hay que abrir (la propia sección lo recoge y lo borra). */
  verSobraTiempoDe: string | null
  verSobraTiempo: (dayId: string | null) => void
  proponerVuelos: (propuesta: PropuestaDeVuelos) => void
  cerrarVuelos: () => void
  /** (V109c) La hoja «¿Adaptamos tus días a tu zona?»: los días que cambiarían al elegir o cambiar la zona del alojamiento (con pase). null = no hay. */
  zona: CambioDeUnDia[] | null
  proponerZona: (cambios: CambioDeUnDia[]) => void
  cerrarZona: () => void
  /** Un cambio nuevo ha calculado estos días: se suman los que cambian y se quitan los que ya están bien. */
  poner: (cambian: string[], revisados: string[], cambios?: CambioDeUnDia[]) => void
  abrirAlerta: () => void
  cerrarAlerta: () => void
  /** «Ahora no»: cierra la alerta; el botón se queda (LZ3). */
  ahoraNo: () => void
  fijarTrabajando: (trabajando: boolean) => void
  iluminar: (ids: string[]) => void
  limpiarIluminadas: () => void
  reiniciar: () => void
  /** Reorganizado: el botón y la alerta se van, pero lo movido sigue iluminado un momento. */
  terminar: () => void
}

export const useReorganizarStore = create<ReorganizarState>((set) => ({
  dias: [],
  cambios: [],
  sumarCambios: (nuevos) => set((state) => ({ cambios: [...state.cambios.filter((c) => !nuevos.some((n) => n.dayId === c.dayId)), ...nuevos] })),
  alerta: false,
  trabajando: false,
  iluminadas: [],
  vuelos: null,
  noCaben: [],
  ponerNoCaben: (lista) => set({ noCaben: lista }),
  quitarNoCaben: (stopId) => set((state) => ({ noCaben: state.noCaben.filter((item) => item.stopId !== stopId) })),
  verSobraTiempoDe: null,
  verSobraTiempo: (dayId) => set({ verSobraTiempoDe: dayId }),
  proponerVuelos: (propuesta) => set({ vuelos: propuesta }),
  cerrarVuelos: () => set({ vuelos: null }),
  zona: null,
  proponerZona: (cambios) => set({ zona: cambios }),
  cerrarZona: () => set({ zona: null }),
  poner: (cambian, revisados, cambios = []) =>
    set((state) => {
      const resto = state.dias.filter((id) => !revisados.includes(id))
      const dias = [...new Set([...resto, ...cambian])]
      const todos = [...state.cambios.filter((c) => !revisados.includes(c.dayId) && dias.includes(c.dayId)), ...cambios.filter((c) => dias.includes(c.dayId))]
      return dias.length === state.dias.length && dias.every((id, i) => id === state.dias[i]) && cambios.length === 0 ? state : { dias, cambios: todos, alerta: dias.length === 0 ? false : state.alerta }
    }),
  abrirAlerta: () => set({ alerta: true }),
  cerrarAlerta: () => set({ alerta: false }),
  ahoraNo: () => set({ alerta: false }),
  fijarTrabajando: (trabajando) => set({ trabajando }),
  iluminar: (ids) => set({ iluminadas: ids }),
  limpiarIluminadas: () => set({ iluminadas: [] }),
  reiniciar: () => set({ dias: [], cambios: [], alerta: false, trabajando: false, iluminadas: [], vuelos: null, zona: null, noCaben: [] }),
  terminar: () => set({ dias: [], cambios: [], alerta: false, trabajando: false }),
}))

/**
 * (V61) Al pulsar [Deshacer] del aviso que hay ahora («Hemos reorganizado tu día», «Hemos adaptado tus días a tus vuelos»): la ruta vuelve EXACTAMENTE a como estaba (el aviso guarda la ruta entera, así que
 * devuelve todos los días que se tocaron, de una vez) y NO se abre ninguna hoja sola: se cierran la hoja de Reorganizar y la de los vuelos, y se borran los avisos de «no cabe» y lo iluminado.
 * El botón redondo puede volver si, con los días como estaban, reorganizar los cambiaría otra vez (el mismo cálculo de antes), pero nunca la hoja.
 */
export function alDeshacerOcultaLaHoja(): void {
  const toast = useAddFlowStore.getState().toast
  if (!toast) return
  const anterior = toast.alDeshacer
  useAddFlowStore.setState({
    toast: {
      ...toast,
      alDeshacer: () => {
        anterior?.()
        const st = useReorganizarStore.getState()
        st.cerrarAlerta()
        st.cerrarVuelos()
        st.ponerNoCaben([])
        st.limpiarIluminadas()
      },
    },
  })
}
