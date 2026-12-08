// V97b · A2 y A3 de los logros (docs/dias/DECISIONES_V97b.md). Sin Chrome ni Supabase: motor.js y repo.js con un cliente falso. Nada toca producción.
//   node scripts/destino/pruebaV97b.mjs
//   A2. «Hemisferio sur» y «Dos países en un día» se ganan con la ubicación cerca o con una foto válida (como «Estar allí»), y NO con un Visto sin ubicación ni con una foto no válida.
//   A3. Primeras huellas excluye a los administradores de LOGROS_ADMIN_EMAILS (convertidos a ids), suma LOGROS_ADMIN_IDS si existe, y sin ninguna de las dos no falla ni excluye a nadie.
import fs from 'node:fs'
import { cargarDatos } from '../../server/logros/datos.js'
import { calcular } from '../../server/logros/motor.js'
import { soloActivos } from '../../server/logros/viajeroActivo.js'
import { repoSupabase } from '../../server/logros/repo.js'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push({ regla, texto })
    console.log(`  FALLO [${regla}] ${texto}`)
  }
}

const datos = cargarDatos()
const CUENTA = { alta_cuenta: '2026-10-01T00:00:00Z', salida: '2026-11-01' }
const tiene = (items, logro) => [...items.values()].some((x) => x.logro === logro)
const viaje = (id, destino, inicio, fin) => ({ id, destino, inicio, fin, con_quien: 'pareja', dias: [] })
const hecho = (id, sitio, instante, extra = {}) => ({ id, tipo: 'visto', trip_id: 't1', destino: 'roma', sitio, stop_id: id, instante, recibido_en: instante, ubic: 'cerca', valido: true, ...extra })
const foto = (id, sitio, instante, extra = {}) => hecho(id, sitio, instante, { tipo: 'foto', ...extra })
const V = { t1: viaje('t1', 'roma', '2026-11-10', '2026-11-14') }
const calc = (d, hechos) => calcular({ datos: d, hechos, viajes: V, cuenta: CUENTA, ahora: '2026-12-08T10:00:00Z' })

/* ───────── A2. Hemisferio sur ───────── */
console.log('A2. «Hemisferio sur»: ubicación cerca o foto válida')
{
  // Ningún sitio de Roma ni de Lanzarote está en el hemisferio sur: se marca uno en una copia de los datos (no se toca nada de verdad).
  const d = structuredClone(datos)
  // El logro «Al otro lado del ecuador» (`otro_lado_ecuador`) está APAGADO en viajero.json (`activo: false`): en la copia se enciende para probar la regla (aparte, comprueba que el original sigue apagado).
  const crudo = JSON.parse(fs.readFileSync('data/logros/viajero.json', 'utf8'))
  const def = crudo.logros.find((l) => l.id === 'otro_lado_ecuador')
  debe(def?.activo === false && !datos.viajero.logros.some((l) => l.id === 'otro_lado_ecuador'), 'A2-sur-apagado', 'en los datos de verdad sigue apagado (no se enciende aquí)')
  def.activo = true
  d.viajero = soloActivos(crudo)
  d.destinos.roma.sitios ??= {}
  d.destinos.roma.sitios.coliseo = { ...(d.destinos.roma.sitios.coliseo ?? {}), hemisferio: 'sur' }
  const cerca = calc(d, [hecho('a', 'coliseo', '2026-11-10T10:00:00Z')])
  debe(tiene(cerca, 'viajero:otro_lado_ecuador'), 'A2-sur-ubicacion', 'un Visto con la ubicación cerca da «Hemisferio sur»')
  const conFoto = calc(d, [foto('f', 'coliseo', '2026-11-10T10:00:00Z', { ubic: 'sin' })])
  debe(tiene(conFoto, 'viajero:otro_lado_ecuador'), 'A2-sur-foto', 'una foto válida (sin ubicación) también')
  const sinUbic = calc(d, [hecho('s', 'coliseo', '2026-11-10T10:00:00Z', { ubic: 'sin' })])
  debe(!tiene(sinUbic, 'viajero:otro_lado_ecuador'), 'A2-sur-sin-ubicacion', 'un Visto SIN ubicación no lo da')
  const lejos = calc(d, [hecho('l', 'coliseo', '2026-11-10T10:00:00Z', { ubic: 'lejos' })])
  debe(!tiene(lejos, 'viajero:otro_lado_ecuador'), 'A2-sur-lejos', 'un Visto lejos del sitio no lo da')
  const fotoMala = calc(d, [foto('m', 'coliseo', '2026-11-10T10:00:00Z', { ubic: 'sin', valido: false })])
  debe(!tiene(fotoMala, 'viajero:otro_lado_ecuador'), 'A2-sur-foto-no-valida', 'una foto no válida no lo da')
  const norte = calc(datos, [hecho('n', 'coliseo', '2026-11-10T10:00:00Z')])
  debe(!tiene(norte, 'viajero:otro_lado_ecuador'), 'A2-sur-norte', 'un sitio del hemisferio norte no lo da')
}

