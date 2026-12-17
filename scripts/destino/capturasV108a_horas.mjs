// V108a: SOLO capturas a 390 px (no es una prueba): el selector de horas con precio (y el de antes tachado) y la tarjeta de una actividad con descuento, con datos SIMULADOS
// (el sandbox de Civitatis no trae ningún descuento). Pinta las piezas reales de la app dentro de la página.
//   APP_URL=http://localhost:5173 node scripts/destino/capturasV108a_horas.mjs
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'

const CAP = path.resolve('docs/dias/V108a_capturas')
fs.mkdirSync(CAP, { recursive: true })
const a = await abrirApp(process.env.APP_URL ?? 'http://localhost:5173', { ruta: `/?cuentas=off&logros=off&apertura=0&civitatis=on&version=pago`, ancho: 390, alto: 844 })
try {
  for (let i = 0; i < 80 && !(await a.evaluar("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await a.esp(500)
  const monta = (que) => `(async () => {
    const React = (await import('/node_modules/.vite/deps/react.js')).default
    const { createRoot } = await import('/node_modules/.vite/deps/react-dom_client.js')
    ${que}
    return true
  })()`
  const js = `(async () => {
    const R = await import('/node_modules/.vite/deps/react.js'); const React = R.default ?? R
    const RD = await import('/node_modules/.vite/deps/react-dom_client.js'); const createRoot = RD.createRoot ?? RD.default?.createRoot
    const { HorasDeInicio } = await import('/src/components/route/reservas/HorasDeInicio.tsx')
    const { horasDeInicio } = await import('/src/lib/horasDeInicio.ts')
    const { EntradaDeLaFicha } = await import('/src/components/route/reservas/EntradaDeLaFicha.tsx')
    document.querySelectorAll('[data-capturas]').forEach((e) => e.remove())
    const fondo = document.createElement('div'); fondo.setAttribute('data-capturas', '1')
    fondo.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#F6EFE2;overflow:auto;padding:20px 16px'
    document.body.appendChild(fondo)
    const libres = [
      { hora: '10:00', plazas: null, aviso: null, precio: 45, original: 60 },
      { hora: '12:00', plazas: 3, aviso: 'Últimas 3 plazas', precio: 53, original: null },
      { hora: '16:30', plazas: null, aviso: null, precio: 53, original: null },
    ]
    const horas = horasDeInicio({ libres, delViaje: ['10:00', '12:00', '14:00', '16:30'], moneda: 'EUR', propia: null })
    const act = { id: 1, nombre: 'Coliseo, Foro y Palatino con Arena', gratis: false, desde: 45, original: 60, moneda: 'EUR', valoracion: 9.3, opiniones: 16210, fotos: { principal: null, galeria: [] }, incluye: ['Entrada preferente.'], noIncluye: [], cancelacion: 'Cancelación gratuita hasta 24 horas antes.', reservarHasta: null, duracion: '3 h', puntoDeEncuentro: null, idiomas: ['es'], url: 'https://www.civitatis.com/es/roma/', esGrupo: false, precioDinamico: true }
    const raiz = createRoot(fondo)
    raiz.render(React.createElement('div', null,
      React.createElement('p', { style: { font: "600 12px 'Geist Mono'", letterSpacing: '.08em', margin: '0 0 8px' } }, 'ACTIVIDAD CON DESCUENTO (DATOS SIMULADOS)'),
      React.createElement(EntradaDeLaFicha, { entrada: { nombre: act.nombre, incluye: null, desde: 45, url: act.url, civitatis: act }, abiertaDeFuera: false, onAlternar: () => {}, onReservar: null }),
      React.createElement('p', { style: { font: "600 12px 'Geist Mono'", letterSpacing: '.08em', margin: '24px 0 8px' } }, 'HORA DE INICIO · PRECIO DE CADA HORA (CALENDARIO)'),
      React.createElement(HorasDeInicio, { horas, elegida: '12:00', onElegir: () => {} }),
    ))
    return true
  })()`
  console.log('montar', await a.evaluar(js).catch((e) => String(e)))
  await a.esp(2500)
  console.log(await a.evaluar("document.querySelector('[data-capturas]')?.innerText.replace(/\\s+/g,' ').slice(0,500)"))
  await a.captura(path.join(CAP, 'tarjeta_descuento_y_horas_con_precio.jpg'))
} finally {
  a.cerrar()
}
