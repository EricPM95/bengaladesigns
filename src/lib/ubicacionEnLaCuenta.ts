import { supabase } from './supabaseClient'
import { CLAVE_UBICACION_CONCEDIDA, escucharConcesion } from './ubicacionDelMovil'

/**
 * (V118b) «¿HA ACTIVADO YA LA UBICACIÓN ALGUNA VEZ EN JUTRIP?». El navegador no siempre lo sabe decir (el iPhone contesta «preguntar» aunque ya se haya permitido), así que al conceder el permiso
 * (la cámara, HOY o donde sea) se apunta en el móvil y en la cuenta (`user_metadata.ubicacion_activada`, sin tabla ni migración).
 * Supabase (V36): UNA escritura por cuenta en toda su vida (~1 KB), solo si aún no estaba apuntado; la lectura sale de la sesión guardada en el móvil (0 peticiones).
 */
async function apuntarEnLaCuenta(): Promise<void> {
  if (!supabase) return
  try {
    const { data } = await supabase.auth.getSession()
    const usuario = data.session?.user
    if (!usuario || usuario.user_metadata?.ubicacion_activada === true) return
    await supabase.auth.updateUser({ data: { ubicacion_activada: true } })
  } catch {
    /* sin red: queda apuntado en el móvil */
  }
}

export function iniciarUbicacionEnLaCuenta(): void {
  escucharConcesion(() => void apuntarEnLaCuenta())
}

/** La activó alguna vez, en este móvil o en la cuenta. */
export async function ubicacionYaActivada(): Promise<boolean> {
  try {
    if (window.localStorage.getItem(CLAVE_UBICACION_CONCEDIDA) === '1') return true
  } catch {
    /* sin almacenamiento */
  }
  if (!supabase) return false
  try {
    const { data } = await supabase.auth.getSession()
    return data.session?.user?.user_metadata?.ubicacion_activada === true
  } catch {
    return false
  }
}
