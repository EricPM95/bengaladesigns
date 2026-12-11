// (V102a) Mide lo que se ve y lo que tarda al entrar con la base de mentira. Uso: APP_URL=… node scripts/destino/_v102a_medir.mjs [carpeta de capturas]
// Cada respuesta de la nube y de la API de mentira tarda LATENCIA ms (250 por defecto). No toca Supabase.
import fs from 'node:fs'
import { abrirConBaseFalsa } from './_v102a_baseFalsa.mjs'

const APP = process.env.APP_URL ?? 'http://localhost:5173'
const CAP = process.argv[2]
const latencia = Number(process.env.LATENCIA ?? 250)
if (CAP) fs.mkdirSync(CAP, { recursive: true })

for (const caso of (process.env.CASOS ?? 'google-nueva,email-nueva').split(',')) {
  const a = await abrirConBaseFalsa(APP, { latencia, google: caso === 'google-vieja' ? 'vieja' : 'nueva', hecho: true })
  let grabando = false
  try {
    if (!(await a.hasta("Boolean(document.querySelector('[data-entrar]'))", 120))) throw new Error('no sale la pantalla de entrar')
    await a.esp(2500)
    let desde
    if (caso.startsWith('email')) {
      await a.clic('[data-entrar-email]')
      await a.hasta("Boolean(document.querySelector('input[type=email]'))")
      await a.rellenar('input[type=email]', 'nueva@prueba.test')
      await a.clic('[data-boton-hoja="enviar-enlace"], [data-enviar-enlace], form button[type=submit]')
      await a.hasta("Boolean(document.querySelector('[data-codigo-email]'))")
      await a.rellenar('[data-codigo-email] input', '123456')
      desde = Date.now()
      await a.clic('[data-codigo-email] button[type=submit]')
    } else {
      desde = Date.now()
      await a.clic('[data-entrar-google]')
    }
    grabando = true
    const fotos = []
    const grabar = (async () => {
      for (let i = 0; grabando && i < 80; i++) {
        const t = Date.now() - desde
        if (CAP) {
          const r = await a.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 55 }).catch(() => null)
          if (r?.result?.data) fotos.push([t, r.result.data])
        }
        await a.esp(Math.max(0, 100 - (Date.now() - desde - t)))
      }
    })()
    await a.hasta(caso === 'google-vieja' ? "Boolean(document.querySelector('[role=dialog][aria-label=Perfil]'))" : "Boolean(document.querySelector('[data-bienvenida-primera-vez]'))", 60)
    await a.esp(3000)
    grabando = false
    await grabar
    const linea = await a.linea(desde)
    console.log(`\n== ${caso} (cada respuesta ${latencia} ms)`)
    for (const [t, q] of linea) console.log(`  ${String(t).padStart(6)} ms  ${q}`)
    console.log(`  peticiones tras entrar: ${a.base.peticiones.filter((p) => p.t >= desde).map((p) => p.ruta).join(' · ')}`)
    if (CAP) for (const [t, d] of fotos) fs.writeFileSync(`${CAP}/${caso}_${String(t).padStart(5, '0')}.jpg`, Buffer.from(d, 'base64'))
  } finally {
    a.cerrar()
  }
}
process.exit(0)
