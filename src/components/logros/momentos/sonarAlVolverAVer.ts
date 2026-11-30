import { prepararSonido, sonar, vibrar } from '../../../lib/sonidos'
import { aplicarYa } from '../../../lib/sonidos/estudioDeEric'

/**
 * (V86c §1) Toda pantalla que se VUELVE a abrir ([Volver a ver] de las fichas, de la vitrina, de los emblemas y de las 7 maravillas) suena con su sonido, como la primera vez.
 * El Reproductor lo hace al enseñar lo ganado; las pantallas que se reabren por otro camino llaman a esto. Sin sonido (el viajero lo tiene apagado) `sonar` no hace nada.
 */
export function sonarAlVolverAVer(sonido: string, animacion: string | null): void {
  aplicarYa(animacion)
  prepararSonido(sonido, { animacion: animacion ?? undefined })
  void sonar(sonido, { animacion: animacion ?? undefined })
  vibrar(sonido)
}
