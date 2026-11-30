// V86b: capturas en modo iPhone (390x844, demo de logros: no toca Supabase) de la vitrina, la bola, el logro al acabar el viaje, las gemas con el Coliseo y el estudio de sonidos.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV86b.mjs
// Un Chrome para la app y, al acabar con él, otro para el estudio (nunca dos a la vez). Escribe docs/dias/V86b_capturas/*.jpg y docs/dias/V86b_capturas/_resultado.json (lo que se ha visto, para el REPASO).
import path from 'node:path'
import fs from 'node:fs'
import { abrirApp } from './_enLaApp.mjs'
import { preparar, ponerViajes, APP } from './_v83_preparar.mjs'

const CAP = path.resolve('docs/dias/V86b_capturas')
fs.mkdirSync(CAP, { recursive: true })
const R = {}
const nota = (k, v) => {
  R[k] = v
  console.log('  ·', k, typeof v === 'string' ? v : JSON.stringify(v))
}
const solo = process.argv.find((a) => a.startsWith('solo='))?.slice(5) ?? 'todo'
const quiere = (n) => solo === 'todo' || solo.split(',').includes(n)

if (quiere('app')) {
  const P = await preparar()
  const { app, ev, esperar } = P
  const P_ = "__imp('/src/components/logros/pantallas/useLogrosPantallas.ts')"
  const abrir = async (obj, ms = 3000) => {
    await ev(`${P_}.then((m) => { m.useLogrosPantallas.getState().abrir(${JSON.stringify(obj)}); return true })`)
    await app.esp(ms)
  }
  const cerrarTodo = () => ev(`${P_}.then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })`)
  const textoDe = () => ev("document.body.innerText.slice(0, 1500)")
  try {
    await ponerViajes(P)

    const saltar = (process.argv.find((a) => a.startsWith('saltar=')) ?? '').slice(7).split(',')
    /* 1. La vitrina: también exclusivos y maravillas */
    console.log('1. Vitrina')
    if (!saltar.includes('vitrina')) {
    await abrir({ t: 'todos', pestana: 'vitrina' }, 3500)
    await app.captura(path.join(CAP, 'vitrina_1_mi_vitrina.jpg'))
    const ganados = await ev("__imp('/src/components/logros/pantallas/todos/api.ts').then((m) => { const g = m.useGanados.getState().datos; return JSON.stringify({ excl: g.exclusivos.map((x) => x.clave), mar: g.vitrina.pedestal, exclVitrina: g.vitrina.exclusivos, baldas: Object.keys(g.vitrina.baldas) }) })")
    const g = JSON.parse(ganados)
    nota('vitrina_datos', g)
    const abrirFicha = (k) => ev(`__imp('/src/components/logros/pantallas/todos/api.ts').then((m) => { m.useHojasDeLogros.getState().abrirFicha(${JSON.stringify(k)}); return true })`)
    const estadoPastilla = () => ev("document.querySelector('[data-vitrina-de-ficha]')?.getAttribute('data-vitrina-de-ficha') ?? null")
    if (g.excl[0]) {
      await abrirFicha(g.excl[0])
      await app.esp(1500)
      nota('exclusivo_pastilla_antes', await estadoPastilla())
      await app.captura(path.join(CAP, 'vitrina_2_exclusivo_en_tu_vitrina.jpg'))
      await ev("document.querySelector('[data-vitrina-de-ficha]')?.click(); true")
      await app.esp(1500)
      nota('exclusivo_pastilla_tras_quitar', await estadoPastilla())
      await app.captura(path.join(CAP, 'vitrina_3_exclusivo_quitado_llevar.jpg'))
      await ev("document.querySelector('[data-vitrina-de-ficha]')?.click(); true")
      await app.esp(1500)
      nota('exclusivo_pastilla_tras_poner', await estadoPastilla())
      await ev("document.querySelector('[data-vitrina-de-ficha]')?.click(); true") // otra vez fuera, para ver la vitrina sin él
      await app.esp(1500)
      await ev("document.querySelector('[aria-label=Cerrar]')?.click(); true")
      await app.esp(900)
      await app.captura(path.join(CAP, 'vitrina_4_vitrina_sin_ese_exclusivo.jpg'))
      nota('exclusivos_en_la_vitrina_tras_quitar', await ev("__imp('/src/components/logros/pantallas/todos/api.ts').then((m) => m.useGanados.getState().datos.vitrina.exclusivos.length)"))
    }
    if (g.mar[0]) {
      await abrirFicha(g.mar[0])
      await app.esp(1500)
      nota('maravilla_pastilla', await estadoPastilla())
      await app.captura(path.join(CAP, 'vitrina_5_maravilla_pastilla.jpg'))
      await ev("document.querySelector('[data-vitrina-de-ficha]')?.click(); true")
      await app.esp(1500)
      nota('maravilla_pastilla_tras_quitar', await estadoPastilla())
      nota('pedestal_tras_quitar_una', await ev("__imp('/src/components/logros/pantallas/todos/api.ts').then((m) => m.useGanados.getState().datos.vitrina.pedestal.length)"))
      await ev("document.querySelector('[aria-label=Cerrar]')?.click(); true")
      await app.esp(900)
      await app.captura(path.join(CAP, 'vitrina_6_pedestal_con_una_menos.jpg'))
    }
    await cerrarTodo()
    await app.esp(800)
    }

    /* 2. La bola */
    console.log('2. La bola')
    if (!saltar.includes('bola')) {
    await abrir({ t: 'vuelta_mundo' }, 4500)
    await app.captura(path.join(CAP, 'bola_1_antes.jpg'))
    nota('bola_paises_pintados', await ev("Array.from(document.querySelectorAll('[data-pais-pintado]')).map((p) => p.getAttribute('data-pais-pintado') + ':' + p.getAttribute('fill')).join(' ')"))
    const trazo = () => ev("document.querySelector('[data-tierra]')?.getAttribute('d')?.slice(0, 400) ?? ''")
    const caja = JSON.parse(await ev("(() => { const r = document.querySelector('[data-globo-vuelta]').getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }) })()"))
    // Para quitar las luces del medio del movimiento: se mira solo la tierra. Se arrastra el dedo 120 px a la derecha, en pasos.
    const t0 = await trazo()
    await app.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: caja.x - 60, y: caja.y }] })
    for (let i = 1; i <= 8; i++) {
      await app.cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: caja.x - 60 + i * 15, y: caja.y }] })
      await app.esp(40)
    }
    const durante = await trazo()
    await app.captura(path.join(CAP, 'bola_2_con_el_dedo_encima.jpg'))
    const justo = await trazo()
    await app.esp(700)
    const quieta = await trazo()
    nota('bola_con_el_dedo_quieta_si_no_se_mueve', quieta === justo ? 'sí' : 'no (se mueve sola con el dedo puesto)')
    await app.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await app.esp(300)
    const alSoltar = await trazo()
    await app.esp(1600)
    const despues = await trazo()
    nota('bola_gira_con_el_dedo', t0 !== durante ? 'sí' : 'NO')
    nota('bola_sigue_girando_al_soltar', alSoltar !== despues ? 'sí' : 'NO')
    await app.captura(path.join(CAP, 'bola_3_soltada_sigue_girando.jpg'))
    await cerrarTodo()
    await app.esp(800)
    }

    // (El resumen del viaje del demo falla DESPUÉS de ganar cosas con el Coliseo — datos de demo con `escalon` null —: por eso el logro al acabar el viaje se hace primero.)
    if (!saltar.includes('logro')) {
    /* 4. El logro al acabar el viaje, justo antes del Resumen del viaje */
    console.log('4. Al acabar el viaje')
    const viaje = await ev("__imp('/src/store/useRouteStore.ts').then((m) => m.useRouteStore.getState().route?.id ?? null)")
    nota('viaje_abierto', viaje)
    await ev(`Promise.all([__imp('/src/lib/cierreDelViaje.ts'), __imp('/src/store/useRouteStore.ts')]).then(([c, r]) => { try { localStorage.removeItem('trazo:vuelta:acabado:' + r.useRouteStore.getState().route.id) } catch (e) {} c.cerrarMiViaje(r.useRouteStore.getState().route.id); return true })`)
    await app.esp(5000)
    await app.captura(path.join(CAP, 'logro_1_pantalla_de_logro.jpg'))
    nota('logro_texto', (await textoDe()).replace(/\s+/g, ' ').slice(0, 220))
    nota('logro_resumen_aun_no', !(await ev("Boolean(document.querySelector('[data-resumen-del-viaje]'))")))
    await ev("Array.from(document.querySelectorAll('button')).find((b) => /^Seguir$/.test((b.textContent || '').trim()))?.click(); true")
    await app.esp(1800)
    await ev("Array.from(document.querySelectorAll('button')).find((b) => /^Seguir$/.test((b.textContent || '').trim()))?.click(); true")
    await app.esp(4500)
    await app.captura(path.join(CAP, 'logro_2_resumen_del_viaje.jpg'))
    nota('resumen_del_viaje_sale_despues', await ev("Boolean(document.querySelector('[data-resumen-del-viaje]'))"))
    // La tarjeta del Perfil cuenta igual: el viaje cerrado ya suma
    await ev("document.querySelector('[aria-label=Cerrar]')?.click(); true")
    await app.esp(800)
    }
    if (!saltar.includes('coliseo')) {
    /* 3. Las gemas con el Coliseo (suma en 3): qué sale tras el Visto, pantalla a pantalla */
    console.log('3. Coliseo')
    await ev("Promise.all([__imp('/src/store/useLogrosStore.ts'), __imp('/src/components/logros/momentos/useMomentosUI.ts')]).then(([l, u]) => { l.useLogrosStore.setState({ momentos: [], exp: null }); return true })")
    // La parada de ahora de HOY pasa a ser el Coliseo (el demo da, con el primer Visto en el Coliseo, 1 gema en cada una de sus 3 colecciones) y se toca [Visto] de verdad.
    await ev("__imp('/src/store/useRouteStore.ts').then((m) => { const r = m.useRouteStore.getState().route; const dias = r.days.map((d) => ({ ...d, stops: d.stops.map((s) => (/Museos Vaticanos/.test(s.name) ? { ...s, name: 'Coliseo' } : s)) })); m.useRouteStore.setState({ route: { ...r, days: dias } }); return true })")
    await app.esp(1800)
    nota('hoy_parada_coliseo', (await ev("document.body.innerText.replace(/\s+/g, ' ').slice(0, 300)")))
    await app.captura(path.join(CAP, 'gemas_coliseo_00_hoy.jpg'))
    // El móvil de prueba está en el Coliseo y con permiso de ubicación (si no, sale antes la hoja que lo pide).
    await app.cdp('Browser.grantPermissions', { permissions: ['geolocation'] }).catch(() => undefined)
    await app.cdp('Emulation.setGeolocationOverride', { latitude: 41.8902, longitude: 12.4922, accuracy: 10 })
    await ev("Array.from(document.querySelectorAll('button')).find((b) => /^Visto$/.test((b.textContent || '').trim()))?.click(); true")
    await app.esp(1500)
    const pidePermiso = await ev("Boolean(Array.from(document.querySelectorAll('button')).find((b) => /^Continuar$/.test((b.textContent || '').trim())))")
    nota('coliseo_pide_permisos_antes', pidePermiso)
    if (pidePermiso) {
      await app.captura(path.join(CAP, 'gemas_coliseo_0a_permisos.jpg'))
      await ev("Array.from(document.querySelectorAll('button')).find((b) => /^Continuar$/.test((b.textContent || '').trim()))?.click(); true")
      await app.esp(2500)
    }
    // En el demo el Coliseo trae primero la hoja del Emblema Oculto («Aquí se esconde…»); se cierra con su X y se mira qué sale después.
    let hojaOculta = false
    for (let k = 0; k < 40 && !hojaOculta; k++) {
      hojaOculta = await ev("Boolean(document.querySelector('[data-juego=llegada]'))")
      if (!hojaOculta) await app.esp(500)
    }
    await app.esp(1500)
    nota('coliseo_sale_la_hoja_del_emblema_oculto', hojaOculta)
    await app.captura(path.join(CAP, 'gemas_coliseo_01_hoja_antes_de_cerrar.jpg'))
    if (hojaOculta) {
      await ev("document.querySelector('[data-juego-boton=cerrar]')?.click(); true")
      await app.esp(2500)
    }
    const pantallas = []
    let sinSeguir = 0
    for (let i = 0; i < 12; i++) {
      await app.esp(i === 0 ? 1500 : 3800)
      const etiqueta = await ev("document.body.innerText.replace(/\s+/g, ' ').slice(0, 200)")
      const hay = await ev("Boolean(Array.from(document.querySelectorAll('button')).find((b) => /^Seguir$/.test((b.textContent || '').trim())))")
      await app.captura(path.join(CAP, `gemas_coliseo_${String(i + 2).padStart(2, '0')}_despues.jpg`))
      pantallas.push({ paso: i + 1, texto: etiqueta, seguir: hay })
      if (!hay) {
        sinSeguir++
        if (sinSeguir >= 2) break
        continue
      }
      sinSeguir = 0
      await ev("Array.from(document.querySelectorAll('button')).find((b) => /^Seguir$/.test((b.textContent || '').trim()))?.click(); true")
    }
    nota('coliseo_pantallas', pantallas)
    // se limpia lo que haya quedado esperando
    await ev("Promise.all([__imp('/src/store/useLogrosStore.ts'), __imp('/src/components/logros/momentos/useMomentosUI.ts')]).then(([l, u]) => { l.useLogrosStore.setState({ momentos: [], exp: null }); u.useMomentosUI.setState({ ronda: null, rondaExp: null, resumenDia: false, resumenViaje: false, hojaLogros: false }); return true })")
    await app.esp(1200)

    }
  } finally {
    app.cerrar()
  }
}

