// Prueba rápida: BORRAR UN VIAJE COMPARTIDO (22-dic). PGlite con TODAS las migraciones reales en orden (incluida la 0098), con y sin la migración de billetes en grupo (V113t).
//   node scripts/destino/pruebaBorrarViaje.mjs          (no necesita servidor ni Chrome)
// Antes de la 0098 el borrado de un viaje con otra persona dentro fallaba con 23503 en `trip_ex_miembros_trip_id_fkey` (lo dispara `recordar_ex_miembro` al borrar los miembros en cascada).
import fs from 'node:fs'
import { crearBaseDePrueba } from './_baseDeDatosPrueba.mjs'
import { borrarFilaDelViaje } from '../../src/lib/eliminarViajeNube.ts'
import { mensajeDeFalloAlBorrar } from '../../src/lib/errorDeBorrado.ts'

const fallos = []
let n = 0
const debe = (c, t) => {
  n++
  if (!c) fallos.push(t)
}

/** Un cliente de Supabase de mentira, como ESA persona (con las reglas de seguridad activas), solo para `from('trips').delete().eq(...)`. */
const clienteDe = (bd, uid) => ({
  from: (tabla) => ({
    delete: () => ({
      eq: (col, val) =>
        bd.como(uid, async () => {
          try {
            await bd.db.query(`delete from public.${tabla} where ${col} = $1`, [val])
            return { error: null }
          } catch (e) {
            return { error: { code: e.code, message: e.message, details: e.detail ?? null, constraint: e.constraint ?? null, table: e.table ?? null } }
          }
        }),
    }),
  }),
})

for (const [conV113t, con0098] of [[false, true], [true, true], [false, false]]) {
  const etiqueta = (conV113t ? 'con la V113t' : 'sin la V113t') + (con0098 ? '' : ', SIN la 0098 (solo el arreglo de la app)')
  const mal = []
  const bd = await crearBaseDePrueba({ migraciones: con0098 ? /^\d{4}_/ : /^(?!0098)\d{4}_/, alFallar: (m) => mal.push(m) })
  debe(mal.length === 0, `${etiqueta}: todas las migraciones se aplican (${mal.join('; ').slice(0, 200)})`)
  if (conV113t) await bd.db.exec(fs.readFileSync('docs/dias/MIGRACION_V113t_billetes_en_grupo.sql', 'utf8'))
  const { q, servidor, nuevoUsuario } = bd
  const O = await nuevoUsuario(`o${Math.random()}@x.es`, false, 'Elena Ruiz')
  const G = await nuevoUsuario(`g${Math.random()}@x.es`, false, 'Ana Gil')
  const sembrar = (sql, v) => servidor(() => q(sql, v))
  const T = (await sembrar('insert into public.trips (traveler_id, route) values ($1, $2) returning id', [O, JSON.stringify({ id: 'r1', destination: 'Roma' })]))[0].id
  await sembrar('insert into public.trip_members (trip_id, user_id, invited_by) values ($1,$2,$3)', [T, G, O])
  await sembrar("insert into public.documentos_de_entrada (trip_id, tipo, ref_id, clave, subido_por, persona_id, para) values ($1,'entrada','coliseo',$2::text,$3::uuid,$2::uuid,array[$2::uuid,$3::uuid])", [T, G, O])
  if (conV113t) await sembrar(`insert into public.documentos_de_entrada (trip_id, tipo, ref_id, clave, subido_por, persona_id, datos) values ($1,'vuelo','arrival',$2::text,$3::uuid,$2::uuid,'{"asiento":"14C"}')`, [T, G, O])
  await sembrar(`insert into public.trip_gastos (trip_id, autor_id, ambito, nombre, precio) values ($1,$2,'grupo','Cena','{"amount":10,"currency":"EUR"}')`, [T, G])
  await sembrar(`insert into public.trip_pagos (trip_id, deudor_id, acreedor_id, importe, marcado_por) values ($1,$2,$3,'{"amount":5,"currency":"EUR"}',$3)`, [T, G, O])
  await sembrar("insert into public.logro_avisos (user_id, trip_id, tipo, enviar_en) values ($1, $2, 'resumen_viaje', now())", [O, T])
  // Un segundo viaje compartido donde G SALE (no se borra el viaje): sigue quedando apuntada como ex miembro.
  const T2 = (await sembrar('insert into public.trips (traveler_id, route) values ($1, $2) returning id', [O, JSON.stringify({ id: 'r2', destination: 'Roma' })]))[0].id
  await sembrar('insert into public.trip_members (trip_id, user_id, invited_by) values ($1,$2,$3)', [T2, G, O])
  await bd.como(G, () => bd.db.query('delete from public.trip_members where trip_id = $1 and user_id = $2', [T2, G]))
  const ex = (await sembrar('select count(*)::int n from public.trip_ex_miembros where trip_id = $1 and user_id = $2', [T2, G]))[0].n
  debe(ex === 1, `${etiqueta}: quien sale de un viaje sigue quedando como ex miembro`)

  const error = await borrarFilaDelViaje(clienteDe(bd, O), T)
  debe(error === null, `${etiqueta}: el dueño borra su viaje compartido sin error (${JSON.stringify(error)})`)
  const resto = async (t) => (await sembrar(`select count(*)::int n from public.${t} where trip_id = $1`, [T]))[0].n
  debe((await sembrar('select count(*)::int n from public.trips where id = $1', [T]))[0].n === 0, `${etiqueta}: la fila del viaje ya no está`)
  for (const t of ['trip_members', 'documentos_de_entrada', 'trip_gastos', 'trip_pagos', 'logro_avisos', 'trip_ex_miembros']) debe((await resto(t)) === 0, `${etiqueta}: ${t} queda vacía`)
}

// El texto que se guarda en la consola: sin datos de personas.
const m = mensajeDeFalloAlBorrar({ code: '23503', message: 'insert or update on table "trip_ex_miembros" violates foreign key constraint "trip_ex_miembros_trip_id_fkey"', details: 'Key (trip_id)=(8f1c0c8e-1111-2222-3333-444455556666) is not present in table "trips". ana@x.es', constraint: 'trip_ex_miembros_trip_id_fkey', table: 'trip_ex_miembros' })
debe(m.includes('23503') && m.includes('trip_ex_miembros_trip_id_fkey') && m.includes('trip_ex_miembros'), 'el aviso de consola lleva código, restricción y tabla')
debe(!/@|8f1c0c8e|Ana/.test(m), `el aviso de consola no lleva correos ni ids (${m})`)

// La tienda no dice «Viaje eliminado» antes de la respuesta del servidor: en `confirmar` el aviso empieza en null y el texto solo sale en `rematar`, tras comprobar que no hay error.
const tienda = fs.readFileSync('src/lib/eliminarViaje.ts', 'utf8')
const confirmar = tienda.slice(tienda.indexOf('confirmar: async'), tienda.indexOf('deshacer: () => {'))
debe(!/Viaje eliminado/.test(confirmar), 'confirmar() no enseña «Viaje eliminado» antes de la respuesta')
const rematar = tienda.slice(tienda.indexOf('rematar: async'), tienda.indexOf('cerrarAviso: () => set'))
debe(!/Viaje eliminado|Has salido del viaje/.test(rematar.replace(/\/\/.*$/gm, '')), 'rematar() ya no enseña ningún aviso si sale bien (V113y §1): solo el error')

console.log(`${n} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log('  ✗', f)
process.exit(fallos.length ? 1 : 0)
