import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { referenciasDelViaje } from '../../../lib/buscarLugarPhoton'
import { puntoDeLaDireccion, type PuntoHallado } from '../../../lib/ponerEnElMapa'
import { Icono } from '../../ui/Icono'

/**
 * (V126b §4) La dirección se pone sola en el mapa. `asentada` es la dirección ya terminada de escribir (o leída del papel): se busca una vez (`puntoDeLaDireccion`, ~2-4 KB, sin bucles) y, si no hay ya un punto, se llama a `onPuesto`.
 */
export function useChinchetaSola({ asentada, hayPunto, activa = true, onPuesto }: { asentada: string; hayPunto: boolean; activa?: boolean; onPuesto: (punto: PuntoHallado, direccion: string) => void }) {
  const route = useRouteStore((s) => s.route)
  const referencias = useMemo(() => referenciasDelViaje(route), [route])
  const ciudad = route?.destination ?? ''
  const [buscando, setBuscando] = useState(false)
  const [noEncontrada, setNoEncontrada] = useState<string | null>(null)
  const alPoner = useRef(onPuesto)
  alPoner.current = onPuesto
  useEffect(() => {
    const texto = asentada.trim()
    if (!activa || !texto || hayPunto) return undefined
    let vivo = true
    // 300 ms: si al salir de la casilla se estaba tocando una sugerencia, primero llega ese toque.
    const reloj = window.setTimeout(() => {
      setBuscando(true)
      void puntoDeLaDireccion(texto, ciudad, referencias).then((p) => {
        if (!vivo) return
        setBuscando(false)
        if (p) alPoner.current(p, texto)
        setNoEncontrada(p ? null : texto)
      })
    }, 300)
    return () => {
      vivo = false
      window.clearTimeout(reloj)
      setBuscando(false)
    }
  }, [asentada, hayPunto, activa, ciudad, referencias])
  return { buscando, noEncontrada }
}

/** La línea gris de debajo: «Puesto en el mapa · Mover» o «No lo encontramos · Buscar en el mapa» (V129e §2). */
export function LineaDelMapa({ estado, onMapa }: { estado: 'buscando' | 'puesto' | 'no' | null; onMapa: () => void }) {
  if (!estado) return null
  return (
    <p className="m-0 flex flex-wrap items-center gap-x-1.5 px-1 text-[13px] leading-snug text-text/60" data-linea-del-mapa={estado}>
      <span aria-hidden="true" className="inline-flex">
        <Icono nombre="ubicacion" size={14} />
      </span>
      {estado === 'buscando' ? 'Buscando en el mapa…' : estado === 'puesto' ? 'Puesto en el mapa ·' : 'No lo encontramos ·'}
      {estado !== 'buscando' && (
        <button type="button" onClick={onMapa} data-linea-del-mapa-abrir className="zona-toque border-none bg-transparent p-0 font-semibold underline underline-offset-2" style={{ color: '#6E5018' }}>
          {estado === 'puesto' ? 'Mover' : 'Buscar en el mapa'}
        </button>
      )}
    </p>
  )
}
