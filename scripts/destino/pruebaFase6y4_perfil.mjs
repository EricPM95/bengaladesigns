// La prueba de la Tanda 6y4, punto 15: el Perfil y «la foto vuela al Perfil». Al día con la 10N4: hay UN solo Perfil (el nuevo); con los logros apagados es el mismo sin lo de los logros (antes comprobaba el viejo, con su mapa y su pastilla de «viaje abierto»).
//   node scripts/destino/pruebaFase6y4_perfil.mjs        (con el servidor de la app encendido; por defecto http://localhost:8787, o API_URL=...)
// Pinta con el código de verdad de la app (react-dom/server, empaquetado con esbuild; ver _ssr.mjs). Da fallo si:
//   A. el Perfil sin logros no es el nuevo sin lo de los logros: cabecera «PERFIL» y ✕, «Hola, <em>Viajero</em>», su pasaporte de este móvil, «Mis viajes» con su número, cada viaje con su fecha y sus fotos,
//      «Créditos» y [+ Nuevo viaje] al final del todo, queda código del Perfil viejo, o sale EXP / vitrina / billete (con 0, 1 y 6 viajes);
//   C. las cifras («1 país · 4 lugares · 14 días») no salen de los viajes de verdad;
//   D. el álbum de un viaje lleva filtros, selectores o títulos por día o por lugar; no junta TODAS las fotos en una cuadrícula; la gratis lleva [Añadir fotos] o la de pago no;
//   E. la foto no vuela al Perfil: no se dispara una vez por foto añadida (ni al cargar ni al borrar), con «reducir movimiento» hace algo más que el saltito, o con el botón tapado no espera.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { prepararSSR } from './_ssr.mjs'

const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const require = createRequire(import.meta.url)

const { M, ponerVersion } = await prepararSSR('scripts/destino/_6y4_perfil_entrada.tsx', {
  piezasFalsas: [
    { filtro: /map\/StopsMapView$/, exporta: 'StopsMapView' },
  ],
})
const { createElement, renderToStaticMarkup, PerfilSheet, CuerpoConLogros, TarjetaDeViaje, CuadriculaDeFotos, ordenDelAlbum, diaParaFotoSuelta, TarjetaRecuerdos, cifrasDelPerfil, resumenDeViaje, textoDeFotos, viajesDelPerfil, fotoVuela, usePerfilUi, useRouteStore, useSyncStore } = M
const consolaError = console.error
console.error = (...a) => (/useLayoutEffect|Warning:/.test(String(a[0])) ? undefined : consolaError(...a))
const aTexto = (html) => html.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, '\n').replace(/&amp;/g, '&').replace(/\s*\n\s*/g, '\n')

/* ---------------- Viajes de prueba (fechas lejanas para que la prueba no dependa del día en que se corre) ---------------- */
const parada = (id, name, lat, lng) => ({ id, name, coordinates: { lat, lng }, time: '10:00', durationMinutes: 60, category: 'monumento', tags: [] })
const dia = (id, n, city, pais, paradas) => ({ id, dayNumber: n, city, countryCode: pais, title: `Día ${n}`, stops: paradas, meals: [] })
const ruta = (id, destino, ciudades, rango) => ({
  id,
  destination: destino,
  country: 'X',
  origin: 'Madrid',
  days: ciudades.map(([ciudad, pais, lat, lng], i) => dia(`${id}d${i + 1}`, i + 1, ciudad, pais, [parada(`${id}s${i}`, `Sitio ${id}-${i}`, lat, lng)])),
  answers: { dateRange: { start: rango[0], end: rango[1] }, days: ciudades.length },
  transportContext: {},
  intensity: 3,
  createdAt: '2026-09-01T10:00:00Z',
})
const guardado = (route, n) => ({ id: `fila-${n}`, route, bookings: {}, wishlist: [], uiState: { mode: 'route', activeDayId: null }, generationState: null })
const TODOS = [
  guardado(ruta('v1', 'Roma', [['Roma', 'it', 41.9, 12.49], ['Roma', 'it', 41.89, 12.48]], ['2031-10-13', '2031-10-14']), 1),
  guardado(ruta('v2', 'Roma y Florencia', [['Roma', 'it', 41.9, 12.49], ['Florencia', 'it', 43.77, 11.25]], ['2031-12-05', '2031-12-06']), 2),
  guardado(ruta('v3', 'Madrid', [['Madrid', 'es', 40.41, -3.7], ['Madrid', 'es', 40.42, -3.69]], ['2031-05-01', '2031-05-02']), 3),
  guardado(ruta('v4', 'Nueva York', [['Nueva York', 'us', 40.71, -74.0], ['Nueva York', 'us', 40.75, -73.98]], ['2031-11-01', '2031-11-02']), 4),
  guardado(ruta('v5', 'Tokio', [['Tokio', 'jp', 35.68, 139.69], ['Tokio', 'jp', 35.7, 139.7]], ['2032-03-01', '2032-03-02']), 5),
  guardado(ruta('v6', 'Lisboa', [['Lisboa', 'pt', 38.72, -9.14], ['Lisboa', 'pt', 38.71, -9.13]], ['2031-09-01', '2031-09-02']), 6),
]
const estadoBase = useRouteStore.getState()
function pinta({ n, albumDe = null, version = 'gratis', open = true, guardados = TODOS, vista = 'viaje', hoy = null }) {
  ponerVersion(version)
  useSyncStore.setState({ savedTrips: guardados.slice(0, n), activeTripId: null })
  useRouteStore.setState({ ...estadoBase, route: null, dev_simulated_today_iso: hoy })
  usePerfilUi.setState({ abierto: open, albumDe, vista })
  return renderToStaticMarkup(createElement(PerfilSheet, { open, onClose() {} }))
}

