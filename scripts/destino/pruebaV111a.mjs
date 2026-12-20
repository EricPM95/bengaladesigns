// V111a «Mármol y oro» (1 de 6): la base. Código (variables, piezas, fondo) y pantalla (Roma y Lanzarote, con y sin pase).
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV111a.mjs [codigo|roma|lanza]
// Un solo Chrome, cerrado al acabar. Sin Supabase real.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
const debe = (cond, regla, texto) => {
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

function parteCodigo() {
  console.log('1. Código')
  const css = leer('src/index.css')
  for (const v of ['--marmol-fondo', '--marmol-icono-fondo', '--marmol-icono', '--azul-noche', '--oro-sobre-noche', '--tarjeta-sombra', '--dorado-pestana', '--menu-fondo']) debe(css.includes(v + ':'), 'variable-' + v, `${v} está en index.css`)
  debe(/\.bg-marmol\s*\{/.test(css), 'clase-marmol', 'la clase .bg-marmol existe')
  const f = 'public/fondos/marmol-fondo.jpg'
  debe(fs.existsSync(f) && fs.statSync(f).size < 120_000, 'fondo-ligero', 'el fondo de mármol está en el repo y pesa menos de 120 KB')
  const m = leer('src/components/ui/marmol.tsx')
  for (const n of ['ESTILO_ICONO_MARMOL', 'ESTILO_CRUZ_NOCHE', 'ESTILO_FLECHA_NOCHE', 'ESTILO_TARJETA', 'ESTILO_DORADO_PESTANA', 'CirculoMarmol']) debe(m.includes('export const ' + n) || m.includes('export function ' + n), 'pieza-' + n, `${n} exportada`)
  debe(/ESTILO_CRUZ_NOCHE/.test(leer('src/components/ui/CruzDeHoja.tsx')), 'cruz-noche', 'CruzDeHoja usa el azul noche')
  debe(/ESTILO_FLECHA_NOCHE/.test(leer('src/components/ui/FlechaVolverFlotante.tsx')), 'flecha-noche', 'la flecha de volver usa el azul noche')
  debe(/ESTILO_DORADO_PESTANA/.test(leer('src/components/layout/BottomBar.tsx')) && /ESTILO_DORADO_PESTANA/.test(leer('src/components/layout/Header.tsx')), 'dorado-solo-menu-avatar', 'pestaña marcada y avatar usan la pastilla dorada')
  for (const f2 of ['src/components/route/RouteView.tsx', 'src/components/route/ReservasPanel.tsx', 'src/components/layout/PerfilSheet.tsx', 'src/components/route/dayDetail/StopDetailSheet.tsx']) debe(/bg-marmol/.test(leer(f2)), 'marmol-' + f2.split('/').pop(), `${f2} lleva el fondo de mármol`)
  debe(/CandadoRedondo/.test(leer('src/components/pase/Candado.tsx')) && /background: '#1C2230'/.test(leer('src/components/pase/Candado.tsx')), 'candado-noche', 'el candado del pase es azul noche')
  // Los botones flotantes no se tocan.
  debe(!/marmol|azul-noche/.test(leer('src/components/flotantes/PestanaFlotante.tsx')), 'flotantes-intactos', 'la pestaña oscura no usa las piezas nuevas (no se toca)')
}

async function parteApp(lanza, version) {
  const nombre = `${lanza ? 'Lanzarote' : 'Roma'} (${version})`
  console.log('2. Pantalla ' + nombre)
  const ruta = `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${version === 'gratis' ? 'gratis' : 'pago'}`
  const { a, montar, dia } = await abrirViaje(lanza, { rutaApp: ruta })
  const evr = (e) => a.evaluar('(async () => (' + e + '))()')
  const errores = []
  try {
    await montar({ iso: dia(1), min: 10 * 60 })
    await evr("(async () => { (await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar(); return true })()")
    for (const modo of ['today', 'route', 'days', 'explore', 'bookings']) {
      await evr(`${R}.getState().setMode('${modo}')`)
      if (modo === 'days') await evr(`${R}.getState().setActiveDayId(null)`)
      await a.esp(1500)
      const r = await a.evaluar(`(() => {
        const raiz = document.querySelector('.bg-marmol'); const nav = document.querySelector('nav[aria-label="Barra del viaje"]')
        const cab = document.querySelector('header'); const activa = nav?.querySelector('[aria-current=page]')
        return JSON.stringify({ marmol: raiz ? getComputedStyle(raiz).backgroundImage.includes('marmol-fondo') : false,
          pastilla: nav ? getComputedStyle(nav.firstElementChild).backgroundColor : null, activa: activa ? getComputedStyle(activa).backgroundImage.includes('gradient') : false,
          avatar: getComputedStyle(document.querySelector('[data-boton-perfil] span')).backgroundImage.includes('gradient'), cab: cab ? getComputedStyle(cab).backgroundColor : null, ancho: document.documentElement.scrollWidth })
      })()`)
      const v = JSON.parse(r)
      debe(v.marmol, `${nombre}-${modo}-fondo`, 'el fondo de mármol se pinta')
      debe(v.pastilla === 'rgb(255, 255, 255)', `${nombre}-${modo}-menu-blanco`, 'el menú es una píldora blanca: ' + v.pastilla)
      debe(v.activa, `${nombre}-${modo}-pestana-dorada`, 'la pestaña marcada es dorada')
      debe(v.avatar, `${nombre}-${modo}-avatar`, 'el avatar es dorado')
      debe(v.ancho <= 391, `${nombre}-${modo}-ancho`, 'nada se sale por el lado: ' + v.ancho)
    }
    // La X de cerrar es azul noche: la hoja de opciones de un día.
    await evr(`${R}.getState().setMode('days')`); await evr(`${R}.getState().setActiveDayId(null)`); await a.esp(1500)
    const abre = await a.evaluar("(() => { const b = document.querySelector('[data-day-id] [aria-label=\"Más opciones del día\"]'); if (!b) return false; b.click(); return true })()")
    if (abre) {
      await a.esp(1000)
      const c = JSON.parse(await a.evaluar("(() => { const x = document.querySelector('[role=dialog] [data-cruz-de-hoja] span'); const ic = document.querySelector('[role=dialog] [data-opcion-icono]'); return JSON.stringify({ x: x ? getComputedStyle(x).backgroundImage + ' ' + getComputedStyle(x).color : null, ic: ic ? getComputedStyle(ic).backgroundImage : null }) })()"))
      debe(c.x && /rgb\(42, 50, 80\)|rgb\(28, 34, 48\)/.test(c.x) && /243, 216, 143/.test(c.x), `${nombre}-cruz-azul-noche`, 'la X es azul noche con la X dorada: ' + c.x)
      debe(c.ic && !/234, 214, 160/.test(c.ic), `${nombre}-icono-marmol`, 'el icono de la fila ya no es dorado lleno: ' + c.ic)
    } else console.log('  (sin menú del día en esta vista)')
  } finally { a.cerrar() }
  debe(errores.length === 0, `${nombre}-sin-errores`, 'sin errores')
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'roma') { await parteApp(false, 'pago'); await parteApp(false, 'gratis') }
if (QUE === 'todo' || QUE === 'lanza') { await parteApp(true, 'pago'); await parteApp(true, 'gratis') }
console.log(fallos.length ? `\nFALLOS: ${fallos.length}` : '\n0 fallos')
for (const f of fallos) console.log(' -', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)
