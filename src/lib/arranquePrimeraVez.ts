/**
 * (V102a) QUÉ SE ENSEÑA AL ENTRAR, SABIDO ANTES DE PINTAR. Puro salvo la marca del móvil. Lo usa `PrimeraVezArranque`.
 *   · `tapar`: todavía no se sabe → se tapa todo (liso; la pantalla de carga solo si pasa de 0,5 s). Nunca el Perfil ni «Crear viaje» debajo.
 *   · `preguntas`: la bienvenida YA, sin esperar al servidor ni a los viajes.
 *   · `perfil`: ya contestó y no tiene viajes. · `nada`: la app de siempre (tiene viajes, no hay cuenta…).
 */
export type Arranque = 'tapar' | 'preguntas' | 'perfil' | 'nada'

/** Una cuenta creada (o con el correo confirmado) hace menos de esto es nueva: no puede haber contestado nada en otro sitio. Con el correo, la cuenta se hace sobre la sesión anónima (creada antes): por eso cuenta también la confirmación. */
const RECIEN_CREADA_MS = 3 * 60 * 1000
export const esCuentaRecienCreada = (creadaEn: string | null | undefined, confirmadaEn?: string | null, ahora = Date.now()): boolean =>
  [creadaEn, confirmadaEn].some((f) => {
    const t = f ? Date.parse(f) : NaN
    return Number.isFinite(t) && Math.abs(ahora - t) < RECIEN_CREADA_MS
  })

const clave = (uid: string) => `trazo:primera-vez:hecha:${uid}`
export const yaContestoAqui = (uid: string): boolean => {
  try {
    return window.localStorage.getItem(clave(uid)) === '1'
  } catch {
    return false
  }
}
export const apuntarContestado = (uid: string): void => {
  try {
    window.localStorage.setItem(clave(uid), '1')
  } catch {
    /* sin almacenamiento: se pregunta al servidor */
  }
}

/** Lo contestado a medias (solo en esta pestaña): si la app se recarga a mitad de las preguntas, siguen donde estaban. */
export const CLAVE_AVANCE = 'trazo:primera-vez:avance'
export const preguntasEmpezadas = (): boolean => {
  try {
    return window.sessionStorage.getItem(CLAVE_AVANCE) !== null
  } catch {
    return false
  }
}

/** (V115b §1) Quien crea su cuenta con una invitación: ya está dentro del viaje, pero le faltan las preguntas de siempre (y después, su nombre). Se apunta por cuenta. */
const CLAVE_TRAS_INVITACION = 'trazo:primera-vez:tras-invitacion'
export const apuntarPreguntasTrasInvitacion = (uid: string): void => {
  try {
    window.localStorage.setItem(CLAVE_TRAS_INVITACION, uid)
  } catch {
    /* sin almacenamiento: no salen */
  }
}
export const tocanPreguntasTrasInvitacion = (uid: string | null): boolean => {
  try {
    return Boolean(uid) && window.localStorage.getItem(CLAVE_TRAS_INVITACION) === uid
  } catch {
    return false
  }
}
export const olvidarPreguntasTrasInvitacion = (): void => {
  try {
    window.localStorage.removeItem(CLAVE_TRAS_INVITACION)
  } catch {
    /* nada */
  }
}

export function decidirArranque(d: {
  cuenta: 'cargando' | 'sin_sesion' | 'anonima' | 'cuenta'
  recienCreada: boolean
  hechoAqui: boolean
  invitacion: boolean
  cargaHecha: boolean
  conViajes: boolean
  /** Lo que dijo el servidor: undefined = aún no ha contestado; null = no ha podido. */
  hechoEnServidor: boolean | null | undefined
  /** Las preguntas ya estaban en pantalla y la app se ha recargado: no se quitan de debajo de los dedos. */
  empezadas?: boolean
  /** (V115b) Acaba de crear su cuenta con una invitación. */
  trasInvitacion?: boolean
}): Arranque {
  // Sin cuenta, la pantalla de entrar (z 90) está encima: se deja tapado debajo para que al entrar no asome nada ni un fotograma. Con una invitación en marcha no se tapa.
  if (d.cuenta === 'anonima' || d.cuenta === 'sin_sesion') return d.invitacion ? 'nada' : 'tapar'
  if (d.empezadas && d.cuenta === 'cuenta' && !d.hechoAqui) return 'preguntas'
  if (d.trasInvitacion && d.cuenta === 'cuenta' && !d.hechoAqui) return 'preguntas'
  if (d.conViajes) return 'nada'
  if (d.cuenta === 'cargando') return 'tapar'
  if (d.recienCreada && !d.hechoAqui && !d.invitacion) return 'preguntas'
  if (!d.cargaHecha) return 'tapar'
  if (d.hechoAqui) return 'perfil'
  if (d.hechoEnServidor === undefined) return 'tapar'
  if (d.hechoEnServidor === false) return 'preguntas'
  return 'perfil'
}
