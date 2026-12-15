import { useMeGustaStore } from '../store/useMeGustaStore'
import { nombreDeCuenta } from './useMeGusta'

/**
 * (V104e §2) EL «ME HA GUSTADO» DE LA NOTIFICACIÓN. Con la app cerrada, la notificación de «¿Qué te ha parecido…?» lleva el botón «❤ Me ha gustado» (Android y ordenador; el iPhone no enseña botones en las notificaciones y,
 * al tocarla, abre la app con la tarjeta). El service worker (`public/sw.js`) no tiene la sesión de la persona (vive en el móvil de la página, no en el worker), así que NO habla con Supabase: apunta el «me gusta» en una
 * cajita del propio móvil (la «Cache» `trazo-megusta`, una entrada por sitio) y esta pieza la recoge la próxima vez que se abre la app (o se vuelve a verla) y lo da por la vía de siempre (`useMeGustaStore.alternar`).
 * Solo SUMA (nunca quita: si ya estaba marcado, no se toca). Consultas a Supabase: ninguna nueva (el «me gusta» de siempre, uno por sitio, solo cuando hay botones pulsados; y `cargar`, que ya existe, una vez por destino y sesión).
 */
export const CAJITA_DE_ME_GUSTA = 'trazo-megusta'

/** La dirección (inventada, solo es una clave de la cajita) de un «me gusta» apuntado: `/__megusta?d=destino&s=sitio`. */
export const claveDeMeGustaPendiente = (destino: string, sitio: string): string => `/__megusta?${new URLSearchParams({ d: destino, s: sitio }).toString()}`

export async function aplicarMeGustaPendientes(): Promise<number> {
  if (typeof caches === 'undefined') return 0
  let aplicados = 0
  try {
    const cajita = await caches.open(CAJITA_DE_ME_GUSTA)
    for (const peticion of await cajita.keys()) {
      const url = new URL(peticion.url)
      const destino = url.searchParams.get('d')
      const sitio = url.searchParams.get('s')
      await cajita.delete(peticion)
      if (!destino || !sitio) continue
      await useMeGustaStore.getState().cargar(destino)
      const clave = nombreDeCuenta(sitio)
      const cuenta = useMeGustaStore.getState().cuentas[destino.trim().toLowerCase()]
      if (cuenta && !cuenta.mios.includes(clave) && clave in cuenta.inicial) {
        await useMeGustaStore.getState().alternar(destino, clave)
        aplicados++
      }
    }
  } catch {
    /* sin cajita: nada que aplicar */
  }
  return aplicados
}
