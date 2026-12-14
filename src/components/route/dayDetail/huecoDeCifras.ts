import { createContext } from 'react'

/**
 * (V103e) Dónde pinta el día abierto sus tres cifras: DENTRO de la tarjeta de la cabecera (`TarjetaDeDia`). `undefined` = no hay cabecera (el panel suelto) y salen en el propio panel; `null` = la cabecera aún no ha montado su hueco.
 */
export const HuecoDeCifras = createContext<HTMLElement | null | undefined>(undefined)
