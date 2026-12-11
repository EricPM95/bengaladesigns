/**
 * (V102a) LA CORTINA DE ENTRADA, sin «Entrando…». Sustituye a `ponerCortina` / `quitarCortina` de `lib/cuentas.ts`: liso desde el primer instante (para que no se vea la app a medias) y, SOLO si pasa de 0,5 s,
 * la pantalla de carga de siempre (logo, círculo dorado y «CARGANDO…»). Es DOM suelto porque se pone antes de que React pinte nada.
 */
import { palabraJutripHtml } from '../../shared/marca/logoJutrip.js'

const ID_CORTINA = 'jutrip-entrando'
/** Mientras `completarEntrada` pasa lo del móvil (y quizá recarga), la cortina está «sujeta»: nadie más la puede quitar, para no enseñar un segundo la app con los datos de antes. */
let sujeta = false
export const sujetarCortina = (): void => {
  sujeta = true
}
export const soltarCortina = (): void => {
  sujeta = false
  quitarCortina()
}

export function ponerCortina(): void {
  try {
    if (typeof document === 'undefined' || document.getElementById(ID_CORTINA)) return
    const c = document.createElement('div')
    c.id = ID_CORTINA
    c.setAttribute('data-entrando', '')
    c.setAttribute('role', 'status')
    c.setAttribute('aria-label', 'Cargando')
    c.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#F6EFDF;display:flex;align-items:center;justify-content:center'
    c.innerHTML =
      '<style>@keyframes jtCortina{to{opacity:1}}@keyframes jtCargaGira{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){#jutrip-entrando [data-carga-circulo]{animation:none!important}}</style>' +
      '<div data-cortina-contenido style="display:flex;flex-direction:column;align-items:center;gap:34px;opacity:0;animation:jtCortina 0s linear .5s forwards">' +
      palabraJutripHtml({ tam: 40, tono: 'claro', id: 'cortina' }) +
      '<span data-carga-circulo aria-hidden="true" style="width:44px;height:44px;border-radius:50%;border:2.5px solid rgba(181,138,46,.22);border-top-color:#B58A2E;animation:jtCargaGira 1s linear infinite"></span>' +
      '<span style="font:600 11px \'Geist Mono\',monospace;letter-spacing:.22em;color:rgba(28,34,48,.55)">CARGANDO…</span></div>'
    document.body.appendChild(c)
    // Tope de seguridad: a los 12 s se quita pase lo que pase.
    window.setTimeout(soltarCortina, 12000)
  } catch {
    /* sin documento: nada que tapar */
  }
}

export function quitarCortina(): void {
  if (sujeta) return
  try {
    document.getElementById(ID_CORTINA)?.remove()
  } catch {
    /* nada que quitar */
  }
}
