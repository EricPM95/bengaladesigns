// La prueba de la Tanda 6z6, parte B: el Perfil con el mapa de mis viajes, la lista, la ficha y el álbum; las fotos (cuántas) y la tarjeta «Guarda tus recuerdos» de RUTA.
//   node scripts/destino/pruebaTanda6z6b.mjs        (con el servidor de la app encendido en http://localhost:8787)
// Pinta con el código de verdad de la app (react-dom/server, empaquetado con esbuild; ver _ssr.mjs). Da fallo si:
//   A. CUÁNTAS FOTOS (src/lib/fotosViaje.ts, el único sitio donde se decide)
//     1. en la gratis cabe más de UNA foto por parada (o por «todo el día»); en la de pago hay un límite;
//     2. en la gratis, con la parada ya con su foto, «Añadir foto» no pasa a «Cambiar foto» (en la de pago nunca); o la nueva no sustituye a la vieja (también en el almacén);
//     3. si falla la subida de la nueva, la vieja se pierde; o se borra la vieja antes de subir la nueva;
//     4. fuera de fotosViaje.ts (y de la tarjeta de RUTA) hay otra pantalla que decida el límite por su cuenta (`pagoActivo` suelto en las pantallas de fotos);
//   B. EL PERFIL
//     5. la lista no dice «Destino · fechas · n días» (sin fechas, el mes), o no pone los que vienen antes que los hechos (y dentro, por fecha), o falta [Nuevo viaje] / [Tips del viaje];
//     6. no hay una chincheta por destino (un viaje a Roma y Florencia = dos), o el mapa no es un globo de Mapbox, o no se destruye al cerrar el Perfil;
//     7. la ficha no enseña «4 días · 23 paradas», las fechas y el álbum; o en la gratis no dice «Una foto por parada» (en la de pago sí sale el límite quitado);
//     8. el álbum no ordena por días (y dentro por parada, en el orden de la ruta);
//   C. «GUARDA TUS RECUERDOS» EN RUTA
//     9. sale en la de pago, o antes/durante el viaje, o no sale arriba del todo en la gratis después del viaje, o no lleva [Subir mis fotos] hacia el álbum; el botón de la ficha de parada no es una sola línea;
//    10. queda algún emoji en lo nuevo o en lo pintado.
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
const require = createRequire(import.meta.url)

const { M, ponerVersion } = await prepararSSR('scripts/destino/_6z6b_entrada.tsx', {
  piezasFalsas: [
    { filtro: /map\/StopsMapView$/, exporta: 'StopsMapView' },
  ],
})
const { createElement, renderToStaticMarkup, PerfilSheet, CuerpoConLogros, RouteOverview, TarjetaRecuerdos, TarjetaRecuerdosEnRuta, ultimasTresFotos, verTarjetaRecuerdosEnRuta, BotonFotoParada, etiquetaAnadirFoto, AlbumDeViaje, limiteDeFotos, modoDeFoto, agruparFotos, plural, cifrasDelPerfil, textoDeFotos, resumenDeViaje, viajePorId, viajesDelPerfil, usePerfilUi, useRouteStore, useSyncStore } = M
const consolaError = console.error
console.error = (...a) => (/useLayoutEffect|Warning:/.test(String(a[0])) ? undefined : consolaError(...a))
const aTexto = (html) => html.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, '\n').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s*\n\s*/g, '\n')
const plano = (t) => t.replace(/\n/g, ' | ')

