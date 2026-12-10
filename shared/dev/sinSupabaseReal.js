/**
 * (V97g2) DESDE DESARROLLO NO SE HABLA CON EL SUPABASE DE VERDAD (`*.supabase.co`), salvo con el interruptor `PERMITIR_SUPABASE_REAL=1`
 * (en el servidor y en las pruebas) o `VITE_PERMITIR_SUPABASE_REAL=1` (en el cliente; `vite.config.ts` lo pone solo si está `PERMITIR_SUPABASE_REAL=1`).
 * Producción no cambia en nada: en el cliente solo actúa con `import.meta.env.DEV` (quien llama lo comprueba, y en el paquete de producción no entra); en el servidor, con `NODE_ENV !== 'production'` y sin `VERCEL`.
 * Pura y sin leer ningún .env: solo el nombre de las variables. La dirección de mentira de las pruebas (`sin-nube-de-pruebas.supabase.co`, no existe) sí pasa: el Chrome de prueba la intercepta.
 * Consultas a Supabase: ninguna (al contrario: las impide).
 */
export const HOST_DE_MENTIRA = 'sin-nube-de-pruebas.supabase.co'
export const AVISO_SUPABASE_REAL = 'Desarrollo: el Supabase de verdad está BLOQUEADO (para no tocar producción). Si hace falta de verdad, arranca con PERMITIR_SUPABASE_REAL=1 (cliente: VITE_PERMITIR_SUPABASE_REAL=1).'

/** ¿Esta dirección es del Supabase de verdad (`*.supabase.co`, menos la de mentira)? */
export function esSupabaseReal(url) {
  try {
    const host = new URL(String(url), 'http://localhost').hostname.toLowerCase()
    return (host === 'supabase.co' || host.endsWith('.supabase.co')) && host !== HOST_DE_MENTIRA
  } catch {
    return false
  }
}

/** ¿Está el interruptor puesto? (`'1'` o `true`). */
export const interruptorPuesto = (valor) => valor === '1' || valor === true

/** En el servidor: ¿es desarrollo? (misma regla que `sinEnvios.js`). */
export const enDesarrolloServidor = (env) => env.NODE_ENV !== 'production' && !env.VERCEL

/**
 * Envuelve un `fetch`: con `activo` (= desarrollo y sin interruptor) rechaza las peticiones al Supabase de verdad con un error claro (y un solo aviso en consola);
 * si no, devuelve el mismo `fetch` sin tocarlo.
 */
export function fetchSinSupabaseReal(base, { activo, aviso = (t) => console.warn(t) }) {
  if (!activo) return base
  let avisado = false
  return (entrada, init) => {
    const url = typeof entrada === 'string' ? entrada : (entrada?.href ?? entrada?.url ?? String(entrada))
    if (esSupabaseReal(url)) {
      if (!avisado) {
        avisado = true
        aviso(AVISO_SUPABASE_REAL)
      }
      return Promise.reject(new TypeError(`Supabase real bloqueado en desarrollo (PERMITIR_SUPABASE_REAL=1 para permitirlo): ${new URL(url, 'http://localhost').hostname}`))
    }
    return base(entrada, init)
  }
}
