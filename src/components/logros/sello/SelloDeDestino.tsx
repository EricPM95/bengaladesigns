import { type ReactNode } from 'react'
import { buscarCiudad, crearSelloSVG } from './sello-pasaporte.js'
import { SelloPasaporte } from '../pantallas/mundo/SelloPasaporte'
import { aspectoDeSello, fechaDeSello } from '../pantallas/mundo/selloDatos'

/**
 * (V117c §2) EL SELLO DE UN DESTINO, el mismo en todas partes (la secuencia final, el pasaporte y la tarjeta del Perfil): UNO por destino, con su forma, su tinta y su dibujo fijos (`MAPAS` de
 * `sello-pasaporte.js`). Un destino que el módulo no tiene sigue con el sello de antes. Un destino nuevo se añade a `MAPAS`.
 */
export const claveDelSello = (destino: string | null | undefined): string | null => {
  const k = String(destino ?? '').split(',')[0].trim().toLowerCase()
  return k && buscarCiudad(k) ? k : null
}

export function SelloDeDestino({ destino, ciudad, fecha, tam, vacio = false }: { destino: string | null | undefined; ciudad: string; fecha: string | null; tam: number; vacio?: boolean }): ReactNode {
  const clave = claveDelSello(destino)
  if (!clave) {
    const a = aspectoDeSello(ciudad, fecha)
    return <SelloPasaporte forma={a.forma} sitio={ciudad} fecha={fechaDeSello(fecha)} tinta={a.tinta} vacio={vacio} tam={tam} />
  }
  // Sin fecha (hueco por conseguir), puntos en la franja: nunca una fecha inventada.
  const svg = crearSelloSVG({ ciudad: clave, ...(fecha ? { fechaInicio: fecha } : { fecha: '· · ·' }), ancho: tam })
  return <span role="img" aria-label={`Sello de ${ciudad}`} data-sello-de={clave} style={{ display: 'flex', width: tam, height: tam, alignItems: 'center', justifyContent: 'center' }} dangerouslySetInnerHTML={{ __html: svg }} />
}
