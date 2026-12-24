// V117b «Final del viaje y el libro»: la regla de cuándo termina el viaje, las horas de las notificaciones y del libro, y lo que no vuelve (código). Sin navegador.
//   node scripts/destino/pruebaV117b.mjs
import fs from 'node:fs'
import { llegadaDeLaVuelta, momentoDelFin, momentoDeLaNotificacionDelResumen, momentoDelLibro, momentoDelResumen, yaLlegoDeLaVuelta } from '../../shared/viaje/finDelViaje.js'
import { planDeEspera, quedaAlMovil } from '../../shared/avisos/avisosDeEspera.js'

let n = 0
const fallos = []
const debe = (cond, regla, texto = '') => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, texto)
  if (!cond) fallos.push(regla)
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const viaje = (extra = {}, destino = 'Roma') => ({ destination: destino, answers: { dateRange: { start: '2027-02-01', end: '2027-02-04' } }, days: [1, 2, 3, 4].map((d) => ({ dayNumber: d, stops: [] })), ...extra })
const ig = (a, b) => JSON.stringify(a) === JSON.stringify(b)

for (const destino of ['Roma', 'Lanzarote']) {
  const con = viaje({ departureFlightTime: '15:00', departureOtraHora: '17:05' }, destino)
  debe(ig(llegadaDeLaVuelta(con), { fecha: '2027-02-04', min: 17 * 60 + 5 }), `${destino}-llegada`, 'termina a la hora de llegada de la vuelta')
  debe(!yaLlegoDeLaVuelta(con, '2027-02-04', 17 * 60 + 4) && yaLlegoDeLaVuelta(con, '2027-02-04', 17 * 60 + 5), `${destino}-al-minuto`, 'ni un minuto antes')
  debe(ig(momentoDelResumen(con), { fecha: '2027-02-04', min: 18 * 60 + 5 }), `${destino}-resumen`, 'el resumen, 60 min después (18:05)')
  debe(ig(momentoDelLibro(con), { fecha: '2027-02-05', min: 18 * 60 + 5 }), `${destino}-libro`, 'el libro, 24 h después de la notificación')
  const sin = viaje({}, destino)
  debe(ig(momentoDelFin(sin), { fecha: '2027-02-05', min: 0 }), `${destino}-sin-vuelta`, 'sin vuelta: a las 00:00 del día siguiente')
  debe(ig(momentoDeLaNotificacionDelResumen(sin), { fecha: '2027-02-05', min: 9 * 60 }), `${destino}-sin-vuelta-9`, 'la notificación de noche pasa a las 9:00')
  const noche = viaje({ departureFlightTime: '22:30', departureOtraHora: '00:45' }, destino)
  debe(ig(llegadaDeLaVuelta(noche), { fecha: '2027-02-05', min: 45 }), `${destino}-llega-de-madrugada`, 'si llega pasada la medianoche, es del día siguiente')
  debe(ig(momentoDeLaNotificacionDelResumen(noche), { fecha: '2027-02-05', min: 9 * 60 }), `${destino}-madrugada-9`, 'a las 9:00')
  const escala = viaje({ departureFlightTime: '10:00', departureOtraHora: '12:00', departureEscalas: [{ salida: '13:00', llegada: '15:30' }] }, destino)
  debe(llegadaDeLaVuelta(escala)?.min === 15 * 60 + 30, `${destino}-escala`, 'con escalas, la llegada del último tramo')
  const plan = planDeEspera({ route: con, zona: 'Europe/Rome', zonaPersona: 'America/Mexico_City', ahora: new Date('2027-01-01T00:00:00Z') })
  const para = (t) => plan.find((a) => a.tipo === t)?.instante.toISOString()
  debe(para('espera_viaje') === '2027-02-05T00:05:00.000Z', `${destino}-zona-del-movil`, `el resumen a las 18:05 del móvil: ${para('espera_viaje')}`)
  debe(para('espera_libro') === '2027-02-06T00:05:00.000Z', `${destino}-libro-24h`, para('espera_libro'))
}
debe(quedaAlMovil('espera_libro') && quedaAlMovil('espera_viaje'), 'las-dos-van-al-movil')
debe(/estado\?\.phase !== 'after' && <BotonCamaraViaje/.test(leer('src/components/route/CamaraDeViajeGlobal.tsx')), 'sin-camara-despues')
debe(/abrirPase\(undefined, \{ comprar: true \}\)/.test(leer('src/components/logros/momentos/RecompensasTeEsperan.tsx')) && /Comprar el \$\{pase_\}/.test(leer('src/components/logros/momentos/RecompensasTeEsperan.tsx')), 'recompensas-comprar')
const libro = leer('src/components/libro/VentanaDelLibro.tsx')
for (const t of ['PRÓXIMAMENTE', 'Tu viaje merece un libro', 'JUBOOK', 'Tus recuerdos, convertidos en un libro único y personalizado.', 'Avísame cuando esté disponible', 'Te avisaremos ✨']) debe(libro.includes(t), 'libro-texto', t)
for (const f of ['public/libro/roma.webp', 'public/libro/lanzarote.webp']) debe(fs.existsSync(f) && fs.statSync(f).size < 150_000, 'libro-imagen', f)

console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)
