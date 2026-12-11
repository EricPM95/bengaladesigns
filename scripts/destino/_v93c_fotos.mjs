// (V93c §6b) NINGUNA PARADA SIN SU FOTO GUARDADA. En el iPhone de Eric (Roma, 3G) la Terraza del Pincio y la Piazza del Popolo salían con el degradado oscuro.
// Sin navegador, sin API, sin Supabase: mira los datos, los archivos, el motor de rutas (días generados aquí mismo) y la pieza que pinta la foto.
//   node scripts/destino/_v93c_fotos.mjs      (pruebaV93c lo importa: probarFotos(comprueba))
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { photosFor, fotoPropiaDeParada } from '../../server/engine/writtenDays.js'
import { buildDayBlockV3 } from '../../server/engine/index.js'
import { findPipelineV2Data } from '../../server/routeAlgorithm.js'
import { fotosDeFuera, esDeCommons } from './_creditosDeFotos.mjs'

const leer = (f) => fs.readFileSync(f, 'utf8')
const json = (f) => JSON.parse(leer(f))

/** Fotos de Roma anteriores a esta regla que no tienen apuntado autor ni licencia (las propias, sin crédito: 6z6e). Lista CERRADA: una foto nueva no entra aquí. */
const SIN_CREDITO_DE_ANTES = new Set(['noche_coliseo.jpg', 'noche_panteon.jpg', 'noche_fontana_trevi.jpg', 'noche_castillo_desde_puente_sant_angelo.jpg', 'noche_castillo_y_puente_sant_angelo_rio.jpg', 'noche_foro_romano.jpg', 'navidad_basilica_san_pedro_arbol_dia.jpg', 'navidad_plaza_espana_arbol_noche.jpg', 'navidad_plaza_venecia_altar_patria_arbol_noche.jpg', 'navidad_coliseo_arbol_noche.jpg', 'dia_trastevere.jpg', 'dia_santa_maria_in_trastevere.jpg', 'noche_trastevere.jpg', 'dia_altar_de_la_patria.jpg', 'navidad_noche_piazza_navona_desde_arriba.jpg', 'navidad_noche_piazza_navona_mercadillo.jpg', 'amanecer_plaza_espana.jpg', 'dia_mirador_janiculo.jpg', 'atardecer_jardin_naranjos.jpg', 'dia_fontana_acqua_paola.jpg', 'dia_trinita_dei_monti.jpg', 'navidad_noche_plaza_san_pedro.jpg', 'dia_plaza_san_pedro.jpg', 'dia_basilica_san_pedro.jpg', 'cupula_basilica_san_pedro.jpg', 'dia_terraza_pincio.jpg', 'dia_parque_villa_borghese_templo_esculapio.jpg', 'dia_jardines_pincio_hidrocronometro.jpg', 'dia_puente_sant_angelo.jpg', 'dia_ojo_cerradura_aventino.jpg', 'noche_piazza_navona.jpg', 'navidad_mercadillo_piazza_navona.jpg', 'noche_puente_y_castillo_sant_angelo.jpg', 'dia_parque_villa_borghese.jpg', 'dia_via_conciliazione.jpg', 'dia_teatro_de_marcelo.jpg', 'dia_porta_pinciana.jpg', 'dia_plaza_venecia.jpg', 'dia_via_dei_fori_imperiali.jpg', 'dia_via_condotti.jpg', 'dia_via_veneto.jpg', 'dia_fuente_del_triton.jpg', 'dia_castillo_sant_angelo_dentro.jpg', 'dia_terraza_altar_patria.jpg', 'dia_museos_capitolinos.jpg', 'dia_plaza_campidoglio.jpg', 'dia_santa_maria_aracoeli.jpg', 'dia_foros_de_trajano.jpg', 'dia_santa_maria_maggiore.jpg', 'dia_san_pietro_in_vincoli.jpg', 'dia_san_juan_de_letran.jpg', 'dia_san_clemente.jpg', 'dia_termas_de_caracalla.jpg', 'dia_circo_maximo.jpg', 'dia_boca_de_la_verdad.jpg', 'dia_mercado_de_testaccio.jpg', 'dia_fontana_de_trevi.jpg', 'dia_plaza_de_espana.jpg', 'dia_galeria_borghese.jpg', 'dia_piazza_del_popolo.jpg', 'dia_santa_maria_del_popolo.jpg', 'dia_ara_pacis.jpg', 'dia_via_margutta.jpg', 'dia_reloj_de_agua_pincio.jpg', 'dia_villa_farnesina.jpg', 'dia_catacumbas_san_calixto.jpg', 'dia_via_appia_antica.jpg'])
/** Lo que sale en los datos con nombre y NO es una parada con foto: «Museo Atlántico» solo está en EXPLORAR, sin coordenadas («No es una parada»), y no hay ninguna foto libre que se pueda comprobar. */
const NO_SON_PARADA = new Set(['Museo Atlántico'])