/* ───────── A2. Dos países en un día ───────── */
console.log('A2. «Dos países en un día»: cada país con ubicación o foto')
{
  const SAN_PEDRO = 'basilica_de_san_pedro' // Vaticano
  const ANGELO = 'castillo_de_santangelo' // Italia
  const dp = (hs) => tiene(calc(datos, hs), 'viajero:dos_paises_en_un_dia') || tiene(calc(datos, hs), 'dos_paises_en_un_dia')
  debe(dp([hecho('a', SAN_PEDRO, '2026-11-12T09:00:00Z'), hecho('b', ANGELO, '2026-11-12T12:00:00Z')]), 'A2-dos-ubicacion', 'los dos países el mismo día, cada uno con la ubicación cerca: se gana')
  debe(dp([foto('a', SAN_PEDRO, '2026-11-12T09:00:00Z', { ubic: 'sin' }), foto('b', ANGELO, '2026-11-12T12:00:00Z', { ubic: 'sin' })]), 'A2-dos-fotos', 'los dos países el mismo día, cada uno con una foto válida: se gana')
  debe(dp([hecho('a', SAN_PEDRO, '2026-11-12T09:00:00Z'), foto('b', ANGELO, '2026-11-12T12:00:00Z', { ubic: 'sin' })]), 'A2-dos-mezcla', 'uno con ubicación y otro con foto: se gana')
  debe(!dp([hecho('a', SAN_PEDRO, '2026-11-12T09:00:00Z'), hecho('b', ANGELO, '2026-11-12T12:00:00Z', { ubic: 'sin' })]), 'A2-dos-uno-sin-ubicacion', 'si uno de los dos es un Visto sin ubicación, no')
  debe(!dp([hecho('a', SAN_PEDRO, '2026-11-12T09:00:00Z'), foto('b', ANGELO, '2026-11-12T12:00:00Z', { ubic: 'sin', valido: false })]), 'A2-dos-foto-no-valida', 'si uno de los dos es una foto no válida, no')
  debe(!dp([hecho('a', SAN_PEDRO, '2026-11-12T09:00:00Z'), hecho('b', ANGELO, '2026-11-13T12:00:00Z')]), 'A2-dos-dias-distintos', 'en días distintos, no')
  debe(!dp([hecho('a', SAN_PEDRO, '2026-11-12T09:00:00Z'), hecho('b', 'coliseo', '2026-11-12T12:00:00Z', { ubic: 'lejos' })]), 'A2-dos-lejos', 'uno lejos del sitio, no')
  debe(!dp([hecho('a', ANGELO, '2026-11-12T09:00:00Z'), hecho('b', 'coliseo', '2026-11-12T12:00:00Z')]), 'A2-dos-mismo-pais', 'dos sitios del mismo país, no')
}

