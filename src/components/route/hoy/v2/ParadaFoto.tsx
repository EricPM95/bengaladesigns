import { useEffect, useState } from 'react'
import { urlMiniatura } from '../../../../lib/miniatura'
import { ImagenConFundido } from '../../../ui/ImagenConFundido'
import type { Stop } from '../../../../lib/types'
import { useFotoDeParada } from './useFotoDeParada'

/** Color suave según el nombre, para los sitios sin foto propia (como la pieza «Parada con foto» del diseño). */
function tono(nombre: string): string {
  let h = 0
  for (const c of nombre) h = (h * 31 + c.charCodeAt(0)) % 997
  return ['30', '60', '150', '200', '250', '320'][h % 6]
}

/** La pieza «Parada con foto» (Piezas/Parada Foto): la miniatura del sitio; a color con ✓ si está vista, más apagada si está por ver. */
export function ParadaFoto({ nombre, photoUrl, vista, size = 40, marca = vista, carga = 'lazy', alFallar }: { nombre: string; photoUrl?: string | null; vista: boolean; size?: number; marca?: boolean; /** (V86c §2) Avisa cuando la foto no ha cargado ni con su miniatura ni con la grande: quien la usa puede probar con otra. */ alFallar?: () => void; /** (V2) «Tu día» las pide ya (son miniaturas de 4 KB): con `lazy`, dentro de la pantalla que se desplaza, a veces no llegaban a pintarse. */ carga?: 'lazy' | 'eager' }) {
  const mini0 = urlMiniatura(photoUrl) ?? (photoUrl || null)
  // (V70, V67-15) La foto entra con el fundido de siempre (`ImagenConFundido`). Si la miniatura no existe (Lanzarote no las tenía) se prueba con la foto de verdad; solo si tampoco carga, se queda el hueco beige.
  const [mini, setMini] = useState(mini0)
  // (V86c §2) Si ni la miniatura ni la foto cargan, NUNCA un cuadro beige vacío: el degradado de color de los sitios sin foto (y se avisa a quien la usa).
  const [fallida, setFallida] = useState(false)
  useEffect(() => {
    setMini(mini0)
    setFallida(false)
  }, [mini0])
  const hu = tono(nombre)
  const fondo = `linear-gradient(150deg,oklch(0.86 0.06 ${hu}),oklch(0.6 0.08 ${hu}) 60%,oklch(0.38 0.06 ${hu}))`
  const ck = Math.round(size * 0.42)
  // (V86c §2) `block`: dentro de un contenedor que NO es flex (la tira de H6) un <span> en línea ignora su ancho y su alto y la foto quedaba a 0 px: el cuadro en blanco de los sitios de la tira.
  return (
    <span className="relative block flex-none" style={{ width: size, height: size }} aria-hidden="true">
      <span
        className="absolute inset-0 overflow-hidden"
        style={{ borderRadius: Math.round(size * 0.28), background: mini && !fallida ? '#E9DFCB' : fondo, filter: vista ? 'none' : 'grayscale(.75)', opacity: vista ? 1 : 0.5, boxShadow: 'inset 0 0 0 1px rgba(28,34,48,.08)' }}
      >
        {mini && !fallida && <ImagenConFundido src={mini} fondo="#E9DFCB" loading={carga} onError={() => { if (photoUrl && mini !== photoUrl) setMini(photoUrl); else { setFallida(true); alFallar?.() } }} />}
      </span>
      {marca && (
        <span className="absolute flex items-center justify-center rounded-full" style={{ right: -4, bottom: -4, width: ck, height: ck, background: 'oklch(0.55 0.11 150)', boxShadow: '0 0 0 2px #FFFDF8' }}>
          <svg width="60%" height="60%" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      )}
    </span>
  )
}

/** La misma pieza para una parada de la ruta: pide su foto al servidor si viene sin ella. */
export function ParadaFotoDeParada({ parada, ciudad, dateIso, vista, size = 40, marca, carga }: { parada: Stop; ciudad: string; dateIso: string | null; vista: boolean; size?: number; marca?: boolean; carga?: 'lazy' | 'eager' }) {
  // (V93c §6b) Si la foto guardada no carga, antes del degradado se prueba la que diga el servidor por su nombre.
  const [rota, setRota] = useState<string | null>(null)
  const fallo = rota === parada.id
  const url = useFotoDeParada(parada, ciudad, dateIso, fallo)
  return <ParadaFoto nombre={parada.name} photoUrl={url} vista={vista} size={size} marca={marca} carga={carga} alFallar={fallo ? undefined : () => setRota(parada.id)} />
}
