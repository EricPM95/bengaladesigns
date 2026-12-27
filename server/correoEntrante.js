// (V128a) REENVIAR EL CORREO DE LA RESERVA. Resend recibe lo que llega a reservas@ y avisa aquí (webhook `email.received`, firmado con svix). Se pide el correo, se lee con la misma IA que
// [Subir reserva] y se guardan SOLO los datos del viaje en `reservas_por_correo` (migración 0114); la app los coloca. El correo no se guarda en ningún sitio ni se escribe en los registros.
// Supabase por correo recibido: cuenta_por_correo (1 fila), pases_de, contar lo de la última hora, los viajes de la cuenta (~3 columnas), 1 insert y 1 aviso. Unos 3 KB; nada en bucle.

import crypto from 'node:crypto'
import { LEER_BILLETE_SISTEMA, LEER_ENTRADA_SISTEMA, LEER_EXCURSION_SISTEMA, TIPO_DOCUMENTO_SUFIJO, limpiarLecturaBillete, limpiarLecturaEntrada, limpiarLecturaExcursion, limpiarTipoDocumento, tienePaseVigente, MODELO_LECTURA } from './billete/lectura.js'
import { LEER_ALOJAMIENTO_SISTEMA, limpiarLecturaAlojamiento } from './billete/lecturaAlojamiento.js'
import { LEER_COCHE_SISTEMA, limpiarLecturaCoche } from './billete/lecturaCoche.js'

export const MAX_CORREOS_POR_HORA = 10
export const REMITENTE = 'Jutrip <no-responder@jutrip.app>'
export const RESPONDER_A = 'soporte@jutrip.app'
const DIRECCION_APP = 'https://jutrip.app'
const API = 'https://api.resend.com/emails/receiving'
const MAX_TEXTO = 40_000
const MAX_PDF = 8 * 1024 * 1024
const TOLERANCIA_S = 5 * 60

/** La firma de svix: HMAC-SHA256 de «id.momento.cuerpo» con la parte de la clave que va tras «whsec_». Sin clave o sin firma buena, false. */
export function firmaBuena(cabeceras, cuerpo, clave, ahoraMs = Date.now()) {
  const id = cabeceras?.['svix-id']
  const momento = cabeceras?.['svix-timestamp']
  const firmas = cabeceras?.['svix-signature']
  if (!clave || !id || !momento || !firmas) return false
  if (!(Math.abs(ahoraMs / 1000 - Number(momento)) <= TOLERANCIA_S)) return false
  const esperada = crypto.createHmac('sha256', Buffer.from(String(clave).replace(/^whsec_/, ''), 'base64')).update(`${id}.${momento}.${cuerpo}`).digest()
  return String(firmas).split(' ').some((f) => {
    const [version, valor] = f.split(',')
    const dada = version === 'v1' && valor ? Buffer.from(valor, 'base64') : null
    return Boolean(dada) && dada.length === esperada.length && crypto.timingSafeEqual(dada, esperada)
  })
}

export const soloDireccion = (de) => (/<([^>]+)>/.exec(String(de ?? ''))?.[1] ?? String(de ?? '')).trim().toLowerCase()

/** Correos que no se contestan: los nuestros, las respuestas automáticas y los «no entregado» (así no hay bucles). */
export function esParaIgnorar(de, cabeceras = {}) {
  const dir = soloDireccion(de)
  if (!dir.includes('@') || /@([a-z0-9-]+\.)?jutrip\.app$/.test(dir) || /^(mailer-daemon|postmaster)@/.test(dir)) return true
  const h = Object.fromEntries(Object.entries(cabeceras ?? {}).map(([k, v]) => [k.toLowerCase(), String(v).toLowerCase()]))
  if (h['auto-submitted'] && h['auto-submitted'] !== 'no') return true
  return Boolean(h['x-autoreply'] || h['x-autorespond'] || /multipart\/report/.test(h['content-type'] ?? ''))
}

export const textoPlano = (html) => String(html ?? '')
  .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<img[^>]*>/gi, ' ')
  .replace(/<\/(p|div|tr|li|h\d|table)>|<br\s*\/?>/gi, '\n')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&euro;/g, '€')
  .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim()

const EXTRA = `
El texto es un CORREO reenviado: ignora la publicidad, las firmas y los avisos legales. Si la reserva la vende una agencia (Trip.com, eDreams…), "localizador" es el PNR de la aerolínea (6 caracteres), no el número de pedido de la agencia. Añade además "cancelado": true solo si el correo dice que ese viaje o reserva está cancelado; si no, false.`

