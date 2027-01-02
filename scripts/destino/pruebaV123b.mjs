// (V123b) node scripts/destino/pruebaV123b.mjs — unirse, permisos y avisos.
//   A. cuentas puras (juntar avisos, sonidos, textos) y B. la migración 0108 con TODAS las migraciones en una base de pruebas local (PGlite). Nada toca Supabase.
//   C. (solo con APP_URL, Chrome) las pantallas, en Roma y Lanzarote, «nuestra ruta» y «la hago yo».   APP_URL=http://localhost:5199 node scripts/destino/pruebaV123b.mjs
import { createServer } from 'vite'
import { crearBaseDePrueba } from './_baseDeDatosPrueba.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 300)}`)
}

console.log('A. Cuentas puras')
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
const P = await vite.ssrLoadModule('/src/lib/politicaDeAvisos.ts')
const T = await vite.ssrLoadModule('/shared/avisos/textos.js')
await vite.close()
const AHORA = Date.parse('2026-12-25T12:00:00Z')
const hace = (min) => new Date(AHORA - min * 60_000).toISOString()
const cambio = (id, min, idCambio, nombre) => ({ id, tipo: 'viaje_cambiado', texto: 'x', quien: null, creado_en: hace(min), leido: false, etiqueta: null, payload: { trip_id: 't', quien: 'ERIC', quien_id: 'e', destino: 'Roma', cambio: { id: idCambio, anadidas: [], movidas: nombre ? [nombre] : [], quitadas: [] } } })
const seis = [30, 28, 26, 24, 22, 20].map((m, i) => cambio(`c${i}`, m, `k${i}`, `Sitio ${i}`))
let r = P.agruparAvisos(seis, AHORA)
debe(r.avisos.length === 1 && r.avisos[0].texto === 'ERIC ha hecho 6 cambios en el viaje', `seis cambios, un aviso: ${r.avisos.map((a) => a.texto)}`)
debe(r.ids.get('c0')?.length === 6, 'marcar leído o eliminar va a las seis filas')
debe(r.avisos[0].payload.cambio.movidas.length === 6, 'al tocarlo, los seis sitios salen marcados')
r = P.agruparAvisos([cambio('a', 3, 'k', 'Coliseo')], AHORA)
debe(r.avisos.length === 0 && r.proximo === AHORA + 2 * 60_000, 'antes de 5 minutos sin tocar, el aviso espera')
r = P.agruparAvisos([cambio('a', 20, 'k1'), cambio('b', 17, 'k2'), cambio('c', 1, 'k3')], AHORA)
debe(r.avisos.length === 1 && /2 cambios/.test(r.avisos[0].texto), 'una tanda nueva espera aparte de la que ya salió')
r = P.agruparAvisos([cambio('a', 20, 'k1'), cambio('b', 8, 'k2')], AHORA)
debe(r.avisos.length === 1 && r.avisos[0].id === 'a' && /2 cambios/.test(r.avisos[0].texto), 'si vuelve a tocar, el MISMO aviso se actualiza (no sale otro ni vuelve a sonar)')
r = P.agruparAvisos([{ ...cambio('a', 20, 'k1'), leido: true }, cambio('b', 8, 'k2')], AHORA)
debe(r.avisos.length === 2, 'si el de antes ya se leyó, sale uno nuevo')
r = P.agruparAvisos([cambio('a', 90, 'mismo'), cambio('b', 10, 'mismo')], AHORA)
debe(r.avisos.length === 1 && r.ids.get('a')?.includes('b'), 'el mismo cambio guardado otra vez no es un aviso nuevo')
const unido = { id: 'u', tipo: 'unido', texto: '', quien: null, creado_en: hace(0), leido: false, etiqueta: null, payload: { nombre: 'PEPE', trip_id: 't', destino: 'Roma' } }
debe(P.agruparAvisos([unido], AHORA).avisos.length === 1, '«se ha unido» sale al momento')
const de = (tipo, caso) => P.suena({ ...unido, tipo, payload: caso ? { caso } : {} })
debe(['unido', 'permiso', 'viaje_cambiado', 'recomendacion', 'quitado'].every((t) => de(t)) && ['anadido', 'quitado_reserva', 'vuelo_cambiado'].every((c) => de('reserva_grupo', c)), 'suenan: unirse, permisos, cambios, propuestas y reservas')
debe(!['recomendacion_respondida', 'gasto', 'resumen', 'd10', 'sorpresa', 'gracias_viajero'].some((t) => de(t)) && !de('reserva_grupo', 'vuelo_propio'), 'lo demás, sin sonido')
const guardado = new Map()
globalThis.localStorage = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, v) }
debe(P.puedeSonarDe('e', AHORA) && !P.puedeSonarDe('e', AHORA + 29 * 60_000) && P.puedeSonarDe('e', AHORA + 31 * 60_000) && P.puedeSonarDe('otra', AHORA), 'un sonido cada 30 minutos por persona')
debe(T.franjaDelAviso(unido).titulo === 'PEPE se ha unido a tu viaje', T.franjaDelAviso(unido).titulo)
for (const [permiso, linea] of [['editar', 'Ahora ya puedes editar el viaje'], ['recomendar', 'Ahora puedes proponer cambios']]) {
  const a = { tipo: 'permiso', payload: { admin: 'Eric', permiso, destino: 'Roma' } }
  debe(T.textoDelAviso(a) === 'ERIC te ha cambiado los permisos' && T.detalleDelAviso(a) === linea && T.franjaDelAviso(a).detalle === linea, `${T.textoDelAviso(a)} / ${T.detalleDelAviso(a)}`)
}
debe(T.textoDelAviso({ tipo: 'reserva_grupo', payload: { caso: 'anadido', quien: 'Eric', cosa: 'vuelo' } }) === 'ERIC te ha añadido al vuelo', 'te ha añadido a su vuelo')