const FECHAS = ['2027-01-12', '2027-05-31', '2026-12-23']

/** Todos los nombres con los que algo puede salir como parada en un destino, según sus datos. */
function nombresDeLosDatos(destino, data) {
  const nombres = new Map()
  const apunta = (n, de) => {
    if (typeof n === 'string' && n.trim() && !NO_SON_PARADA.has(n) && !nombres.has(n)) nombres.set(n, de)
  }
  const anda = (nodo, de) => {
    if (Array.isArray(nodo)) nodo.forEach((x) => anda(x, de))
    else if (nodo && typeof nodo === 'object') {
      // (El desayuno es una pausa, se pinta como la comida; no lleva foto de parada.)
      if (typeof nodo.lugar === 'string' && nodo.tipo !== 'desayuno') apunta(nodo.lugar, de)
      for (const v of Object.values(nodo)) anda(v, de)
    }
  }
  for (const f of ['listas.json', '_dias_coche.json']) if (fs.existsSync(`data/dias/${destino}/${f}`)) anda(json(`data/dias/${destino}/${f}`), f)
  const restaurantes = new Set((data.restaurants ?? []).map((r) => r.name))
  for (const p of data.places ?? []) apunta(p.name, 'sitios')
  for (const p of data.lugares_solo_lista ?? []) apunta(p.name, 'solo en EXPLORAR')
  for (const w of Object.values(data.night_walks ?? {})) for (const s of w.recorrido ?? []) apunta(s, 'paseo nocturno')
  for (const n of data.night_experiences ?? []) apunta(n.name, 'nocturnas')
  for (const z of Object.values(data.destination_config?.paseo_libre?.zonas ?? {})) apunta(z.foto, 'paseo libre')
  apunta(data.default_free_tour?.name, 'Free Tour')
  for (const r of restaurantes) nombres.delete(r)
  return nombres
}

/** Las paradas tal como las saca el motor (con el nombre con el que la app pide su foto). */
async function paradasDelMotor(data) {
  const salen = new Map()
  const city = data.destination
  const coche = data.destination_config?.medio === 'coche'
  const habla = { log: console.log, warn: console.warn, info: console.info }
  console.log = console.warn = console.info = () => {}
  try {
    for (const iso of FECHAS) {
      for (const dias of coche ? [1, 2, 3, 4, 5, 6, 7, 8] : [1, 2, 3, 4, 5, 6, 7]) {
        for (const diaCuatro of !coche && dias >= 4 ? ['roma', 'excursion'] : ['roma']) {
          for (let d = 1; d <= dias; d++) {
            const day = await buildDayBlockV3(data, dias + 1, false, d, null, iso, [], [], { city, scheduler: 'v3', engine: 'v4', month: null, diaCuatro })
            if (!day) continue
            const fecha = new Date(Date.parse(`${iso}T12:00:00Z`) + (d - 1) * 86400000).toISOString().slice(0, 10)
            for (const s of [...(day.stops ?? []), ...(day.spare_stops ?? []), ...(day.rain_plan?.add ?? [])]) {
              if (s.is_break || s.is_arrival || s.photo_url) continue
              const base = s.photo_name ?? s.name
              const pide = s.is_night_experience && !/\(noche\)$|\sde noche$/i.test(base) ? `${base} (noche)` : base
              const clave = `${pide}|${s.no_own_photo ? 'no_own' : ''}|${s.is_free_walk && !s.photo_name ? 'paseo' : ''}`
              if (!salen.has(clave)) salen.set(clave, { pide, fecha, sinPropia: Boolean(s.no_own_photo), paseoSinFoto: Boolean(s.is_free_walk && !s.photo_name), parada: s.name })
            }
          }
        }
      }
    }
  } finally {
    Object.assign(console, habla)
  }
  return [...salen.values()]
}