const SISTEMAS = {
  alojamiento: [LEER_ALOJAMIENTO_SISTEMA, limpiarLecturaAlojamiento],
  coche: [LEER_COCHE_SISTEMA, limpiarLecturaCoche],
  entrada: [LEER_ENTRADA_SISTEMA, limpiarLecturaEntrada],
  excursion: [LEER_EXCURSION_SISTEMA, limpiarLecturaExcursion],
}
const DE_TRANSPORTE = ['vuelo', 'tren', 'bus', 'ferry']

/** Lee el correo: primero como billete (que además dice qué es); si es otra cosa, con las instrucciones de esa cosa. */
export async function leerElCorreo({ anthropic, modelo, extractJsonText, logCallCost }, contenido) {
  const pedir = async (sistema) => {
    const r = await anthropic.messages.create({ model: modelo, max_tokens: 1600, system: sistema + TIPO_DOCUMENTO_SUFIJO + EXTRA, messages: [{ role: 'user', content: contenido }] })
    logCallCost?.('read-email', r, modelo)
    return JSON.parse(extractJsonText(r.content.find((b) => b.type === 'text')?.text ?? ''))
  }
  const primero = await pedir(LEER_BILLETE_SISTEMA)
  const parece = limpiarTipoDocumento(primero?.tipo_documento)
  if (!parece || parece === 'otro' || DE_TRANSPORTE.includes(parece)) {
    const lectura = limpiarLecturaBillete(primero)
    const hayViaje = Boolean(lectura.fecha && (lectura.origen?.codigo || lectura.origen?.ciudad || lectura.numero))
    return hayViaje ? { tipo: DE_TRANSPORTE.includes(parece) ? parece : 'vuelo', lectura: { ...lectura, parece }, cancelado: primero?.cancelado === true } : null
  }
  const [sistema, limpiar] = SISTEMAS[parece]
  const crudo = await pedir(sistema)
  return { tipo: parece, lectura: { ...limpiar(crudo), parece }, cancelado: crudo?.cancelado === true }
}

/** Las fechas y los sitios de lo leído (para colocarlo en un viaje y para el aviso). */
export function datosDeLaLectura(tipo, l) {
  const fecha = l.fecha ?? l.entrada ?? l.fecha_recogida ?? l.fechaEntrada ?? null
  const ultima = l.tramos?.length ? l.tramos[l.tramos.length - 1].fecha : (l.salida ?? l.fecha_devolucion ?? fecha)
  const sitios = [l.origen?.ciudad, l.destino?.ciudad, ...(l.tramos ?? []).flatMap((t) => [t.origen?.ciudad, t.destino?.ciudad]), l.ciudad, l.direccion, l.nombre].filter(Boolean)
  return { fecha, ultima: ultima ?? fecha, sitios }
}

const plano = (s) => String(s ?? '').toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '')
const unDiaMas = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

/** ¿En qué viaje? El que nombre el asunto; si no, el único que cuadra con las fechas (y, con varios, el que además cuadra con el destino). Con varios o ninguno, null: lo elige la persona. */
export function elegirViaje(viajes, asunto, { fecha, ultima, sitios }) {
  const a = plano(asunto)
  const porAsunto = viajes.filter((v) => v.destino && a.includes(plano(v.destino)))
  if (porAsunto.length === 1) return porAsunto[0].id
  const porFechas = fecha ? viajes.filter((v) => v.inicio && v.fin && fecha <= unDiaMas(v.fin, 1) && (ultima ?? fecha) >= unDiaMas(v.inicio, -1)) : []
  if (porFechas.length === 1) return porFechas[0].id
  const porDestino = porFechas.filter((v) => sitios.some((s) => plano(s).includes(plano(v.destino))))
  return porDestino.length === 1 ? porDestino[0].id : null
}

const PALABRA = { vuelo: 'tu vuelo', tren: 'tu tren', bus: 'tu autobús', ferry: 'tu ferry', alojamiento: 'tu alojamiento', coche: 'tu coche', entrada: 'tu entrada', excursion: 'tu excursión' }
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const corta = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso ?? '') ? `${Number(iso.slice(8))} ${MES[Number(iso.slice(5, 7)) - 1]}` : '')

