/**
 * (V104f) PEDIR ALGO QUE CASI NO CAMBIA, Y SI FALLA, VOLVER A PROBAR SIN BUCLES. Regla V36: nunca un reloj que pregunta sin parar.
 *   · Como mucho 5 intentos por petición (el primero y 4 reintentos), con una espera que crece: 2 s, 6 s, 20 s y 60 s.
 *   · Nunca con la app en segundo plano: si no se ve, espera a que vuelva a verse (sin reloj).
 *   · Si el servidor dice que no hay nada (`reintentar: false`), no se insiste.
 *   · Al acabar los intentos se para: la próxima vez que la persona abra la pantalla se vuelve a empezar.
 */
export const ESPERAS_DE_REINTENTO_MS = [2000, 6000, 20000, 60000]

export type Intento<T> = { ok: true; valor: T; reintentar?: undefined } | { ok: false; reintentar: boolean; valor?: undefined }

const seVe = () => typeof document === 'undefined' || document.visibilityState !== 'hidden' // (18-dic) «!== 'hidden'»: sin dato (pintar en el servidor, pruebas) cuenta como a la vista; antes se quedaba esperando para siempre
const esperarAVerse = () =>
  seVe()
    ? Promise.resolve()
    : new Promise<void>((resolver) => {
        const volvio = () => {
          if (!seVe()) return
          document.removeEventListener('visibilitychange', volvio)
          resolver()
        }
        document.addEventListener('visibilitychange', volvio)
      })

export async function pedirConReintentos<T>(tarea: () => Promise<Intento<T>>, esperas: readonly number[] = ESPERAS_DE_REINTENTO_MS): Promise<T | null> {
  for (let intento = 0; intento <= esperas.length; intento += 1) {
    await esperarAVerse()
    const r: Intento<T> = await tarea().catch((): Intento<T> => ({ ok: false, reintentar: true }))
    if (r.ok) return r.valor
    if (!r.reintentar || intento === esperas.length) return null
    await new Promise<void>((resolver) => setTimeout(resolver, esperas[intento]))
  }
  return null
}
