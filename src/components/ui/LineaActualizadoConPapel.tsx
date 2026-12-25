import { useEffect } from 'react'
import { quitarActualizado, useActualizadoConPapel } from '../../lib/actualizadoConPapel'

/** La pantalla se puede volver a montar al momento (la tarjeta cambia de clave): solo se olvida si de verdad se ha salido. */
const porOlvidar = new Map<string, number>()

/** (V123e §5) La línea gris de la ficha. Se va al tocarla o al salir. */
export function LineaActualizadoConPapel({ clave, className = 'mx-4 mb-3' }: { clave: string; className?: string }) {
  const texto = useActualizadoConPapel((s) => s.lineas[clave] ?? null)
  useEffect(() => {
    if (!texto) return
    window.clearTimeout(porOlvidar.get(clave))
    return () => {
      porOlvidar.set(clave, window.setTimeout(() => quitarActualizado(clave), 400))
    }
  }, [clave, texto])
  if (!texto) return null
  return (
    <button type="button" onClick={() => quitarActualizado(clave)} data-actualizado-con-papel={clave} className={`${className} block text-left text-[12.5px] leading-[1.4] text-text/55`}>
      {texto}
    </button>
  )
}
