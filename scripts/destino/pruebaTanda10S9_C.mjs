// Tanda 10S9 (agente C): apartado 2 (hoja del vuelo: pestañas siempre «Ida» y «Vuelta», horas de ejemplo en gris que no cuentan, el ✓ guarda la hora que se ve aunque no se mueva)
// y apartado 5 (todas las ruedas de la hora iguales: «Datos de la reserva» del alojamiento con 15:00 y 11:00 en gris, «Datos de la excursión», TimeField).
//   1 · el código (sin navegador).
//   2 · la hoja del vuelo en la app (390 px).
//   3 · «Datos de la reserva» del alojamiento (con pase).
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaTanda10S9_C.mjs
// Imprime «N comprobaciones, M fallos» y sale con 1 si falla.
import fs from 'node:fs'
import path from 'node:path'
import { conViaje, esp, leer as leerArchivo, modulo } from './_10n5_comun.mjs'
import { rellenarVuelo, sinAsterisco } from './_vueloObligatorioV111c.mjs'

let comprobaciones = 0
const fallos = []
const debe = (c, regla, texto) => {
  comprobaciones++
  if (!c) {
    fallos.push({ regla, texto })
    console.log(`  ✗ [${regla}] ${texto}`)
  }
}
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const SALIDA = path.resolve('docs/dias/capturas_jutrip')
fs.mkdirSync(SALIDA, { recursive: true })
const foto = (n) => path.join(SALIDA, `10s9_horas_${n}.jpg`)
const store = modulo('/src/store/useRouteStore.ts')
const poner = (a, js) => a.evaluar(`${store}.then((s) => { const e = s.useRouteStore.getState(); ${js}; return true })`)
const clic = (a, sel) => a.evaluar(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true })()`)

console.log('1. El código')
{
  const hoja = sinComentarios(leerArchivo('src/components/ui/HojaDeHora.tsx'))
  debe(/guardar\(true\)\} aria-label="Guardar la hora"/.test(hoja) && /* (V103l) si la hora traída no está en la rueda (tope de la última entrada), se guarda la que se ve */ /onElegir\(valida && !tocada\.current && \(!items\?\.length \|\| items\.includes\(valida\)\) \? valida : elegidaRef\.current\)/.test(hoja), 'c1', '(V55, sustituye a V49) el ✓ guarda la hora que se ve, la haya movido o no')
  const vuelo = sinComentarios(leerArchivo('src/components/route/reservas/HojaDelVuelo.tsx'))
  debe(!/data-mi-vuelo-resumen/.test(vuelo) && !/resumen\(k\)/.test(vuelo) && /\{k === 'ida' \? 'Ida' : 'Vuelta'\}/.test(vuelo), 'c2', 'las pestañas del vuelo dicen siempre «Ida» y «Vuelta» (sin resumen con día y hora)')
  debe(!/\?\? HORA_DE_SERIE/.test(vuelo) && /faltaHora/.test(vuelo) && /puedeGuardar = [^\n]*!faltaHora/.test(vuelo), 'c3', 'la hora de ejemplo no se guarda como si fuera elegida: sin hora elegida, [Guardar] se frena (V116b: sin frase de aviso)')
  const aloj2 = sinComentarios(leerArchivo('src/components/route/alojamiento/HojaTuAlojamiento.tsx'))
  const reserva = sinComentarios(leerArchivo('src/components/route/reservas/AddReservationSheet.tsx'))
  debe(!/type="time"|tipo: 'time'/.test(aloj2) && /<CampoDeHora[^\n]*ejemplo="15:00"/.test(aloj2) && /<CampoDeHora[^\n]*ejemplo="11:00"/.test(aloj2), 'c4', 'alojamiento (V109b: «Tu alojamiento»): horas con la rueda y 15:00 / 11:00 de ejemplo (sin <input type=time>)')
  debe(!/type="time"/.test(reserva) && /<CampoDeHora[\s\S]{0,200}?titulo=\{isExcursion \? 'Hora de recogida'/.test(reserva), 'c5', 'excursión (V113q: en la hoja de siempre): la hora de recogida con la rueda nueva')
  const tf = sinComentarios(leerArchivo('src/components/ui/TimeField.tsx'))
  debe(/<RuedaDeHoraEnLinea/.test(tf) && !/<PickerSheet|WheelSheet/.test(tf), 'c6', 'TimeField (la reserva a mano) usa la misma rueda, dentro de la hoja (V114b)')
  // Ningún <input type="time"> del sistema fuera del panel de desarrollo.
  const raiz = path.resolve('src')
  const todos = []
  const recorre = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) recorre(p)
      else if (/\.tsx?$/.test(e.name)) todos.push(p)
    }
  }
  recorre(raiz)
  const con = todos.filter((f) => !/[\\/]dev[\\/]/.test(f) && !/ProbarReorganizar\.tsx$/.test(f) && /type="time"|tipo: 'time'|type: 'time'/.test(sinComentarios(fs.readFileSync(f, 'utf8'))))
  debe(con.length === 0, 'c7', `ningún campo de hora del sistema fuera del panel de desarrollo (${con.map((f) => path.basename(f)).join(', ') || 'ninguno'})`)
}

console.log('2. La hoja del vuelo en la app')
let a = null
try {
  a = await conViaje({ version: 'gratis', ancho: 390, alto: 844 })
  await poner(a, `s.useRouteStore.setState((st) => ({ route: { ...st.route, origin: 'Londres', originPlace: undefined, arrivalFlightTime: null, departureFlightTime: null, arrivalPointId: null, departurePointId: null, arrivalOtroPunto: null, arrivalOtraHora: null, departureOtroPunto: null, departureOtraHora: null } }))`)
  await poner(a, `e.setMode('bookings')`)
  await esp(2200)
  // (V50) Sin vuelos, «Llegada y vuelta» es plegable: se abre la cabecera (si no lo está) y se toca [Añadir mi vuelo].
  if (!(await a.evaluar("Boolean(document.querySelector('[data-anadir-mi-vuelo]'))"))) { await clic(a, '[data-blk="llegada"] [class*="cursor-pointer"]'); await esp(700) }
  const abre = await clic(a, '[data-anadir-mi-vuelo]')
  await esp(1500)
  debe(abre, 'v0', 'se abre la hoja del vuelo desde RESERVAS')

  const campo = (clave) => a.evaluar(`(() => { const c = document.querySelector('[role=dialog] [data-campo-de-hora="${clave}"]'); if (!c) return null; const t = c.querySelector('[data-campo-de-hora-texto]'); return { vacia: c.getAttribute('data-vacia'), texto: t?.textContent.trim(), color: getComputedStyle(t).color } })()`)
  const pestana = (k) => a.evaluar(`(() => { const t = document.querySelector('[data-mi-vuelo-lado="${k}"]'); return t ? { texto: t.textContent.trim(), puesto: t.getAttribute('data-mi-vuelo-puesto'), tick: Boolean(t.querySelector('svg')) } : null })()`)
  const guardarActivo = () => a.evaluar(`(() => { const b = document.querySelector('[data-mi-vuelo-guardar]'); return b ? !b.disabled : null })()`)
  const aviso = () => a.evaluar(`(document.querySelector('[data-vuelo-falta-hora]')?.textContent ?? '').trim()`)
  const abrir = async (clave) => {
    await clic(a, `[role=dialog] [data-campo-de-hora="${clave}"]`)
    await esp(800)
  }
  // (V49) Nunca se guarda lo que el viajero no escribe: para que el ✓ guarde hay que mover la rueda (elegir en ella).
  const elegir = (col, v) => a.evaluar(`(() => { const o = Array.from(document.querySelectorAll('[role="dialog"] [data-rueda-columna="${col}"] [role="option"]')).find((x) => x.textContent.trim() === '${v}'); o?.click(); return true })()`)
  const tick = async () => {
    await clic(a, '[data-hoja-de-hora-guardar]')
    await esp(700)
  }

  // Pestañas siempre «Ida» y «Vuelta»; sin hora elegida, todo en gris y sin ✓.
  let t1 = await pestana('ida')
  let t2 = await pestana('vuelta')
  debe(t1 && t2 && t1.texto === 'Ida' && t2.texto === 'Vuelta' && !t1.tick && !t2.tick, 'v1', `pestañas «Ida» y «Vuelta» sin ✓ al empezar (${JSON.stringify([t1, t2])})`)
  let roma = await campo('roma')
  debe(roma && roma.vacia === '1' && roma.texto === '11:15' && /rgba?\(28, 34, 48, 0?\.[2-4]/.test(roma.color), 'v2', `la hora de llegada de la ida (11:15) es un ejemplo en GRIS (${JSON.stringify(roma)})`)
  debe((await guardarActivo()) === false, 'v3', '[Guardar el vuelo] no está activo sin elegir nada')
  await a.captura(foto('1_vuelo_ida_ejemplos'))

  // Tocar solo el aeropuerto (si lo hay) o elegir un lado sin hora frena el botón con su aviso; el ejemplo no cuenta.
  const hayPunto = await clic(a, '[role=dialog] [data-mi-vuelo-punto-opcion]')
  await esp(500)
  if (hayPunto) {
    debe((await guardarActivo()) === false, 'v4', 'con el aeropuerto elegido pero sin hora, [Guardar] sigue sin activarse (V116b: sin frase de aviso)')
  } else console.log('   (esta ruta no ofrece aeropuertos que elegir: se pasa el aviso por la hora de fuera)')

  // (V49) El ✓ SIN mover la rueda no inventa la hora de ejemplo; moviéndola, guarda lo elegido: la hora de fuera de la ida, 08:30.
  await abrir('otra')
  await tick()
  let otra = await campo('otra')
  debe(otra && otra.vacia === '0' && otra.texto === '08:30', 'v5', `(V55) abrir la rueda y tocar el ✓ SIN moverla guarda la hora que se ve, 08:30 (${JSON.stringify(otra)})`)
  await abrir('otra')
  await elegir('Horas', '08')
  await esp(300)
  await elegir('Minutos', '30')
  await esp(300)
  await tick()
  otra = await campo('otra')
  debe(otra && otra.vacia === '0' && otra.texto === '08:30', 'v5', `moviendo la rueda, el ✓ guarda 08:30 (${JSON.stringify(otra)})`)
  // Y con la hora de llegada (11:15 de ejemplo).
  await abrir('roma')
  await elegir('Horas', '11')
  await esp(300)
  await elegir('Minutos', '15')
  await esp(300)
  await tick()
  roma = await campo('roma')
  debe(roma && roma.vacia === '0' && roma.texto === '11:15', 'v6', `el ✓ guarda también la de Roma al elegirla (${JSON.stringify(roma)})`)
  t1 = await pestana('ida')
  debe(t1 && t1.texto === 'Ida' && t1.puesto === '1' && t1.tick, 'v7', `la pestaña de la ida sigue diciendo «Ida» (sin día ni hora) y lleva ✓ (${JSON.stringify(t1)})`)
  await rellenarVuelo((js) => a.evaluar(js), esp, [null]) // (V111c) además de la hora, los campos con *
  debe((await guardarActivo()) === true, 'v8', 'con la hora elegida y lo marcado con *, [Guardar el vuelo] se activa')
  await a.captura(foto('2_vuelo_ida_puesta'))

  // La vuelta, en gris todavía; tocar fuera sin mover y vacía no inventa una hora.
  await clic(a, '[data-mi-vuelo-lado="vuelta"]')
  await esp(600)
  const vroma = await campo('roma')
  debe(vroma && vroma.vacia === '1' && vroma.texto === '18:05' && /rgba?\(28, 34, 48, 0?\.[2-4]/.test(vroma.color), 'v9', `la hora de la vuelta (18:05) es un ejemplo en gris (${JSON.stringify(vroma)})`)
  await abrir('roma')
  await clic(a, '[data-hoja-de-hora-fondo]')
  await esp(600)
  debe((await campo('roma')).vacia === '1', 'v10', 'tocar fuera de la rueda vacía y sin mover no inventa la hora')
  t2 = await pestana('vuelta')
  debe(t2 && t2.texto === 'Vuelta' && !t2.tick, 'v11', 'la pestaña de la vuelta sin ✓ mientras no se elija su hora')
  // Se guarda solo la ida y se queda en el viaje. (V111c) La vuelta no se toca: si se rellenara algo suyo, todos sus campos con * serían obligatorios.
  await clic(a, '[data-mi-vuelo-guardar]')
  await esp(1500)
  const guardado = await a.evaluar(`${store}.then((s) => { const r = s.useRouteStore.getState().route; return { ida: r.arrivalFlightTime ?? null, vuelta: r.departureFlightTime ?? null } })`)
  debe(guardado.ida === '11:15' && !guardado.vuelta, 'v12', `se guarda la ida a las 11:15 y la vuelta (en gris) NO se inventa (${JSON.stringify(guardado)})`)
} catch (e) {
  debe(false, 'v', `la prueba de la hoja del vuelo no pudo acabar: ${e && e.message}`)
} finally {
  if (a) a.cerrar()
}

// (V86) Se quitó la parte 3, «Datos de la reserva» del alojamiento con el lápiz [data-lapiz="aloj-datos"]: ese bloque ya no existe (el alojamiento se rehizo en la V58 con su hoja «Tu alojamiento»; la rueda de hora la cubren las partes 1 y 2 y 10S9b).

console.log(`${comprobaciones} comprobaciones, ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)
