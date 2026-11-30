// V86f: capturas en modo iPhone (390x844, demo de logros: no toca Supabase) de «Tus logros en…» durante el viaje (H1, H1b, H2), el icono de logros de Mis viajes (P1), el botón flotante (B2), el Reto del día y «Aquí ganas 3 gemas» (T3).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV86f.mjs [hoja|boton|reto|parada|perfil]
// Escribe docs/dias/V86f_capturas/app_*.jpg. Un Chrome, cerrado al acabar.
import fs from 'node:fs'
import path from 'node:path'
import { abrirViaje } from './_montajeV84.mjs'
import { estadoDe } from './_datosV86f.mjs'

const CAP = path.resolve('docs/dias/V86f_capturas')
fs.mkdirSync(CAP, { recursive: true })
const QUE = process.argv[2] ?? 'todo'
const resumenVacio = { ok: true, ganado: [], por_categoria: {}, pendiente: { sorpresas: 0, pedazos: 0, dias_para_reclamar: null, plazo_pasado: true, texto: null }, texto_viaje: '', texto_viaje_tipo: 'wow' }

const { a, ev, montar, dia, hay, despejar } = await abrirViaje(true)
try {
  await a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
  const poner = (estado) => a.evaluar(`(async () => { const api = await window.__imp('/src/components/logros/momentos/api.ts'); window.__estudioVisor = {}; api.datosDePrueba.estado = ${JSON.stringify(estado)}; api.datosDePrueba.resumen = ${JSON.stringify(resumenVacio)}; api.datosDePrueba.fotos = []; api.datosDePrueba.fotosTotal = 0; return true })()`)
  const viaje3 = () => ({ id: 'demo', inicio: dia(1), fin: dia(6), hoy: dia(3) })
  const hoja = async (nombre, estado, hechas) => {
    await poner(estado)
    await montar({ iso: dia(3), min: 11 * 60, marcar: 3, hechas })
    await ev("(async () => { (await import('/src/store/useLogrosStore.ts')).useLogrosStore.setState({ puntito: false }); return true })()")
    for (let i = 0; i < 20 && !(await ev("document.querySelector('[data-boton-logros]')?.getAttribute('aria-label')?.includes('Lanzarote') ?? false")); i++) await a.esp(400)
    await despejar(2)
    await a.evaluar("document.querySelector('[data-boton-logros]').click(); true")
    for (let i = 0; i < 20 && !(await hay('[data-hoja-logros]')); i++) await a.esp(300)
    await a.esp(1800)
    console.log(nombre, 'ahora:', await a.evaluar("document.querySelector('[data-ahora-en-el-viaje]')?.innerText?.replace(/\s+/g, ' ') ?? '(sin bloque)'"))
    await a.captura(path.join(CAP, `app_${nombre}.jpg`))
    return true
  }
  const cerrarHoja = async () => { await a.evaluar("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarHojaLogros(); return true })()"); await a.esp(500) }
  if (QUE === 'todo' || QUE === 'hoja') {
    // H1: una gema hoy
    await hoja('H1_una_gema', estadoDe({ vistos: ['montanas_del_fuego', 'jardin_de_cactus'], hoy: ['jardin_de_cactus'], emblemas: ['timanfaya'], grado: 'bronce', viaje: viaje3() }), 2)
    await a.evaluar("(() => { const c = document.querySelector('[data-cuerpo-de-logros]'); if (c) c.scrollTo(0, 99999); return true })()")
    await a.esp(700)
    await a.captura(path.join(CAP, 'app_H1_abajo_emblemas.jpg'))
    await cerrarHoja()
    // H1b: tres gemas hoy (+2)
    await hoja('H1b_tres_gemas', estadoDe({ vistos: ['montanas_del_fuego', 'jardin_de_cactus', 'casa_museo_cesar_manrique', 'castillo_de_san_jose'], hoy: ['jardin_de_cactus', 'casa_museo_cesar_manrique', 'castillo_de_san_jose'], emblemas: ['timanfaya'], grado: 'bronce', viaje: viaje3() }), 2)
    await cerrarHoja()
    // H2: nada hoy
    await hoja('H2_nada_hoy', estadoDe({ vistos: [], hoy: [], grado: null, viaje: viaje3() }), 0)
    await cerrarHoja()
  }
  
  /** Recorta una zona de la pantalla (para el botón flotante) y la guarda ampliada. */
  const recorte = async (archivo, x, y, w, h, escala = 3) => {
    const r = await a.cdp('Page.captureScreenshot', { format: 'png', clip: { x, y, width: w, height: h, scale: escala } })
    fs.writeFileSync(archivo, Buffer.from(r.result.data, 'base64'))
  }
  if (QUE === 'todo' || QUE === 'boton') {
    // B2: la copa hasta la primera medalla, y luego bronce, plata, oro y diamante
    const estados = [['copa', null, []], ['bronce', 'bronce', ['montanas_del_fuego']], ['plata', 'plata', ['montanas_del_fuego', 'jameos_del_agua', 'cueva_de_los_verdes']], ['oro', 'oro', ['montanas_del_fuego', 'jameos_del_agua', 'cueva_de_los_verdes', 'mirador_del_rio', 'fundacion_cesar_manrique']], ['diamante', 'diamante', ['montanas_del_fuego', 'jameos_del_agua', 'cueva_de_los_verdes', 'mirador_del_rio', 'fundacion_cesar_manrique', 'el_golfo_y_el_charco_de_los_clicos', 'la_geria_y_sus_bodegas']]]
    for (const [nombre, grado, vistos] of estados) {
      await poner(estadoDe({ vistos, hoy: [], grado, viaje: viaje3() }))
      await montar({ iso: dia(3), min: 11 * 60, marcar: 3, hechas: 0 })
      await ev("(async () => { const s = (await import('/src/store/useLogrosStore.ts')).useLogrosStore; s.setState({ puntito: false }); return true })()")
      await a.esp(400)
      await ev("(async () => { (await import('/src/store/useLogrosStore.ts')).useLogrosStore.setState({ puntito: true }); return true })()")
      for (let i = 0; i < 20 && !(await ev("document.querySelector('[data-boton-logros]')?.dataset.grado === '" + (grado ?? 'ninguno') + "'")); i++) await a.esp(400)
      await despejar(2)
      await ev("(async () => { (await import('/src/store/useLogrosStore.ts')).useLogrosStore.setState({ puntito: false }); return true })()")
      await a.esp(500)
      const r = JSON.parse(await a.evaluar("JSON.stringify(document.querySelector('[data-boton-logros]').getBoundingClientRect())"))
      console.log('boton', nombre, 'grado:', await a.evaluar("document.querySelector('[data-boton-logros]').dataset.grado"), '| medalla:', await a.evaluar("document.querySelector('[data-boton-logros-medalla]')?.dataset.botonLogrosMedalla ?? 'copa'"))
      await recorte(path.join(CAP, 'app_B2_' + nombre + '.png'), r.x - 14, r.y - 14, r.width + 28, r.height + 28)
    }
  }

  const ponerCerca = async (retos) => {
    await a.evaluar(`window.__hoy1Cerca = ${JSON.stringify({ ok: true, cerca: [], juego: null, juego_sitio: null, fuera_de_ruta: null, junto_a: null, reto: null, retos })}; window.dispatchEvent(new Event('trazo:hoy1-repreguntar')); true`)
    await a.esp(3500)
  }
  const retoGeria = () => ({ coleccion: 'entre_vinas_de_ceniza', nombre: 'Entre viñas de ceniza', faltan: 1, total: 3, completable_hoy: false, faltan_fuera: ['Bodega La Geria'], sitios: [
    { sitio: 'la_geria_y_sus_bodegas', nombre: 'La Geria y sus bodegas', ganado: true, hoy: true, estado: 'visto', fecha: null, dia_fecha: null, cerca_de_hoy: false },
    { sitio: 'bodega_el_grifo', nombre: 'Bodega El Grifo', ganado: true, hoy: false, estado: 'visto', fecha: null, dia_fecha: null, cerca_de_hoy: false },
    { sitio: 'bodega_la_geria', nombre: 'Bodega La Geria', ganado: false, hoy: false, estado: 'fuera', fecha: null, dia_fecha: null, cerca_de_hoy: true }] })
  if (QUE === 'todo' || QUE === 'reto') {
    // El Reto del día durante el día (sin botón) y con el día acabado (con [Añadir a mi día], el botón claro con borde)
    await poner(estadoDe({ vistos: ['la_geria_y_sus_bodegas', 'bodega_el_grifo'], hoy: ['la_geria_y_sus_bodegas'], grado: 'bronce', viaje: viaje3() }))
    await montar({ iso: dia(3), min: 11 * 60, marcar: 3, hechas: 1 })
    await despejar(2)
    await ponerCerca([retoGeria()])
    await a.evaluar("(async () => { const u = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState(); u.cerrarResumenDia(); u.cerrarHojaLogros(); return true })()")
    await a.esp(900)
    await a.evaluar("(() => { document.querySelector('[data-reto-del-dia]')?.scrollIntoView({ block: 'center' }); return true })()")
    await a.esp(700)
    console.log('reto (durante):', await a.evaluar("(document.querySelector('[data-reto-del-dia]')?.innerText ?? '(no sale)').split(String.fromCharCode(10)).join(' | ')"))
    await a.captura(path.join(CAP, 'app_reto_durante.jpg'))
    await montar({ iso: dia(3), min: 17 * 60, marcar: 3, todas: true })
    await despejar(2)
    await ponerCerca([retoGeria()])
    await a.evaluar("(async () => { const u = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState(); u.cerrarResumenDia(); u.cerrarHojaLogros(); return true })()")
    await a.esp(900)
    await a.evaluar("(() => { document.querySelector('[data-reto-del-dia]')?.scrollIntoView({ block: 'center' }); return true })()")
    await a.esp(700)
    console.log('reto (acabado):', await a.evaluar("(document.querySelector('[data-reto-del-dia]')?.innerText ?? '(no sale)').split(String.fromCharCode(10)).join(' | ')"), '| botón:', await hay('[data-reto-anadir]'))
    await a.captura(path.join(CAP, 'app_reto_dia_acabado.jpg'))
  }
  if (QUE === 'todo' || QUE === 'parada') {
    // T3: «Aquí ganas 3 gemas» y «También suma en…» (Mirador del Río: en 3 colecciones de Lanzarote)
    await poner(estadoDe({ vistos: [], hoy: [], grado: null, viaje: { id: 'demo', inicio: dia(1), fin: dia(6), hoy: dia(2) } }))
    await montar({ iso: dia(2), min: 11 * 60, marcar: 2, hechas: 2 })
    await despejar(2)
    await a.evaluar("window.__pedazosDemo = { 'Mirador del Río': ['Los imprescindibles de Lanzarote', 'La Lanzarote de César Manrique', 'La isla a tus pies'] }; true")
    await a.evaluar("(() => { const e = document.querySelector('[data-hoy]'); if (e) e.scrollTop = 0; document.querySelector('[data-hoy-ya-he-llegado]')?.click(); return true })()")
    await a.esp(2500)
    console.log('parada:', await a.evaluar("(document.querySelector('[data-hoy-pedazos]')?.innerText ?? '(no sale)').split(String.fromCharCode(10)).join(' | ')"))
    await a.captura(path.join(CAP, 'app_T3_aqui_ganas_3_gemas.jpg'))
  }
  console.log('hecho')
} finally {
  a.cerrar()
}
process.exit(0)
