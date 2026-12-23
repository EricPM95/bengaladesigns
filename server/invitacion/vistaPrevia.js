/**
 * (V116a §5) LA VISTA PREVIA DEL ENLACE DE INVITACIÓN (WhatsApp, correo…; Design «Invitación · cómo llega el enlace»).
 *   GET /i/CÓDIGO                     → una página con las etiquetas `og:` («Eric te invita a su viaje a Roma» y su imagen) que abre la app en `/?invitacion=CÓDIGO`.
 *   GET /api/i/CÓDIGO/imagen.jpg      → la tarjeta de 1200 × 630 de ESE viaje: la foto del destino, su nombre, la pastilla de fechas y «JUTRIP».
 * Sin datos privados: solo el nombre de pila de quien invita, el destino y las fechas. Un código que no existe o anulado da la tarjeta genérica.
 * Las letras van dibujadas en `letras.js` (el servidor no tiene fuentes). No escribe nada.
 */
import { LETRAS } from './letras.js'

const ANCHO = 1200
const ALTO = 630
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const AZUL_NOCHE = '#1C2230'

const sinTildes = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const escapar = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
export const limpiarCodigo = (t) => {
  const c = String(t ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  return c.length >= 6 && c.length <= 16 ? c : null
}

/** «24 – 27 dic» / «30 dic – 2 ene»; sin fechas, ''. */
export function fechasDeLaTarjeta(inicio, fin) {
  const a = /^\d{4}-(\d{2})-(\d{2})/.exec(inicio ?? '')
  if (!a) return ''
  const b = /^\d{4}-(\d{2})-(\d{2})/.exec(fin ?? '') ?? a
  const d = (m) => Number(m[2])
  const mes = (m) => MESES[Number(m[1]) - 1] ?? ''
  if (inicio === fin || !fin) return `${d(a)} ${mes(a)}`
  return a[1] === b[1] ? `${d(a)} – ${d(b)} ${mes(b)}` : `${d(a)} ${mes(a)} – ${d(b)} ${mes(b)}`
}

export function tituloDeLaTarjeta(v) {
  if (!v?.destino) return 'Te han invitado a un viaje'
  return v.invitador ? `${v.invitador} te invita a su viaje a ${v.destino}` : `Te invitan a un viaje a ${v.destino}`
}

/** La página: la leen WhatsApp y compañía (no ejecutan el script); una persona pasa al momento a la app. */
export function paginaDeInvitacion({ codigo, vista, origen }) {
  const titulo = escapar(tituloDeLaTarjeta(vista))
  const destino = codigo ? `/?invitacion=${codigo}` : '/'
  const imagen = codigo ? `${origen}/api/i/${codigo}/imagen.jpg` : ''
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>${titulo}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="JUTRIP">
<meta property="og:title" content="${titulo}">
<meta property="og:url" content="${escapar(`${origen}/i/${codigo ?? ''}`)}">
<meta property="og:image" content="${escapar(imagen)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="${ANCHO}">
<meta property="og:image:height" content="${ALTO}">
<meta name="twitter:card" content="summary_large_image">
</head><body style="background:#F6F1E6;font-family:system-ui,sans-serif;text-align:center;padding:40px 16px">
<p><a href="${destino}" style="color:#6E5018">Abrir la invitación</a></p>
<script>location.replace(${JSON.stringify(destino)})</script>
</body></html>`
}

/** Una línea de texto como imagen transparente (letra a letra, con las de `letras.js`). */
async function linea(sharp, estilo, texto, espaciado = 0) {
  const e = LETRAS[estilo]
  const letras = [...texto].map((c) => e.letras[c] ?? e.letras[c.normalize('NFD')[0]] ?? e.letras[' '] ?? { a: e.tam * 0.3, png: '' })
  const ancho = Math.ceil(letras.reduce((s, l) => s + l.a + espaciado, 0) - espaciado) + e.margen * 2
  let x = 0
  const capas = []
  for (const l of letras) {
    if (l.png) capas.push({ input: Buffer.from(l.png, 'base64'), left: Math.round(x), top: 0 })
    x += l.a + espaciado
  }
  const png = await sharp({ create: { width: ancho, height: e.alto, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(capas).png().toBuffer()
  return { png, ancho, alto: e.alto, base: e.base, margen: e.margen }
}

/** La tarjeta de 1200 × 630 en JPEG. `foto`: los bytes de la foto del destino, o null (queda el azul noche). */
export async function imagenDeInvitacion({ destino, inicio, fin, foto }) {
  const { default: sharp } = await import('sharp')
  const base = foto
    ? sharp(foto).rotate().resize(ANCHO, ALTO, { fit: 'cover', position: 'attention' })
    : sharp({ create: { width: ANCHO, height: ALTO, channels: 3, background: AZUL_NOCHE } })
  const fechas = fechasDeLaTarjeta(inicio, fin)
  const capas = []
  const textoDeFechas = fechas ? await linea(sharp, 'fechas', fechas) : null
  const anchoPastilla = textoDeFechas ? textoDeFechas.ancho - textoDeFechas.margen * 2 + 52 : 0
  const marca = await linea(sharp, 'marca', 'JUTRIP', 10)
  const anchoMarca = marca.ancho - marca.margen * 2 + 48
  // Lo de siempre: el degradado oscuro a la izquierda y abajo, la pastilla clara de «JUTRIP» y la dorada de las fechas.
  capas.push({
    input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${ALTO}">
<defs><linearGradient id="i" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0A0804" stop-opacity=".66"/><stop offset=".65" stop-color="#0A0804" stop-opacity="0"/></linearGradient>
<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#0A0804" stop-opacity="0"/><stop offset="1" stop-color="#0A0804" stop-opacity=".45"/></linearGradient>
<linearGradient id="o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6E7BD"/><stop offset=".55" stop-color="#D9BC7C"/><stop offset="1" stop-color="#B58A2E"/></linearGradient></defs>
<rect width="${ANCHO}" height="${ALTO}" fill="url(#i)"/><rect width="${ANCHO}" height="${ALTO}" fill="url(#a)"/>
<rect x="${ANCHO - 48 - anchoMarca}" y="42" width="${anchoMarca}" height="56" rx="28" fill="#FFFDF8" fill-opacity=".92"/>
${textoDeFechas ? `<rect x="64" y="518" width="${anchoPastilla}" height="54" rx="27" fill="url(#o)"/>` : ''}
</svg>`),
    left: 0,
    top: 0,
  })
  capas.push({ input: marca.png, left: ANCHO - 48 - anchoMarca + 24 - marca.margen, top: 82 - marca.base })
  if (textoDeFechas) capas.push({ input: textoDeFechas.png, left: 64 + 26 - textoDeFechas.margen, top: 555 - textoDeFechas.base })
  if (destino) {
    let nombre = await linea(sharp, 'nombre', destino)
    const tope = ANCHO - 128
    let { png, base: linBase, margen } = nombre
    if (nombre.ancho > tope) {
      const k = tope / nombre.ancho
      png = await sharp(nombre.png).resize({ width: tope }).png().toBuffer()
      linBase = Math.round(nombre.base * k)
      margen = Math.round(nombre.margen * k)
    }
    capas.push({ input: png, left: Math.max(0, 64 - margen), top: (textoDeFechas ? 488 : 560) - linBase })
  }
  return base.composite(capas).jpeg({ quality: 82, mozjpeg: true }).toBuffer()
}

