/**
 * (UNETE1) LA PÁGINA jutrip.app/unete: apuntarse antes del lanzamiento (JUTRIP saldrá solo en App Store y Google Play; /unete NO es la app web).
 *   POST /api/unete   { tipo: 'cero' | 'lista', ...datos }   → { ok: true }  (o { ok: false, error })
 * Público (sin sesión): lo manda la página `public/unete/index.html`. Guarda en la tabla `inscripciones` (MIGRACION_UNETE1.sql, que pega Eric a mano en Supabase) con la clave de servicio,
 * a través de la función `inscripcion_guardar` (un upsert: el mismo correo y tipo ACTUALIZA, no duplica; el correo en minúsculas).
 *
 * Qué comprueba (todo aquí, en el servidor; lo de la página es solo comodidad):
 *   · `tipo` solo 'cero' o 'lista'. · Correo con forma de correo. · `privacidad === true` (si no, error).
 *   · El campo `web` es la TRAMPA de los robots: si trae algo, se responde «ok» como si se hubiera guardado, pero NO se guarda.
 *   · Un límite sencillo por IP (LIMITE_POR_VENTANA envíos cada VENTANA_MS; en memoria de cada instancia del servidor).
 *   · Longitudes máximas en todos los campos; lo que sobra se recorta; los caracteres de control se quitan.
 *   · `fuera_de_fechas = true` si la ida de 'cero' no está entre 2027-01-15 y 2027-02-20.
 * Sin la tabla (migración sin pegar): error limpio 503 y la página dice «No se ha podido enviar»; el resto no se rompe.
 * Consulta nueva a Supabase: UNA escritura por envío (la persona, a mano, ~1 KB); no lee nada. Cada cuánto: solo cuando alguien envía el formulario.
 */
export const DESDE_EDICION_CERO = '2027-01-15'
export const HASTA_EDICION_CERO = '2027-02-20'
export const VENTANA_MS = 10 * 60 * 1000
export const LIMITE_POR_VENTANA = 8
const MOVILES = new Set(['iPhone', 'Android'])
const CORREO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/** Un texto limpio: sin caracteres de control, sin espacios de más y de como mucho `max` letras. Lo que no es texto, vacío. */
export const limpio = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '')

/** Una fecha AAAA-MM-DD que existe de verdad (entre 2026 y 2030), o ''. */
export function fechaValida(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return ''
  const d = new Date(`${v}T00:00:00Z`)
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) return ''
  const anio = Number(v.slice(0, 4))
  return anio >= 2026 && anio <= 2030 ? v : ''
}

export const fueraDeFechas = (ida) => !(ida >= DESDE_EDICION_CERO && ida <= HASTA_EDICION_CERO)

/** Pura: de lo que llega a lo que se guarda. Devuelve { ok: true, dato } o { ok: false, error }. (La trampa `web` se mira antes, fuera.) */
export function validarInscripcion(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return { ok: false, error: 'Faltan datos.' }
  if (c.tipo !== 'cero' && c.tipo !== 'lista') return { ok: false, error: 'Tipo no válido.' }
  const correo = limpio(c.correo, 200).toLowerCase()
  if (!CORREO.test(correo) || correo.length < 5) return { ok: false, error: 'Revisa tu correo.' }
  if (c.privacidad !== true) return { ok: false, error: 'Falta aceptar la casilla de privacidad.' }
  const nombre = limpio(c.nombre, 120)
  if (!nombre) return { ok: false, error: 'Dinos tu nombre.' }
  const origen = limpio(c.origen, 40).toLowerCase().replace(/[^a-z0-9_-]/g, '')
  const movilCrudo = limpio(c.movil, 20)
  const movil = MOVILES.has(movilCrudo) ? movilCrudo : ''
  const comun = { tipo: c.tipo, nombre, correo, movil, como: limpio(c.como, 40), origen }
  if (c.tipo === 'cero') {
    const destino = limpio(c.destino, 60)
    const ida = fechaValida(c.ida)
    const vuelta = fechaValida(c.vuelta)
    const pais = limpio(c.pais, 80)
    if (!destino) return { ok: false, error: 'Elige tu destino.' }
    if (!ida || !vuelta) return { ok: false, error: 'Pon las fechas de tu viaje.' }
    if (vuelta < ida) return { ok: false, error: 'La vuelta no puede ser antes que la ida.' }
    if (!movil) return { ok: false, error: 'Dinos qué móvil usas.' }
    if (!pais) return { ok: false, error: 'Dinos desde qué país viajas.' }
    return { ok: true, dato: { ...comun, destino, ida, vuelta, pais, con_quien: limpio(c.con_quien, 40), comentario: limpio(c.comentario, 1000).slice(0, 1000), fuera_de_fechas: fueraDeFechas(ida) } }
  }
  const lista = Array.isArray(c.destinos) ? c.destinos : []
  const destinos = [...new Set(lista.slice(0, 20).map((d) => limpio(d, 60)).filter(Boolean))].slice(0, 15)
  return { ok: true, dato: { ...comun, destinos, otro_destino: limpio(c.otro_destino, 120), cuando: limpio(c.cuando, 40) } }
}

