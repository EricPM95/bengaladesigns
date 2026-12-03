import { useEffect, useRef } from 'react'
import { sonar } from './sonidos'

/**
 * (V93c §5) El sonido de algo que SALE en pantalla (una vez por cada `clave`; sin `clave` o sin `activo`, nada). En el estudio de sonidos no suena: allí lo hace sonar el visor.
 * `sonar` ya espera a que la pantalla se vea y respeta el silencio.
 */
export function useSonidoAlSalir(sonido: string, activo: boolean, clave: string | number = ''): void {
  const sonadoPara = useRef<string | number | null>(null)
  useEffect(() => {
    if (!activo || sonadoPara.current === clave) return
    if ((window as unknown as { __estudioVisor?: unknown }).__estudioVisor) return
    sonadoPara.current = clave
    void sonar(sonido)
  }, [sonido, activo, clave])
}
