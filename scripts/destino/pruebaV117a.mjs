// (V117a) Civitatis: el enlace que sigue el viajero (aid, cmp, fechas, mercado) y el mínimo de personas. Sin red, sin Supabase y sin navegador.
//   node scripts/destino/pruebaV117a.mjs
import fs from 'node:fs'
import { enlaceDeReserva, mercadoDePais, ORIGENES_DE_RESERVA, ORIGEN_PATTERN, stampCivitatis } from '../../shared/affiliate/civitatis.js'
import { DESTINOS_CIVITATIS } from '../../shared/affiliate/civitatisDestinos.js'
import { fichaDeActividad, fichaCorta } from '../../server/civitatis/mapeo.js'
import { textoDelModulo } from './generarDestinosCivitatis.mjs'

let fallos = 0
const debe = (ok, id, texto) => {
  if (!ok) fallos++
  console.log(`${ok ? '  ok ' : 'FALLO'} ${id} · ${texto}`)
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const u = (url, o) => new URL(enlaceDeReserva(url, o))
const DIAS = { desde: '2027-02-08', hasta: '2027-02-12' }

// La forma que pide Civitatis.
const forma = enlaceDeReserva('https://www.civitatis.com/es/roma/', { origen: 'explorar', ...DIAS })
debe(forma === 'https://www.civitatis.com/es/roma/?aid=5206&cmp=jutrip_explorar&fromDate=2027-02-08&toDate=2027-02-12', 'forma', forma)
for (const o of ORIGENES_DE_RESERVA) debe(u('https://www.civitatis.com/es/roma/x/?cmp=jutrip', { origen: o }).searchParams.get('cmp') === `jutrip_${o}` && ORIGEN_PATTERN.test(`jutrip_${o}`), 'cmp', `jutrip_${o}`)
debe(u('https://www.civitatis.com/es/roma/x/', {}).searchParams.get('cmp') === 'jutrip', 'cmp-siempre', 'sin origen, `cmp=jutrip` (nunca sin cmp)')
debe(u('https://www.civitatis.com/es/roma/x/?aid=1', { origen: 'ficha' }).searchParams.get('aid') === '5206', 'aid', 'aid=5206 aunque traiga otro')
const unDia = u('https://www.civitatis.com/es/roma/x/', { origen: 'dias', desde: '2027-02-09', hasta: '2027-02-09' })
debe(unDia.searchParams.get('fromDate') === '2027-02-09' && unDia.searchParams.get('toDate') === '2027-02-09', 'un-dia', 'un día concreto va en las dos')
const sinFechas = u('https://www.civitatis.com/es/roma/x/?fromDate=2020-01-01', { origen: 'ficha' })
debe(!sinFechas.searchParams.has('fromDate') && !sinFechas.searchParams.has('toDate'), 'sin-fechas', 'sin fechas de viaje, sin fechas en el enlace')
// La búsqueda de un destino va a su página.
const busca = u('https://www.civitatis.com/es/buscar?q=Lanzarote', { origen: 'explorar', ...DIAS })
debe(busca.pathname === '/es/lanzarote/' && !busca.searchParams.has('q'), 'busqueda-destino', busca.toString())
debe(u('https://www.civitatis.com/es/buscar?q=Coliseo%20Roma', { origen: 'ficha' }).pathname === '/es/buscar', 'busqueda-sitio', 'la búsqueda de un sitio sigue siendo búsqueda')
// El mercado.
debe(['MX', 'AR', 'BR', 'PT', 'IT', 'US', 'ES', 'CO', null].map(mercadoDePais).join() === 'mx,ar,br,pt,it,en,es,es,es', 'mercado', 'país → es/en/it/pt/br/mx/ar')
debe(u('https://www.civitatis.com/es/roma/', { origen: 'explorar', mercado: 'en' }).pathname === '/en/rome/', 'en', '/en/rome/')
debe(u('https://www.civitatis.com/es/roma/', { origen: 'explorar', mercado: 'br' }).pathname === '/br/roma/', 'br', '/br/roma/')
debe(u('https://www.civitatis.com/es/roma/free-tour-roma/', { origen: 'ficha', mercado: 'mx' }).pathname === '/mx/roma/free-tour-roma/', 'mx', 'mx y ar: la misma dirección en su web')
debe(u('https://www.civitatis.com/es/roma/free-tour-roma/', { origen: 'ficha', mercado: 'en' }).pathname === '/es/roma/free-tour-roma/', 'en-actividad', 'una actividad en otro idioma no se inventa: se queda la de España')
debe(enlaceDeReserva('https://ecm.coopculture.it/', { origen: 'ficha', ...DIAS }) === 'https://ecm.coopculture.it/', 'otras-webs', 'lo que no es de la web de reservas no se toca')
debe(stampCivitatis(forma) === forma, 'sellar-no-pisa', 'volver a sellar no cambia el enlace')
// Cada destino con su nombre por idioma, sacado de sus datos.
debe(leer('shared/affiliate/civitatisDestinos.js').replace(/\r\n/g, '\n') === textoDelModulo(), 'generado', 'civitatisDestinos.js al día (generarDestinosCivitatis.mjs)')
for (const f of fs.readdirSync('data/pipeline_v2').filter((n) => n.endsWith('.json'))) {
  const n = JSON.parse(leer(`data/pipeline_v2/${f}`))?.excursions?.civitatis_nombres
  debe(n && ['es', 'en', 'it', 'pt', 'br', 'mx', 'ar'].every((i) => n[i]) && DESTINOS_CIVITATIS.some((d) => d.es === n.es), 'idiomas', `${f}: nombre del destino en los 7 idiomas`)
}
// El mínimo de personas, con M mayúscula.
debe(fichaDeActividad({ id: 1, title: 'X', MinimumPaxPerBooking: 2 }).minPasajeros === 2, 'minimo', '`MinimumPaxPerBooking` se lee')
debe(fichaDeActividad({ id: 1, title: 'X', MinimumPaxPerBooking: 0 }).minPasajeros === null, 'minimo-0', '0 = sin mínimo')
debe(fichaCorta({ id: 1, title: 'X', MinimumPaxPerBooking: 3 }).minPasajeros === 3, 'minimo-lista', 'la tarjeta de la lista también lo trae')
debe(/data-minimo-personas/.test(leer('src/components/route/reservas/EntradaDeLaFicha.tsx')), 'minimo-pantalla', 'la tarjeta de la actividad dice el mínimo')
// Las pantallas marcadas y los botones sin enlace.
for (const [f, m] of [['dayDetail/StopDetailSheet', 'data-cmp="ficha"'], ['reservas/EntradasYFreeTour', 'data-cmp="entradas"'], ['placeExplorer/PlaceExplorerScreen', 'data-cmp="explorar"'], ['dayDetail/DayDetailPanel', 'data-fecha-reserva'], ['reservas/EntradaCard', 'enlaceDelViaje']]) debe(leer(`src/components/route/${f}.tsx`).includes(m), 'marcas', `${f}: ${m}`)

console.log(fallos ? `\n${fallos} fallos` : '\n0 fallos')
process.exit(fallos ? 1 : 0)