/* ---------------- A. El Perfil (Tanda 10N4: UN solo Perfil, el nuevo; con los logros apagados, sin lo de los logros) ---------------- */
const fuentePerfil = leer('src/components/layout/PerfilSheet.tsx')
const fuenteCuerpo = leer('src/components/logros/pantallas/perfil/CuerpoConLogros.tsx')
const pintaCuerpo = (n, fotos = null) => {
  const viajes = viajesDelPerfil(TODOS.slice(0, n), null, '2031-01-01')
  return renderToStaticMarkup(createElement(CuerpoConLogros, { viajes, fotos, rutaAbiertaId: null, onAbrirAlbum() {}, onAbrirViaje() {} }))
}
for (const n of [0, 1, 6]) {
  let html = ''
  let marco = ''
  try {
    ponerVersion('gratis')
    html = pintaCuerpo(n, new Map(TODOS.slice(0, n).map((g) => [g.route.id, 3])))
    marco = pinta({ n })
  } catch (error) {
    debe(false, 'A', `con ${n} viajes el Perfil falla: ${error.message}`)
    continue
  }
  const t = aTexto(html)
  // La cáscara de la pantalla: «PERFIL» y la ✕, «Créditos» y [+ Nuevo viaje] al final del todo.
  // 10N5: sin título «PERFIL»; la cabecera lleva solo los Ajustes y la ✕.
  // (V93c §2) Sin cabecera ni ✕: los Ajustes van en la tarjeta «Hola» y se sale con el menú de abajo.
  debe(/data-ajustes/.test(html) && /data-menu-del-perfil/.test(marco) === n > 0, 'A', `con ${n} viajes: faltan los Ajustes, o el menú no está (con viajes) o sobra (sin viajes)`)
  debe(!/aria-label="Cerrar el Perfil"/.test(marco), 'A', `con ${n} viajes: sigue saliendo la ✕ (V93c: fuera)`)
  const iCred = marco.indexOf('>Créditos<')
  const iNuevo = marco.indexOf('data-anadir-viaje')
  debe(iCred > 0 && iNuevo > iCred && marco.slice(iNuevo, marco.indexOf('data-menu-del-perfil')).indexOf('<button') === -1, 'A', `con ${n} viajes: «Créditos» y el [+] flotante no están al final del todo, en ese orden`)
  // (V37) antes → ahora → decisión de Eric (V31, Design «Boton Mas» versión C): el círculo del [+] pasó de 64 a 72 px (`BotonMas.tsx`); la prueba seguía pidiendo 64.
  debe(/width:72px;height:72px/.test(marco.slice(iNuevo - 300, iNuevo + 800)), 'A', `con ${n} viajes: el [+] flotante no es el círculo de 72 px del diseño (V31)`)
  // El cuerpo SIN logros: el perfil nuevo sin EXP, vitrina ni billete.
  // (V120b §1) los nombres se enseñan en mayúsculas.
  debe(/data-cabecera-sin-logros/.test(html) && /Hola, <em>VIAJERO<\/em>/.test(html), 'A', `con ${n} viajes y sin logros: falta «Hola, <em>Viajero</em>» en la cabecera del perfil nuevo`)
  // (V97d: mientras carga, la hoja enseña la pantalla de carga; los Ajustes se miran en el cuerpo, donde van desde la V93c.)
  debe(/data-editar-perfil/.test(html) && /data-ajustes/.test(html), 'A', `con ${n} viajes y sin logros: faltan la foto que se toca y los Ajustes`)
  debe(!/data-vitrina-del-perfil|data-nivel-y-rango|data-titulo-del-perfil|data-cabecera-con-marco|Mi vitrina|Nivel \d|billete|sorteo|data-abrir-vitrina|data-anadir-viaje-previo|data-viajes-de-antes/i.test(html), 'A', `con ${n} viajes y sin logros: sale algo de los logros (EXP, vitrina, billete, título o «Añadir un viaje que ya hiciste»)`)
  debe(/data-abrir-pasaporte/.test(html) && /disabled/.test(html.match(/<button[^>]*data-abrir-pasaporte[^>]*>/)?.[0] ?? html.match(/<button[^>]*disabled[^>]*data-abrir-pasaporte[^>]*>/)?.[0] ?? ''), 'A', `con ${n} viajes y sin logros: falta «Mi pasaporte» (de este móvil, sin abrir el de los logros)`)
  const c = cifrasDelPerfil(viajesDelPerfil(TODOS.slice(0, n), null, '2031-01-01'))
  debe(new RegExp(`${c.paises} ${c.paises === 1 ? 'país' : 'países'} · ${c.lugares} ${c.lugares === 1 ? 'destino' : 'destinos'}`).test(t.replace(/\n/g, ' ')), 'A', `con ${n} viajes: el pasaporte no dice «${c.paises} países · ${c.lugares} destinos» de los viajes guardados`)
  // (V93c §3) Sin ningún viaje, «Mis viajes» no sale.
  debe((n === 0 ? !/Mis viajes/.test(t) : /Mis viajes/.test(t)) && (n === 0 || new RegExp(`data-numero-de-viajes[^>]*>Ver todos \\(${n}\\)<`).test(html)), 'A', `con ${n} viajes: «Mis viajes» no lleva su número (${n})`)
  debe(!/Pronto podrás/.test(html) && !/Pronto podrás/.test(fuentePerfil), 'A', `con ${n} viajes: sigue «Pronto podrás guardar tus viajes en tu cuenta»`)
  debe(!/>Abierto</.test(html), 'A', `con ${n} viajes: sale la pastilla «Abierto», que ya no existe`)
  const filas = html.match(/data-viaje-del-perfil="/g) ?? []
  debe(filas.length === n, 'A', `con ${n} viajes se pintan ${filas.length} tarjetas`)
  const lista = viajesDelPerfil(TODOS.slice(0, n), null, '2031-01-01')
  // (V113l) las cifras «2 días · 2 paradas» van en su fila, con el número y la unidad separados.
  for (const v of lista) debe(t.includes(v.destino) && t.includes(v.cuando) && t.replace(/\n/g, ' ').includes(`${v.dias} ${v.dias === 1 ? 'día' : 'días'}`) && !/\d fotos/.test(t), 'A', `con ${n} viajes: la tarjeta de «${v.rotulo}» no lleva el destino y su fecha (sin pastilla de fotos desde la 10N5)`)
  if (n === 0) debe(!/Aún no tienes viajes/.test(t), 'A', 'con 0 viajes sigue el hueco «Aún no tienes viajes guardados…» (V93c: fuera)')
}
// Un solo Perfil: el código del viejo ya no existe.
debe(!/cuerpoDeSiempre|CabeceraDeSiempre|FilaDeViaje|MapaMisViajes/.test(fuentePerfil), 'A', 'PerfilSheet todavía lleva código del Perfil viejo (cuerpoDeSiempre, CabeceraDeSiempre, FilaDeViaje, MapaMisViajes o una rama por logrosActivos)')
for (const f of ['CabeceraDeSiempre', 'FilaDeViaje', 'MapaMisViajes', 'CifrasDelMapa']) debe(!fs.existsSync(`src/components/perfil/${f}.tsx`), 'A', `${f}.tsx sigue existiendo (es del Perfil viejo)`)
debe(!/'Abierto'|>Abierto</.test(leer('src/components/logros/pantallas/perfil/TarjetaDeViaje.tsx').replace(/\/\*[\s\S]*?\*\//g, '')), 'A', 'la tarjeta del viaje todavía escribe «Abierto»')
debe(/createPortal\(/.test(fuentePerfil) && /<CuerpoConLogros /.test(fuentePerfil), 'A', 'el Perfil no pinta el cuerpo único (CuerpoConLogros)')
debe(/if \(!conLogros \|\| perfilInicial/.test(fuenteCuerpo) && /logrosActivos\(\)/.test(fuenteCuerpo), 'A', 'sin logros el perfil pediría datos de logros al servidor (el efecto no se salta con los logros apagados)')

/* ---------------- A2. La tarjeta de cada viaje: fotos y fecha ---------------- */
{
  const v1 = resumenDeViaje(TODOS[0].route, TODOS[0], '2031-01-01')
  const fila = (fotos, abierto = false) => renderToStaticMarkup(createElement(TarjetaDeViaje, { viaje: v1, fotos, enCurso: false, abierto, onAbrir() {}, onAbrirViaje() {} }))
  // 10N5: fuera la pastilla de las fotos de la tarjeta.
  debe(!/\d+ fotos?/.test(aTexto(fila(155))) && !/Sin fotos/.test(aTexto(fila(0))), 'A', 'la tarjeta todavía lleva la pastilla de fotos (10N5: fuera)')
  debe(!/data-fotos-del-viaje/.test(fila(null)), 'A', 'mientras se cuentan las fotos, la tarjeta enseña un «Sin fotos» falso')
  debe(!/>Abierto</.test(fila(3, true)) && !/>Abierto</.test(fila(3, false)), 'A', 'la pastilla «Abierto» no debería existir')
  debe(aTexto(fila(3)).includes('13 – 14 oct 2031') && aTexto(fila(3)).replace(/\n/g, ' ').includes('2 días'), 'A', 'la tarjeta no lleva su fecha («13 – 14 oct 2031 · 2 días»)')
  debe(textoDeFotos(0) === 'Sin fotos' && textoDeFotos(1) === '1 foto' && textoDeFotos(155) === '155 fotos', 'A', 'textoDeFotos')
}

/* ---------------- C. Las cifras del pasaporte local (países y ciudades de los viajes guardados) ---------------- */
{
  const cincoRoma = [1, 2, 3, 4, 5].map((n) => guardado(ruta(`r${n}`, 'Roma', [['Roma', 'it', 41.9, 12.49], ['Roma', 'it', 41.89, 12.48]], [`2031-0${n}-10`, `2031-0${n}-11`]), n))
  const viajesRoma = viajesDelPerfil(cincoRoma, null, '2031-01-01')
  const c5 = cifrasDelPerfil(viajesRoma)
  debe(c5.paises === 1 && c5.lugares === 1 && c5.dias === 10, 'C', `5 viajes de 2 días a Roma: «1 país · 1 lugar · 10 días» y sale ${c5.paises} · ${c5.lugares} · ${c5.dias}`)
  const c6 = cifrasDelPerfil(viajesDelPerfil(TODOS, null, '2031-01-01'))
  debe(c6.paises === 5 && c6.lugares === 6 && c6.dias === 12, 'C', `6 viajes (IT, IT, ES, US, JP, PT; Roma, Florencia, Madrid, Nueva York, Tokio, Lisboa; 2 días cada uno): 5 · 6 · 12 y sale ${c6.paises} · ${c6.lugares} · ${c6.dias}`)
  const c0 = cifrasDelPerfil([])
  debe(c0.paises === 0 && c0.lugares === 0 && c0.dias === 0, 'C', 'sin viajes, las cifras deberían ser 0 · 0 · 0')
  const conVuelta = ruta('w', 'Roma', [['Roma', 'it', 41.9, 12.49], ['Roma', 'it', 41.89, 12.48]], ['2031-01-01', '2031-01-02'])
  conVuelta.days.push({ ...dia('wd3', 3, 'Madrid', 'es', []), isReturnLeg: true })
  debe(cifrasDelPerfil(viajesDelPerfil([guardado(conVuelta, 8)], null, '2031-01-01')).dias === 2, 'C', 'el día suelto de la vuelta cuenta en las cifras')
}

/* ---------------- D. El álbum de un viaje: sin filtros ni títulos, todas las fotos juntas ---------------- */
{
  const F_ = (id, dayNumber, stopName, t) => ({ id, tripId: 'v1', dayId: `v1d${dayNumber}`, dayNumber, stopName, storagePath: `p/${id}`, width: 1, height: 1, bytes: 1, createdAt: `2031-10-13T10:00:0${t}Z`, url: 'https://x/grande', urlMin: `https://x/min-${id}` })
  const mezcla = [F_('a', 3, 'Plaza de España', 1), F_('b', 1, 'Panteón', 2), F_('c', 1, null, 3), F_('d', 3, 'Fontana de Trevi', 4), F_('e', 2, 'Vaticano', 5), F_('f', 1, 'Coliseo', 6), F_('g', 1, 'Una que ya no está', 7)]
  const html = renderToStaticMarkup(createElement(CuadriculaDeFotos, { fotos: mezcla }))
  const t = aTexto(html)
  debe((html.match(/<ul/g) ?? []).length === 1 && (html.match(/<li/g) ?? []).length === 7, 'D', 'las 7 fotos no están todas juntas en UNA cuadrícula')
  debe(!/<h[1-6]/.test(html), 'D', 'la cuadrícula lleva títulos (por día o por lugar)')
  debe(!/Coliseo|Panteón|Vaticano|Fontana|Plaza de España|Una que ya no está|Día \d|Lun |Mar |Mié /.test(t), 'D', `la cuadrícula enseña nombres de paradas o días: ${t.replace(/\n/g, ' ').slice(0, 200)}`)
  debe(/grid-cols-3/.test(html) && /src="https:\/\/x\/min-a"/.test(html) && !/src="https:\/\/x\/grande"/.test(html), 'D', 'la cuadrícula no es de 3 columnas con la copia pequeña de cada foto')
  debe(ordenDelAlbum(mezcla).map((f) => f.id).join('') === 'bcfgead', 'D', `el orden del álbum (por día y hora): ${ordenDelAlbum(mezcla).map((f) => f.id).join('')} (esperado bcfgead)`)

  for (const version of ['gratis', 'completa']) {
    // (V118a §1) Tocar un viaje abre SU PÁGINA a pantalla completa; el álbum (V115b §2) se abre desde ella.
    const pagina = pinta({ n: 6, albumDe: 'v1', version })
    debe(/role="dialog"[^>]*aria-label="Viaje a Roma"/.test(pagina) && /class="fixed inset-0 /.test(pagina) && /data-pagina-del-viaje="antes"/.test(pagina), 'D', `${version}: la página del viaje no es pantalla completa`)
    debe(/aria-label="Volver"/.test(pagina) && aTexto(pagina).includes('13 – 14 oct 2031') && /Abrir el viaje/.test(aTexto(pagina)), 'D', `${version}: la página del viaje no lleva volver, su fecha y [Abrir el viaje]`)
    const h = pinta({ n: 6, albumDe: 'v1', version, vista: 'album' })
    const x = aTexto(h)
    debe(/role="dialog"[^>]*aria-label="Viaje a Roma"/.test(h) && /class="fixed inset-0 /.test(h), 'D', `${version}: el álbum no es pantalla completa`)
    debe(/<header[\s\S]*?aria-label="Volver al viaje"[\s\S]*?‹[\s\S]*?<\/header>/.test(h), 'D', `${version}: falta la flecha de volver del álbum`)
    debe(/<h2[^>]*>Álbum · (<!-- -->)?Roma<\/h2>/.test(h) && x.includes('13 – 14 oct 2031'), 'D', `${version}: el álbum no lleva el título «Álbum · Roma» y su fecha`)
    debe(/Ver todas/.test(x) && /Ver por lugar/.test(x), 'D', `${version}: el álbum no lleva [Ver todas] / [Ver por lugar]`)
    debe(!/<select/.test(h) && !/Todo el día|Parada a la que añadir|Día al que añadir|Una foto por parada/.test(h + x), 'D', `${version}: el álbum lleva selectores`)
    debe(!/Abrir este viaje|paradas/.test(x), 'D', `${version}: el álbum lleva más que el título, la fecha y las fotos (resumen o [Abrir este viaje])`)
    debe(!/data-mis-viajes/.test(h) && !/aria-label="Perfil"/.test(h), 'D', `${version}: con el álbum abierto sigue pintada la lista (y su mapa)`)
    // (V116a §2) fotos desde el primer día del viaje; (V114a) sin límite ni diferencia por el pase.
    debe(!/Añadir foto/.test(x), 'D', `${version}: antes del viaje el álbum ofrece [Añadir fotos]`)
    const durante = pinta({ n: 6, albumDe: 'v1', version, vista: 'album', hoy: '2031-10-13' })
    debe(/Añadir fotos/.test(aTexto(durante)) && /aria-label="Añadir fotos"/.test(durante), 'D', `${version}: desde el primer día el álbum no lleva [Añadir fotos]`)
  }
  // Todas las fotos van al mismo viaje: el botón de la de pago lleva el id del viaje del álbum y NO una parada.
  const fuenteAlbum = leer('src/components/perfil/AlbumDeViaje.tsx')
  debe(/tripId=\{viaje\.id\}/.test(fuenteAlbum) && /stopName=\{null\}/.test(fuenteAlbum), 'D', 'las fotos del álbum no van al viaje del álbum, sin parada')
  // Por dentro siguen guardándose con día y parada (la gratis las cuenta por parada).
  const fuenteFotos = leer('src/lib/fotosViaje.ts')
  debe(/day_number: args\.dayNumber/.test(fuenteFotos) && /stop_name: args\.stopName/.test(fuenteFotos) && /export function modoDeFoto/.test(fuenteFotos), 'D', 'las fotos ya no se guardan con su día y su parada por dentro')
  // El día al que se apuntan las del álbum de pago.
  const hoy = new Date()
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1)
  const manana = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1)
  const enMarcha = ruta('em', 'Roma', [['Roma', 'it', 41.9, 12.49], ['Roma', 'it', 41.89, 12.48], ['Roma', 'it', 41.88, 12.47]], [iso(ayer), iso(manana)])
  debe(diaParaFotoSuelta(enMarcha, [], true)?.dayNumber === 2, 'D', 'con el viaje en marcha, las fotos del álbum no se apuntan al día de hoy')
  debe(diaParaFotoSuelta(TODOS[0].route, [], true)?.dayNumber === 1, 'D', 'con el viaje fuera de fechas, las fotos del álbum no se apuntan al día 1')
  const suelta = (dayNumber) => ({ dayNumber, stopName: null })
  debe(diaParaFotoSuelta(TODOS[0].route, [suelta(1)], false)?.dayNumber === 2, 'D', 'gratis: la foto suelta no salta el día que ya tiene la suya (una foto sin parada por día)')
  debe(diaParaFotoSuelta(TODOS[0].route, [suelta(1), suelta(2)], false)?.dayNumber === 2, 'D', 'gratis, todos los días completos: debería cambiar la de un día (no inventar un día)')
  debe(diaParaFotoSuelta(TODOS[0].route, [{ dayNumber: 1, stopName: 'Coliseo' }], false)?.dayNumber === 1, 'D', 'gratis: la foto de una parada ocupa el sitio de la parada, no el del día')
  debe(diaParaFotoSuelta(TODOS[0].route, [suelta(1), suelta(1), suelta(1)], true)?.dayNumber === 1, 'D', 'de pago no se salta nada (sin límite)')
  // «Guarda tus recuerdos» sube las fotos desde aquí mismo, al mismo viaje (en la gratis ya no hay [Añadir fotos] en el álbum).
  for (const version of ['gratis', 'completa']) {
    ponerVersion(version)
    useRouteStore.setState({ ...estadoBase, route: TODOS[0].route })
    const th = renderToStaticMarkup(createElement(TarjetaRecuerdos, { route: TODOS[0].route }))
    debe((th.match(/<input[^>]*type="file"/g) ?? []).length === 5, 'D', `${version}: «Guarda tus recuerdos» debería tener 5 selectores de foto (V114a: 4 casillas y [Subir mis fotos]) y tiene ${(th.match(/<input[^>]*type="file"/g) ?? []).length}`)
    debe((th.match(/aria-label="Subir mis fotos"/g) ?? []).length === 4 && /Subir mis fotos/.test(aTexto(th)) && /dashed/.test(th), 'D', `${version}: «Guarda tus recuerdos» perdió sus 4 casillas de rayas o [Subir mis fotos]`)
  }
}

/* ---------------- E. La foto vuela al Perfil ---------------- */
{
  const { lanzarFoto, crearCola, puntoDeSalida, botonDelPerfil, DURACION_VUELO_MS, SONDEO_TAPADO_MS, ESPERA_MAXIMA_MS, MAXIMO_VUELOS_A_LA_VEZ, DESFASE_MS, ATRIBUTO_BOTON_PERFIL } = fotoVuela
  debe(DURACION_VUELO_MS === 800 && ATRIBUTO_BOTON_PERFIL === 'data-boton-perfil', 'E', 'el vuelo debería durar unos 0,8 s y buscar el botón marcado con data-boton-perfil')

  function crearEntorno({ tapado = false, reducir = false, hayBoton = true, clic = null } = {}) {
    const estado = { tapado, ahora: 1000, timers: [], puestas: [], animaciones: [], quitadas: 0, saltos: 0, soltadas: 0 }
    const boton = {
      attrs: {},
      getBoundingClientRect: () => ({ left: 300, top: 10, width: 44, height: 44 }),
      contains: (x) => x === boton,
      setAttribute(k, v) { this.attrs[k] = v },
      removeAttribute(k) { delete this.attrs[k] },
      animate() { estado.saltos++; return {} },
    }
    const documento = {
      querySelectorAll: () => (hayBoton ? [boton] : []),
      elementFromPoint: () => (estado.tapado ? { tapa: true } : boton),
      createElement: () => ({
        style: {},
        setAttribute() {},
        remove() { estado.quitadas++ },
        animate(frames, opciones) {
          const a = { frames, opciones, onfinish: null }
          estado.animaciones.push(a)
          return a
        },
      }),
      body: { appendChild: (el) => estado.puestas.push(el) },
    }
    const entorno = {
      document: documento,
      ancho: 375,
      alto: 812,
      reducirMovimiento: reducir,
      ultimoClic: clic,
      ahora: () => estado.ahora,
      esperar: (fn, ms) => { estado.timers.push({ fn, en: estado.ahora + ms }) },
    }
    const avanzar = (ms) => {
      const fin = estado.ahora + ms
      for (;;) {
        estado.timers.sort((a, b) => a.en - b.en)
        const sig = estado.timers[0]
        if (!sig || sig.en > fin) break
        estado.timers.shift()
        estado.ahora = Math.max(estado.ahora, sig.en)
        sig.fn()
      }
      estado.ahora = fin
    }
    return { entorno, estado, boton, avanzar }
  }
  const lanzar = (e, retraso = 0) => fotoVuela.lanzarFoto('blob:foto', e.entorno, () => { e.estado.soltadas++ }, retraso)

  // 1. Libre: sale una miniatura, vuela 0,8 s encogiéndose y desvaneciéndose, y el botón da su saltito al llegar.
  {
    const e = crearEntorno({ clic: { caja: { left: 20, top: 400, width: 60, height: 60 }, momento: 1000 } })
    lanzar(e)
    debe(e.estado.puestas.length === 1 && e.estado.animaciones.length === 1, 'E', 'con el botón libre, la miniatura no sale a la vez')
    const a = e.estado.animaciones[0]
    debe(a.opciones.duration === 800, 'E', `el vuelo dura ${a.opciones.duration} ms, no 800`)
    const ultimo = a.frames[a.frames.length - 1]
    debe(ultimo.opacity === 0 && /scale\(0\.15\)/.test(ultimo.transform) && /translate\(322px, 32px\)/.test(ultimo.transform), 'E', `la miniatura no acaba pequeña, invisible y sobre el botón del Perfil: ${JSON.stringify(ultimo)}`)
    debe(/translate\(50px, 430px\)/.test(a.frames[1].transform), 'E', `la miniatura no sale de donde se pulsó: ${a.frames[1].transform}`)
    debe(e.estado.saltos === 0, 'E', 'el botón salta antes de que llegue la foto')
    a.onfinish()
    debe(e.estado.quitadas === 1 && e.estado.saltos === 1, 'E', 'al llegar la foto no se quita la miniatura y el botón no da su saltito')
    e.avanzar(1500)
    debe(e.estado.soltadas === 1, 'E', 'no se suelta la URL local de la miniatura al acabar')
  }
  // 2. «Reducir movimiento»: solo el saltito, sin miniatura ni vuelo.
  {
    const e = crearEntorno({ reducir: true })
    lanzar(e)
    debe(e.estado.puestas.length === 0 && e.estado.animaciones.length === 0, 'E', 'con «reducir movimiento» sale la miniatura o hay vuelo')
    debe(e.estado.saltos === 1, 'E', 'con «reducir movimiento» el botón no da su saltito')
    e.avanzar(1500)
    debe(e.estado.soltadas === 1, 'E', 'con «reducir movimiento» no se suelta la URL local')
  }
  // 3. Botón tapado por una hoja: espera, y cuando se cierra la hoja, vuela.
  {
    const e = crearEntorno({ tapado: true })
    lanzar(e)
    e.avanzar(5000)
    debe(e.estado.puestas.length === 0 && e.estado.saltos === 0, 'E', 'con el botón tapado por una hoja, la foto vuela igualmente (debería esperar)')
    debe(e.estado.soltadas === 0, 'E', 'con el botón tapado se suelta la miniatura antes de tiempo')
    e.estado.tapado = false
    e.avanzar(SONDEO_TAPADO_MS + 10)
    debe(e.estado.puestas.length === 1, 'E', 'al cerrarse la hoja, la foto no vuela')
    e.estado.animaciones[0].onfinish()
    debe(e.estado.saltos === 1, 'E', 'tras esperar, el botón no da su saltito')
  }
  // 3b. Tapado y «reducir movimiento»: espera también, y luego solo el saltito.
  {
    const e = crearEntorno({ tapado: true, reducir: true })
    lanzar(e)
    e.avanzar(2000)
    debe(e.estado.saltos === 0, 'E', 'tapado + reducir movimiento: el saltito sale con la hoja encima')
    e.estado.tapado = false
    e.avanzar(SONDEO_TAPADO_MS + 10)
    debe(e.estado.saltos === 1 && e.estado.puestas.length === 0, 'E', 'tapado + reducir movimiento: al cerrarse la hoja solo debería haber el saltito')
  }
  // 4. Sin botón en pantalla: espera y, pasado el máximo, se rinde y suelta la URL.
  {
    const e = crearEntorno({ hayBoton: false })
    lanzar(e)
    e.avanzar(ESPERA_MAXIMA_MS - 1000)
    debe(e.estado.soltadas === 0, 'E', 'sin botón, se rinde demasiado pronto')
    e.avanzar(3000)
    debe(e.estado.soltadas === 1 && e.estado.puestas.length === 0, 'E', 'sin botón, pasado el máximo no se rinde y suelta la URL')
  }
  // 5. Cancelar (la app se cierra): no vuela nada después.
  {
    const e = crearEntorno({ tapado: true })
    const cancelar = lanzar(e)
    cancelar()
    e.estado.tapado = false
    e.avanzar(2000)
    debe(e.estado.puestas.length === 0 && e.estado.soltadas === 1, 'E', 'una foto cancelada vuela igualmente o no suelta su URL')
  }
  // 6. Varias fotos seguidas: desfase de 120 ms entre ellas, tope de vuelos a la vez.
  {
    const cola = crearCola()
    const retrasos = Array.from({ length: MAXIMO_VUELOS_A_LA_VEZ + 2 }, () => cola.pedir())
    debe(retrasos.slice(0, MAXIMO_VUELOS_A_LA_VEZ).every((r, i) => r === i * DESFASE_MS) && retrasos.slice(MAXIMO_VUELOS_A_LA_VEZ).every((r) => r === null), 'E', `la cola no escalona de 120 en 120 ms ni respeta el tope de ${MAXIMO_VUELOS_A_LA_VEZ}: ${retrasos}`)
    cola.liberar()
    debe(cola.pedir() !== null, 'E', 'al acabar un vuelo no se libera su hueco')
    const e = crearEntorno()
    lanzar(e, 240)
    debe(e.estado.puestas.length === 0, 'E', 'la tercera foto de una tanda sale sin esperar su desfase')
    e.avanzar(250)
    debe(e.estado.puestas.length === 1, 'E', 'la tercera foto de una tanda no sale tras su desfase')
  }
  // 7. De dónde sale: del último pulsado, y si no hay (o es viejo), del centro.
  debe(puntoDeSalida(null, 0, 375, 812).x === 187.5 && puntoDeSalida({ caja: { left: 0, top: 0, width: 10, height: 10 }, momento: 0 }, 60000, 375, 812).y === 406, 'E', 'sin clic reciente la miniatura no sale del centro de la pantalla')
  {
    const e = crearEntorno()
    debe(botonDelPerfil(e.entorno.document, 375, 812)?.caja.left === 300, 'E', 'no encuentra el botón del Perfil marcado')
    debe(crearEntorno({ hayBoton: false }).entorno.document.querySelectorAll().length === 0 && botonDelPerfil(crearEntorno({ hayBoton: false }).entorno.document, 375, 812) === null, 'E', 'sin botón debería devolver null')
  }
}

/* ---------------- E2. El disparo: una vez por foto añadida, desde cualquier sitio; ni al cargar ni al borrar ---------------- */
{
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'prueba-6y4-fotos-'))
  const falsos = {
    name: 'falsos',
    setup(b) {
      b.onResolve({ filter: /supabaseClient$/ }, () => ({ path: 'sb', namespace: 'falso' }))
      b.onResolve({ filter: /tripPersistence$/ }, () => ({ path: 'tp', namespace: 'falso' }))
      b.onLoad({ filter: /^sb$/, namespace: 'falso' }, () => ({ contents: 'export const supabase = new Proxy({}, { get: (_, k) => globalThis.__sb[k] }); export const usuarioLocal = async () => ({ data: { user: null } }); export const fetchDeDesarrollo = (...a) => fetch(...a); ', loader: 'js' }))
      b.onLoad({ filter: /^tp$/, namespace: 'falso' }, () => ({ contents: 'export const bootstrapTraveler = async () => "u-1"', loader: 'js' }))
      b.onResolve({ filter: /\/pago$/ }, () => ({ path: 'pago', namespace: 'falso' }))
      b.onLoad({ filter: /^pago$/, namespace: 'falso' }, () => ({ contents: 'export const pagoActivo = () => globalThis.__pago === true; export const estadoDelPaseParaPintar = () => (globalThis.__pago === true ? "con" : "sin"); export const fijarEsperaDelSinPase = () => {}; export const fijarPaseDeLaCache = () => {}; export const fijarPaseDesconocido = () => {}; export const fijarServidorDiceSinPase = () => {}', loader: 'js' }))
    },
  }
  const salida = path.join(carpeta, 'fotos.cjs')
  await build({ define: { 'import.meta.env': '{}' }, entryPoints: ['src/lib/fotosViaje.ts'], outfile: salida, bundle: true, platform: 'node', format: 'cjs', logLevel: 'silent', plugins: [falsos] })
  const F = require(salida)
  const silenciar = console.warn
  console.warn = () => {}
  const falso = () => {
    const estado = { objetos: new Map(), filas: new Map() }
    return {
      estado,
      cliente: {
        storage: {
          from: () => ({
            upload: async (ruta, blob) => (estado.objetos.set(ruta, blob), { error: null }),
            remove: async (rutas) => (rutas.forEach((r) => estado.objetos.delete(r)), { error: null }),
            createSignedUrl: async (ruta) => ({ data: { signedUrl: `https://firmada/${ruta}` } }),
            createSignedUrls: async (rutas) => ({ data: rutas.map((r) => (estado.objetos.has(r) ? { path: r, signedUrl: `https://firmada/${r}` } : { path: r, signedUrl: null })) }),
          }),
        },
        from: () => ({
          insert: (fila) => ({
            select: () => ({
              single: async () => {
                if (globalThis.__fallaFila) return { data: null, error: { message: 'x' } }
                const g = { id: `f${estado.filas.size + 1}`, created_at: `2031-10-13T10:00:${String(estado.filas.size).padStart(2, '0')}Z`, ...fila }
                estado.filas.set(g.id, g)
                return { data: g, error: null }
              },
            }),
          }),
          delete: () => ({ eq: async (_c, id) => (estado.filas.delete(id), { error: null }) }),
          select: () => {
            // (V12) `eq` ya filtra (el aviso de «foto repetida» pregunta por el tamaño exacto): solo por las columnas que la fila tiene.
            const filtros = []
            const q = { eq: (c, v) => (filtros.push([c, v]), q), in: () => q, order: () => q, then: (res) => res({ data: [...estado.filas.values()].filter((f) => filtros.every(([c, v]) => !(c in f) || f[c] === v)), error: null }) }
            return q
          },
        }),
      },
    }
  }
  const blob = (n) => new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9, n])], { type: 'image/jpeg' })
  const grande = { blob: blob(1), width: 1600, height: 1200, bytes: 5, miniatura: { blob: blob(2), bytes: 5 } }
  const args = { tripId: 'viaje-1', dayId: 'd2', dayNumber: 2, stopName: 'Coliseo' }
  // (V12) La MISMA foto subida dos veces ya no se duplica: para probar varias subidas, cada una de un tamaño distinto.
  const otra = (n) => ({ ...grande, bytes: 100 + n })
  let f = falso()
  globalThis.__sb = f.cliente
  globalThis.__fallaFila = false
  const eventos = []
  const quitar = F.alAnadirFoto((e) => eventos.push(e))

  const r1 = await F.subirFotoPreparada(args, grande)
  debe(eventos.length === 1 && eventos[0].foto.id === r1.foto.id, 'E', `añadir una foto no avisa exactamente una vez (avisos: ${eventos.length})`)
  debe(eventos[0].miniatura === grande.miniatura.blob, 'E', 'el aviso no lleva la miniatura (la _min) de esa foto')
  const r2 = await F.subirFotoPreparada(args, { blob: blob(3), width: 10, height: 10, bytes: 5 })
  debe(eventos.length === 2 && eventos[1].miniatura.size === 5, 'E', 'sin copia pequeña, el aviso debería llevar la foto grande')
  const antes = eventos.length
  await F.listarFotos('viaje-1')
  await F.contarFotos(['viaje-1'])
  debe(eventos.length === antes, 'E', 'cargar o contar las fotos dispara el efecto')
  await F.borrarFoto(r1.foto)
  debe(eventos.length === antes, 'E', 'borrar una foto dispara el efecto')
  globalThis.__fallaFila = true
  const r3 = await F.subirFotoPreparada(args, grande)
  globalThis.__fallaFila = false
  debe(!r3.foto && eventos.length === antes, 'E', 'una subida que falla dispara el efecto')
  // Gratis: la foto nueva sustituye a la vieja (se sube la nueva y se borra la vieja) y cuenta como UNA foto añadida.
  globalThis.__pago = false
  const antesSust = eventos.length
  await F.subirRespetandoLimite(args, otra(1))
  debe(eventos.length === antesSust + 1, 'E', `gratis, cambiar una foto: ${eventos.length - antesSust} avisos en vez de 1`)
  // De pago, tres fotos seguidas = tres avisos.
  globalThis.__pago = true
  const antesPago = eventos.length
  await F.subirRespetandoLimite({ ...args, stopName: null }, otra(2))
  await F.subirRespetandoLimite({ ...args, stopName: null }, otra(3))
  await F.subirRespetandoLimite({ ...args, stopName: null }, otra(4))
  // La misma foto otra vez: no se duplica ni avisa.
  const antesRep = eventos.length
  const rep = await F.subirRespetandoLimite({ ...args, stopName: null }, otra(4))
  debe(!rep.foto && rep.error === 'Esta foto ya está en tu viaje.' && eventos.length === antesRep, 'E', 'la misma foto subida dos veces dice «Esta foto ya está en tu viaje.» y no se duplica')
  debe(eventos.length === antesPago + 3, 'E', `de pago, tres fotos seguidas: ${eventos.length - antesPago} avisos en vez de 3`)
  // Quien se da de baja deja de enterarse; un oyente que revienta no rompe la subida.
  quitar()
  const n = eventos.length
  await F.subirFotoPreparada(args, grande)
  debe(eventos.length === n, 'E', 'el oyente dado de baja sigue avisado')
  const quitar2 = F.alAnadirFoto(() => { throw new Error('boom') })
  const ok = await F.subirFotoPreparada(args, grande)
  debe(!!ok.foto && !ok.error, 'E', 'un oyente que falla rompe la subida de la foto')
  quitar2()
  // Sin Supabase no hay foto ni aviso.
  globalThis.__sb = undefined
  console.warn = silenciar
  fs.rmSync(carpeta, { recursive: true, force: true })
}

