// (V115b) node scripts/destino/pruebaV115b.mjs — quién ocupa cada sitio (cuentas puras con Vite SSR) y la migración 0100 con DOS CUENTAS en una base de pruebas local (PGlite). Nada toca Supabase.
import { createServer } from 'vite'
import { crearBaseDePrueba } from './_baseDeDatosPrueba.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${que}`)
}

console.log('A. Cuentas puras')
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
const { unionesDe, seUneSola } = await vite.ssrLoadModule('/src/lib/quienOcupa.ts')
const gen = { id: 'p2', nombre: 'Persona 2', porCompletar: true, generica: true }
const nada = () => false
debe(unionesDe([{ id: 'alicia', personaId: null }], [gen], [])[0]?.persona === 'p2', 'código general, una genérica sin nada: Alicia ocupa «Persona 2»')
debe(unionesDe([{ id: 'alicia' }], [gen], [])[0]?.persona === 'p2', 'sin la migración: lo mismo')
debe(unionesDe([{ id: 'alicia', personaId: null }], [gen], ['alicia']).length === 0, 'ya colocada: no se vuelve a unir')
debe(unionesDe([{ id: 'alicia', personaId: null }], [gen, { ...gen, id: 'p3', nombre: 'Persona 3' }], []).length === 0, '(V130b) con dos adultos libres, se pregunta')
debe(seUneSola([{ ...gen, generica: false, nombre: 'Marta' }])?.id === 'p2', '(V130b) un solo adulto libre, aunque tenga nombre: ese, sin preguntar')
debe(unionesDe([{ id: 'a', personaId: 'm' }], [gen, { id: 'm', nombre: 'Marta', porCompletar: true }], [])[0]?.persona === 'm', 'manda el sitio de su invitación')
debe(unionesDe([{ id: 'a', personaId: 'ninguno' }], [gen], []).length === 0, '«Ninguno de estos»: persona nueva')
debe(unionesDe([{ id: 'a', personaId: null }], [{ id: 's', nombre: 'Persona 6', generica: true }], []).length === 0, '«Añadir solo su nombre» no se puede ocupar')
await vite.close()

console.log('B. La base de datos con la 0100: el dueño y Alicia')
const bd = await crearBaseDePrueba({ migraciones: /^\d{4}_/, alFallar: (m) => (/0100|0108|0116/.test(m) ? debe(false, m) : console.log('  (no se aplica en PGlite)', m.slice(0, 100))) })
const { q, como, nuevoUsuario } = bd
const eric = await nuevoUsuario('eric@prueba.test', false, 'Eric')
const alicia = await nuevoUsuario('alicia@prueba.test', false, 'Alicia')
const luis = await nuevoUsuario('luis@prueba.test', false, 'Luis')
const uno = async (uid, sql, p) => como(uid, async () => (await q(sql, p))[0])
const viaje = (await uno(eric, 'insert into public.trips (traveler_id, route) values ($1, $2::jsonb) returning id', [eric, JSON.stringify({ destination: 'Lanzarote', days: [], answers: { dateRange: { start: '2027-02-08', end: '2027-02-12' } } })])).id
const inv = (await uno(eric, 'select public.crear_invitacion_persona($1, null, 1, $2) as r', [viaje, 'p2'])).r
await uno(alicia, 'select public.canjear_invitacion($1) as r', [inv.codigo])
const gente = async (uid) => (await uno(uid, 'select public.gente_del_viaje($1) as r', [viaje])).r
const fila = async (uid, quien) => JSON.stringify((await gente(uid)) ?? []) && ((await gente(uid)).miembros ?? (await gente(uid))).find((x) => [x.user_id, x.id].includes(quien))
const deAlicia = await fila(eric, alicia)
debe(Boolean(deAlicia), 'el dueño ve a Alicia en gente_del_viaje')
debe(deAlicia?.persona_id === 'p2', `y con su sitio (persona_id = ${deAlicia?.persona_id})`)
debe(Boolean(await fila(alicia, eric)), 'Alicia ve al dueño')
const general = (await uno(eric, 'select public.crear_invitacion($1, null, 1) as r', [viaje])).r
await uno(luis, 'select public.canjear_invitacion($1) as r', [general.codigo])
debe((await fila(eric, luis))?.persona_id == null, 'con el código general no trae sitio')
debe((await uno(luis, 'select public.ocupar_persona($1, $2) as r', [viaje, 'p2'])).r === false, 'un sitio ya ocupado no se puede ocupar')
debe((await uno(luis, 'select public.ocupar_persona($1, $2) as r', [viaje, 'p3'])).r === true && (await fila(eric, luis))?.persona_id === 'p3', 'Luis elige quién es y el dueño lo ve')

console.log(fallos === 0 ? '\nOK, 0 fallos' : `\n${fallos} fallos`)
process.exit(fallos ? 1 : 0)