/* ───────── A3. Primeras huellas sin administradores ───────── */
console.log('A3. Primeras huellas: administradores por LOGROS_ADMIN_EMAILS')
{
  const guardadas = { e: process.env.LOGROS_ADMIN_EMAILS, i: process.env.LOGROS_ADMIN_IDS }
  const usuarios = [
    { id: 'u-admin', email: 'Admin@Ejemplo.es', is_anonymous: false },
    { id: 'u-otro', email: 'otro@ejemplo.es', is_anonymous: false },
    { id: 'u-admin2', email: 'admin2@ejemplo.es', is_anonymous: false },
  ]
  const falso = (opts = {}) => {
    const rpc = []
    let listados = 0
    return {
      rpc,
      get listados() { return listados },
      admin: {
        rpc: async (f, args) => (rpc.push({ f, args }), opts.sinFuncion && f === 'logro_orden_pionero_sin_admins' ? { data: null, error: { message: 'function does not exist' } } : { data: 4, error: null }),
        auth: { admin: { listUsers: async () => (listados++, opts.authFalla ? { data: null, error: { message: 'caído' } } : { data: { users: usuarios }, error: null }) } },
      },
    }
  }
  try {
    // 1. Con LOGROS_ADMIN_EMAILS: se convierte a ids y se pasa a la función nueva (sin distinguir mayúsculas).
    process.env.LOGROS_ADMIN_EMAILS = 'admin@ejemplo.es, ADMIN2@ejemplo.es'
    delete process.env.LOGROS_ADMIN_IDS
    let f = falso()
    let repo = repoSupabase(f.admin, { destinosConPionero: ['roma'] })
    let o = await repo.ordenPionero('u-otro')
    const ex = f.rpc[0]?.args?.p_excluir ?? []
    debe(o.roma === 4 && f.rpc[0]?.f === 'logro_orden_pionero_sin_admins' && ex.length === 2 && ex.includes('u-admin') && ex.includes('u-admin2') && !ex.includes('u-otro'), 'A3-correos', `los correos de LOGROS_ADMIN_EMAILS pasan a ids y se excluyen (${JSON.stringify(ex)})`)
    await repo.ordenPionero('u-otro')
    debe(f.listados === 1, 'A3-memoria', `la lista de administradores se guarda en memoria (consultas a Auth: ${f.listados})`)

    // 2. Si LOGROS_ADMIN_IDS también existe, se suman.
    process.env.LOGROS_ADMIN_IDS = 'u-extra'
    f = falso()
    repo = repoSupabase(f.admin, { destinosConPionero: ['roma'] })
    await repo.ordenPionero('u-otro')
    const ex2 = f.rpc[0]?.args?.p_excluir ?? []
    debe(ex2.length === 3 && ex2.includes('u-extra') && ex2.includes('u-admin') && ex2.includes('u-admin2'), 'A3-suma', `LOGROS_ADMIN_IDS se suma a los correos (${JSON.stringify(ex2)})`)

    // 3. Solo ids: sin consultar Auth.
    delete process.env.LOGROS_ADMIN_EMAILS
    f = falso()
    repo = repoSupabase(f.admin, { destinosConPionero: ['roma'] })
    await repo.ordenPionero('u-otro')
    debe(f.listados === 0 && (f.rpc[0]?.args?.p_excluir ?? []).join() === 'u-extra', 'A3-solo-ids', 'solo con LOGROS_ADMIN_IDS no se consulta a Auth')

    // 4. Sin ninguna de las dos: no excluye a nadie, no falla y usa la función de siempre.
    delete process.env.LOGROS_ADMIN_IDS
    f = falso()
    repo = repoSupabase(f.admin, { destinosConPionero: ['roma'] })
    o = await repo.ordenPionero('u-otro')
    debe(o.roma === 4 && f.rpc.length === 1 && f.rpc[0].f === 'logro_orden_pionero' && f.listados === 0, 'A3-sin-variables', `sin ninguna variable: función de siempre, sin consultar Auth y sin fallar (${f.rpc.map((x) => x.f)})`)

    // 5. Con correos pero la migración sin aplicar: usa la de siempre y no vuelve a probar la nueva.
    process.env.LOGROS_ADMIN_EMAILS = 'admin@ejemplo.es'
    f = falso({ sinFuncion: true })
    repo = repoSupabase(f.admin, { destinosConPionero: ['roma'] })
    const a = await repo.ordenPionero('u-otro')
    const b = await repo.ordenPionero('u-otro')
    debe(a.roma === 4 && b.roma === 4 && f.rpc.map((x) => x.f).join() === 'logro_orden_pionero_sin_admins,logro_orden_pionero,logro_orden_pionero', 'A3-sin-migracion', `sin la migración V97a funciona igual (${f.rpc.map((x) => x.f)})`)

    // 6. Auth se cae: no rompe (solo ids, aquí ninguno) y la próxima vez lo vuelve a intentar.
    f = falso({ authFalla: true })
    repo = repoSupabase(f.admin, { destinosConPionero: ['roma'] })
    o = await repo.ordenPionero('u-otro')
    debe(o.roma === 4 && f.rpc[0].f === 'logro_orden_pionero', 'A3-auth-caido', 'si Auth no contesta, no falla y usa la función de siempre')
    await repo.ordenPionero('u-otro')
    debe(f.listados === 2, 'A3-reintenta', 'si Auth falló, lo vuelve a intentar la próxima vez (no guarda el fallo)')

    // 7. Un cliente sin `auth` (el de otras pruebas) tampoco rompe.
    repo = repoSupabase({ rpc: async () => ({ data: 2, error: null }) }, { destinosConPionero: ['roma'] })
    debe((await repo.ordenPionero('x')).roma === 2, 'A3-sin-auth', 'un cliente sin `auth` no rompe')
  } finally {
    if (guardadas.e === undefined) delete process.env.LOGROS_ADMIN_EMAILS
    else process.env.LOGROS_ADMIN_EMAILS = guardadas.e
    if (guardadas.i === undefined) delete process.env.LOGROS_ADMIN_IDS
    else process.env.LOGROS_ADMIN_IDS = guardadas.i
  }
}

