/**
 * (V97g) DESDE DESARROLLO NO SE MANDA NADA A PRODUCCIÓN.
 * El servidor de 8787 (y las pruebas) usan las claves de verdad del .env.local, así que sin este freno un aviso de error de pantalla, una inscripción de /unete, un reporte,
 * un aviso de uso, un correo, un push o una tarea programada de una prueba acababan en las tablas (o en el móvil de alguien) de producción. En la V97c llegaron 5 errores de pantalla.
 *
 * Cómo se sabe que es desarrollo, sin leer ningún .env: `NODE_ENV !== 'production'` y sin `VERCEL` (la misma regla que el contador de Supabase, `medidorSupabase.js`).
 * En Vercel `VERCEL` está puesta, así que producción nunca queda frenada. No hay interruptor para saltarse el freno.
 *
 * Qué frena: las rutas que ESCRIBEN o ENVÍAN algo que no es el trabajo normal de una cuenta de prueba (RUTAS_DE_ENVIO) contestan 202 con `{ ok: true, desarrollo: true, guardado: false }` sin hacer nada
 * (y sin tocar Supabase); las tareas programadas (`/api/cron/*`) contestan 403. Además `correo.js` (Resend) y `avisos.js` (web-push) se niegan a enviar en desarrollo salvo con un `fetch` / módulo de mentira.
 * Consultas a Supabase: ninguna, ni cada cuánto ni cuánto baja (no llega a hacer ninguna).
 */

/** ¿Es desarrollo? Pura. */
export const enDesarrollo = (env = process.env) => env.NODE_ENV !== 'production' && !env.VERCEL

/** Las rutas POST que mandan algo a producción (tabla, correo o push) y que el desarrollo no debe tocar. */
export const RUTAS_DE_ENVIO = [
  '/api/correo-recibido', //      reservas_por_correo y correos de respuesta
  '/api/mis-correos', //           manda el correo de confirmación
  '/api/error-pantalla', //       errores_pantalla
  '/api/uso', //                  uso_anotar
  '/api/unete', //                inscripciones
  '/api/proponer-sitio', //       propuestas_de_sitio
  '/api/avisos-destino', //       avisos_destino
  '/api/avisos-viajeros', //      reportes del viajero (y su correo interno)
  '/api/avisos/subida', //        subida de fotos de un reporte (Storage)
  '/api/avisos/push/suscribir', // suscripciones push
  '/api/avisos/enviar', //        manda los avisos pendientes (push)
  '/api/avisos-viaje/me-gusta', // programa el aviso de «me gusta» (avisos_programados, 0097)
]

/** Pura: ¿esta petición es un envío a frenar? */
export function esEnvio(metodo, ruta) {
  const r = String(ruta ?? '').split('?')[0].replace(/\/+$/, '')
  if (/^\/api\/cron\//.test(r)) return 'cron'
  if (String(metodo).toUpperCase() !== 'POST') return null
  return RUTAS_DE_ENVIO.includes(r) ? 'envio' : null
}

/** Monta el freno en el servidor. En producción no hace nada. `consola` se cambia en las pruebas. */
export function frenarEnviosEnDesarrollo(app, { env = process.env, consola = console } = {}) {
  if (!enDesarrollo(env)) return false
  app.use((req, res, next) => {
    const tipo = esEnvio(req.method, req.path)
    if (!tipo) return next()
    consola.log(`[sin-envios] desarrollo: ${req.method} ${req.path} NO se manda a producción`)
    return tipo === 'cron' ? res.status(403).json({ ok: false, desarrollo: true }) : res.status(202).json({ ok: true, guardado: false, desarrollo: true })
  })
  return true
}
