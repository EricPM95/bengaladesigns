// (V132d) Retoques de RESERVAS (§3, §4, §6): la lógica, sin navegador ni Supabase. La migración 0123, en PGlite (en este equipo).
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'
let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${que}`)
}
const v = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'silent' })
const { repartirColores, ponerTurnosGuardados, tonoDePersona, VERDE_DE_NINO, PASTELES_DE_ADULTO } = await v.ssrLoadModule('/src/lib/ninos.ts')
const { estacionDeLaMitad, estacionDeLaReserva } = await v.ssrLoadModule('/src/lib/estacionDeSalida.ts')
const { usePapelDiceOtra, preguntarSiCambiar, cambioSi } = await v.ssrLoadModule('/src/lib/papelDiceOtra.ts')

console.log('§4 Colores: los mismos en todos los móviles')
const gente = [{ id: 'eric', nombre: 'ERIC', esAdmin: true }, { id: 'ali', nombre: 'ALI' }, { id: 'nino', nombre: 'NIÑO', edad: 6 }, { id: 'aaa', nombre: 'AAA' }]
ponerTurnosGuardados({ ali: 0, aaa: 1 })
repartirColores(gente)
const ADMIN = tonoDePersona(gente[0]).fondo
debe(ADMIN === '#1C2230', 'quien administra, azul noche')
debe(tonoDePersona({ id: 'ali', esAdmin: true }).fondo === PASTELES_DE_ADULTO[0].fondo, 'ALI en su móvil («soy yo») NO sale azul noche: su turno')
debe(tonoDePersona({ id: 'nino' }).fondo === VERDE_DE_NINO.fondo, 'un niño pintado solo por su id sigue en verde')
debe(tonoDePersona({ id: 'aaa' }).fondo === PASTELES_DE_ADULTO[1].fondo, 'AAA, el color de su turno')
debe(tonoDePersona({ id: 'eric' }).fondo === '#1C2230', 'quien administra, aunque solo llegue el id')

console.log('§3 Cómo llegar a la estación de salida')
const punto = { id: 'termini', nombre: 'Roma Termini', barra: 'TERMINI' }
const ida = estacionDeLaMitad({ mode: 'tren', esIda: true, ladoFuera: 'Barcelona (Sants)', point: punto, ciudadFuera: 'Barcelona', destino: 'Roma' })
debe(ida?.lugar === 'Barcelona (Sants)' && ida.ciudad === null, 'ida: la estación de la ciudad de partida, sin añadirle la del destino')
const vuelta = estacionDeLaMitad({ mode: 'tren', esIda: false, ladoFuera: 'Barcelona', point: punto, ciudadFuera: 'Barcelona', destino: 'Roma' })
debe(vuelta?.lugar === 'Roma Termini' && vuelta.ciudad === 'Roma', 'vuelta: la estación del destino')
debe(estacionDeLaMitad({ mode: 'tren', esIda: true, ladoFuera: 'Barcelona', point: punto, ciudadFuera: 'Barcelona', destino: 'Roma' }) === null, 'sin estación escrita, sin botón')
debe(estacionDeLaMitad({ mode: 'avion', esIda: false, ladoFuera: 'Barcelona', point: punto, ciudadFuera: 'Barcelona', destino: 'Roma' }) === null, 'en avión no cambia nada')
const ferry = estacionDeLaReserva({ kind: 'ferry', origen: 'Órzola', destinoDeViaje: 'La Graciosa', destino: 'Lanzarote' })
debe(ferry?.lugar === 'Órzola' && ferry.ciudad === 'Lanzarote', 'ferry en Lanzarote: el puerto de salida')
debe(estacionDeLaReserva({ kind: 'tren', origen: 'Firenze SMN', destinoDeViaje: 'Roma Termini', destino: 'Roma' })?.ciudad === null, 'tren de vuelta a Roma: la estación está fuera, sin «Roma»')
debe(estacionDeLaReserva({ kind: 'otra', origen: 'x', destinoDeViaje: '', destino: 'Roma' }) === null, '«otra» no lleva estación')

console.log('§6 La pregunta del papel, una sola vez')
const cambios = cambioSi('hora', 'Hora', '09:15', '09:00')
const a = preguntarSiCambiar('entrada', cambios)
const b = preguntarSiCambiar('entrada', cambios)
usePapelDiceOtra.getState().pregunta.responder(true)
debe((await a) === true && (await b) === true, 'preguntar dos veces lo mismo: las dos reciben el «sí»')
debe(usePapelDiceOtra.getState().pregunta === null, 'y no queda otra pregunta detrás')
const c = preguntarSiCambiar('entrada', cambios)
const d = preguntarSiCambiar('entrada', cambioSi('hora', 'Hora', '09:15', '11:00'))
debe((await c) === false, 'una pregunta DISTINTA sigue sustituyendo a la anterior')
usePapelDiceOtra.getState().pregunta.responder(true)
debe((await d) === true, 'y se contesta la nueva')
await v.close()

console.log('§4 Migración 0123: lo de cada uno avisa por trip_cambios')
const { PGlite } = await import('@electric-sql/pglite')
const db = new PGlite()
const T = "'00000000-0000-0000-0000-000000000001'"
await db.exec(`
create table trips (id uuid primary key);
create table trip_cambios (trip_id uuid primary key references trips(id) on delete cascade, cambiado_en timestamptz not null default now());
create table reservas_invitado (trip_id uuid references trips(id) on delete cascade, user_id int, reservas jsonb, actualizado_en timestamptz default now(), primary key (trip_id, user_id));
create table lo_suyo_del_viaje (trip_id uuid references trips(id) on delete cascade, user_id int, vuelo jsonb, actualizado_en timestamptz default now(), primary key (trip_id, user_id));
create table reservas_privadas_admin (trip_id uuid primary key references trips(id) on delete cascade, reservas jsonb, actualizado_en timestamptz default now());
do $$ begin create role anon; create role authenticated; exception when duplicate_object then null; end $$;
`)
await db.exec(readFileSync('supabase/migrations/0123_reservas_de_invitados_al_momento.sql', 'utf8'))
const hay = async () => (await db.query('select count(*)::int as n from trip_cambios')).rows[0].n
const borrar = () => db.exec('delete from trip_cambios')
await db.exec(`insert into trips values (${T}); insert into reservas_invitado values (${T}, 1, '[{"id":"a"}]', now())`)
debe((await hay()) === 1, 'añadir una entrada de un invitado avisa')
await borrar()
await db.exec(`update reservas_invitado set actualizado_en = now() + interval '1 minute'`)
debe((await hay()) === 0, 'guardar lo mismo no avisa')
await db.exec(`update reservas_invitado set reservas = '[]'`)
debe((await hay()) === 1, 'borrarla (la lista cambia) avisa')
await borrar()
await db.exec('delete from reservas_invitado')
debe((await hay()) === 1, 'borrar la fila avisa')
await db.exec(`insert into lo_suyo_del_viaje values (${T}, 1, '{}', now()); insert into reservas_privadas_admin values (${T}, '[]', now()); delete from trips`)
debe((await hay()) === 0, 'borrar el viaje entero no falla ni deja nada')
await db.close()
console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exitCode = fallos ? 1 : 0