/* ───────── A1 y A5. Lo que no cambia y lo apuntado ───────── */
console.log('A1 y A5. «Como en casa» sigue 25/50 y 11/22; documentos al día')
{
  const { umbralDeConocedor } = await import('../../server/logros/motor.js')
  const def = datos.viajero.logros.find((l) => l.id === 'conocedor')
  const um = (dd) => def.escalones.map((e) => umbralDeConocedor(def, e, datos.destinos[dd])).join()
  debe(um('roma') === '25,50' && um('lanzarote') === '11,22', 'A1-como-en-casa', `«Como en casa» sin cambios: Roma 25 y 50, Lanzarote 11 y 22 (${um('roma')} · ${um('lanzarote')})`)
  const d = fs.readFileSync('docs/dias/DECISIONES_V97b.md', 'utf8')
  const c = fs.readFileSync('docs/dias/LOGROS_COMO_SE_GANAN.md', 'utf8')
  debe(/25.{0,20}50/.test(d) && /11.{0,20}22/.test(d) && /LOGROS_ADMIN_EMAILS/.test(d), 'A5-decisiones', 'DECISIONES_V97b apunta Como en casa 25/50 y 11/22 y LOGROS_ADMIN_EMAILS')
  debe(/V97b/.test(c) && /LOGROS_ADMIN_EMAILS/.test(c), 'A5-como-se-ganan', 'LOGROS_COMO_SE_GANAN apunta la V97b y LOGROS_ADMIN_EMAILS')
  debe(/## V97b/.test(fs.readFileSync('CLAUDE.md', 'utf8')), 'A5-claude', 'CLAUDE.md tiene su sección V97b')
}

console.log(`\nV97b: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)
