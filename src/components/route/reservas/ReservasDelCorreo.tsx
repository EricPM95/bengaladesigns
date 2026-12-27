/**
 * (V128a) Las reservas que han llegado reenviando el correo y aún no están en el viaje. El servidor ya las ha leído: aquí solo se pasan a la puerta de su bloque, como si se hubieran subido.
 * Supabase: una vez al abrir RESERVAS (y al volver a la app), 4 columnas de como mucho 5 filas pendientes (~2 KB); 1 update al quitarla. Sin la migración 0114 no sale nada.
 */
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'
import { useSyncStore } from '../../../store/useSyncStore'
import { useSubirReservaStore } from '../../../store/useSubirReservaStore'
import type { BloqueDeSubida } from '../../../lib/subirReserva'
import { archivoYaLeido } from '../../../lib/billeteLeer'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { ESTILO_TARJETA } from '../../ui/marmol'

interface Recibida {
  id: string
  trip_id: string | null
  tipo: BloqueDeSubida
  lectura: unknown
  resumen: string
}

export function ReservasDelCorreo() {
  const viaje = useSyncStore((s) => s.activeTripId)
  const [lista, setLista] = useState<Recibida[]>([])
  const [abiertas, setAbiertas] = useState<string[]>([])
  const cargar = useCallback(async () => {
    if (!supabase || !viaje) return
    const { data, error } = await supabase.from('reservas_por_correo').select('id, trip_id, tipo, lectura, resumen').eq('estado', 'pendiente').order('creado_en').limit(5)
    if (!error) setLista((data ?? []) as Recibida[])
  }, [viaje])
  useEffect(() => {
    void cargar()
    const alVolver = () => {
      if (document.visibilityState === 'visible') void cargar()
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [cargar])

  const deEste = lista.filter((r) => !r.trip_id || r.trip_id === viaje)
  if (deEste.length === 0) return null

  const anadir = (r: Recibida) => {
    const { mandar, pedirPuerta } = useSubirReservaStore.getState()
    const bloque: BloqueDeSubida = r.tipo === 'tren' || r.tipo === 'bus' || r.tipo === 'ferry' ? 'vuelo' : r.tipo // (todos los trayectos viven en «Llegada y vuelta»)
    mandar(bloque, archivoYaLeido(r.lectura))
    pedirPuerta(bloque)
    setAbiertas((a) => [...a, r.id])
  }
  const quitar = (id: string) => {
    setLista((l) => l.filter((r) => r.id !== id))
    void supabase?.from('reservas_por_correo').update({ estado: 'puesta' }).eq('id', id).then(() => undefined)
  }

  return (
    <div className="flex flex-col gap-2" data-reservas-del-correo>
      {deEste.map((r) => (
        <div key={r.id} data-del-correo={r.tipo} className="flex flex-col gap-3 rounded-[24px] p-4" style={ESTILO_TARJETA}>
          <div>
            <span className="block text-[15px] font-bold text-text">{r.trip_id ? 'Tu reserva del correo' : 'Tienes una reserva por colocar'}</span>
            <span className="mt-0.5 block text-[14px] text-text/65">
              {abiertas.includes(r.id) ? 'Cuando la tengas guardada, quita este aviso.' : `${r.resumen.charAt(0).toUpperCase()}${r.resumen.slice(1)}${r.trip_id ? '' : ' · ¿Es de este viaje?'}`}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" data-del-correo-anadir onClick={() => anadir(r)} style={{ ...BOTON_CLARO, minHeight: 48, borderRadius: 16, font: "700 15px 'Geist'" }}>
              Añadir
            </button>
            <button type="button" data-del-correo-quitar onClick={() => quitar(r.id)} style={{ ...BOTON_CLARO, minHeight: 48, borderRadius: 16, font: "700 15px 'Geist'" }}>
              Quitar
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
