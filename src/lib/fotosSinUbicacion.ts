import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import type { FotoViaje } from './fotosViaje'

/**
 * (V113w, Design «La ubicación y las recompensas» 4) QUÉ FOTOS DEL ÁLBUM SE HICIERON SIN UBICACIÓN: las de la cámara de la app (`con_camara`) que no guardaron dónde se hicieron (`trip_photo_meta.lat` vacío).
 * Una foto hecha sin ubicación no se puede comprobar después: en el álbum lleva un iconito y, al abrirla, [Subir desde mi galería] por si se hizo también con la cámara del móvil.
 * Consulta a Supabase: SOLO de las fotos que aún no se han mirado (lo mirado se recuerda mientras la app está abierta), al abrir el álbum o cuando llega una foto nueva; 1 consulta por tandas de 100 ids,
 * unas 100 filas de 3 columnas (~6 KB) la primera vez y 1 fila (~0,1 KB) por foto nueva después. Nada en bucle.
 */
const conocidas = new Map<string, boolean>()
const TANDA = 100

export async function mirarFotosSinUbicacion(ids: string[]): Promise<void> {
  const faltan = ids.filter((id) => !conocidas.has(id))
  if (!supabase || faltan.length === 0) return
  for (let i = 0; i < faltan.length; i += TANDA) {
    const lote = faltan.slice(i, i + TANDA)
    try {
      const { data, error } = await supabase.from('trip_photo_meta').select('photo_id, lat, con_camara').in('photo_id', lote)
      if (error || !data) continue
      const vistas = new Set<string>()
      for (const m of data as { photo_id: string; lat: number | null; con_camara: boolean | null }[]) {
        vistas.add(m.photo_id)
        conocidas.set(m.photo_id, m.con_camara === true && typeof m.lat !== 'number')
      }
      // Sin fila de datos no se sabe nada: no se marca.
      for (const id of lote) if (!vistas.has(id)) conocidas.set(id, false)
    } catch {
      /* sin datos: ninguna se marca */
    }
  }
}

/** Los ids de las fotos de esta lista que se hicieron sin ubicación. */
export function useFotosSinUbicacion(fotos: FotoViaje[]): Set<string> {
  const [, repintar] = useState(0)
  const clave = fotos.map((f) => f.id).join(',')
  useEffect(() => {
    let vivo = true
    void mirarFotosSinUbicacion(fotos.map((f) => f.id)).then(() => vivo && repintar((n) => n + 1))
    return () => {
      vivo = false
    }
  }, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
  return new Set(fotos.filter((f) => conocidas.get(f.id)).map((f) => f.id))
}
