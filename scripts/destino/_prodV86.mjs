// V86: comprueba que jutrip.app carga en modo iPhone (390x844): la raíz pinta algo y no hay pantalla de error. Un Chrome, cerrado al acabar.
import { abrirApp } from './_enLaApp.mjs'
const a = await abrirApp('https://jutrip.app', { ancho: 390, alto: 844, ruta: '/', sinEsperarRoot: true, baseFija: true, esperaFija: 8 })
try {
  const t = await a.evaluar("document.body.innerText.slice(0, 200).replace(/\s+/g, ' ')")
  const n = await a.evaluar("document.getElementById('root')?.children.length ?? 0")
  console.log('texto:', t, '| hijos de #root:', n)
  await a.captura('docs/dias/V86_capturas/produccion_iphone.jpg')
  process.exitCode = n > 0 && !/Algo ha ido mal/i.test(t) ? 0 : 1
} finally { a.cerrar() }
