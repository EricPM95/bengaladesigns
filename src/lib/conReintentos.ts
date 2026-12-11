/**
 * (V102b §1) Una petición que puede fallar un momento (servidor lento al despertar, sesión recién creada, red del móvil) se reintenta sola antes de dar nada por perdido.
 * CADA CUÁNTO: solo cuando falla; como mucho 3 reintentos (a 1,5, 4 y 8 s) y se para. Sin bucle (V36). CUÁNTO BAJA: lo mismo que la petición que envuelve.
 * `null` es el fallo (así contesta `llamar`); una respuesta con `ok: false` y motivo NO se reintenta (V99b). `sigue` deja de insistir si la pantalla ya se ha cerrado.
 */
export const ESPERAS_DE_REINTENTO = [1500, 4000, 8000]

export async function conReintentos<T>(pedir: () => Promise<T | null>, sigue: () => boolean = () => true, esperas: number[] = ESPERAS_DE_REINTENTO): Promise<T | null> {
  let r = await pedir()
  for (const ms of esperas) {
    if (r !== null || !sigue()) break
    await new Promise((listo) => setTimeout(listo, ms))
    if (!sigue()) break
    r = await pedir()
  }
  return r
}
