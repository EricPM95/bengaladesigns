// (V130b) node scripts/destino/pruebaV130b.mjs [app] — nadie ocupa el sitio de un niño, colores fijos y «Nombre y apellidos».
// Cuentas puras (Vite SSR) y DOS CUENTAS en una base de pruebas local (PGlite) con la 0117. Con «app», además las pantallas (pruebaV130b_app.mjs, necesita APP_URL). Nada toca Supabase.
import { spawnSync } from 'node:child_process'
import { createServer } from 'vite'
import { crearBaseDePrueba } from './_baseDeDatosPrueba.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${que}`)
}

console.log('A. Quién ocupa cada sitio')
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
const { unionesDe, seUneSola, esInvitable } = await vite.ssrLoadModule('/src/lib/quienOcupa.ts')
const { tonoDePersona, VERDE_DE_NINO, inicialDeNinoSinNombre, turnosDeColor, ponerTurnosGuardados, repartirColores, sinRepetirNinos } = await vite.ssrLoadModule('/src/lib/ninos.ts')
const adulto = (n) => ({ id: 'ad' + n, nombre: 'Adulto ' + n, porCompletar: true, generica: true })
const nino = { id: 'nino', nombre: 'Niño (4 años)', porCompletar: true, generica: true, edad: 4, sinApp: true }
const nina = { id: 'nina', nombre: 'Niña (5 años)', porCompletar: true, generica: true, edad: 5, sinApp: true }
const general = [{ id: 'ali', personaId: null }]
debe(unionesDe(general, [nina, nino, adulto(2)], [])[0]?.persona === 'ad2', 'familia 2+2 con el código general: ocupa «Adulto 2», aunque los niños vayan antes en la lista')
debe(unionesDe(general, [adulto(2), adulto(3), nino], []).length === 0, 'familia con 3 adultos: se pregunta')
debe([adulto(2), adulto(3), nino, nina].filter(esInvitable).map((p) => p.id).join() === 'ad2,ad3', 'en la pregunta, sin niños')
debe(unionesDe(general, [nino, nina], []).length === 0, 'sin adultos libres: entra como persona nueva')
debe(unionesDe([{ id: 'ali', personaId: 'nina' }], [nina, nino], []).length === 0, 'ni aunque su cuenta venga apuntada al sitio de la niña')
debe(!esInvitable({ ...nina, edad: 16, sinApp: false, invitada: 1 }), 'una niña de 16 invitada desde su fila: tampoco')
debe(!esInvitable({ id: 'x', nombre: 'NIÑA (5 AÑOS)', porCompletar: true }), 'viaje de antes, sin edad: se reconoce por el nombre')
debe(!esInvitable({ id: 'x', nombre: 'Abuelo', porCompletar: true, sinApp: true }), 'quien «va sin la app» tampoco se ofrece')
debe(seUneSola([nino, adulto(2)])?.id === 'ad2', 'un solo adulto libre: sin preguntar')

