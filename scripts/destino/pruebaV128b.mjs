// (V128b) «Mis correos» en el servidor: pedir el enlace, repetir, caducar y confirmar. Todo inventado y simulado.
import { registrarRutasMisCorreos, CADUCA_MS } from '../../server/misCorreos.js'

let n = 0, mal = 0
const debe = (c, t) => { n++; if (!c) mal++; console.log(c ? '  bien' : '  MAL ', t) }

const filas = []
let reloj = Date.parse('2027-01-01T10:00:00Z')
const tabla = () => {
  const filtros = []
  let cambio = null, nueva = null
  const casan = () => filas.filter((f) => filtros.every(([k, v]) => f[k] === v))
  const q = {
    select: () => q,
    eq: (k, v) => (filtros.push([k, v]), q),
    insert: (f) => ((nueva = f), q),
    update: (f) => ((cambio = f), q),
    maybeSingle: async () => ({ data: casan()[0] ?? null, error: null }),
    then: (ok) => {
      if (nueva) filas.push({ id: 'f' + (filas.length + 1), confirmado_en: null, ...nueva })
      if (cambio) casan().forEach((f) => Object.assign(f, cambio))
      return ok({ data: casan(), error: null })
    },
  }
  return q
}
const rutas = {}
const app = { post: (r, f) => (rutas['POST ' + r] = f), get: (r, f) => (rutas['GET ' + r] = f) }
const enviados = []
registrarRutasMisCorreos(app, { admin: { from: tabla }, quienEs: async (_a, t) => (t ? { id: 'u1', email: 'cuenta@ejemplo.example' } : null), tokenDe: (req) => req.token, correo: { enviar: async (m) => enviados.push(m) }, ahora: () => new Date(reloj) })
const llamar = async (r, req) => {
  const res = { codigo: 200, cuerpo: null, status(c) { this.codigo = c; return this }, json(x) { this.cuerpo = x; return this }, send(x) { this.cuerpo = x; return this } }
  await rutas[r]({ body: {}, query: {}, ...req }, res)
  return res
}
const pedir = (correo, token = 't') => llamar('POST /api/mis-correos', { token, body: { correo } })
const codigoDelUltimo = () => /c=([a-f0-9]+)/.exec(enviados.at(-1).texto)[1]

debe((await pedir('otro@ejemplo.example', '')).codigo === 401, 'sin cuenta, no')
debe((await pedir('mal escrito')).codigo === 400, 'un correo mal escrito, no')
debe((await pedir('Cuenta@ejemplo.example')).codigo === 400, 'el de la cuenta, no')
debe((await pedir('Otro@Ejemplo.example')).cuerpo.ok && enviados.length === 1 && enviados[0].para === 'otro@ejemplo.example', 'manda el enlace, en minúsculas')
debe((await pedir('otro@ejemplo.example')).codigo === 429, 'repetir enseguida, no')
const primero = codigoDelUltimo()
reloj += CADUCA_MS + 1000
debe((await llamar('GET /api/mis-correos/confirmar', { query: { c: primero } })).codigo === 410 && !filas[0].confirmado_en, 'a las 24 h ha caducado')
debe((await pedir('otro@ejemplo.example')).cuerpo.ok && codigoDelUltimo() !== primero && filas.length === 1, '[Reenviar enlace]: otro código, la misma fila')
const bueno = await llamar('GET /api/mis-correos/confirmar', { query: { c: codigoDelUltimo() } })
debe(/Correo confirmado/.test(bueno.cuerpo) && Boolean(filas[0].confirmado_en), 'al pulsar el enlace queda confirmado')
debe((await llamar('GET /api/mis-correos/confirmar', { query: { c: codigoDelUltimo() } })).codigo === 410, 'el enlace sirve una vez')
for (let i = 0; i < 4; i++) await pedir(`n${i}@ejemplo.example`)
debe((await pedir('sexto@ejemplo.example')).codigo === 400, 'como mucho 5')

console.log(`${n} comprobaciones, ${mal} fallos`)
process.exit(mal ? 1 : 0)
