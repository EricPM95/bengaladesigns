// Captura «Actividades» de la página del destino (390 px). Uso: node _conCola.mjs node _v104b_cap_actividades.mjs [--lanza] <carpeta> <prefijo>
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
const lanza = process.argv.includes('--lanza')
const [carpeta, prefijo] = process.argv.filter((x) => !x.startsWith('--')).slice(2)
fs.mkdirSync(carpeta, { recursive: true })
const v = await abrirViaje(lanza, { rutaApp: '/?cuentas=off&logros=off&apertura=0&version=completa' })
const { a } = v
try {
  await a.evaluar(`(async () => { const s = (${R}).getState(); s.setActiveDayId(null); s.setMode('route'); return true })()`)
  await a.esp(2500)
  await a.evaluar("(() => { document.querySelector('[data-duracion-del-viaje]')?.closest('button')?.click(); return true })()")
  for (let i = 0; i < 40 && !(await a.evaluar("Boolean(document.querySelector('[data-actividad]'))")); i++) await a.esp(500)
  await a.esp(2500)
  const info = await a.evaluar(`JSON.stringify([...document.querySelectorAll('[data-actividad]')].map((e) => e.innerText.replace(/\\s+/g, ' ')))`)
  console.log(info)
  await a.evaluar("(() => { document.querySelector('[data-actividades]')?.scrollIntoView({ block: 'start' }); return true })()")
  await a.esp(1500)
  await a.captura(`${carpeta}/${prefijo}.jpg`)
} finally { await a.cerrar() }