if (quiere('estudio')) {
  console.log('5. Estudio de sonidos')
  const adm = await abrirApp(APP, { ruta: '/?cuentas=off&logros=on&logrosDemo=1&visor-sonidos=1&apertura=0', ancho: 393, alto: 852, sinEsperarRoot: true, esperaFija: 8 })
  try {
    for (let i = 0; i < 60 && !(await adm.evaluar("Boolean(window.__estudioVisor)").catch(() => false)); i++) await adm.esp(500)
    const casos = [
      ['vuelta_mundo', [2500, 5000]],
      ['oculto', [1800, 4500]],
      ['exp', [1500, 3500]],
      ['dinero', [350, 700]],
      ['vuelo', [600, 1500, 2300]],
    ]
    const vistas = {}
    for (const [id, tiempos] of casos) {
      await adm.evaluar(`window.__estudioVisor.ver({ animacion: ${JSON.stringify(id)} }); true`)
      let t = 0
      let n = 0
      for (const ms of tiempos) {
        await adm.esp(Math.max(50, ms - t))
        t = ms
        n++
        await adm.captura(path.join(CAP, `estudio_${id}_${n}.jpg`))
      }
      vistas[id] = await adm.evaluar("document.querySelector('[data-visor-de-animacion]')?.getAttribute('data-animacion-actual') ?? ''")
      vistas[id + '_texto'] = (await adm.evaluar("document.body.innerText.replace(/\\s+/g, ' ').slice(0, 160)")).trim()
      await adm.evaluar("window.__estudioVisor.parar(); true")
      await adm.esp(500)
    }
    nota('estudio', vistas)
  } finally {
    adm.cerrar()
  }
}
fs.writeFileSync(path.join(CAP, `_resultado${solo === 'todo' ? '' : '_' + solo.replace(/,/g, '_')}${process.argv.some((a) => a.startsWith('saltar=')) ? '_parcial' : ''}.json`), JSON.stringify(R, null, 2))
console.log('Hecho. Capturas en', CAP)