console.log('B. Los colores')
const color = (p) => tonoDePersona(p).fondo
debe(color(nino) === VERDE_DE_NINO.fondo && color(nina) === VERDE_DE_NINO.fondo, 'niños y niñas, el mismo verde pastel')
debe(color({ ...nina, nombre: 'MARTA', genero: 'f' }) === VERDE_DE_NINO.fondo && color({ ...nino, nombre: 'LEO' }) === VERDE_DE_NINO.fondo, 'con su nombre puesto, igual')
debe(!['a', 'b', 'c', 'd', 'e', 'f'].map((id) => color({ id, nombre: 'Luis' })).includes(VERDE_DE_NINO.fondo), 'un adulto nunca lleva el verde')
// (V130g) Administrador azul noche; los demás adultos, lila, naranja y rosa por turnos; el 4.º vuelve a lila. Dos niños iguales, sin repetir nombre.
const todos = [{ id: 'jefa', nombre: 'Eva', esAdmin: true }, nino, { id: 'u1', nombre: 'Ana' }, { id: 'u2', nombre: 'Luis' }, { id: 'u3', nombre: 'Mar' }, { id: 'u4', nombre: 'Teo' }]
const turnos = turnosDeColor(todos, {})
ponerTurnosGuardados(turnos); repartirColores(todos)
const fondos = ['u1', 'u2', 'u3', 'u4'].map((id) => color({ id, nombre: 'x' }))
debe(fondos.join() === ['#DCD3EA', '#FAD3AC', '#F6C9D6', '#DCD3EA'].join(), `por turnos: ${fondos}`)
debe(color({ id: 'jefa', nombre: 'Eva' }) === '#1C2230', 'el administrador, azul noche')
// Otra cuenta recibe la misma lista en otro orden y los turnos guardados en la ruta: los mismos colores.
repartirColores([...todos].reverse())
debe(['u1', 'u2', 'u3', 'u4'].map((id) => color({ id, nombre: 'x' })).join() === fondos.join(), 'en otra cuenta, los mismos')
const iguales = sinRepetirNinos([{ ...nino, id: 'k1' }, { ...nino, id: 'k2' }]).map((p) => p.nombre)
debe(new Set(iguales).size === 2, `dos niños de la misma edad: ${iguales}`)
const dos = [{ id: 'n1', nombre: 'Niño (4 años)' }, { id: 'x', nombre: 'Nuria' }, { id: 'n2', nombre: 'NIÑO (4 AÑOS)' }]
debe(dos.map((p) => inicialDeNinoSinNombre(p, dos)).join() === 'N1,,N2' && inicialDeNinoSinNombre(dos[0], [dos[0], dos[1]]) === null, '«N1» y «N2» con dos niños sin nombre')
await vite.close()

console.log('C. La base de datos con la 0117: el dueño y Ali')
const bd = await crearBaseDePrueba({ migraciones: /^\d{4}_/, alFallar: (m) => (/0100|0108|0117/.test(m) ? debe(false, m) : console.log('  (no se aplica en PGlite)', m.slice(0, 100))) })
const { q, como, nuevoUsuario } = bd
const eric = await nuevoUsuario('eric@prueba.test', false, 'Eric')
const ali = await nuevoUsuario('ali@prueba.test', false, 'Ali')
const uno = async (uid, sql, p) => como(uid, async () => (await q(sql, p))[0])
const ruta = { destination: 'Lanzarote', days: [], personasSinJutrip: [adulto(2), nino, nina], answers: { dateRange: { start: '2027-02-08', end: '2027-02-12' } } }
const viaje = (await uno(eric, 'insert into public.trips (traveler_id, route) values ($1, $2::jsonb) returning id', [eric, JSON.stringify(ruta)])).id
const inv = (await uno(eric, 'select public.crear_invitacion_persona($1, null, 1, $2) as r', [viaje, 'nina'])).r
await uno(ali, 'select public.canjear_invitacion($1) as r', [inv.codigo])
const sitio = async () => { const g = (await uno(eric, 'select public.gente_del_viaje($1) as r', [viaje])).r; return (g.miembros ?? g).find((x) => [x.user_id, x.id].includes(ali))?.persona_id ?? null }
debe((await sitio()) === null, 'una invitación ligada a la niña: entra, pero sin ocupar su sitio')
debe((await uno(ali, 'select public.ocupar_persona($1, $2) as r', [viaje, 'nino'])).r === false, 'elegir el sitio de un niño: rechazado')
debe((await uno(ali, 'select public.ocupar_persona($1, $2) as r', [viaje, 'ad2'])).r === true && (await sitio()) === 'ad2', 'el de «Adulto 2»: aceptado')
await bd.cerrar?.()

if (process.argv.includes('app')) {
  const r = spawnSync(process.execPath, ['scripts/destino/pruebaV130b_app.mjs'], { stdio: 'inherit' })
  if (r.status !== 0) fallos++
}
console.log(fallos === 0 ? '\nOK, 0 fallos' : `\n${fallos} fallos`)
process.exit(fallos ? 1 : 0)