/* ---------------- Viajes de prueba (a mano, con la forma de la ruta de verdad) ---------------- */
const HOY = '2026-10-10'
const parada = (id, name, lat, lng) => ({ id, name, coordinates: { lat, lng }, time: '10:00', durationMinutes: 60, category: 'monumento', tags: [] })
const dia = (id, dayNumber, city, paradas) => ({ id, dayNumber, city, title: `Día ${dayNumber}`, stops: paradas, meals: [] })
const ruta = ({ id, destino, dias, rango, mes }) => ({
  id,
  destination: destino,
  country: 'Italia',
  origin: 'Madrid',
  days: dias,
  answers: { ...(rango ? { dateRange: { start: rango[0], end: rango[1] } } : {}), ...(mes !== undefined ? { month: mes } : {}), days: dias.length },
  transportContext: {},
  intensity: 3,
  createdAt: '2026-09-01T10:00:00Z',
})
const ROMA = [41.9, 12.49]
const FLORENCIA = [43.77, 11.25]
const R1 = ruta({
  id: 'r1',
  destino: 'Roma',
  rango: ['2026-10-13', '2026-10-16'],
  dias: [
    dia('r1d1', 1, 'Roma', [parada('a', 'Coliseo', ...ROMA), parada('b', 'Foro Romano', 41.892, 12.485), parada('c', 'Panteón', 41.899, 12.477)]),
    dia('r1d2', 2, 'Roma', [parada('d', 'Vaticano', 41.902, 12.454), parada('e', 'Castillo de Sant Angelo', 41.903, 12.466)]),
    dia('r1d3', 3, 'Roma', [parada('f', 'Fontana de Trevi', 41.901, 12.483), parada('g', 'Plaza de España', 41.906, 12.482), parada('h', 'Villa Borghese', 41.914, 12.492)]),
    dia('r1d4', 4, 'Roma', [parada('i', 'Trastevere', 41.889, 12.469), parada('j', 'Gianicolo', 41.891, 12.461), parada('k', 'Aventino', 41.883, 12.48)]),
  ],
})
const R2 = ruta({
  id: 'r2',
  destino: 'Roma y Florencia',
  rango: ['2026-12-05', '2026-12-08'],
  dias: [
    dia('r2d1', 1, 'Roma', [parada('a2', 'Coliseo', ...ROMA)]),
    dia('r2d2', 2, 'Roma', [parada('b2', 'Vaticano', 41.902, 12.454)]),
    dia('r2d3', 3, 'Florencia', [parada('c2', 'Duomo', ...FLORENCIA)]),
    dia('r2d4', 4, 'Florencia', [parada('d2', 'Uffizi', 43.768, 11.255)]),
  ],
})
const R3 = ruta({ id: 'r3', destino: 'Madrid', rango: ['2026-05-01', '2026-05-03'], dias: [dia('r3d1', 1, 'Madrid', [parada('a3', 'Museo del Prado', 40.414, -3.692)]), dia('r3d2', 2, 'Madrid', [parada('b3', 'Retiro', 40.415, -3.684)]), dia('r3d3', 3, 'Madrid', [parada('c3', 'Palacio Real', 40.418, -3.714)])] })
const R4 = ruta({ id: 'r4', destino: 'Sevilla', mes: 0, dias: [dia('r4d1', 1, 'Sevilla', [parada('a4', 'Alcázar', 37.383, -5.99)]), dia('r4d2', 2, 'Sevilla', [parada('b4', 'Catedral', 37.386, -5.993)])] })
const R5 = ruta({ id: 'r5', destino: 'Lisboa', mes: 9, dias: [dia('r5d1', 1, 'Lisboa', [parada('a5', 'Belém', 38.697, -9.206)]), dia('r5d2', 2, 'Lisboa', [parada('b5', 'Alfama', 38.711, -9.13)]), dia('r5d3', 3, 'Lisboa', [parada('c5', 'Sintra', 38.797, -9.39)])] })
const guardado = (route, n) => ({ id: `fila-${n}`, route, bookings: {}, wishlist: [], uiState: { mode: 'route', activeDayId: null }, generationState: null })
// Desordenados a propósito: el Perfil los ordena.
const GUARDADOS = [guardado(R3, 3), guardado(R2, 2), guardado(R4, 4), guardado(R1, 1), guardado(R5, 5)]

