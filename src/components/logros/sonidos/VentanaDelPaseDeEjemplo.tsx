import type { ReactNode } from 'react'
import { VentanaDelPase } from '../../pase/VentanaDelPase'
import type { DatosDeLaVentana } from '../../../lib/ventanaDelPase'

/** (V103j) La ventana del pase para el estudio de sonidos, con un día de ejemplo (no sale de ningún viaje). */
const p = (numero: number, lat: number, lng: number, hora: string | null = null) => ({ numero, lat, lng, hora })
const EJEMPLO: DatosDeLaVentana = {
  ciudad: 'Roma',
  destino: 'Roma',
  enCoche: false,
  sin: [p(1, 41.9009, 12.4833), p(5, 41.8902, 12.4922, '17:00'), p(2, 41.8986, 12.4769), p(4, 41.8947, 12.4868), p(3, 41.8992, 12.4731)],
  con: [p(1, 41.9009, 12.4833), p(2, 41.8986, 12.4769), p(3, 41.8992, 12.4731), p(4, 41.8947, 12.4868), p(5, 41.8902, 12.4922, '17:00')],
  vueltas: [2],
  km: 4.6,
  duracionMin: 460,
  gananciaMin: 35,
  gananciaKm: 2.6,
}

export function VentanaDelPaseDeEjemplo({ alFinal }: { alFinal: () => void }): ReactNode {
  return <VentanaDelPase datos={EJEMPLO} onCerrar={alFinal} onVerPase={alFinal} />
}
