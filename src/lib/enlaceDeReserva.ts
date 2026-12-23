/**
 * (V117a) Pone en cada enlace a la web de reservas las fechas del viaje, desde dónde se reserva (`cmp`) y la web del mercado del viajero, justo al pulsarlo.
 * Cada pantalla solo se marca en el DOM: `data-cmp="ficha|dias|reservas|entradas|explorar|hoy"` (sin marca, la pestaña abierta) y, si el enlace es de un día concreto,
 * `data-fecha-reserva="AAAA-MM-DD"` (sin marca, las fechas del viaje). No pregunta nada a la red.
 */
import { enlaceDeReserva, mercadoDePais } from '../../shared/affiliate/civitatis.js'
import { useRouteStore } from '../store/useRouteStore'
import { fechaDelDia, hoyDelViaje } from './diasPasados'
import { paisDelAparato, paisGuardado } from './paisVive'

const POR_PESTANA: Record<string, string> = { today: 'hoy', route: 'explorar', days: 'dias', explore: 'explorar', bookings: 'reservas' }

const sinAcentos = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()

/** La fecha del día número `n` del viaje abierto, para `data-fecha-reserva` (undefined sin fechas o sin día). */
export function fechaDeReserva(dayNumber: number | null | undefined): string | undefined {
  const route = useRouteStore.getState().route
  return (route && dayNumber != null ? fechaDelDia(route, dayNumber) : null) ?? undefined
}

/** El último elemento pulsado: lo usan los botones que abren la tienda sin ser un enlace (`openTicketShop`). */
let ultimoToque: Element | null = null
export function apuntarToque(elemento: Element | null): void {
  ultimoToque = elemento
}

export function enlaceDelViaje(url: string, elemento: Element | null = ultimoToque): string {
  const { route, mode } = useRouteStore.getState()
  const origen = elemento?.closest('[data-cmp]')?.getAttribute('data-cmp') ?? (route ? (POR_PESTANA[mode] ?? 'explorar') : 'explorar')
  let dia = elemento?.closest('[data-fecha-reserva]')?.getAttribute('data-fecha-reserva') ?? null
  // En HOY, lo que se reserva es para hoy (durante el viaje).
  if (!dia && origen === 'hoy' && route) {
    const hoy = hoyDelViaje(route)
    const { start, end } = route.answers.dateRange ?? {}
    if (start && end && hoy >= start && hoy <= end) dia = hoy
  }
  // La página de OTRO destino (la del Perfil o la primera vez) no lleva las fechas del viaje abierto.
  const rotulo = elemento?.closest('[data-destino-nombre]')?.getAttribute('data-destino-nombre')
  const deEsteViaje = route && (!rotulo || sinAcentos(rotulo) === sinAcentos(route.destination))
  const rango = deEsteViaje ? route.answers.dateRange : null
  let desde = (deEsteViaje ? dia : null) ?? rango?.start ?? null
  let hasta = (deEsteViaje ? dia : null) ?? rango?.end ?? null
  // Un día o un viaje que ya pasó no se manda: la web no enseñaría nada.
  if (route && hasta && hasta < hoyDelViaje(route)) desde = hasta = null
  return enlaceDeReserva(url, { origen, desde, hasta, mercado: mercadoDePais(paisGuardado() ?? paisDelAparato()) })
}