export function resumenDe(tipo, l) {
  const { fecha } = datosDeLaLectura(tipo, l)
  const ruta = l.origen?.ciudad && l.destino?.ciudad ? ` ${l.origen.ciudad} → ${l.destino.ciudad}` : l.nombre ? `: ${l.nombre}` : ''
  return `${PALABRA[tipo] ?? 'tu reserva'}${ruta}${corta(fecha) ? ` del ${corta(fecha)}` : ''}`
}
export const huellaDe = (tipo, l) => [tipo, l.localizador ?? '', datosDeLaLectura(tipo, l).fecha ?? '', l.numero ?? l.nombre ?? '', l.hora_salida ?? l.hora ?? ''].join('|').toLowerCase()
const horaDe = (l) => l.hora_salida ?? l.hora ?? null

const escapar = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
function correoDeRespuesta(para, asunto, parrafo, boton = true) {
  return {
    de: REMITENTE,
    responderA: RESPONDER_A,
    para,
    asunto,
    texto: `${asunto}\n\n${parrafo}${boton ? `\n\nAbrir Jutrip: ${DIRECCION_APP}` : ''}\n\n¿Dudas? ${RESPONDER_A}`,
    html: `<div style="font-family:Arial,sans-serif;color:#2A2318;max-width:460px"><h2>${escapar(asunto)}</h2><p>${escapar(parrafo)}</p>${boton ? `<p><a href="${DIRECCION_APP}" style="display:inline-block;background:#1C2230;color:#F3D88F;padding:12px 22px;border-radius:12px;text-decoration:none">Abrir Jutrip</a></p>` : ''}<p style="color:#8A857B;font-size:13px">¿Dudas? ${RESPONDER_A}</p></div>`,
  }
}

