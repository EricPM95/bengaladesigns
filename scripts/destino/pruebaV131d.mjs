// V131d: el último día en DÍAS (coche y vuelo juntos y arriba, «muy justo», «libre hasta») y «cómo llegar» arriba de la caja LUGAR.
//   APP_URL=http://localhost:5187 node scripts/destino/pruebaV131d.mjs
//   Roma y Lanzarote, «nuestra ruta» y «la hago yo», sin pase y con él. CAPTURAS=carpeta deja fotos. Sin Supabase real. Un solo navegador cada vez.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { build } from 'esbuild'
import { pathToFileURL } from 'node:url'
import { abrir, R } from './_montajeV76_b.mjs'

const CAPTURAS = process.env.CAPTURAS
if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
let n = 0
let fallos = 0
const debe = (cond, texto) => {
  n++
  if (!cond) fallos++
  console.log(cond ? '  bien' : '  MAL', String(texto).slice(0, 600))
}

// Las cuentas, solas.
const salida = path.join(os.tmpdir(), `v131d_${process.pid}.mjs`)
await build({ entryPoints: ['src/lib/cocheJuntoAlVuelo.ts'], bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'error' })
const C = await import(pathToFileURL(salida).href)
debe(C.pastillaDeLaVuelta('15:30', '18:05', 'vuelo') === '2 h 35 antes del vuelo' && !C.vaMuyJusto('15:30', '18:05'), 'va bien: «2 h 35 antes del vuelo»')
debe(C.pastillaDeLaVuelta('18:00', '18:05', 'vuelo') === 'Muy justo · 5 min antes del vuelo' && C.vaMuyJusto('18:00', '18:05'), 'muy justo: «Muy justo · 5 min antes del vuelo»')
debe(!C.vaMuyJusto('17:05', '18:05') && C.vaMuyJusto('17:06', '18:05'), 'muy justo es menos de 1 hora')
debe(C.pastillaDeLaVuelta('15:30', null, 'vuelo') === 'Antes del vuelo', 'sin vuelo: «Antes del vuelo»')
debe(C.libreHastaConElCoche('15:45', ['15:30'], 30) === '15:00' && C.libreHastaConElCoche('15:00', ['18:00'], 30) === '15:00' && C.libreHastaConElCoche(null, ['15:30'], 30) === '15:00' && C.libreHastaConElCoche('15:00', [null], 30) === '15:00', '«libre hasta»: lo que llegue antes')

