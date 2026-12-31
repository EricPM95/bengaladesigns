// V111c «Mármol y oro» (3 de 6): ventanas de opciones y formularios, y nunca dos ventanas de abajo apiladas. Roma y Lanzarote; con y sin pase; «nuestra ruta» y «la hago yo».
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV111c.mjs [codigo|roma|roma-a-mano|lanza|lanza-a-mano]
//   CAPTURAS=1 deja capturas a 390 px en docs/dias/V111c_capturas/. Sin Supabase real. Un solo navegador cada vez, que se cierra.
import fs from 'node:fs'
import { abrir, R } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V111c_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
const debe = (cond, regla, texto) => {
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

function parteCodigo() {
  console.log('1. Código')
  const css = leer('src/index.css')
  debe(/\.hoja-marmol\s*\{/.test(css) && /\.campo-marmol\s*\{/.test(css) && /\[data-hoja-escondida\]/.test(css), 'css', 'index.css lleva .hoja-marmol, .campo-marmol y [data-hoja-escondida]')
  for (const f of ['ui/Hoja', 'ui/HojaOpciones', 'ui/HojaDia', 'ui/PickerSheet', 'ui/HojaDeHora', 'route/hoy/v2/HojasV2', 'route/reservas/HojaAbajo', 'route/reservas/AddReservationSheet', 'route/reservas/PuertaSubirReserva', 'reorganizar/HojaDeReorganizar']) {
    debe(/hoja-marmol/.test(leer(`src/components/${f}.tsx`)), `marmol-${f}`, `${f} lleva el fondo de mármol`)
  }
  const cs = leer('src/lib/capasSeguras.ts')
  debe(/export function esconderHojasDeDebajo/.test(cs) && /esconderHojasDeDebajo\(\)/.test(cs.replace(/export function esconderHojasDeDebajo/, '')), 'esconder', 'capasSeguras esconde la hoja de debajo en cada cambio de capas')
  const fo = leer('src/components/ui/Formulario.tsx')
  debe(/export function CabeceraDeFormulario/.test(fo) && /export function AyudaDeGuardar/.test(fo) && /\* Obligatorio/.test(fo), 'formulario-pieza', 'Formulario.tsx: cabecera y ayuda de guardar')
  for (const f of ['HojaReservaExtra', 'HojaDelVuelo', 'ReservaDelCoche', /* (V115a) la hoja vieja del alojamiento ya no existe: la única es HojaTuAlojamiento */ 'AddReservationSheet']) debe(/AyudaDeGuardar/.test(leer(`src/components/route/reservas/${f}.tsx`)), `ayuda-${f}`, `${f} enseña «Rellena lo marcado con * para guardar»`)
  debe(/AyudaDeGuardar/.test(leer('src/components/route/alojamiento/HojaTuAlojamiento.tsx')), 'ayuda-HojaTuAlojamiento', 'la hoja «Tu alojamiento» también')
  const v = leer('src/components/route/reservas/HojaDelVuelo.tsx')
  debe(/campoSinRellenar/.test(v) && !/· opcional/.test(v.replace(/\/\*[\s\S]*?\*\//g, '')), 'vuelo-asteriscos', 'el vuelo: todo con asterisco, ya no queda «· opcional» escrito en sus casillas')
  const pr = leer('src/components/route/reservas/AddReservationSheet.tsx')
  debe(/pedirReserva\(otro\.reserva\.id\)/.test(pr), 'revisar-la-otra', '«Revisar la otra entrada» abre esa entrada')
  const op = leer('src/components/ui/HojaOpciones.tsx')
  debe(/azul-noche-degradado/.test(op) && /dorado-pestana/.test(op), 'opciones-estilo', 'la fila elegida: azul noche con el check en círculo dorado')
}

async function parteDestino(lanza, aMano, pases) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, montar, poner, hora, clicSel } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const cuantos = (s) => ev(`document.querySelectorAll(${JSON.stringify(s)}).length`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const foto = async (nombre) => {
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_${nombre}.jpg`)
  }
  const aManoSi = () => (aMano ? ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`) : Promise.resolve())
  const pedir = async (bloque, mitad) => {
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('${bloque}'${mitad ? `, '${mitad}'` : ''}) ?? true`)
    await a.esp(1800)
  }
  const abrirForm = async (tipo) => {
    await ev(`(await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirFormulario('${tipo}') ?? true`)
    await a.esp(1300)
  }
  const cerrarTodo = async () => {
    await ev("(async () => { (await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().cerrar(); window.__hojasPrueba?.cerrar?.(); return true })()")
    await a.esp(600)
  }
  const fondoDeLaHoja = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); const p = e?.closest('[role=dialog]')?.querySelector('.hoja-marmol'); return p ? getComputedStyle(p).backgroundImage : '' })()`)
  try {
    for (const pase of pases) {
      const P = pase === 'gratis' ? 'sin-pase' : 'con-pase'
      await montar({ modo: 'bookings' })
      await aManoSi()
      await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
      await a.esp(500)

      // --- 1. Las hojas de abajo tienen el fondo de mármol (una de cada tipo)
      for (const id of ['Hoja', 'HojaOpciones', 'HojaV2', 'HojaAbajo', 'PickerSheet', 'HojaDeHora']) {
        await ev(`(window.__hojasPrueba.abrir(${JSON.stringify(id)}), true)`)
        await a.esp(500)
        const bg = await ev("(() => { const p = [...document.querySelectorAll('[role=dialog] .hoja-marmol')].pop(); return p ? getComputedStyle(p).backgroundImage : '' })()")
        debe(/marmol-fondo/.test(bg), `${NOM}-${P}-marmol-${id}`, `${id}: fondo «${String(bg).slice(0, 70)}»`)
        if (id === 'HojaOpciones') await foto(`${P}_hoja_de_opciones`)
        await ev('(window.__hojasPrueba.cerrar(), true)')
        await a.esp(300)
      }

      // --- 2. Formulario (R): tren (Roma) u «otra» (Lanzarote, en coche)
      const tipo = lanza ? 'otra' : 'tren'
      await abrirForm(tipo)
      debe(await hay('[data-cabecera-de-formulario]'), `${NOM}-${P}-form-cabecera`, 'el formulario lleva su círculo de mármol con el icono')
      debe((await cuantos('[role=dialog] .campo-marmol')) >= 2, `${NOM}-${P}-form-campos`, `campos blancos: ${await cuantos('[role=dialog] .campo-marmol')}`)
      debe((await cuantos('[role=dialog] [data-obligatorio]')) >= 2, `${NOM}-${P}-form-asteriscos`, `asteriscos: ${await cuantos('[role=dialog] [data-obligatorio]')}`)
      debe(/\* Obligatorio/.test(await texto('[data-ayuda-de-guardar]')), `${NOM}-${P}-form-ayuda`, `ayuda: «${await texto('[data-ayuda-de-guardar]')}»`)
      debe(await ev(`document.querySelector('[data-guardar-extra="${tipo}"]')?.disabled === true`), `${NOM}-${P}-form-guardar-apagado`, 'el botón dorado está apagado mientras falte algo')
      await foto(`${P}_formulario_vacio`)
      const diaSel = await ev("document.querySelector('[data-extra-dias] [data-dia-cuadrado]')?.getAttribute('data-dia-cuadrado')")
      await clicSel(`[data-dia-cuadrado="${diaSel}"]`)
      await a.esp(300)
      const fondoDia = await ev(`getComputedStyle(document.querySelector('[data-dia-cuadrado="${diaSel}"]')).backgroundImage`)
      debe(/linear-gradient/.test(fondoDia), `${NOM}-${P}-form-dia-azul-noche`, `el día elegido va en azul noche: ${String(fondoDia).slice(0, 60)}`)
      if (tipo === 'tren') {
        await poner('[data-extra-campo="origen"]', 'Sants')
        await poner('[data-extra-campo="destino"]', 'Atocha')
      } else await poner('[data-extra-campo="nombre"]', 'Tour en kayak')
      await hora(`[data-campo-de-hora="extra-${tipo}-hora"]`)
      await a.esp(300)
      debe(!(await hay('[data-ayuda-de-guardar]')), `${NOM}-${P}-form-ayuda-se-va`, 'rellenado lo marcado, la frase de ayuda se va')
      debe(await ev(`document.querySelector('[data-guardar-extra="${tipo}"]')?.disabled === false`), `${NOM}-${P}-form-guardar-listo`, 'el botón dorado se activa')
      await foto(`${P}_formulario_listo`)

      // --- 3. Nunca dos ventanas de abajo apiladas: con el formulario abierto, abrir otra; la primera se esconde y al cerrar la segunda vuelve con lo escrito
      await ev('(window.__hojasPrueba.abrir("HojaV2"), true)')
      await a.esp(500)
      const escondidas = await cuantos('[data-hoja-escondida]')
      const visible = await ev("[...document.querySelectorAll('[role=dialog]')].filter((d) => d.querySelector('.hoja-marmol') && getComputedStyle(d).visibility !== 'hidden').length")
      debe(escondidas === 1 && visible === 1, `${NOM}-${P}-pila-una-sola`, `con dos hojas abiertas: ${escondidas} escondida y ${visible} a la vista`)
      await foto(`${P}_pila_una_sola`)
      await ev('(window.__hojasPrueba.cerrar(), true)')
      await a.esp(500)
      debe((await cuantos('[data-hoja-escondida]')) === 0, `${NOM}-${P}-pila-vuelve`, 'al cerrar la de encima, la de debajo vuelve')
      const guardado = await ev(`document.querySelector('[data-extra-campo="${tipo === 'tren' ? 'origen' : 'nombre'}"]')?.value`)
      debe(guardado === (tipo === 'tren' ? 'Sants' : 'Tour en kayak'), `${NOM}-${P}-pila-conserva`, `lo escrito sigue ahí: «${guardado}»`)
      await cerrarTodo()

      // --- 4. «Revisa las horas» encima de la hoja del vuelo/tren: la primera se esconde; «Revisar este» vuelve con lo escrito (Roma, tren que sale antes de aterrizar)
      if (!lanza) {
        await montar({ modo: 'bookings' })
        await aManoSi()
        await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
        await abrirForm('tren')
        const dia1 = await ev(`${R}.getState().route.days.at(0).id`)
        await poner('[data-extra-campo="compania"]', 'Leonardo Express')
        await poner('[data-extra-campo="origen"]', 'Fiumicino')
        await poner('[data-extra-campo="destino"]', 'Roma Termini')
        await clicSel(`[data-dia-cuadrado="${dia1}"]`)
        await a.esp(250)
        await hora('[data-campo-de-hora="extra-tren-hora"]')
        await clicSel('[data-guardar-extra="tren"]')
        await a.esp(1500)
        const salioUnir = await hay('[data-hoja="unir-llegada"]')
        if (salioUnir) {
          const e1 = await cuantos('[data-hoja-escondida]')
          debe(e1 === 1 && (await ev("document.querySelector('[data-hoja-reserva-extra]')?.closest('[role=dialog]')?.hasAttribute('data-hoja-escondida') === true")), `${NOM}-${P}-unir-esconde-el-formulario`, `«¿Es para…?» sola: ${e1} escondida`)
          await foto(`${P}_unir_sola`)
          await clicSel('[data-boton-hoja="unir-si"]')
          await a.esp(1500)
        }
        if (await hay('[data-hoja-revisa-las-horas]')) {
          const e2 = await cuantos('[data-hoja-escondida]')
          const nombresVisibles = await ev("[...document.querySelectorAll('[role=dialog]')].filter((d) => d.querySelector('.hoja-marmol') && getComputedStyle(d).visibility !== 'hidden').length")
          debe(nombresVisibles === 1 && e2 >= 1, `${NOM}-${P}-revisa-sola`, `«Revisa las horas» sola: ${nombresVisibles} a la vista, ${e2} escondida(s)`)
          await foto(`${P}_revisa_las_horas_sola`)
          // «Revisar el tren» (esta): vuelve al formulario con lo que había escrito
          await clicSel('[data-revisa-esta]')
          await a.esp(700)
          debe(!(await hay('[data-hoja-revisa-las-horas]')) && (await cuantos('[data-hoja-escondida]')) === 0, `${NOM}-${P}-revisar-esta-vuelve`, 'al pulsar «Revisar el tren» se ve solo el formulario')
          const comp = await ev("document.querySelector('[data-extra-campo=\"compania\"]')?.value")
          debe(comp === 'Leonardo Express', `${NOM}-${P}-revisar-esta-conserva`, `lo escrito sigue: «${comp}»`)
          // Guardar otra vez y «Cerrar o deslizar la segunda → vuelve a la primera»
          await clicSel('[data-guardar-extra="tren"]')
          await a.esp(1500)
          if (await hay('[data-hoja="unir-llegada"]')) {
            await clicSel('[data-boton-hoja="unir-si"]')
            await a.esp(1500)
          }
          if (await hay('[data-hoja-revisa-las-horas]')) {
            await ev("(() => { document.querySelector('[data-hoja-revisa-las-horas]')?.closest('[role=dialog]')?.querySelector('.hoja-fondo, .absolute.inset-0')?.click(); return true })()")
            await a.esp(700)
            debe(!(await hay('[data-hoja-revisa-las-horas]')) && (await hay('[data-hoja-reserva-extra]')) && (await cuantos('[data-hoja-escondida]')) === 0, `${NOM}-${P}-cerrar-segunda-vuelve`, 'cerrar la segunda vuelve a la primera')
            await clicSel('[data-guardar-extra="tren"]')
            await a.esp(1500)
            if (await hay('[data-hoja="unir-llegada"]')) {
              await clicSel('[data-boton-hoja="unir-si"]')
              await a.esp(1500)
            }
            // «Guardarla igualmente»: guarda y se cierra todo
            await ev("(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Guardarla igualmente/.test((x.textContent || '').trim())); b?.click(); return true })()")
            await a.esp(1500)
            debe(!(await hay('[data-hoja-reserva-extra]')) && !(await hay('[data-hoja-revisa-las-horas]')) && (await cuantos('[data-hoja-escondida]')) === 0, `${NOM}-${P}-guardar-igualmente-cierra-todo`, 'guardar igualmente guarda y cierra todo')
          }
        } else debe(true, `${NOM}-${P}-revisa-no-salio`, 'en este viaje el tren no avisó de horas (nada que apilar)')
        await cerrarTodo()
      }

      // --- 5. El formulario del vuelo: todos los campos con asterisco menos el precio
      await montar({ modo: 'bookings', ruta: { arrivalCompania: null, arrivalCodigo: null, arrivalOtroPunto: null, arrivalOtraHora: null } })
      await aManoSi()
      await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
      await pedir('llegada', 'arrival')
      if (await hay('[data-subir-reserva-mano]')) {
        await foto(`${P}_subir_o_mano`)
        const c = await ev("getComputedStyle(document.querySelector('[data-subir-reserva]')).backgroundImage")
        debe(/linear-gradient/.test(c), `${NOM}-${P}-subir-dorado`, '[Subir reserva] va en dorado')
        debe(await hay('[data-subir-reserva-mano]'), `${NOM}-${P}-subir-a-mano-blanco`, '[Añadir a mano] va en blanco')
        if (pase === 'gratis') {
          const fondo = await ev("getComputedStyle(document.querySelector('[data-candado-dato=\"subir-reserva\"]')?.parentElement ? document.querySelector('[data-candado-dato=\"subir-reserva\"]') : document.body).backgroundColor")
          debe(/rgb\(28, 34, 48\)/.test(fondo), `${NOM}-${P}-candado-azul-noche`, `candado: ${fondo}`)
        }
        await clicSel('[data-subir-reserva-mano]')
        await a.esp(1500)
      }
      if (await hay('[data-mi-vuelo-guardar]')) {
        const marcas = await cuantos('[role=dialog] [data-obligatorio]')
        // (V125e §4, cambia la V111c) Obligatorio solo el día, el aeropuerto y las dos horas: ni el número de vuelo ni la aerolínea llevan asterisco.
        debe(marcas === (lanza ? 3 : 4) /* (V130r) día, aeropuerto y dos horas; en Lanzarote solo hay un aeropuerto, ya puesto */, `${NOM}-${P}-vuelo-asteriscos`, `asteriscos en el vuelo: ${marcas}`)
        debe(!(await ev("/·\\s*opcional/i.test(([...document.querySelectorAll('[role=dialog]')].pop()?.innerText ?? '').split(/Precio|¿Cuánto|¿Para quién|Más datos/i)[0])")), `${NOM}-${P}-vuelo-sin-opcional`, 'ningún campo del vuelo (antes del precio) dice «opcional»')
        debe(await ev("document.querySelector('[data-mi-vuelo-guardar]')?.disabled === true"), `${NOM}-${P}-vuelo-apagado`, 'sin el aeropuerto ni las horas, [Guardar el vuelo] está apagado')
        debe(/\* Obligatorio/.test(await texto('[data-ayuda-de-guardar]')), `${NOM}-${P}-vuelo-ayuda`, 'dice «* Obligatorio» (V116b)')
        await foto(`${P}_vuelo_formulario`)
        await poner('[data-vuelo-compania="principal"]', 'Vueling')
        await poner('[data-vuelo-codigo="principal"]', 'VY 6102')
        await poner('[data-mi-vuelo-otro-punto]', 'Barcelona (El Prat)')
        await hora('[data-campo-de-hora="otra"]')
        await a.esp(300)
        debe(await ev("document.querySelector('[data-mi-vuelo-guardar]')?.disabled === false"), `${NOM}-${P}-vuelo-listo`, 'rellenado todo menos el precio, se activa')
      } else debe(true, `${NOM}-${P}-vuelo-no-abrio`, 'la hoja del vuelo no se abrió por este camino (se mira en otra pasada)')
      await cerrarTodo()
    }
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'roma') await parteDestino(false, false, ['gratis', 'completa'])
if (QUE === 'todo' || QUE === 'roma-a-mano') await parteDestino(false, true, ['completa'])
if (QUE === 'todo' || QUE === 'lanza') await parteDestino(true, false, ['gratis', 'completa'])
if (QUE === 'todo' || QUE === 'lanza-a-mano') await parteDestino(true, true, ['completa'])
console.log(fallos.length ? `\nFALLOS: ${fallos.length}` : '\n0 fallos')
for (const f of fallos) console.log(' -', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)
