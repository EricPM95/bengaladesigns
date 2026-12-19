import { llamar } from './logros'
import { supabase } from './supabaseClient'
import { olvidarRespaldoDeSesion } from './cuentas'

/**
 * EMPEZAR DE CERO (Tanda 10J, solo para la cuenta de administrador; lo decide el servidor). El servidor borra lo de la cuenta; aquí se borra lo del móvil y se vuelve a la pantalla de inicio
 * como la primera vez que se abre la app (con la apertura).
 */

/** Los interruptores de la app (cuentas, logros, Civitatis, versión gratis/completa): no son datos de la persona, son cómo está encendida la app; sin ellos la app no volvería a arrancar igual. */
export const CLAVES_QUE_SE_QUEDAN = ['trazo:cuentas', 'trazo:logros', 'trazo:civitatis', 'trazo:version']

/**
 * (V108f) LOS SONIDOS NO SE VAN NUNCA (Eric, 19-dic): pase lo que pase en la app (empezar de cero, «Sin pase», reiniciar las pruebas, cerrar sesión, borrar el viaje) los sonidos siguen como se importaron.
 * Se quedan: lo que se elige en la página de sonidos (versiones, volumen general y por sonido, `jutrip.sonidos.*`; y `jutrip.estudio.*`, sus ajustes) y TODO el IndexedDB del estudio (`jutrip-estudio-sonidos`: lo guardado, con los archivos de Eric).
 * Lo que suena en la app sale siempre de `data/sonidos/estudio.json` y `public/sonidos/estudio/` (el servidor), que no dependen del móvil.
 */
export const PREFIJOS_QUE_SE_QUEDAN = ['jutrip.sonidos.', 'jutrip.estudio.']
export const BASES_QUE_SE_QUEDAN = ['jutrip-estudio-sonidos']

/** ¿Hay que quedarse con esta clave? (interruptores de la app y todo lo de los sonidos) */
export const seQuedaLaClave = (clave: string): boolean => CLAVES_QUE_SE_QUEDAN.includes(clave) || PREFIJOS_QUE_SE_QUEDAN.some((p) => clave.startsWith(p))

/** ¿Ve esta cuenta el botón? Lo dice el servidor (LOGROS_ADMIN_EMAILS); sin respuesta, no. */
export async function puedeEmpezarDeCero(): Promise<boolean> {
  const r = await llamar<{ ok: boolean; puede: boolean }>('/api/admin/empezar-de-cero/puede')
  return Boolean(r?.ok && r.puede === true)
}

/** Pura: las claves de un almacén que hay que borrar (todas menos los interruptores de la app). */
export function clavesParaBorrar(claves: string[]): string[] {
  return claves.filter((clave) => !seQuedaLaClave(clave))
}

/** Borra lo que guarda el móvil: localStorage, sessionStorage e IndexedDB de la app (menos los interruptores y los sonidos). */
export async function limpiarTodoElMovil(): Promise<void> {
  for (const almacen of [() => window.localStorage, () => window.sessionStorage]) {
    try {
      const a = almacen()
      const claves: string[] = []
      for (let i = 0; i < a.length; i++) {
        const clave = a.key(i)
        if (clave) claves.push(clave)
      }
      for (const clave of clavesParaBorrar(claves)) a.removeItem(clave)
    } catch {
      /* sin almacenamiento: nada que borrar */
    }
  }
  try {
    const bases = (await window.indexedDB.databases?.()) ?? []
    await Promise.all(
      bases.map(
        (b) =>
          new Promise<void>((resolver) => {
            if (!b.name || BASES_QUE_SE_QUEDAN.includes(b.name)) return resolver()
            const pedido = window.indexedDB.deleteDatabase(b.name)
            pedido.onsuccess = pedido.onerror = pedido.onblocked = () => resolver()
          }),
      ),
    )
  } catch {
    /* IndexedDB no disponible: nada que borrar */
  }
}

/**
 * Pide al servidor empezar de cero y, si va bien, limpia el móvil, cierra la sesión y vuelve a la raíz recargando la app (con la apertura, como la primera vez).
 * Devuelve un texto de error si no se pudo (y entonces no se toca nada del móvil), o null si va bien (la página se recarga).
 */
export async function empezarDeCero(): Promise<string | null> {
  const r = await llamar<{ ok: boolean; error?: string }>('/api/admin/empezar-de-cero', { cuerpo: { confirmar: true } })
  if (!r?.ok) return r?.error ?? 'No se ha podido empezar de cero. Vuelve a probar.'
  try {
    olvidarRespaldoDeSesion() // (V1) a propósito: sin respaldo, la app no recupera la sesión
    await supabase?.auth.signOut({ scope: 'local' })
  } catch {
    /* sin sesión que cerrar */
  }
  await limpiarTodoElMovil()
  // A la raíz, sin la marca `jutrip:sin-apertura` (ya borrada): la apertura sale como la primera vez.
  window.location.replace('/')
  return null
}