/** Un límite sencillo por IP, en memoria. `permite(ip)` cuenta el envío y dice si cabe. */
export function crearLimitePorIp({ ahora = () => Date.now(), ventana = VENTANA_MS, limite = LIMITE_POR_VENTANA } = {}) {
  const vistos = new Map()
  return {
    permite(ip) {
      const t = ahora()
      const clave = String(ip || 'sin-ip')
      const marcas = (vistos.get(clave) ?? []).filter((m) => t - m < ventana)
      if (marcas.length >= limite) {
        vistos.set(clave, marcas)
        return false
      }
      marcas.push(t)
      vistos.set(clave, marcas)
      // Para que la memoria no crezca sin fin: si hay muchas IP distintas, se olvidan las que ya caducaron.
      if (vistos.size > 5000) for (const [k, v] of vistos) if (!v.some((m) => t - m < ventana)) vistos.delete(k)
      return true
    },
  }
}

/** La IP de quien llama (detrás del proxy de Vercel, la primera de `x-forwarded-for`). */
export const ipDe = (req) => String(req.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket?.remoteAddress || req.ip || ''

export function registrarRutasUnete(app, { admin, ahora = () => Date.now(), consola = console } = {}) {
  const limite = crearLimitePorIp({ ahora })
  app.post('/api/unete', async (req, res) => {
    try {
      const cuerpo = req.body
      // La trampa de los robots: responde como si fuera bien y no guarda nada (ni cuenta para el límite).
      if (cuerpo && typeof cuerpo === 'object' && typeof cuerpo.web === 'string' && cuerpo.web.trim() !== '') return res.json({ ok: true })
      if (!limite.permite(ipDe(req))) return res.status(429).json({ ok: false, error: 'Demasiados envíos. Prueba otra vez en un rato.' })
      const v = validarInscripcion(cuerpo)
      if (!v.ok) return res.status(400).json({ ok: false, error: v.error })
      if (!admin) return res.status(503).json({ ok: false, error: 'No se ha podido guardar ahora. Prueba otra vez en un momento.' })
      const { error } = await admin.rpc('inscripcion_guardar', { p: v.dato })
      if (error) {
        // (Sin la migración pegada, la función no existe: error limpio. No se escribe el correo en el registro.)
        try {
          consola.error('[unete] no se pudo guardar:', String(error.message ?? error).slice(0, 200))
        } catch {
          /* nada más que hacer */
        }
        return res.status(503).json({ ok: false, error: 'No se ha podido guardar ahora. Prueba otra vez en un momento.' })
      }
      return res.json({ ok: true })
    } catch {
      return res.status(500).json({ ok: false, error: 'No se ha podido guardar ahora. Prueba otra vez en un momento.' })
    }
  })
}