console.log('B. La base de datos con todas las migraciones')
const bd = await crearBaseDePrueba({ migraciones: /^\d{4}_/, alFallar: (m) => (/0108/.test(m) ? debe(false, m) : console.log('  (no se aplica en PGlite)', m.slice(0, 120))) })
const { q, como, nuevoUsuario } = bd
const eric = await nuevoUsuario('eric@prueba.test', false, 'Eric')
const pepe = await nuevoUsuario('pepe@prueba.test', false, 'Pepe')
const luis = await nuevoUsuario('luis@prueba.test', false, 'Luis')
const uno = async (uid, sql, p) => como(uid, async () => (await q(sql, p))[0])
let ruta = { destination: 'Roma', days: [], arrivalFlightTime: '10:00', answers: { dateRange: { start: '2027-02-08', end: '2027-02-12' } } }
const viaje = (await uno(eric, 'insert into public.trips (traveler_id, route) values ($1, $2::jsonb) returning id', [eric, JSON.stringify(ruta)])).id
const entra = async (uid) => {
  const inv = (await uno(eric, 'select public.crear_invitacion($1, null, 1) as r', [viaje])).r
  return (await uno(uid, 'select public.canjear_invitacion($1) as r', [inv.codigo])).r
}
const avisos = async (uid, tipo) => q('select payload, clave from public.avisos where user_id = $1 and tipo = $2 order by creado_en', [uid, tipo])
await entra(pepe)
debe((await q('select permiso from public.trip_members where user_id = $1', [pepe]))[0]?.permiso === 'editar', 'quien entra, entra con «Puede editar»')
debe((await avisos(eric, 'unido')).length === 1, 'al administrador: «Pepe se ha unido»')
await entra(luis)
debe((await avisos(pepe, 'unido')).length === 1 && (await avisos(luis, 'unido')).length === 0, 'a los demás también; a quien entra, no')
await como(eric, async () => q('delete from public.trip_members where trip_id = $1 and user_id = $2', [viaje, pepe]))
await entra(pepe)
debe((await avisos(eric, 'unido')).length === 3, `si vuelve a entrar, vuelve a avisar: ${(await avisos(eric, 'unido')).length}`)
debe((await avisos(pepe, 'viaje_cambiado')).length === 0 && (await avisos(eric, 'viaje_cambiado')).length === 0, 'entrar no es un cambio del viaje')

