/**
 * Solo desarrollo (modo demo de los logros, ?logrosDemo=1): lo que contesta el servidor al panel de administrador y a [Empezar de cero], sin tocar nada de verdad.
 * Con `sessionStorage['trazo:demo-no-admin'] = '1'` contesta como una cuenta que NO es de administrador (el botón no sale).
 */
const noEsAdmin = (): boolean => {
  try {
    return window.sessionStorage.getItem('trazo:demo-no-admin') === '1'
  } catch {
    return false
  }
}

/** (V92b) El «Modo viajes de prueba» de mentira: se recuerda en la sesión (en la app de verdad lo guarda el servidor en `app_metadata` de la cuenta de administrador). */
const modoGuardado = (): boolean => {
  try {
    return window.sessionStorage.getItem('trazo:demo-modo-pruebas') === '1'
  } catch {
    return false
  }
}

export function responder(ruta: string, _url: URL, c: Record<string, unknown>, opciones: { metodo?: string; cuerpo?: unknown }): unknown {
  if (ruta === '/api/admin/empezar-de-cero/puede') return { ok: true, puede: !noEsAdmin() }
  if (ruta === '/api/admin/empezar-de-cero' && opciones.metodo !== 'GET') return !noEsAdmin() && c.confirmar === true ? { ok: true, borrados: {}, archivos: 0, avisos: [] } : null
  if (ruta === '/api/admin/avisos-viaje/prueba') return !noEsAdmin() ? { ok: true, enviados: 1 } : null
  if (ruta === '/api/admin/logros/datos') return { ok: true, destinos: {}, avisos: [], viajero: [], personas: [], interruptores: { logros: true, push: false, cobro: false } }
  if (ruta === '/api/pase/sin-pase') return { ok: true, es_admin: !noEsAdmin(), activo: false, modo_pruebas: !noEsAdmin() && modoGuardado() }
  if (ruta === '/api/admin/modo-pruebas' && opciones.metodo !== 'GET') {
    if (noEsAdmin() || typeof c.activo !== 'boolean') return null
    try {
      window.sessionStorage.setItem('trazo:demo-modo-pruebas', c.activo ? '1' : '0')
    } catch {
      /* sin almacenamiento */
    }
    return { ok: true, activo: c.activo }
  }
  return undefined
}
