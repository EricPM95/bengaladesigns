import { useReservasFocusStore } from '../store/useReservasFocusStore'

/**
 * (V131a §8) Al guardar una reserva que estaba en «Por reservar», RESERVAS sube hasta su bloque y enseña la tarjeta ya puesta, resaltada un momento, para que se vea dónde ha ido.
 * Solo pantalla: sin consultas. La tarjeta tarda un instante en pintarse, por eso se busca unas veces.
 */
export function resaltarReserva(bloque: 'entradas' | 'excursiones', refId: string): void {
  useReservasFocusStore.getState().pedir(bloque)
  const id = CSS.escape(refId)
  let vueltas = 0
  const buscar = () => {
    const tarjeta = document.querySelector<HTMLElement>(`[data-fila-ref="${id}"], [data-excursion-fila="${id}"]`)
    if (!tarjeta) {
      if (++vueltas < 8) window.setTimeout(buscar, 150)
      return
    }
    tarjeta.classList.add('recien-guardada')
    window.setTimeout(() => tarjeta.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 550)
    window.setTimeout(() => tarjeta.classList.remove('recien-guardada'), 2600)
  }
  window.setTimeout(buscar, 350)
}