/* ---------------- A. Cuántas fotos ---------------- */
const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'prueba-6z6b-'))
const falsos = {
  name: 'falsos',
  setup(b) {
    b.onResolve({ filter: /supabaseClient$/ }, () => ({ path: 'sb', namespace: 'falso' }))
    b.onResolve({ filter: /tripPersistence$/ }, () => ({ path: 'tp', namespace: 'falso' }))
    b.onLoad({ filter: /^sb$/, namespace: 'falso' }, () => ({ contents: 'export const supabase = new Proxy({}, { get: (_, k) => globalThis.__sb[k] }); export const usuarioLocal = async () => ({ data: { user: null } }); export const fetchDeDesarrollo = (...a) => fetch(...a)', loader: 'js' }))
    b.onLoad({ filter: /^tp$/, namespace: 'falso' }, () => ({ contents: 'export const bootstrapTraveler = async () => "u-1"', loader: 'js' }))
  },
}
const salida = path.join(carpeta, 'fotos.cjs')
await build({ define: { 'import.meta.env': '{}' }, entryPoints: ['src/lib/fotosViaje.ts'], outfile: salida, bundle: true, platform: 'node', format: 'cjs', logLevel: 'silent', plugins: [falsos] })
const F = require(salida)
function crearFalso({ fallaSubida = false } = {}) {
  const estado = { objetos: new Map(), filas: new Map(), llamadas: [], n: 0 }
  globalThis.__sb = {
    storage: {
      from: () => ({
        upload: async (ruta, blob) => {
          estado.llamadas.push('upload')
          if (fallaSubida) return { error: { message: 'x' } }
          estado.objetos.set(ruta, blob)
          return { error: null }
        },
        remove: async (rutas) => {
          estado.llamadas.push('remove')
          for (const r of rutas) estado.objetos.delete(r)
          return { error: null }
        },
        createSignedUrl: async (ruta) => ({ data: { signedUrl: `https://firmada/${ruta}` } }),
        createSignedUrls: async (rutas) => ({ data: rutas.map((r) => ({ path: r, signedUrl: `https://firmada/${r}` })) }),
      }),
    },
    from: () => ({
      insert: (fila) => ({
        select: () => ({
          single: async () => {
            const guardada = { id: `f${++estado.n}`, created_at: `2026-10-13T10:00:${String(estado.n).padStart(2, '0')}Z`, ...fila }
            estado.filas.set(guardada.id, guardada)
            return { data: guardada, error: null }
          },
        }),
      }),
      delete: () => ({
        eq: async (_c, id) => {
          estado.filas.delete(id)
          return { error: null }
        },
      }),
      select: () => {
        // (al día, 19-nov) Los filtros `.eq(columna, valor)` se aplican de verdad (la app pregunta por el tamaño exacto para no subir dos veces la misma foto).
        const filtros = []
        const q = { eq: (c, v) => (filtros.push([c, v]), q), in: (c, vs) => (filtros.push([c, vs]), q), order: () => q, then: (res) => res({ data: [...estado.filas.values()].filter((fila) => filtros.every(([c, v]) => fila[c] === undefined || (Array.isArray(v) ? v.includes(fila[c]) : fila[c] === v))), error: null }) }
        return q
      },
    }),
  }
  return estado
}
// (al día, 19-nov) Desde la V-de-fotos-repetidas, una foto con el mismo tamaño ya subida se rechaza («Esta foto ya está en tu viaje»): cada foto de la prueba es distinta (su tamaño).
let numeroDeFoto = 0
const nuevaFoto = () => {
  numeroDeFoto++
  return { blob: new Blob([new Uint8Array([0xff, 0xd8, numeroDeFoto & 255, (numeroDeFoto >> 8) & 255, 0xff, 0xd9])], { type: 'image/jpeg' }), width: 1600, height: 1200, bytes: 100 + numeroDeFoto }
}
const args = (stopName, dayNumber = 1) => ({ tripId: 'r1', dayId: `r1d${dayNumber}`, dayNumber, stopName })
const silenciar = console.warn
console.warn = () => {}