export function registrarRutaCorreoEntrante(app, deps) {
  const { express, admin, env = process.env, anthropic, logCallCost, extractJsonText, correo, cobroPara = async () => true, fetchFn = globalThis.fetch, ahora = () => new Date(), consola = console } = deps
  const modelo = deps.modeloLectura ?? MODELO_LECTURA

  const resend = async (ruta) => {
    const clave = env.RESEND_INBOUND_API_KEY || env.RESEND_API_KEY
    const r = await fetchFn(`${API}/${ruta}`, { headers: { Authorization: `Bearer ${clave}` } })
    if (!r.ok) throw new Error(`Resend ${r.status}${r.status === 401 ? ' (la clave no puede leer lo recibido: hace falta una con acceso completo)' : ''}`)
    return r.json()
  }
  const contestar = async (de, asunto, parrafo) => void (await correo.enviar(correoDeRespuesta(de, asunto, parrafo)))
  const avisar = (uid, clave, texto, trip) => admin.rpc('crear_aviso', { p_uid: uid, p_tipo: 'reserva_grupo', p_clave: clave, p_payload: { caso: 'correo', texto, trip_id: trip } })

  async function procesar(emailId, deAviso, asunto) {
    const carta = await resend(encodeURIComponent(emailId))
    const de = soloDireccion(carta.from || deAviso)
    if (esParaIgnorar(de, carta.headers)) return 'ignorado'
    const { data: uid, error } = await admin.rpc('cuenta_por_correo', { p_correo: de })
    if (error) throw new Error(`cuenta_por_correo: ${error.message}`)
    if (!uid) {
      await contestar(de, 'No encontramos tu cuenta', 'Reenvíalo desde el correo con el que entras en Jutrip, o añade este correo en Ajustes › Mis correos.')
      return 'sin_cuenta'
    }
    const desde = new Date(ahora().getTime() - 3_600_000).toISOString()
    const { count } = await admin.from('reservas_por_correo').select('id', { count: 'exact', head: true }).eq('user_id', uid).gte('creado_en', desde)
    if ((count ?? 0) >= MAX_CORREOS_POR_HORA) return 'limite'
    if ((await cobroPara(uid)) && !(await tienePaseVigente(admin, uid, ahora().toISOString().slice(0, 10)))) {
      await contestar(de, 'Leer reservas es del Pase', 'Con el Pase de tu destino leemos las reservas que nos reenvíes. Míralo en la app.')
      return 'sin_pase'
    }

    const texto = `Asunto: ${asunto || carta.subject || ''}\n\n${(carta.text || textoPlano(carta.html)).slice(0, MAX_TEXTO)}`
    const contenido = []
    const adjunto = (carta.attachments ?? []).find((a) => a.content_type === 'application/pdf')
    if (adjunto) {
      const a = await resend(`${encodeURIComponent(emailId)}/attachments/${encodeURIComponent(adjunto.id)}`)
      const bytes = a.download_url ? Buffer.from(await (await fetchFn(a.download_url)).arrayBuffer()) : null
      if (bytes && bytes.length <= MAX_PDF) contenido.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: bytes.toString('base64') } })
    }
    contenido.push({ type: 'text', text: `Año por defecto: ${ahora().getFullYear()}.\n\n${texto}` })
    const leido = await leerElCorreo({ anthropic, modelo, extractJsonText, logCallCost }, contenido)
    if (!leido) {
      await contestar(de, 'No hemos encontrado ninguna reserva en este correo', 'Reenvía el correo de la reserva tal cual te llegó, o súbela desde la app.')
      return 'sin_reserva'
    }
    const { tipo, lectura, cancelado } = leido

    const propios = await admin.from('trips').select('id, destino:route->>destination, inicio:route->answers->dateRange->>start, fin:route->answers->dateRange->>end').eq('traveler_id', uid)
    const unidos = await admin.from('trip_members').select('trips(id, destino:route->>destination, inicio:route->answers->dateRange->>start, fin:route->answers->dateRange->>end)').eq('user_id', uid)
    const viajes = [...(propios.data ?? []), ...(unidos.data ?? []).map((x) => x.trips).filter(Boolean)]
    const trip = elegirViaje(viajes, asunto || carta.subject, datosDeLaLectura(tipo, lectura))
    if (trip && typeof admin.rpc === 'function') {
      // El tope de 30 lecturas por viaje (0113); sin la migración, se deja pasar.
      const { data: cabe } = await admin.rpc('registrar_lectura_de_viaje', { p_trip: trip, p_limite: 30 })
      if (cabe === false) return 'limite_viaje'
    }

    const resumen = resumenDe(tipo, lectura)
    const huella = huellaDe(tipo, lectura)
    if (cancelado) {
      await avisar(uid, `correo:cancelado:${huella}`, lectura.compania ? `${lectura.compania} dice que ${resumen} está cancelado. Revísalo en Reservas.` : `Parece que ${resumen} está cancelado. Revísalo en Reservas.`, trip)
      return 'cancelado'
    }
    const { data: ya } = await admin.from('reservas_por_correo').select('id').eq('user_id', uid).eq('huella', huella).limit(1)
    if (ya?.length) {
      await avisar(uid, `correo:repetida:${huella}`, 'Esta reserva ya estaba en tu viaje.', trip)
      return 'repetida'
    }
    // (V128b §3) El mismo localizador y número con otra hora: es un cambio.
    const sinHora = `${huella.slice(0, huella.lastIndexOf('|'))}|`
    const { data: antes } = await admin.from('reservas_por_correo').select('lectura').eq('user_id', uid).like('huella', `${sinHora.replace(/[%_]/g, '\\$&')}%`).limit(1)
    const horaAntes = antes?.[0] ? horaDe(antes[0].lectura) : null
    const guardada = await admin.from('reservas_por_correo').insert({ user_id: uid, trip_id: trip, tipo, lectura, resumen, huella })
    if (guardada.error) throw new Error(`reservas_por_correo: ${guardada.error.message}`)
    const cambio = horaAntes && horaDe(lectura) && horaAntes !== horaDe(lectura) ? `Ha cambiado ${resumen}: ${horaAntes} → ${horaDe(lectura)}. Ábrelo en Reservas para actualizarlo.` : null
    await avisar(uid, `correo:${huella}`, cambio ?? (trip ? `Hemos leído ${resumen}. Ábrelo en Reservas para añadirlo.` : 'Tienes una reserva por colocar.'), trip)
    return 'guardada'
  }

  app.post('/api/correo-recibido', express.raw({ type: '*/*', limit: '1mb' }), async (req, res) => {
    const cuerpo = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : ''
    if (!firmaBuena(req.headers, cuerpo, env.RESEND_WEBHOOK_SECRET, ahora().getTime())) return res.status(401).json({ ok: false })
    if (!admin) return res.status(503).json({ ok: false })
    let aviso
    try {
      aviso = JSON.parse(cuerpo)
    } catch {
      return res.status(400).json({ ok: false })
    }
    if (aviso?.type !== 'email.received' || !aviso.data?.email_id) return res.json({ ok: true, que: 'nada' })
    try {
      if (esParaIgnorar(aviso.data.from)) return res.json({ ok: true, que: 'ignorado' })
      res.json({ ok: true, que: await procesar(aviso.data.email_id, aviso.data.from, aviso.data.subject) })
    } catch (error) {
      // Sin datos del correo en el registro. Con 500, Resend lo vuelve a intentar.
      consola.error('[correo-recibido]', error?.message ?? error)
      res.status(500).json({ ok: false })
    }
  })
}
