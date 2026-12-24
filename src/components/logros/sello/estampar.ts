import { llamar } from '../../../lib/logros'
import { marcarSelloEstampado } from '../../../lib/selloEstampado'
import type { ResumenDeExp } from '../momentos/api'

/** (V117c §2) Lo que contesta el servidor del sello de un viaje: si toca estamparlo y la EXP de antes y de después. */
export interface EstadoDelSello {
  ok: boolean
  toca: boolean
  destino?: string
  ciudad?: string
  fecha?: string
  numero_pais?: number
  ganada?: number
  antes?: ResumenDeExp
  despues?: ResumenDeExp
}

/** Cuándo: una vez al salir la pantalla del sello (una vez por viaje). Cuánto baja: ~300 bytes; el servidor lee la cuenta (la carga de siempre). */
export const pedirElSello = (tripId: string): Promise<EstadoDelSello | null> => llamar<EstadoDelSello>(`/api/logros/sello?trip_id=${encodeURIComponent(tripId)}`)

/** Estampar: se guarda en la cuenta y da sus 75 EXP, una vez por destino. Cuándo: solo al tocar [Estampar mi sello]. Cuánto baja: ~400 bytes; 1 escritura en `travelers`. */
export async function estamparElSello(tripId: string, fecha: string | null): Promise<EstadoDelSello | null> {
  const r = await llamar<EstadoDelSello>('/api/logros/sello', { cuerpo: { trip_id: tripId } })
  marcarSelloEstampado(tripId, fecha, !r?.ok)
  return r
}