// (V114a, Eric 22-dic) Fotos SIN LÍMITE también sin pase: en las dos versiones caben varias por parada, ninguna sustituye a otra y el botón nunca pasa a «Cambiar foto».
let e
for (const version of ['gratis', 'completa']) {
  ponerVersion(version)
  debe(F.limiteDeFotos().porParada === null, 'A1', `${version}: hay un límite de fotos (${F.limiteDeFotos().porParada})`)
  e = crearFalso()
  const f1 = (await F.subirRespetandoLimite(args('Coliseo'), nuevaFoto())).foto
  debe(!!f1 && e.filas.size === 1, 'A2', `${version}: la primera foto de la parada no se sube`)
  debe(F.modoDeFoto([f1], 1, 'Coliseo') === 'anadir', 'A2', `${version}: con su foto, la parada pasa a «Cambiar foto»`)
  for (let i = 0; i < 4; i++) await F.subirRespetandoLimite(args('Coliseo'), nuevaFoto())
  debe(e.filas.size === 5 && e.objetos.size === 5 && e.filas.has(f1.id), 'A1', `${version}: 5 fotos en la misma parada deberían quedar 5 y hay ${e.filas.size}`)
  debe(!e.llamadas.includes('remove'), 'A3', `${version}: subir una foto borra alguna de antes (${e.llamadas.join()})`)
}
// Si falla la subida de la nueva, la de antes se queda.
ponerVersion('gratis')
e = crearFalso()
const vieja = (await F.subirRespetandoLimite(args('Panteón'), nuevaFoto())).foto
const fallida = crearFalso({ fallaSubida: true })
fallida.filas.set(vieja.id, { ...e.filas.get(vieja.id) })
const r = await F.subirRespetandoLimite(args('Panteón'), nuevaFoto())
debe(!r.foto && !!r.error && fallida.filas.has(vieja.id), 'A3', 'gratis: si falla la subida de la nueva, la de antes se pierde')
console.warn = silenciar

// Las etiquetas
for (const version of ['gratis', 'completa']) {
  ponerVersion(version)
  debe(etiquetaAnadirFoto('anadir') === 'Añadir fotos', 'A2', `etiqueta (${version}): «${etiquetaAnadirFoto('anadir')}»`)
}