for (const lanza of (process.env.SOLO === 'lanza' ? [true] : [false, true])) {
  const x = await abrir(lanza)
  const { a, ev, montar } = x
  const IDA = lanza ? '2026-11-08' : '2026-10-17'
  const VUELTA = lanza ? '2026-11-13' : '2026-10-20'
  const aeropuerto = lanza ? 'Aeropuerto de Lanzarote' : 'Aeropuerto de Fiumicino'
  const coche = (mas) => ({ provider: 'Cicar', coche: 'Fiat 500', startDate: IDA, endDate: VUELTA, precio: null, lugarRecogida: aeropuerto, lugarDevolucion: aeropuerto, horaRecogida: '12:00', horaDevolucion: '15:30', ...mas })
  const cuenta = (s) => ev(`document.querySelectorAll(${JSON.stringify(s)}).length`)
  const texto = (s) => ev(`document.querySelector(${JSON.stringify(s)})?.innerText.replace(/\\n+/g, ' | ') ?? ''`)
  const foto = async (nombre, sel) => {
    if (!CAPTURAS) return
    await ev(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'start' }); return true })()`)
    await a.esp(700)
    await a.captura(`${CAPTURAS}/${lanza ? 'lanza' : 'roma'}_${nombre}.jpg`, 80)
  }
  // Los billetes del último día, de arriba abajo: coche, unión, vuelo (o «Falta tu vuelo»), «a tu manera».
  const orden = (sels) => ev(`(() => { const y = ${JSON.stringify(sels)}.map((s) => document.querySelector(s)?.getBoundingClientRect().top ?? null); return y.every((v, i) => v !== null && (i === 0 || v >= y[i - 1])) })()`)
  try {
    for (const aMano of [false, true]) {
      for (const pase of ['sin', 'con']) {
        const NOM = `${lanza ? 'lanza' : 'roma'} · ${aMano ? 'la hago yo' : 'nuestra ruta'} · ${pase} pase`
        console.log(NOM)
        const poner = async ({ mas = {}, ruta = {}, reservas = [], conCoche = true }) => {
          await montar({ modo: 'days', coche: conCoche ? coche(mas) : null, ruta, reservas })
          await ev(`(async () => { const s = ${R}; s.getState().setDevSimulatedTodayIso('2026-09-01'); if (${aMano}) s.setState((q) => ({ route: { ...q.route, planMode: 'manual' } })); const p = await import('/src/store/useSinPasePrueba.ts').catch(() => null); p?.useSinPasePrueba?.setState({ sinPase: ${pase === 'sin'}, leido: true }); return true })()`)
          await a.esp(900)
        }
        const abrirDia = async (cual) => {
          await ev(`(async () => { const s = ${R}; const r = s.getState().route; const d = ${JSON.stringify(cual)} === 'vuelta' ? r.days[r.days.length - 1] : r.days[0]; s.getState().setMode('days'); s.getState().setActiveDayId(d.id); return true })()`)
          await a.esp(2800)
        }
        const cifra = () => ev(`(() => { const e = [...document.querySelectorAll('*')].find((q) => q.children.length === 0 && /^libre hasta$/i.test((q.textContent || '').trim())); return e ? e.parentElement.innerText.replace(/\\s+/g, ' ') : '' })()`)
        // Con vuelo.
        await poner({})
        await abrirDia('vuelta')
        debe(await orden(['[data-coche-con="vuelta"]', '[data-union-coche]', '[data-billete-abre-ficha="vuelta"]']), `${NOM}: el coche arriba, unido al vuelo`)
        debe((await cuenta('[data-muy-justo]')) === 0 && /antes del vuelo/.test(await texto('[data-union-coche]')), `${NOM}: va bien (${await texto('[data-union-coche]')})`)
        const libre = await cifra()
        debe((lanza ? /15:15/ : /1[34]:\d\d|15:00/).test(libre), `${NOM}: «libre hasta» cuenta el coche de las 15:30 (${libre})`)
        const cab = await ev('document.body.innerText')
        debe(/Vuelves a casa/.test(cab) && /→/.test(cab) && /Día de viaje/.test(cab), `${NOM}: la cabecera dice de dónde a dónde y «Día de viaje» (${await ev("[...document.querySelectorAll('[data-viaje-del-dia], [data-titulo-del-dia]')].map((e) => e.innerText).slice(-4).join(' / ')")})`)
        debe(!/el día es tuyo/i.test(cab), `${NOM}: nunca «el día es tuyo»`)
        const manera = await texto('[data-ultimo-dia-manera]')
        if (manera) debe(/Tu vuelo sale/.test(manera), `${NOM}: «a tu manera» con la hora del vuelo (${manera.slice(0, 160)})`)
        await foto(`${aMano ? 'amano_' : ''}${pase}_con_vuelo`, '[data-coche-con="vuelta"]')
        // Muy justo.
        await poner({ mas: { horaDevolucion: '19:25' } })
        await abrirDia('vuelta')
        debe((await texto('[data-union-coche]')).includes('Muy justo · 5 min antes del vuelo') && (await cuenta('[data-muy-justo]')) === 1 && (await cuenta('[data-coche-cambia-hora]')) === 1, `${NOM}: muy justo en naranja con «Cambia la hora»`)
        await foto(`${aMano ? 'amano_' : ''}${pase}_muy_justo`, '[data-coche-con="vuelta"]')
        // Sin vuelo, y el coche se devuelve en otro sitio.
        await poner({ mas: { lugarDevolucion: 'A' }, ruta: { departureFlightTime: null, departureCodigo: null, departureCompania: null, departureOtraHora: null } })
        await abrirDia('vuelta')
        debe(await orden(['[data-coche-con="vuelta"]', '[data-union-coche]', '[data-falta-vuelo]']), `${NOM}: sin vuelo, el coche arriba, unido a «Falta tu vuelo de vuelta»`)
        debe((await texto('[data-union-coche]')) === 'Antes del vuelo', `${NOM}: la pastilla «Antes del vuelo»`)
        debe((await cuenta('[data-coche-evento="devuelve"]')) === 1, `${NOM}: el coche sale una sola vez`)
        debe((await cuenta('[data-ultimo-dia-manera] [data-ultimo-dia-invitacion], [data-ultimo-dia-manera] [data-ultimo-dia-texto]')) === 0, `${NOM}: sin vuelo, ninguna frase bajo el título`)
        debe(/\d\d:\d\d/.test(await cifra()), `${NOM}: sin vuelo, «libre hasta» sale del coche (${await cifra()})`)
        await foto(`${aMano ? 'amano_' : ''}${pase}_sin_vuelo`, '[data-coche-con="vuelta"]')
        // Un tren con un nombre de estación largo: «cómo llegar» arriba a la derecha de LUGAR.
        const TREN = { id: 'res-tren-largo', kind: 'tren', refId: 'res-tren-largo', name: 'Tren a Nápoles', placeNames: [], dateIso: IDA, dayNumber: null, time: '09:00', returnTime: '10:10', meetingPoint: null, locator: null, precio: null, noMueve: true, origen: 'Stazione di Roma Tiburtina Piazzale Est', destinoDeViaje: 'Napoli Centrale' }
        await poner({ reservas: [TREN], conCoche: false })
        await abrirDia('ida')
        const sitio = await ev(`(() => { const c = document.querySelector('[data-hoy-reserva-extra-id="res-tren-largo"] [data-caja-parada="lugar"]'); const i = c?.querySelector('[data-como-llegar]'); const g = c?.querySelector('[data-caja-grande]'); if (!c || !i || !g) return null; const cr = c.getBoundingClientRect(); const ir = i.getBoundingClientRect(); return { arriba: ir.bottom <= g.getBoundingClientRect().top + 6, derecha: cr.right - ir.right < 14, cabe: g.scrollWidth <= g.clientWidth + 1, alto: Math.round(cr.height) } })()`)
        debe(sitio && sitio.arriba && sitio.derecha && sitio.cabe, `${NOM}: cómo llegar arriba a la derecha de LUGAR (${JSON.stringify(sitio)})`)
        await foto(`${aMano ? 'amano_' : ''}${pase}_tren`, '[data-hoy-reserva-extra-id="res-tren-largo"]')
      }
    }
    debe(!a.errores?.length, `sin errores en la página (${(a.errores ?? []).slice(0, 2).join(' | ')})`)
  } finally {
    await a.cerrar()
  }
}

console.log(`${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
