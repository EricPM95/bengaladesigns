// V130p: los restaurantes sin ficha, los subfiltros de cada destino y ni una nota de trabajo a la vista.
//   APP_URL=http://localhost:5187 node scripts/destino/pruebaV130p.mjs app
//   Roma y Lanzarote, «nuestra ruta» y «la hago yo». CAPTURAS=carpeta deja fotos. Sin Supabase real. Un solo navegador cada vez.
import fs from 'node:fs'
import { sinNotasDeTrabajo } from '../../shared/viaje/sinNotasDeTrabajo.js'
import { abrir, R } from './_montajeV76_b.mjs'

const CAPTURAS = process.env.CAPTURAS
if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
let n = 0
let fallos = 0
const debe = (cond, texto) => {
  n++
  if (!cond) fallos++
  console.log(cond ? '  bien' : '  MAL', String(texto).slice(0, 900))
}
const NOTAS = /sin confirmar|wanderlog|lanzarote3|coordenadas|tel[eé]fono/i

debe(!fs.existsSync('src/components/route/placeExplorer/RestaurantDetailSheet.tsx'), 'la ficha de restaurante ya no existe')
debe(sinNotasDeTrabajo('Ctra. Teguise-Yaiza, 2, La Geria. Teléfono 928 173 708. Coordenadas sin confirmar.') === 'Ctra. Teguise-Yaiza, 2, La Geria.', 'la dirección, sin teléfono ni notas')
debe(sinNotasDeTrabajo('sin confirmar.') === null, 'una reserva sin confirmar, nada')