// La regla, en un solo sitio: las pantallas de fotos no deciden por su cuenta.
const leer = (f) => fs.readFileSync(f, 'utf8')
const pantallasDeFotos = ['src/components/perfil/AlbumDeViaje.tsx', 'src/components/perfil/FichaDeViaje.tsx', 'src/components/route/fotos/BotonFoto.tsx', 'src/components/route/fotos/BotonFotoParada.tsx', 'src/components/layout/PerfilSheet.tsx']
// (V117b y V117c) BotonFoto sí pregunta por el pase, pero solo para reclamar recompensas o contar para el sello, nunca para decidir cuántas fotos caben.
for (const f of pantallasDeFotos) debe(leer(f).split('\n').filter((l) => /pagoActivo/.test(l)).every((l) => /^import |reclamarConFotos\(|enviarFotoDeGaleria\(/.test(l.trim())), 'A4', `${f} decide por su cuenta con pagoActivo (la regla es limiteDeFotos en fotosViaje.ts)`)

/* ---------------- B. El Perfil ---------------- */
const estadoBase = useRouteStore.getState()
function pintaPerfil({ version, albumDe = null, rutaAbierta = null }) {
  ponerVersion(version)
  useSyncStore.setState({ savedTrips: GUARDADOS, activeTripId: null })
  useRouteStore.setState({ ...estadoBase, route: rutaAbierta, dev_simulated_today_iso: HOY })
  usePerfilUi.setState({ abierto: true, albumDe })
  // El Perfil ordena los viajes con el reloj de verdad (todayIso()): sin parar el reloj en HOY, esta prueba dejaba de valer en cuanto pasaba el 16 de octubre de 2026.
  const RelojReal = Date
  globalThis.Date = class extends RelojReal {
    constructor(...args) {
      if (args.length === 0) super(`${HOY}T12:00:00`)
      else super(...args)
    }
    static now() {
      return new RelojReal(`${HOY}T12:00:00`).getTime()
    }
  }
  try {
    const cascara = renderToStaticMarkup(createElement(PerfilSheet, { open: true, onClose() {} }))
    const cuerpo = albumDe ? '' : renderToStaticMarkup(createElement(CuerpoConLogros, { viajes: viajesDelPerfil(GUARDADOS, rutaAbierta, HOY), fotos: null, rutaAbiertaId: rutaAbierta?.id ?? null, onAbrirAlbum() {}, onAbrirViaje() {} }))
    return aTexto(cuerpo + cascara)
  } finally {
    globalThis.Date = RelojReal
  }
}
const hoy = HOY
const lista = viajesDelPerfil(GUARDADOS, null, hoy)
debe(lista.map((v) => v.id).join() === 'r5,r1,r2,r4,r3', 'B5', `el orden de los viajes no es primero los que vienen (por fecha; sin fechas, por su mes) y luego los hechos: ${lista.map((v) => v.id).join()} (esperado r5,r1,r2,r4,r3)`)
debe(lista.find((v) => v.id === 'r3').fase === 'hecho' && lista.filter((v) => v.fase === 'proximo').length === 4, 'B5', 'Madrid (mayo) debería ser un viaje hecho y los otros cuatro, próximos')
const rot = Object.fromEntries(lista.map((v) => [v.id, v.rotulo]))
debe(rot.r1 === 'Roma · 13 – 16 oct 2026 · 4 días · 3 noches', 'B5', `rótulo de Roma: «${rot.r1}»`)
debe(rot.r5 === 'Lisboa · octubre · 3 días · 2 noches', 'B5', `rótulo de un viaje sin fechas: «${rot.r5}» (esperado «Lisboa · octubre · 3 días · 2 noches»)`)
debe(rot.r3 === 'Madrid · 1 – 3 may 2026 · 3 días · 2 noches', 'B5', `rótulo de Madrid: «${rot.r3}»`)
const textoPerfil = pintaPerfil({ version: 'completa' })
// 6y4: cada viaje se pinta en dos líneas (el destino y «fecha · N días»), no en un rótulo suelto.
for (const v of lista) debe(textoPerfil.includes(v.destino) && (!v.cuando || textoPerfil.includes(v.cuando)) && textoPerfil.replace(/\n/g, ' ').includes(`${v.dias} ${v.dias === 1 ? 'día' : 'días'}`), 'B5', `el Perfil no lista el viaje «${v.rotulo}» (${plano(textoPerfil).slice(0, 400)})`)
{
  const pos = (id) => textoPerfil.indexOf(lista.find((v) => v.id === id).cuando)
  // (V120a §3) en la fila: los que vienen con fecha (el más cercano primero), después los de solo mes y al final los hechos.
  debe(pos('r1') < pos('r2') && pos('r2') < pos('r5') && pos('r5') < pos('r4') && pos('r4') < pos('r3'), 'B5', 'el Perfil no pinta los viajes en orden')
}
// (V37) Desde la V31 el [+] vive en `BotonMas.tsx` (lo pinta PerfilSheet): antes se buscaba `data-anadir-viaje` en PerfilSheet y fallaba sin que nada se hubiera roto.
debe(/<BotonMas /.test(fs.readFileSync('src/components/layout/PerfilSheet.tsx', 'utf8')) && /data-anadir-viaje/.test(fs.readFileSync('src/components/primeraVez/BotonMas.tsx', 'utf8')) && !/Tips del viaje/.test(textoPerfil), 'B5', 'falta el [+] Añadir un viaje (10N5) en el Perfil, o sigue ahí [Tips del viaje] (ahora es la bombilla de RUTA)')
debe(/(En \d+ días|Mañana|Hoy|Próximo)/.test(textoPerfil) && !/Hecho/.test(textoPerfil), 'B5', '10N9 (al día, V8: el Perfil ya no lleva la etiqueta «Hecho»): cada tarjeta lleva su etiqueta de Design («En N días» o «Próximo»)')
debe(/Mis viajes/.test(textoPerfil), 'B5', 'falta el rótulo «Mis viajes»')

// (Tanda 10N4: las chinchetas y el mapa de mis viajes se quitaron con el Perfil viejo; el pasaporte local cuenta países y ciudades.)
// Un destino sin paradas con sitio real (0,0) no pone chincheta en el golfo de Guinea.
const sinSitio = ruta({ id: 'r6', destino: 'Oporto', dias: [dia('r6d1', 1, 'Oporto', [parada('z', 'Ribeira', 0, 0)])] })
debe(resumenDeViaje(sinSitio, null, hoy).destinos.length === 0, 'B6', 'una parada sin sitio real (0,0) cuenta como destino')
// La ficha
const FichaR1 = (version) => pintaPerfil({ version, albumDe: 'r1' })
for (const version of ['gratis', 'completa']) {
  const t = FichaR1(version)
  // (V118a §1) La ficha es la PÁGINA DEL VIAJE: título, «fechas · N días», [Abrir el viaje] y «Tus días»; el álbum se abre desde su bloque.
  debe(/Roma/.test(t) && t.includes('13 – 16 oct 2026 · 4 días') && !t.includes('4 días · 11 paradas'), 'B7', `${version}: la página del viaje no lleva el título y «fechas · 4 días» (${plano(t).slice(0, 300)})`)
  debe(/Abrir el viaje/.test(t) && /Tus días/.test(t) && [1, 2, 3, 4].every((n) => t.includes(`DÍA ${n}`)), 'B7', `${version}: la página del viaje no lleva [Abrir el viaje] y sus 4 días`)
  const albumEn = (hoyIso) => {
    ponerVersion(version)
    useRouteStore.setState({ ...estadoBase, route: null, dev_simulated_today_iso: hoyIso })
    return renderToStaticMarkup(createElement(AlbumDeViaje, { viaje: lista.find((v) => v.id === 'r1') }))
  }
  const antesDeIr = albumEn(HOY)
  const yaDeViaje = albumEn('2026-10-14')
  // (V115b §2 y V116a §2) El álbum: [Ver todas] / [Ver por lugar]; se añaden fotos desde el primer día del viaje (también sin pase, V114a).
  debe(/data-album-del-viaje/.test(antesDeIr) && /Ver todas/.test(antesDeIr) && /Ver por lugar/.test(antesDeIr) && /Tus fotos del viaje saldrán aquí/.test(antesDeIr), 'B7', `${version}: la ficha no tiene su álbum`)
  debe(!/Añadir fotos/.test(antesDeIr), 'B7', `${version}: antes del viaje el álbum ofrece [Añadir fotos]`)
  debe(/Añadir fotos/.test(yaDeViaje), 'B7', `${version}: desde el primer día el álbum no ofrece [Añadir fotos]`)
  debe(!/Parada a la que añadir|Día al que añadir|<select/.test(antesDeIr + yaDeViaje), 'B7', `${version}: el álbum lleva selectores de día o de parada`)
}
debe(/<AlbumDeViaje /.test(fs.readFileSync('src/components/perfil/FichaDeViaje.tsx', 'utf8')) && /onClick=\{onAlbum\}/.test(fs.readFileSync('src/components/perfil/PaginaDelViaje.tsx', 'utf8')), 'B7', 'desde la página del viaje no se llega al álbum')
const fichaMulti = pintaPerfil({ version: 'completa', albumDe: 'r2' })
debe(/Roma y Florencia/.test(fichaMulti) && !/Roma · Florencia/.test(fichaMulti), 'B7', '6y4: la ficha de Roma y Florencia lleva el título del viaje, sin lista de destinos ni resumen')
debe(viajePorId(lista, 'fila-1')?.id === 'r1' && viajePorId(lista, 'r1')?.id === 'r1' && viajePorId(lista, 'nada') === null, 'B7', 'viajePorId no encuentra por id de ruta o de fila guardada')
// El viaje abierto y sin guardar también sale.
const conAbierta = viajesDelPerfil([], R1, hoy)
debe(conAbierta.length === 1 && conAbierta[0].id === 'r1' && conAbierta[0].guardado === null, 'B5', 'el viaje abierto y aún sin guardar no sale en el Perfil')
debe(!/Abrir este viaje/.test(pintaPerfil({ version: 'completa', albumDe: 'r1', rutaAbierta: R1 })), 'B7', '6y4: ni abierto ni cerrado se ofrece «Abrir este viaje» en la ficha')

// El álbum ordenado por días
const F_ = (id, dayNumber, stopName, t) => ({ id, tripId: 'r1', dayId: `r1d${dayNumber}`, dayNumber, stopName, storagePath: `p/${id}`, width: 1, height: 1, bytes: 1, createdAt: `2026-10-13T10:00:0${t}Z`, url: '' })
const mezcla = [F_('a', 3, 'Plaza de España', 1), F_('b', 1, 'Panteón', 2), F_('c', 1, null, 3), F_('d', 3, 'Fontana de Trevi', 4), F_('e', 2, 'Vaticano', 5), F_('f', 1, 'Coliseo', 6), F_('g', 1, 'Una que ya no está', 7)]
const grupos = agruparFotos(mezcla, R1)
debe(grupos.map((g) => g.dayNumber).join() === '1,2,3', 'B8', `el álbum no va por días: ${grupos.map((g) => g.dayNumber)}`)
debe(grupos[0].grupos.map((g) => g.parada).join('|') === 'Coliseo|Panteón|Una que ya no está|', 'B8', `día 1: no va por paradas en el orden de la ruta, luego las que ya no están y al final el día entero (${grupos[0].grupos.map((g) => g.parada).join('|')})`)
debe(grupos[2].grupos.map((g) => g.parada).join('|') === 'Fontana de Trevi|Plaza de España', 'B8', `día 3: ${grupos[2].grupos.map((g) => g.parada).join('|')}`)

/* ---------------- C. «Guarda tus recuerdos» en RUTA ---------------- */
function pintaRuta(route, version, hoySimulado) {
  ponerVersion(version)
  useRouteStore.setState({ ...estadoBase, route, dev_simulated_today_iso: hoySimulado })
  return aTexto(renderToStaticMarkup(createElement(RouteOverview, { route })))
}
const tarjeta = (t) => /Guarda tus recuerdos/.test(t)
const despues = pintaRuta(R3, 'gratis', HOY)
debe(tarjeta(despues) && /Subir mis fotos/.test(despues), 'C9', `después del viaje: falta la tarjeta con [Subir mis fotos] en RUTA (${plano(despues).slice(0, 300)})`)
// (V115b §5) Con el viaje acabado, la tarjeta va DENTRO del bloque del destino, encima de «Tu viaje en el mapa», con pase y sin él.
debe(despues.indexOf('Guarda tus recuerdos') > despues.indexOf('Madrid') && despues.indexOf('Guarda tus recuerdos') < despues.indexOf('Tu viaje en el mapa'), 'C9', 'la tarjeta no sale dentro del bloque del destino, antes del mapa')
debe(!/Una foto por parada/.test(despues), 'C9', 'la tarjeta sigue avisando «Una foto por parada» (las fotos ya no tienen límite, V114a)')
debe(tarjeta(pintaRuta(R3, 'completa', HOY)), 'C9', 'de pago, después del viaje: no sale la tarjeta en RUTA')
debe(!tarjeta(pintaRuta(R1, 'gratis', HOY)), 'C9', 'gratis, ANTES del viaje: sale la tarjeta')
debe(!tarjeta(pintaRuta(R1, 'gratis', '2026-10-14')), 'C9', 'gratis, DURANTE el viaje: sale la tarjeta')
debe(!tarjeta(pintaRuta(R4, 'gratis', HOY)), 'C9', 'gratis, viaje sin fechas: sale la tarjeta')
debe(tarjeta(pintaRuta(R1, 'gratis', '2026-10-17')), 'C9', 'gratis, un día después del viaje: no sale la tarjeta')
ponerVersion('gratis')
debe(verTarjetaRecuerdosEnRuta(R3, HOY) === true && verTarjetaRecuerdosEnRuta(R1, HOY) === false, 'C9', 'verTarjetaRecuerdosEnRuta no decide bien')
// 6z6c: tres cuadros (vacíos con cámara y rayas), línea del mapa con el destino, sin [Ver mis recuerdos] con 0 fotos
useRouteStore.setState({ ...estadoBase, route: R3 })
const htmlTarjeta = renderToStaticMarkup(createElement(TarjetaRecuerdos, { route: R3 }))
debe((htmlTarjeta.match(/aria-label="Subir mis fotos"/g) ?? []).length === 4 && /dashed/.test(htmlTarjeta), 'C9', 'V114a: con 0 fotos no salen cuatro cuadros vacíos de rayas que abren subir')
// V114a: la línea de debajo de la fila de fotos.
debe(/Sube tus fotos del viaje y guarda tus recuerdos/.test(aTexto(despues).replace(/\n/g, ' ')), 'C9', '6z6c: falta la línea de subir las fotos')
debe(!/Ver mis recuerdos/.test(despues), 'C9', '6z6c: con 0 fotos sale [Ver mis recuerdos]')
const fx = (id, dayNumber, createdAt) => ({ id, dayNumber, createdAt })
debe(ultimasTresFotos([]).length === 0 && ultimasTresFotos([fx('a', 1, '2026-10-01')]).length === 1, 'C9', '6z6c: ultimasTresFotos con 0 o 1 foto')
debe(ultimasTresFotos([fx('a', 1, '1'), fx('b', 3, '2'), fx('c', 2, '9'), fx('d', 3, '5'), fx('e', 1, '8')]).map((f) => f.id).join() === 'd,b,c', 'C9', '6z6c: ultimasTresFotos no devuelve las tres últimas por día y fecha')
const codigoTarjeta = leer('src/components/route/fotos/TarjetaRecuerdos.tsx')
debe(/abrirAlbum\(route\.id, 'album'\)/.test(codigoTarjeta), 'C9', '[Subir mis fotos] no abre el álbum del viaje (abrirAlbum)')
// Una sola línea en RUTA y en la ficha de parada
const lineasEn = (f, re) => leer(f).split('\n').filter((l) => re.test(l))
debe(lineasEn('src/components/route/RouteOverview.tsx', /<TarjetaRecuerdos route=\{route\} dentro \/>/).length === 1, 'C9', 'RUTA no monta la tarjeta con una sola línea')
const enFicha = lineasEn('src/components/route/dayDetail/StopDetailSheet.tsx', /<TusRecuerdos /) // (Tanda 10N6: la cámara de encima de la foto se cambió por «Tus recuerdos»)
debe(enFicha.length === 1, 'C9', `la ficha de parada no monta «Tus recuerdos» con una sola línea (${enFicha.length})`)
// El botón de la ficha de parada: «Añadir foto» con el icono de cámara
ponerVersion('gratis')
useRouteStore.setState({ ...estadoBase, route: R1 })
const botonParada = renderToStaticMarkup(createElement(BotonFotoParada, { stopName: 'Coliseo', dayNumber: 1 }))
debe(/Añadir foto/.test(aTexto(botonParada)) && /<svg/.test(botonParada) && /M4 8h3l1\.8/.test(botonParada), 'C9', 'el botón de la ficha de parada no es «Añadir foto» con el icono de cámara')
debe(renderToStaticMarkup(createElement(BotonFotoParada, { stopName: 'Coliseo', dayNumber: 99 })) === '', 'C9', 'el botón de foto sale para un día que no existe')
debe(/'Cambiar foto'/.test(leer('src/components/route/fotos/BotonFotoParada.tsx')) && /modoDeFoto\(/.test(leer('src/components/route/fotos/BotonFotoParada.tsx')), 'C9', 'el botón de parada no cambia a «Cambiar foto» según modoDeFoto')

/* ---------------- 10. Emojis ---------------- */
const nuevos = ['src/lib/viajesPerfil.ts', 'src/store/usePerfilUi.ts', 'src/components/perfil/FichaDeViaje.tsx', 'src/components/perfil/AlbumDeViaje.tsx', 'src/components/route/fotos/TarjetaRecuerdos.tsx', 'src/components/route/fotos/BotonFotoParada.tsx', 'src/components/layout/PerfilSheet.tsx']
const SIGNOS = /[✓✔✕✗★♥❤↔↕→←↑↓…©]/gu
for (const f of nuevos) {
  const sueltos = (leer(f).replace(SIGNOS, '').match(/\p{Extended_Pictographic}/gu) ?? []).length
  debe(sueltos === 0, '10', `${f} lleva ${sueltos} emoji(s)`)
}
const pintado = [textoPerfil, FichaR1('gratis'), despues, botonParada].join('\n')
debe(((pintado.replace(SIGNOS, '').match(/\p{Extended_Pictographic}/gu)) ?? []).length === 0, '10', 'lo pintado lleva algún emoji')

fs.rmSync(carpeta, { recursive: true, force: true })
console.warn = silenciar
if (fallos.length === 0) {
  console.log(`\n${comprobaciones} comprobaciones, 0 fallos.`)
  process.exit(0)
}
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
console.log(`\n${fallos.length} fallos de ${comprobaciones}.`)
process.exit(1)