/* ---------------- E3. Montaje: una vez en la app, el botón marcado, y el disparo sale de fotosViaje ---------------- */
{
  const app = leer('src/App.tsx')
  const header = leer('src/components/layout/Header.tsx')
  const comp = leer('src/components/perfil/FotoVuela.tsx')
  const lib = leer('src/lib/fotoVuela.ts')
  const fotos = leer('src/lib/fotosViaje.ts')
  debe((app.match(/<FotoVuela \/>/g) ?? []).length === 1 && /<PrecioVuela \/>/.test(app), 'E', 'FotoVuela no está montada UNA vez en App junto a PrecioVuela')
  debe(/data-boton-perfil="1"/.test(header) && /aria-label="Perfil y mis viajes"/.test(header), 'E', 'el botón del Perfil de la cabecera no está marcado con data-boton-perfil')
  debe(/alAnadirFoto\(/.test(comp) && /URL\.createObjectURL\(miniatura\)/.test(comp) && /URL\.revokeObjectURL/.test(comp), 'E', 'el componente no escucha alAnadirFoto, o no suelta la URL local de la miniatura')
  debe(/prefers-reduced-motion: reduce/.test(comp), 'E', 'el componente no mira «reducir movimiento»')
  debe(/estaTapado as estaTapadoElemento\s*\}\s*from '\.\/precioVuela'/.test(lib), 'E', 'la foto que vuela no usa la regla común estaTapado de precioVuela.ts')
  debe(!/elementFromPoint/.test(lib), 'E', 'fotoVuela.ts repite la regla de «tapado» en vez de usar la de precioVuela.ts')
  debe((fotos.match(/avisarAnadida\(/g) ?? []).length === 2 && /avisarAnadida\(\{ foto, miniatura/.test(fotos), 'E', 'el aviso de foto añadida no sale solo desde subirFotoPreparada (UNA vez)')
  debe(!/alAnadirFoto/.test(leer('src/lib/useFotosViaje.ts')), 'E', 'cargar las fotos escucha el aviso de «foto añadida»')
  // Todas las vías de subida pasan por subirFoto (la ficha, ✓ Visto, Tus fotos de hoy, Guarda tus recuerdos, el álbum).
  const usanBoton = ['src/components/route/fotos/BotonFotoParada.tsx', 'src/components/route/fotos/TarjetaRecuerdos.tsx', 'src/components/perfil/AlbumDeViaje.tsx']
  for (const p of usanBoton) debe(/BotonFoto/.test(leer(p)), 'E', `${p} no sube las fotos con BotonFoto (que pasa por subirFoto)`)
  const subidores = fs.readdirSync('src', { recursive: true }).map(String).filter((p) => /\.tsx?$/.test(p) && /\bsubir(Foto|FotoPreparada|RespetandoLimite)\(/.test(leer(path.join('src', p))) && !/lib[\\/]fotosViaje\.ts$/.test(p))
  // (V12) Desde la V2b «Tus fotos de hoy» ya no tiene [+ Foto] (solo enseña las fotos), y la cámara de la app (`camaraViaje`) y «Reclamar con tus fotos» (`reclamar`, V5) también suben por subirFoto.
  debe(subidores.length === 6 && subidores.some((p) => /DestinoNuevo.tsx$/.test(p)) && subidores.some((p) => /camaraViaje\.ts$/.test(p)) && subidores.some((p) => /reclamar\.ts$/.test(p)) && subidores.some((p) => /BotonFoto\.tsx$/.test(p)) && subidores.some((p) => /TusRecuerdos\.tsx$/.test(p)) && subidores.some((p) => /logros[\\/]visto[\\/]VistoFlujo\.tsx$/.test(p)), 'E', `hay formas de subir fotos que no pasan por BotonFoto (salvo la hoja del Visto, que la 8B guarda en el álbum con la misma subirFoto, «Tus recuerdos» de la ficha, 10N6, y [Subir mis fotos] de «destino nuevo», V91 EX13c: todos usan la misma subirFoto): ${subidores.join(', ')}`)
}

/* ---------------- Emojis ---------------- */
for (const p of ['src/components/layout/PerfilSheet.tsx', 'src/components/logros/pantallas/perfil/TarjetaDeViaje.tsx', 'src/components/perfil/AlbumDeViaje.tsx', 'src/components/perfil/FichaDeViaje.tsx', 'src/components/perfil/FotoVuela.tsx', 'src/components/ui/BanderaDestino.tsx', 'src/lib/fotoVuela.ts']) {
  const sueltos = (leer(p).replace(/[✓✔✕✗★♥❤↔↕→←↑↓…©×‹]/gu, '').match(/\p{Extended_Pictographic}/gu) ?? []).length
  debe(sueltos === 0, 'Emojis', `${p} lleva ${sueltos} emoji(s)`)
}

console.log(`\nPerfil 6y4 (punto 15, al día con la 10N4): ${comprobaciones} comprobaciones`)
if (fallos.length === 0) {
  console.log(`${comprobaciones} comprobaciones, 0 fallos.`)
  process.exit(0)
} else {
  for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
  console.log(`\n${fallos.length} fallos de ${comprobaciones}.`)
  process.exit(1)
}