for (const lanza of [false, true]) {
  const x = await abrir(lanza)
  const { a, ev, montar } = x
  const cuenta = (s) => ev(`document.querySelectorAll(${JSON.stringify(s)}).length`)
  const clic = (s) => ev(`(() => { const e = document.querySelector(${JSON.stringify(s)}); e?.scrollIntoView({ block: 'center' }); e?.click(); return Boolean(e) })()`)
  const textos = (s) => ev(`[...document.querySelectorAll(${JSON.stringify(s)})].map((e) => e.innerText.trim())`)
  const foto = async (nombre) => { if (CAPTURAS) await a.captura(`${CAPTURAS}/${lanza ? 'lanza' : 'roma'}_${nombre}.jpg`, 80) }
  const cerrarExplorador = () => clic('[data-titulo-explorador] ~ *, header button[aria-label="Cerrar"]')
  const comida = (t) => ev(`(async () => { const r = ${R}.getState().route; return r.days[1].meals.find((m) => m.mealTime === '${t}')?.chosenRestaurant?.name ?? null })()`)
  const abrirDia = async () => {
    await ev(`(async () => { const s = ${R}; s.getState().setMode('days'); s.getState().setActiveDayId(s.getState().route.days[1].id); return true })()`)
    await a.esp(3000)
  }
  try {
    for (const aMano of [false, true]) {
      const NOM = `${lanza ? 'lanza' : 'roma'} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`
      console.log(NOM)
      await montar({ modo: 'days', coche: null })
      await ev(`(async () => { const s = ${R}; s.getState().setDevSimulatedTodayIso('2026-09-01'); if (${aMano}) s.setState((q) => ({ route: { ...q.route, planMode: 'manual' } })); return true })()`)
      await a.esp(900)
      // ── EXPLORAR › Restaurantes ──
      await ev(`(async () => { ${R}.getState().setMode('explore'); return true })()`)
      await a.esp(2000)
      const abierto = await ev(`(() => { const b = [...document.querySelectorAll('[data-explorar-categorias] button')].find((e) => /Restaurantes|Dónde comer/i.test(e.innerText)); b?.click(); return Boolean(b) })()`)
      debe(abierto, `${NOM}: se abre EXPLORAR › Restaurantes`)
      await a.esp(3500)
      const cuantos = await cuenta('[data-restaurante]')
      debe(cuantos > 3, `${NOM}: salen las tarjetas nuevas (${cuantos})`)
      debe((await cuenta('[data-restaurante] img')) === 0, `${NOM}: sin fotos`)
      debe((await cuenta('[data-restaurante] [data-restaurante-ir]')) === cuantos, `${NOM}: todas con cómo llegar`)
      const botones = await textos('[data-restaurante-boton]')
      debe(botones.length === cuantos && botones.every((t) => t === 'Añadir'), `${NOM}: en EXPLORAR dice [Añadir] (${botones.slice(0, 3)})`)
      debe(await ev(`[...document.querySelectorAll('[data-restaurante-nombre]')].every((e) => e.scrollWidth <= e.clientWidth + 1)`), `${NOM}: ningún nombre cortado`)
      const chips = await ev(`[...document.querySelectorAll('button[aria-pressed]')].map((b) => b.innerText.trim())`)
      const deRoma = chips.filter((t) => /^(Trattoria|Pizza|Gelato|Café|Aperitivo|Street Food)$/.test(t))
      const deLanza = chips.filter((t) => /^(Canaria|Pescado y marisco|Tapas|Bodega)$/.test(t))
      debe(lanza ? deRoma.length === 0 && deLanza.length === 4 : deRoma.length === 6 && deLanza.length === 0, `${NOM}: los subfiltros son los del destino (${[...deRoma, ...deLanza].join(', ') || 'ninguno'})`)
      await foto(`${aMano ? 'amano_' : ''}explorar`)
      await clic('[data-restaurante] [data-restaurante-nombre]')
      await a.esp(1200)
      debe(!(await ev(`/Qué pedir|Por qué te lo recomendamos/i.test(document.body.innerText)`)) && !NOTAS.test(await ev(`document.body.innerText`)), `${NOM}: tocar la tarjeta no abre ficha, y sin notas de trabajo`)
      await clic('[data-restaurante-boton]')
      await a.esp(1500)
      debe(await ev(`/Para comer/.test(document.querySelector('[role=dialog]')?.innerText ?? '') && /Para cenar/.test(document.querySelector('[role=dialog]')?.innerText ?? '')`), `${NOM}: [Añadir] pregunta día y comida o cena`)
      // ── Desde una comida vacía y desde [Cambiar de restaurante] ──
      if (aMano) continue
      await montar({ modo: 'days', coche: null })
      await ev(`(async () => { const s = ${R}; s.getState().setDevSimulatedTodayIso('2026-09-01'); s.setState((q) => ({ route: { ...q.route, days: q.route.days.map((d) => ({ ...d, meals: d.meals.map((m) => ({ ...m, chosenRestaurant: undefined, recommendedRestaurant: undefined })) })) } })); return true })()`)
      await abrirDia()
      const hora = (await cuenta('[data-comida="comida"]')) ? 'comida' : 'cena'
      const t = hora === 'comida' ? 'lunch' : 'dinner'
      await clic(`[data-comida="${hora}"] [data-comida-boton]`)
      await a.esp(3500)
      const vacios = await textos('[data-restaurante-boton]')
      debe(vacios.length > 0 && vacios.every((b) => b === 'Añadir'), `${NOM}: desde [Ver restaurantes] dice [Añadir] (${vacios.slice(0, 2)})`)
      debe((await cuenta(`[data-restaurante-icono="${hora}"]`)) === vacios.length, `${NOM}: el icono es el de la ${hora}`)
      await foto('desde_ver')
      await clic('[data-restaurante-boton]')
      await a.esp(1500)
      const primero = await comida(t)
      debe(Boolean(primero) && (await cuenta('[data-restaurante]')) === 0, `${NOM}: lo pone directo en esa ${hora} (${primero})`)
      await clic(`[data-comida="${hora}"] [data-comida-boton]`)
      await a.esp(3500)
      const cambiar = await textos('[data-restaurante-boton]')
      debe(cambiar.length > 0 && cambiar.every((b) => b === 'Elegir'), `${NOM}: desde [Cambiar de restaurante] dice [Elegir] (${cambiar.slice(0, 2)})`)
      await ev(`(() => { [...document.querySelectorAll('[data-restaurante]')].find((e) => e.dataset.restaurante !== ${JSON.stringify(primero)}).querySelector('[data-restaurante-boton]').click(); return true })()`)
      await a.esp(1500)
      const segundo = await comida(t)
      debe(segundo !== primero && (await ev(`/(Cena|Comida) cambiada: .+ en vez de /.test(document.body.innerText) && /Deshacer/.test(document.body.innerText)`)), `${NOM}: sustituye, con su aviso y [Deshacer] (${primero} → ${segundo})`)
      await foto('cambiada')
    }
    debe(!a.errores?.length, `sin errores en la página (${(a.errores ?? []).slice(0, 2).join(' | ')})`)
  } finally {
    await a.cerrar()
  }
}

console.log(`${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