const guardar = (nueva, bookings) => como(eric, async () => (bookings === undefined ? q('update public.trips set route = $2::jsonb where id = $1', [viaje, JSON.stringify(nueva)]) : q('update public.trips set route = $2::jsonb, bookings = $3::jsonb where id = $1', [viaje, JSON.stringify(nueva), JSON.stringify(bookings)])))
ruta = { ...ruta, ultimoCambio: { id: 'c1', anadidas: ['Coliseo'], movidas: [], quitadas: [] } }
await guardar(ruta)
const n1 = (await avisos(luis, 'viaje_cambiado')).length
debe(n1 === 1, `un cambio de la ruta, un aviso: ${n1}`)
await guardar({ ...ruta, ultimoCambio: { id: 'c2', anadidas: ['Foro'], movidas: [], quitadas: [] } })
await guardar(ruta)
debe((await avisos(luis, 'viaje_cambiado')).length === 2, `el cambio de antes guardado otra vez no repite: ${(await avisos(luis, 'viaje_cambiado')).length}`)

ruta = { ...ruta, cuentasEntre: { llegada: [eric] } }
await guardar(ruta)
const quitado = (await avisos(luis, 'reserva_grupo')).filter((a) => a.payload.caso === 'quitado_reserva')
debe(quitado.length === 1 && quitado[0].payload.cosa === 'vuelo', `quitar del vuelo avisa: ${JSON.stringify(quitado.map((a) => a.payload.cosa))}`)
ruta = { ...ruta, cuentasEntre: { llegada: [eric, luis] } }
await guardar(ruta)
const anadido = (await avisos(luis, 'reserva_grupo')).filter((a) => a.payload.caso === 'anadido')
debe(anadido.length === 1 && anadido[0].payload.quien === 'Eric', `añadir al vuelo avisa: ${anadido.length}`)
const entrada = { id: 'r1', kind: 'entrada', refId: 'coliseo', name: 'Coliseo', paraQuien: [eric, luis] }
await guardar(ruta, { reservations: [entrada] })
await guardar(ruta, { reservations: [{ ...entrada, paraQuien: [eric] }] })
const fuera = (await avisos(luis, 'reserva_grupo')).filter((a) => a.payload.caso === 'quitado_reserva').at(-1)
debe(fuera?.payload.cosa === 'entrada: Coliseo', `quitar de una entrada avisa: ${fuera?.payload.cosa}`)
debe((await avisos(eric, 'reserva_grupo')).every((a) => a.payload.caso !== 'anadido' && a.payload.caso !== 'quitado_reserva'), 'a quien lo hace no le llega')

