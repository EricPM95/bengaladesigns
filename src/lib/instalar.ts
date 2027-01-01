import { enAppNativa } from './direccionDeLaApp'
/**
 * QUE LA WEB SE PUEDA INSTALAR EN EL MÓVIL (Tanda 8A, apartado 7). Con su icono, su nombre y su pantalla de inicio, abierta a pantalla completa, sin la barra del
 * navegador. Todo detrás del interruptor de los logros: con él apagado no se añade nada a la página y la app es la de hoy.
 *
 *   - El nombre y los colores salen de `data/marca.json` (un solo sitio); el manifiesto lo da el servidor: GET /api/manifest.webmanifest.
 *   - Un service worker mínimo (`public/sw.js`): sin modo sin conexión y sin guardar ninguna respuesta del servidor, para no enseñar datos viejos.
 *   - El aviso «Añádela a tu pantalla de inicio»: sale una vez, se puede cerrar y no sale si ya está instalada. La lógica está aquí (pura, se prueba en Node);
 *     la pantalla de ahora es provisional (src/components/logros/AvisoInstalar.tsx) y el diseño llega con Design.
 */

export type Plataforma = 'ios' | 'android' | 'otra'

const CLAVE_AVISO = 'trazo:instalar'

/** Pura: iPhone / iPad, Android u otra cosa, según el navegador. */
export function plataformaDe(userAgent: string, maxTouchPoints = 0): Plataforma {
  if (/iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && maxTouchPoints > 1)) return 'ios'
  if (/Android/i.test(userAgent)) return 'android'
  return 'otra'
}

/** Pura: ¿se debe enseñar el aviso? Una sola vez, nunca si ya está instalada, y solo en un móvil. */
export function debeEnseñarAvisoDeInstalar(e: { instalada: boolean; yaMostrado: boolean; plataforma: Plataforma }): boolean {
  return !e.instalada && !e.yaMostrado && e.plataforma !== 'otra'
}

/** Pura: cómo se hace en cada móvil. En Android, con el aviso del propio navegador si lo da. */
export function pasosParaInstalar(plataforma: Plataforma, nombreApp: string, hayAvisoDelNavegador: boolean): string[] {
  if (plataforma === 'ios') return ['Toca el botón Compartir, abajo en Safari.', 'Elige «Añadir a pantalla de inicio».', `Toca Añadir: ${nombreApp} aparecerá con su icono.`]
  if (plataforma === 'android') {
    return hayAvisoDelNavegador ? [`Toca Instalar: ${nombreApp} aparecerá con su icono.`] : ['Abre el menú del navegador (los tres puntos).', 'Elige «Instalar aplicación» o «Añadir a pantalla de inicio».', `Toca Instalar: ${nombreApp} aparecerá con su icono.`]
  }
  return []
}

export function yaEstaInstalada(): boolean {
  if (enAppNativa()) return true // (V134a) la app de las tiendas ya está en la pantalla de inicio
  try {
    return window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
  } catch {
    return false
  }
}

export function avisoYaMostrado(): boolean {
  try {
    return window.localStorage.getItem(CLAVE_AVISO) === 'si'
  } catch {
    return false
  }
}
export function marcarAvisoMostrado() {
  try {
    window.localStorage.setItem(CLAVE_AVISO, 'si')
  } catch {
    /* sin almacenamiento: puede volver a salir */
  }
}

/** Añade a la página lo que hace falta para instalarla (el manifiesto, los iconos y el service worker). Solo se llama con los logros encendidos. */
export function prepararInstalacion(marca: { nombre: string; color_tema: string; icono_apple: string }) {
  if (typeof document === 'undefined') return
  const poner = (rel: string, href: string) => {
    if (document.head.querySelector(`link[rel="${rel}"]`)) return
    const l = document.createElement('link')
    l.rel = rel
    l.href = href
    document.head.appendChild(l)
  }
  poner('manifest', '/api/manifest.webmanifest')
  poner('apple-touch-icon', marca.icono_apple)
  const meta = (nombre: string, contenido: string) => {
    if (document.head.querySelector(`meta[name="${nombre}"]`)) return
    const m = document.createElement('meta')
    m.name = nombre
    m.content = contenido
    document.head.appendChild(m)
  }
  meta('theme-color', marca.color_tema)
  meta('apple-mobile-web-app-title', marca.nombre)
  if (!enAppNativa() && 'serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
}

/* ---------------------------------------------------------------------------------------------------------------------------------------- */
/* HOY3 (5-nov): LA TARJETA DE HOY «Añade JUTRIP a tu pantalla de inicio para recibir los avisos del viaje».                                  */
/* En el iPhone los avisos con el móvil bloqueado SOLO llegan si la web está añadida a la pantalla de inicio. El primer día del viaje, si es     */
/* iPhone (o iPad) y la web no está instalada, HOY lo dice con los pasos; se cierra con la X y no vuelve.                                      */
/* ---------------------------------------------------------------------------------------------------------------------------------------- */
const CLAVE_TARJETA_AVISOS = 'trazo:hoy3:instalar-avisos-cerrada'

/** Pura: ¿sale la tarjeta? Solo en iPhone/iPad, con la web sin instalar, el primer día del viaje, con pase (o el día de prueba) y si no se ha cerrado ya. */
export function debeEnseñarTarjetaDeAvisos(e: { plataforma: Plataforma; instalada: boolean; esPrimerDia: boolean; conPase: boolean; cerrada: boolean }): boolean {
  return e.plataforma === 'ios' && !e.instalada && e.esPrimerDia && e.conPase && !e.cerrada
}
export function tarjetaDeAvisosCerrada(): boolean {
  try {
    return window.localStorage.getItem(CLAVE_TARJETA_AVISOS) === 'si'
  } catch {
    return false
  }
}
export function cerrarTarjetaDeAvisos(): void {
  try {
    window.localStorage.setItem(CLAVE_TARJETA_AVISOS, 'si')
  } catch {
    /* sin almacenamiento: puede volver a salir */
  }
}

/**
 * (V30, Eric 20-nov) Los avisos que invitan a «añadir a la pantalla de inicio» desde el navegador están APAGADOS: la app va a salir en la App Store y en Google Play. Es un interruptor, no se ha borrado nada:
 * poner `VITE_AVISO_INSTALAR_VISIBLE=true` (o cambiar el valor de aquí) los vuelve a encender. Dónde salían: (1) el recuadro «Añádela a tu pantalla de inicio» con los pasos (`AvisoInstalar`, al entrar, una vez);
 * (2) la tarjeta «Añade JUTRIP a tu pantalla de inicio para recibir los avisos del viaje» de HOY el primer día del viaje en iPhone (`TarjetaInstalarAvisos`). Los demás textos que nombran la pantalla de inicio no invitan a instalar
 * (explican por qué no se pueden encender los avisos en iPhone sin ella; son un mensaje solo si la persona pulsa «Encender avisos»).
 */
export const AVISO_INSTALAR_VISIBLE: boolean = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_AVISO_INSTALAR_VISIBLE === 'true'
/** ¿Se enseñan los avisos de instalar? El interruptor de arriba, o (solo para las pruebas que comprueban esos avisos) la marca `trazo:aviso_instalar_visible` = si en el móvil. */
export function avisoInstalarVisible(): boolean {
  if (AVISO_INSTALAR_VISIBLE) return true
  try {
    return window.localStorage.getItem('trazo:aviso_instalar_visible') === 'si'
  } catch {
    return false
  }
}
