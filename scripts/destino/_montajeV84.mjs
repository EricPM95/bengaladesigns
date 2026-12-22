// V84: el montaje de las capturas y de pruebaV84 con navegador: un viaje de Roma o de Lanzarote (el generado por la app, sin Claude ni Supabase), con la demo de logros (cuenta de mentira) y el día y la hora simulados.
//   Mismo montaje que capturasV59_cierre.mjs: se pone el viaje base, se marcan paradas, se simula el día y la hora y se abre HOY.
import fs from 'node:fs'
import { abrirApp } from './_enLaApp.mjs'

export const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
const ANTES = fs.readFileSync('scripts/destino/pruebaV43.mjs', 'utf8').match(/const ANTES = `([\s\S]*?)`/)[1]
const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago'

const degradado = (a, b) => `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/></svg>`).toString('base64')}`
export const FOTO_DEL_VIAJERO = degradado('#6FA0C8', '#2E4E70')

// (V93d) `antes`: guion que se añade al arrancar la página (p. ej. cortar Supabase). `sorpresas`: si es true, lo ganado en la demo SÍ se recoge (pruebas de pantallas de premio).
export async function abrirViaje(lanza, { rutaApp = RUTA, antes = '', sorpresas = false, ancho = 390, alto = 844 } = {}) {
  const IDA = lanza ? '2026-11-08' : '2026-10-17'
  const a = await abrirApp(process.env.APP_URL ?? 'http://localhost:5173', { ruta: rutaApp, antes: `${ANTES}
