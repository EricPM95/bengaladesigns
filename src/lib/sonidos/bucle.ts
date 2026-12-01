import { cortarSonidoDe, sonar } from '../sonidos'
import { partituraDe } from './partituras'

/**
 * (V86i) UN SONIDO EN BUCLE: suena una vuelta de su partitura y, cuando acaba, otra, hasta que se llama a la función que devuelve (parar). Lo usa el emblema oculto al acercarte («Algo brilla cerca de aquí…» y «Más cerca…»):
 * suena mientras el bloque está en pantalla. Cada vuelta pasa por `sonar`, así que respeta el silencio de la app (`sonidoActivado`) y el audio del móvil; con la app en segundo plano no suena (no se programan vueltas).
 * Sin consultas a Supabase: solo un temporizador local. Parar corta con un fundido lo que esté sonando de esa partitura. Llamar a parar dos veces no hace nada.
 */
export function empezarBucle(momento: string): () => void {
  const dura = partituraDe(momento)?.dura ?? 3
  const vuelta = () => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return
    void sonar(momento)
  }
  vuelta()
  const reloj = window.setInterval(vuelta, Math.max(500, dura * 1000))
  let parado = false
  return () => {
    if (parado) return
    parado = true
    window.clearInterval(reloj)
    cortarSonidoDe(momento)
  }
}