console.log("C. Las pantallas (Chrome)")
if (process.env.APP_URL) {
  const { abrirViaje, R } = await import("./_montajeV84.mjs")
  for (const lanza of [false, true]) {
    const { a, ev, hay, texto } = await abrirViaje(lanza)
    try {
      for (const aMano of [false, true]) {
        const NOM = (lanza ? "Lanzarote" : "Roma") + (aMano ? " · la hago yo" : " · nuestra ruta")
        console.log(" " + NOM)
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          if (${aMano}) r.planMode = "manual"
          st.setState({ route: { ...r, personasSinJutrip: [] }, screen: "route" })
          st.getState().setActiveDayId(r.days[1].id); st.getState().setMode("explore")
          return true })()`)
        await ev(`(async () => { [...document.querySelectorAll("nav[aria-label=\\"Barra del viaje\\"] button")].find((x) => /D[ií]as/i.test(x.textContent))?.click(); return true })()`)
        await a.esp(1800)
        const abierto = await ev(`document.querySelectorAll("[aria-label*=\\"rrastr\\"], [data-asa-del-dia]").length`)
        await ev(`(async () => { ${R}.getState().setActiveDayId(null); return true })()`)
        await a.esp(1200)
        const cerrado = await ev(`document.querySelectorAll("[aria-label*=\\"rrastr\\"], [data-asa-del-dia]").length`)
        debe(abierto === 0 && cerrado > 0, `asas de arrastrar: ${abierto} con el día abierto, ${cerrado} en la lista`)
        await ev(`(async () => { ${R}.getState().setActiveDayId(${R}.getState().route.days[0].id); return true })()`)
        await a.esp(1500)
        const barra = await ev(`(() => { const e = [...document.querySelectorAll("[data-barra-arriba], [data-barra-titulo]")]; return e.map((x) => [x.textContent, x.scrollWidth <= x.clientWidth + 1]) })()`)
        debe(barra.length >= 2 && barra.every((x) => x[1]), `bloque de llegada entero: ${JSON.stringify(barra)}`)

        await ev(`(async () => { (await import("/src/store/usePersonasStore.ts")).usePersonasStore.setState({ abierta: true }); return true })()`)
        await a.esp(1200)
        const t = await ev("document.body.innerText")
        debe((await ev("document.querySelector('[data-invitar-a-alguien]')?.textContent.trim()")) === 'Añadir a alguien' && !/Añade a quien viene contigo/.test(t), "(V131e §3) «Añadir a alguien» es el botón dorado, sin línea gris")
        await ev(`(async () => { [...document.querySelectorAll("button")].find((b) => /Añadir a alguien/.test(b.textContent))?.click(); return true })()`)
        await a.esp(900)
        const h = await ev("document.body.innerText")
        debe(/Invitar a JUTRIP/.test(h) && /Tendrá el viaje en su móvil\./.test(h) && /Añadir sin la app/.test(h) && /Para quien no usará JUTRIP, como niños o abuelos\. Sus billetes y cuentas los lleváis vosotros\./.test(h), "las dos opciones con sus textos")
        await ev(`(async () => { (await import("/src/store/usePagoStore.ts")).usePagoStore.getState().abrir({ tipo: "invitar", modo: "viaje", destino: "${lanza ? "Lanzarote" : "Roma"}", tripId: null, pase: null, buscandoPase: true, desdePersonas: true }); return true })()`)
        await a.esp(700)
        debe(await hay("[data-hueco-codigo]"), "sin el código aún: la hoja sale con su hueco, nunca vacía")
        await ev(`(async () => { (await import("/src/store/usePagoStore.ts")).usePagoStore.getState().cerrar(); (await import("/src/store/usePersonasStore.ts")).usePersonasStore.setState({ abierta: false }); return true })()`)
        await a.esp(700)

        await ev(`(async () => { (await import("/src/store/usePersonasStore.ts")).usePersonasStore.setState({ abierta: true }); return true })()`)
        await a.esp(600)
        await ev(`(async () => { (await import("/src/lib/franjaDeUnion.ts")).guardarFranjaDeUnion({ destino: "Roma", invitador: "Eric", yaEstaba: false }); return true })()`)
        await a.esp(1500)
        debe(!(await hay("[data-franja-union]")), "con una hoja delante, «Te has unido» espera")
        await ev(`(async () => { (await import("/src/store/usePersonasStore.ts")).usePersonasStore.setState({ abierta: false }); return true })()`)
        await a.esp(1500)
        debe(/Te has unido al viaje a Roma de ERIC/.test(await texto("[data-franja-union]")), "al quedar la pantalla libre sale: " + (await texto("[data-franja-union]")))
        await a.esp(6500)
      }
    } finally {
      await a.cerrar()
    }
  }
} else console.log("  (sin APP_URL: no se prueban)")

console.log(fallos === 0 ? '\nOK, 0 fallos' : `\n${fallos} fallos`)
process.exit(fallos ? 1 : 0)