${antes}`, ancho, alto, escala: Number(process.env.ESCALA ?? 1) })
  const ev = (e) => a.evaluar('(async () => (' + e + '))()')
  for (let i = 0; i < 80 && !(await a.evaluar(`typeof window.${lanza ? '__rutaLanzarote' : '__rutaPrueba'} === 'function'`).catch(() => false)); i++) await a.esp(500)
  await a.evaluar(lanza ? "window.__rutaLanzarote({ zona: 'costa_teguise', coche: 'alquiler', hoy: '2026-11-08' }).then(() => true)" : 'window.__rutaPrueba().then(() => true)')
  for (let i = 0; i < 300 && !(await ev(`${R}.getState().route ? true : false`).catch(() => false)); i++) await a.esp(1000)
  await a.esp(2500)
  for (let i = 0; i < 4; i++) {
    const h = await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Cerrar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
    if (!h) break
    await a.esp(600)
  }
  // Las sorpresas de ejemplo de la demo (cada Visto manda un hecho y la demo contesta con pedazos y emblemas) no son lo que se prueba aquí: no se recogen.
  if (!sorpresas) await a.evaluar("(async () => { (await import('/src/store/useLogrosStore.ts')).useLogrosStore.setState({ recibir: () => undefined }); return true })()")
  await a.evaluar(`(async () => { window.__base = JSON.stringify(${R}.getState().route); return true })()`)
  const dia = (n) => {
    const d = new Date(IDA + 'T12:00:00Z')
    d.setUTCDate(d.getUTCDate() + n - 1)
    return d.toISOString().slice(0, 10)
  }

  /**
   * Pone el viaje base, deja el día `marcar` con `paradas` paradas (las `hechas` primeras ya vistas), simula el día `iso` a la hora `min` y abre HOY.
   * `fotos`: los nombres de paradas de ESE día que tienen una foto del viajero en el álbum, hecha ese día (se inyectan como `__hojaDeAyerDePrueba`).
   */
  const montar = async ({ iso, min, marcar = null, paradas = null, hechas = 0, todas = false, noche = false, fotos = [], limpiarMarcas = true, setup = '' }) => {
    await a.evaluar(`(async () => {
      const st = ${R}
      try { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarResumenDia(); sessionStorage.clear() } catch {}
      st.getState().setDevSimulatedTodayIso('${iso}')
      const r = JSON.parse(window.__base)
      let tomadas = []
      ${marcar ? `{
        const d = r.days.find((x) => x.dayNumber === ${marcar})
        const esVisita = (s) => !(s.isArrival || s.isBreak || s.isZoneWalk || s.isFreeWalk || s.isFreeTime || s.passThrough || s.isNightExperience || s.isNightView)
        ${paradas ? `{ let n = 0; d.stops = d.stops.filter((s) => { if (!esVisita(s)) return true; n++; return n <= ${paradas} }) }` : ''}
        let n = 0
        for (const s of d.stops) { if (!esVisita(s)) continue; if (${todas} || n < ${hechas}) s.checkedInAt = '${iso}T09:30:00.000Z'; n++ }
        ${noche} && d.stops.forEach((s) => { if (s.isNightExperience || s.isNightView) s.checkedInAt = '${iso}T21:30:00.000Z' })
        const sin = d.stops.filter((s) => esVisita(s) && !s.checkedInAt)
        window.__sinVer = sin.map((s) => s.name)
        const nombres = ${JSON.stringify(fotos)}
        const dato = (n) => sin.find((s) => s.name.toLowerCase().includes(String(n).toLowerCase()))
        tomadas = nombres.map((n, i) => { const s = typeof n === 'number' ? sin[n] : dato(n); return s ? { id: 'foto-v84-' + i, nombre: s.name, lat: s.coordinates?.lat ?? 41.9, lng: s.coordinates?.lng ?? 12.5 } : null }).filter(Boolean)
        window.__hojaDeAyerDePrueba = tomadas.length ? {
          fotos: tomadas.map((t) => ({ id: t.id, tripId: r.id, dayId: d.id, dayNumber: d.dayNumber, stopName: t.nombre, storagePath: 'x/' + t.id, width: 200, height: 200, bytes: 1000, createdAt: '${iso}T08:00:00Z', url: ${JSON.stringify(FOTO_DEL_VIAJERO)}, urlMin: '' })),
          meta: Object.fromEntries(tomadas.map((t) => [t.id, { tomadaEn: '${marcar ? dia(marcar) : iso}T10:00:00Z', lat: t.lat, lng: t.lng }])),
        } : undefined
      }` : ''}

      st.setState({ route: r, reservations: [], screen: 'route' })
      window.__pruebaDelPase = undefined
      ${setup}
      try { Object.keys(localStorage).filter((k) => ${limpiarMarcas ? "k.startsWith('trazo:hoy') || k.startsWith('jutrip:avisos-dichos:') || k.startsWith('trazo:hoy2') || k.startsWith('trazo:logros:resumendia') || k.startsWith('trazo:logros:ayer')" : 'false'}).forEach((k) => localStorage.removeItem(k)); localStorage.setItem('trazo:logros:permisos-vistos', '1') } catch {}
      try { (await import('/src/lib/hoyCambiarPlanAplicar.ts')).useCambiarPlanStore.setState({ rutaId: null, fecha: null, historial: [], aviso: null }) } catch {}
      try { localStorage.setItem('jutrip:avisos-ubicacion:apagados', '1') } catch {} // (V113w) la hoja de aviso de ubicación de HOY no tapa a las pruebas viejas
      window.__horaFalsa = ${min}; window.__pos = null; window.__perm = 'denied'
      st.getState().setActiveDayId(null); st.getState().setMode('explore')
      return true })()`)
    await a.esp(700)
    await ev(`${R}.getState().setMode('today')`)
    await a.esp(3000)
    // Lo que sale por delante (la hoja de «Guarda un recuerdo» y las sorpresas de ejemplo) se cierra para ver solo lo que se quiere.
    let libres = 0
    for (let i = 0; i < 30 && libres < 10; i++) {
      const hay = await a.evaluar(`(async () => {
        const lg = (await import('/src/store/useLogrosStore.ts')).useLogrosStore; const habia = lg.getState().momentos.length > 0 || Boolean(lg.getState().exp); lg.setState({ momentos: [], exp: null })
        const ui = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI; const ron = Boolean(ui.getState().ronda) || ui.getState().fila.esperan.length > 0 || ui.getState().fila.mostrando === 'ronda'; ui.setState({ ronda: null, rondaExp: null, fila: { mostrando: ui.getState().fila.mostrando === 'ronda' ? null : ui.getState().fila.mostrando, esperan: ui.getState().fila.esperan.filter((x) => x !== 'ronda') } })
        const d = [...document.querySelectorAll('[data-visto=capa]')][0]
        const c = d && d.querySelector('[aria-label=Cerrar]'); if (c) c.click()
        return Boolean(d) || habia || ron })()`)
      libres = hay ? 0 : libres + 1
      await a.esp(700)
    }
    await a.esp(1200)
    for (let i = 0; i < 3; i++) {
      const h = await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Continuar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
      if (!h) break
      await a.esp(700)
    }
  }
  /** Cierra las hojas de «Guarda un recuerdo» y lo que la demo de logros saque por su cuenta (cada Visto de ejemplo contesta con pedazos y emblemas), durante unos segundos. */
  const despejar = async (veces = 6) => {
    for (let i = 0; i < veces; i++) {
      await a.evaluar(`(async () => {
        const lg = (await import('/src/store/useLogrosStore.ts')).useLogrosStore; lg.setState({ momentos: [], exp: null, hojaAbierta: false })
        const vs = (await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore; vs.getState().poner({ hoja: null, aviso: null, camara: null, galeria: null, cola: [], permisos: false, avisoDentro: null, ayer: false, ocupado: 0, ocupadoFuera: false })
        const d = [...document.querySelectorAll('[data-visto=capa]')][0]
        const c = d && d.querySelector('[aria-label=Cerrar]'); if (c) c.click()
        ;(await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().soltar('primerDia')
        return true })()`)
      await a.esp(500)
    }
  }
  const hay = (sel) => a.evaluar(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
  const texto = (sel) => a.evaluar(`(document.querySelector(${JSON.stringify(sel)})?.innerText ?? '').replace(/\\s+/g, ' ')`)
  const clic = (texto) => a.evaluar(`(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => (x.textContent || '').trim().startsWith(${JSON.stringify(texto)})); if (!b) return false; b.click(); return true })()`)
  return { a, ev, montar, dia, hay, texto, clic, despejar }
}
