// (V128b) «Mis correos»: añadir otro correo desde el que reenviar reservas, y confirmarlo con el enlace que le llega (caduca a las 24 h). El código del enlace no lo puede leer la app.
// Supabase: al añadir o reenviar, 1 lectura de 1 fila y 1 escritura; al confirmar, lo mismo. Menos de 1 KB.

import crypto from 'node:crypto'
import { REMITENTE, RESPONDER_A } from './correoEntrante.js'

export const CADUCA_MS = 24 * 3_600_000
export const ESPERA_ENTRE_ENVIOS_MS = 3 * 60_000
export const MAX_CORREOS = 5
const VALIDO = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/

const pagina = (titulo, texto) => `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title><body style="font-family:Arial,sans-serif;background:#F7F2E7;color:#2A2318;text-align:center;padding:60px 24px"><h1>${titulo}</h1><p>${texto}</p><p><a href="https://jutrip.app" style="color:#8E6820">Abrir Jutrip</a></p></body></html>`

export function registrarRutasMisCorreos(app, deps) {
  const { admin, quienEs, tokenDe, correo, ahora = () => new Date(), origen = 'https://jutrip.app' } = deps

  app.post('/api/mis-correos', async (req, res) => {
    if (!admin) return res.status(503).json({ error: 'Ahora mismo no se puede.' })
    const usuario = await quienEs(admin, tokenDe(req))
    if (!usuario || usuario.is_anonymous === true) return res.status(401).json({ error: 'Entra en tu cuenta.' })
    const nuevo = String(req.body?.correo ?? '').trim().toLowerCase()
    if (!VALIDO.test(nuevo) || nuevo.length > 120) return res.status(400).json({ error: 'Ese correo no está bien escrito.' })
    if (nuevo === String(usuario.email ?? '').toLowerCase()) return res.status(400).json({ error: 'Ese es el correo de tu cuenta.' })
    const { data: mios, error } = await admin.from('mis_correos').select('id, correo, confirmado_en, enviado_en').eq('user_id', usuario.id)
    if (error) return res.status(503).json({ error: 'Ahora mismo no se puede.' })
    const ya = (mios ?? []).find((c) => c.correo === nuevo)
    if (ya?.confirmado_en) return res.json({ ok: true, confirmado: true })
    if (ya && ahora().getTime() - Date.parse(ya.enviado_en) < ESPERA_ENTRE_ENVIOS_MS) return res.status(429).json({ error: 'Te lo acabamos de enviar. Espera unos minutos.' })
    if (!ya && (mios ?? []).length >= MAX_CORREOS) return res.status(400).json({ error: `Como mucho ${MAX_CORREOS} correos.` })
    const codigo = crypto.randomBytes(24).toString('hex')
    const fila = { codigo, enviado_en: ahora().toISOString() }
    const guardado = ya ? await admin.from('mis_correos').update(fila).eq('id', ya.id) : await admin.from('mis_correos').insert({ user_id: usuario.id, correo: nuevo, ...fila })
    if (guardado.error) return res.status(503).json({ error: 'Ahora mismo no se puede.' })
    const enlace = `${origen}/api/mis-correos/confirmar?c=${codigo}`
    await correo.enviar({
      de: REMITENTE,
      responderA: RESPONDER_A,
      para: nuevo,
      asunto: 'Confirma este correo en Jutrip',
      texto: `Para reenviar reservas desde este correo, confírmalo aquí (caduca en 24 horas):\n${enlace}\n\nSi no has sido tú, no hagas nada.`,
      html: `<p>Para reenviar reservas desde este correo, confírmalo (caduca en 24 horas):</p><p><a href="${enlace}">Confirmar este correo</a></p><p>Si no has sido tú, no hagas nada.</p>`,
    })
    res.json({ ok: true })
  })

  app.get('/api/mis-correos/confirmar', async (req, res) => {
    const codigo = String(req.query?.c ?? '')
    const caducado = () => res.status(410).send(pagina('Este enlace ha caducado', 'Vuelve a Ajustes › Mis correos y pide otro.'))
    if (!admin || !/^[a-f0-9]{48}$/.test(codigo)) return caducado()
    const { data } = await admin.from('mis_correos').select('id, correo, enviado_en').eq('codigo', codigo).maybeSingle()
    if (!data || ahora().getTime() - Date.parse(data.enviado_en) > CADUCA_MS) return caducado()
    const { error } = await admin.from('mis_correos').update({ confirmado_en: ahora().toISOString(), codigo: '' }).eq('id', data.id)
    if (error) return res.status(409).send(pagina('No se ha podido confirmar', 'Ese correo ya está confirmado en otra cuenta.'))
    res.send(pagina('Correo confirmado', 'Ya puedes reenviar reservas desde este correo a reservas@jutrip.app.'))
  })
}