export async function probarFotos(comprueba) {
  const destinos = fs.readdirSync('data/dias').filter((d) => fs.existsSync(`data/dias/${d}/_fotos.json`) && fs.existsSync(`data/pipeline_v2/${d}.json`))
  comprueba('fotos-destinos', destinos.includes('roma') && destinos.includes('lanzarote'), `Roma y Lanzarote se miran (${destinos.join(', ')})`)
  const usadas = new Map() // «destino/archivo» → entrada
  for (const destino of destinos) {
    const data = json(`data/pipeline_v2/${destino}.json`)
    const city = data.destination
    const tabla = photosFor(destino)
    const sin = []
    const mira = (nombre, fecha, de) => {
      const foto = fotoPropiaDeParada(tabla, findPipelineV2Data(city), nombre, fecha)
      if (!foto) sin.push(`${nombre} [${de}]`)
      else usadas.set(`${destino}/${foto.archivo}`, { destino, carpeta: tabla.carpeta, foto })
    }
    const delDato = nombresDeLosDatos(destino, data)
    for (const [nombre, de] of delDato) mira(nombre, '2027-06-15', de)
    comprueba('fotos-datos', delDato.size > 20 && sin.length === 0, `${city}: los ${delDato.size} nombres de sus datos tienen su foto guardada${sin.length ? ` — SIN FOTO: ${sin.join(' · ')}` : ''}`)
    sin.length = 0
    const delMotor = await paradasDelMotor(data)
    for (const p of delMotor) {
      if (p.paseoSinFoto || p.sinPropia) sin.push(`${p.parada} [${p.paseoSinFoto ? 'paseo sin foto' : 'se le quita la suya por repetida'}]`)
      else mira(p.pide, p.fecha, `motor: ${p.parada}`)
    }
    comprueba('fotos-motor', delMotor.length > 20 && sin.length === 0, `${city}: las ${delMotor.length} paradas distintas que saca el motor tienen su foto guardada${sin.length ? ` — SIN FOTO: ${sin.join(' · ')}` : ''}`)
  }
  // Cada foto que usa una parada: los tres archivos, y de quién es.
  const faltan = []
  const sinCredito = []
  for (const { destino, carpeta, foto } of usadas.values()) {
    const base = `public${carpeta}/${foto.archivo}`
    for (const f of [base, base.replace(/\.jpg$/, '_p.jpg'), base.replace(/\/([^/]+)\.jpg$/, '/mini/$1.webp')]) {
      // (Un hueco puede no tener versión pequeña: sale la grande.)
      if (!fs.existsSync(f) && !(foto.hueco && f.endsWith('_p.jpg'))) faltan.push(f)
    }
    const autor = foto.credito?.autor || foto.autor
    const licencia = foto.credito?.licencia || foto.fuente
    const enlace = foto.credito?.enlace || foto.enlace
    if (!(autor && licencia && enlace) && foto.origen !== 'Eric' && !(destino === 'roma' && SIN_CREDITO_DE_ANTES.has(foto.archivo))) sinCredito.push(`${destino}/${foto.archivo}`)
  }
  comprueba('fotos-archivos', usadas.size > 100 && faltan.length === 0, `los archivos de las ${usadas.size} fotos de paradas están en disco (grande, tarjeta y miniatura)${faltan.length ? ` — FALTAN: ${faltan.join(' · ')}` : ''}`)
  comprueba('fotos-credito', sinCredito.length === 0, `cada foto lleva autor, licencia y fuente (o es de Eric)${sinCredito.length ? ` — SIN CRÉDITO: ${sinCredito.join(' · ')}` : ''}`)

  // Las dos que vio Eric.
  for (const nombre of ['Terraza del Pincio', 'Piazza del Popolo']) {
    const foto = fotoPropiaDeParada(photosFor('roma'), findPipelineV2Data('Roma'), nombre, '2026-12-03')
    const tarjeta = foto ? `public/fotos/roma/${foto.archivo.replace(/\.jpg$/, '_p.jpg')}` : ''
    comprueba('fotos-las-dos', Boolean(foto) && foto.cuando === 'dia' && fs.existsSync(`public/fotos/roma/${foto.archivo}`) && fs.existsSync(tarjeta) && fs.statSync(tarjeta).size < 150000, `${nombre}: foto de día guardada (${foto?.archivo}) y de tarjeta ligera`)
  }

  // (V100d) TODA foto de fuera guardada, citada en «Créditos»: las de las paradas, las que no usa ninguna, la portada del destino y los Dorados (antes solo las de las paradas con `credito` relleno:
  // 18 fotos de Commons con el autor en sus otros campos se quedaban sin citar).
  const creditos = json('data/creditos/fotos_commons.json')
  const otras = json('data/creditos/fotos_otras.json')
  const dorados = json('data/creditos/fotos_dorados.json')
  // (V100e, Eric, 11-dic) Las fotos guardadas de las excursiones son de Civitatis, con permiso: apuntadas aparte, sin línea de crédito (la app no importa esa lista ni dice su nombre).
  const deExcursion = json('data/creditos/fotos_excursiones.json')
  const lugaresExc = Object.entries(json('data/destinos/lugares_de_excursion.json')).filter(([k]) => !k.startsWith('_')).flatMap(([, l]) => Object.values(l)).map((l) => l?.foto).filter(Boolean)
  // Las que ya están en las fotos del destino (Nápoles, Ostia, La Graciosa: de Wikimedia Commons) llevan su propio crédito, no el de Civitatis.
  const conSuCredito = new Set(['roma', 'lanzarote'].flatMap((d) => json(`data/dias/${d}/_fotos.json`).fotos.map((x) => `/fotos/${d}/${x.archivo}`)))
  const excSinApuntar = lugaresExc.filter((f) => !deExcursion.some((e) => e.archivo === f && e.origen === 'Civitatis' && e.licencia === 'con permiso de Civitatis') && !conSuCredito.has(f))
  comprueba('fotos-creditos', lugaresExc.length >= 7 && excSinApuntar.length === 0 && deExcursion.every((e) => fs.existsSync(`public${e.archivo}`)) && !/fotos_excursiones|civitatis/i.test(fs.readFileSync('src/components/perfil/Creditos.tsx', 'utf8')), `las de las excursiones constan como de Civitatis, con permiso, y no salen en «Créditos»${excSinApuntar.length ? ` — SIN APUNTAR: ${excSinApuntar.join(' · ')}` : ''}`)
  const igual = (a, b) => decodeURIComponent(a ?? '') === decodeURIComponent(b ?? '')
  const citada = (lista, f) => Boolean(f.autor && f.licencia && f.enlace) && lista.some((c) => igual(c.enlace, f.enlace) && c.autor === f.autor && c.licencia === f.licencia)
  const deFuera = fotosDeFuera()
  const sinCitar = deFuera.filter((f) => esDeCommons(f) && !citada(creditos, f))
  const pantalla = leer('src/components/perfil/Creditos.tsx')
  comprueba('fotos-creditos', deFuera.filter(esDeCommons).length >= 50 && sinCitar.length === 0 && /fotos_commons\.json/.test(pantalla), `las de Wikimedia Commons salen en «Créditos» (${creditos.length})${sinCitar.length ? ` — SIN CITAR: ${sinCitar.map((f) => `${f.destino}/${f.archivo}`).join(', ')}` : ''}`)
  const otrasSinCitar = deFuera.filter((f) => !esDeCommons(f) && !citada(otras, f))
  comprueba('fotos-creditos', otrasSinCitar.length === 0 && /fotos_otras\.json/.test(pantalla), `las de Unsplash y las cedidas salen en «Créditos» (${otras.length})${otrasSinCitar.length ? ` — SIN CITAR: ${otrasSinCitar.map((f) => `${f.destino}/${f.archivo}`).join(', ')}` : ''}`)
  const doradosSinCitar = fs.readdirSync('data/logros').filter((a) => a.endsWith('.json')).flatMap((a) => json(`data/logros/${a}`).dorados?.sitios ?? [])
    .filter((d) => d.foto && d.foto.origen !== 'Eric' && !citada(dorados, { autor: d.foto.autor, licencia: d.foto.licencia, enlace: d.foto.enlace ?? d.foto.fuente }))
  comprueba('fotos-creditos', dorados.length >= 9 && doradosSinCitar.length === 0 && /fotos_dorados\.json/.test(pantalla), `las de los Dorados salen en «Créditos»${doradosSinCitar.length ? ` — SIN CITAR: ${doradosSinCitar.map((d) => d.nombre).join(', ')}` : ''}`)

  // La pieza que las pinta: capas, otra foto antes que el degradado, y un fallo de red no se apunta como «sin foto».
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v93cfotos-'))
  const fetchDeAntes = globalThis.fetch
  try {
    const empaqueta = async (entrada, nombre) => {
      const salida = path.join(tmp, nombre)
      await build({ entryPoints: [entrada], bundle: true, platform: 'node', format: 'esm', outfile: salida, logLevel: 'silent' })
      return import(pathToFileURL(salida).href)
    }
    const C = await empaqueta('src/lib/capasDeFoto.ts', 'capas.mjs')
    const g = '/fotos/roma/dia_piazza_del_popolo.jpg?v=1'
    const p = '/fotos/roma/dia_piazza_del_popolo_p.jpg?v=1'
    const m = '/fotos/roma/mini/dia_piazza_del_popolo.webp?v=1'
    const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)
    comprueba('fotos-capas', igual(C.capasDeLaFoto(g, '', []), [m, p, g]), 'entra por capas: miniatura, tarjeta y grande')
    comprueba('fotos-capas', igual(C.capasDeLaFoto(g, '', [g]), [m, p]) && !C.hayQuePedirOtra(g, [g]), 'si no carga la grande, se queda la de tarjeta')
    comprueba('fotos-capas', C.hayQuePedirOtra(g, [g, p]) && igual(C.capasDeLaFoto(g, 'https://x/otra.jpg', [g, p]), [m, 'https://x/otra.jpg']), 'sin la grande ni la de tarjeta, se prueba otra')
    comprueba('fotos-capas', igual(C.capasDeLaFoto(g, '', [g, p, m]), []) && igual(C.capasDeLaFoto('', '', []), []), 'solo sin ninguna queda el degradado')
    const pieza = leer('src/components/route/hoy/v2/FotoDeLaParada.tsx')
    comprueba('fotos-capas', /rotas\.id === parada\.id/.test(pieza) && /from '\.\/FotoDeLaParada'/.test(leer('src/components/route/hoy/v2/ParadaHoy.tsx')), 'el fallo de una foto no pasa a la parada siguiente; HOY usa esa pieza')
    const P = await empaqueta('src/lib/placePhoto.ts', 'foto.mjs')
    let veces = 0
    globalThis.fetch = async () => {
      veces++
      if (veces === 1) throw new Error('sin cobertura')
      if (veces === 2) return { ok: false, json: async () => ({}) }
      return { ok: true, json: async () => ({ photo_source: 'propia', photo_url: g, photo_small: p }) }
    }
    const a = await P.fetchPlacePhoto('Piazza del Popolo', 'Roma')
    const b = await P.fetchPlacePhoto('Piazza del Popolo', 'Roma')
    const c = await P.fetchPlacePhoto('Piazza del Popolo', 'Roma')
    comprueba('fotos-reintento', a === null && b === null && c === p && veces === 3, `sin cobertura no se apunta «sin foto»: se vuelve a preguntar (peticiones ${veces})`)
  } finally {
    globalThis.fetch = fetchDeAntes
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let bien = 0
  const mal = []
  await probarFotos((regla, ok, texto) => (ok ? bien++ : mal.push(`${regla}: ${texto}`)))
  console.log(`_v93c_fotos: ${bien} bien, ${mal.length} fallos`)
  for (const f of mal) console.log(' - ' + f)
  process.exit(mal.length ? 1 : 0)
}