/** El viaje de un código: `admin` es el cliente con la clave de servicio. null si no existe, está anulada o no se puede leer. */
export async function viajeDeUnCodigo(admin, codigo) {
  if (!admin) return null
  // Supabase: SOLO cuando alguien pega o abre un enlace de invitación (y la respuesta se guarda 1 hora). Tres filas, < 1 KB.
  const { data: inv } = await admin.from('trip_invitations').select('trip_id, creada_por, anulada_en').eq('codigo', codigo).maybeSingle()
  if (!inv || inv.anulada_en) return null
  const [{ data: viaje }, { data: quien }] = await Promise.all([
    admin.from('trips').select('destino:route->>destination, inicio:route->answers->dateRange->>start, fin:route->answers->dateRange->>end').eq('id', inv.trip_id).maybeSingle(),
    admin.from('travelers').select('nombre').eq('id', inv.creada_por).maybeSingle(),
  ])
  if (!viaje?.destino) return null
  return { destino: viaje.destino, inicio: viaje.inicio ?? null, fin: viaje.fin ?? null, invitador: String(quien?.nombre ?? '').trim().split(/\s+/)[0] || null }
}

/** De dónde llega la petición (para las direcciones absolutas de las etiquetas y para pedir la foto). */
const origenDe = (req) => {
  const host = String(req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim()
  if (!/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return 'https://jutrip.app'
  const proto = /^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? 'http' : 'https'
  return `${proto}://${host}`
}

/** `viaje(codigo)` → los datos del viaje; `destinos()` → los curados (su foto de portada); `pedirFoto(url)` → bytes (cambiable en las pruebas). */
export function registrarVistaPrevia(app, { viaje, destinos, pedirFoto = async (url) => { const r = await fetch(url); return r.ok ? Buffer.from(await r.arrayBuffer()) : null } }) {
  // Tope por persona: 60 por minuto (que nadie pruebe códigos a ciegas).
  const usos = new Map()
  const pasa = (req) => {
    const ip = String(req.get('x-forwarded-for') || req.socket?.remoteAddress || '').split(',')[0].trim()
    const ahora = Date.now()
    if (usos.size > 2000) usos.clear()
    const u = usos.get(ip)
    if (!u || ahora - u.desde > 60_000) usos.set(ip, { desde: ahora, n: 1 })
    else u.n += 1
    return (usos.get(ip)?.n ?? 0) <= 60
  }
  const datos = async (codigo) => {
    try {
      return codigo ? await viaje(codigo) : null
    } catch {
      return null
    }
  }
  app.get(['/i/:codigo', '/api/i/:codigo'], async (req, res) => {
    const codigo = limpiarCodigo(req.params.codigo)
    const vista = pasa(req) ? await datos(codigo) : null
    res.set('Cache-Control', vista ? 'public, max-age=0, s-maxage=3600' : 'no-store')
    res.type('html').send(paginaDeInvitacion({ codigo, vista, origen: origenDe(req) }))
  })
  app.get('/api/i/:codigo/imagen.jpg', async (req, res) => {
    if (!pasa(req)) return res.status(429).end()
    const vista = await datos(limpiarCodigo(req.params.codigo))
    try {
      const curado = vista ? destinos().find((d) => sinTildes(d.nombre) === sinTildes(vista.destino)) : null
      const foto = curado?.portada ? await pedirFoto(`${origenDe(req)}${curado.portada}`).catch(() => null) : null
      const jpg = await imagenDeInvitacion({ destino: vista?.destino ?? '', inicio: vista?.inicio, fin: vista?.fin, foto })
      res.set('Cache-Control', vista && foto ? 'public, max-age=3600, s-maxage=3600' : 'no-store')
      res.type('image/jpeg').send(jpg)
    } catch (e) {
      console.warn('[invitacion] no se ha podido dibujar la tarjeta:', e?.message)
      res.status(500).end()
    }
  })
}
