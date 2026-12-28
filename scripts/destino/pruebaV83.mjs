// V83: EL PERFIL (VITRINA GRANDE Y DOS TARJETAS) Y «LA VUELTA AL MUNDO».
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV83.mjs      (con Vite en 5173; la demo de logros es de mentira: no toca Supabase)
// Comprueba, con la cuenta de verdad (shared/logros/kilometros.js, la misma del servidor y de la pantalla): Barcelona → Roma ida y vuelta ≈ 1.720 km (±2 %), el mismo recorrido dos veces suma dos veces y sale en una sola fila,
// un viaje con dos destinos suma los tres tramos, un viaje sin empezar no cuenta, un viaje borrado no cuenta, las metas (999 km sin medalla, 1.000 con la primera, 40.075 con la última), el logro en el servidor,
// la bola (lo de detrás no se ve; sin librerías pesadas; ninguna consulta nueva a Supabase) y, en la app (un Chrome), la vitrina sin «+», con 0 logros «Mis logros ›», las dos tarjetas, la pantalla de la vuelta
// (los km suben, la bola gira sola y se para cuando otra pantalla la tapa) y «Sin viajes todavía». Un solo Chrome, cerrado al acabar.
import fs from 'node:fs'
import { cargarDatos } from '../../server/logros/datos.js'
import { calcular } from '../../server/logros/motor.js'
import { construirGanados, cuentasDeFamilias } from '../../server/logros/pantallas/ganados.js'
import { resumenDeVitrina } from '../../server/logros/pantallas/perfil.js'
import {
  distanciaKm, faltanParaLaVuelta, fraccionDeVuelta, kmDeRecorrido, kmPorViaje, kmTotales, METAS_VUELTA, metasConseguidas, recorridosDe, siguienteMeta, textoDeKm, viajeParaLaVuelta, viajesDeLaVuelta, VUELTA_COMPLETA_KM,
} from '../../shared/logros/kilometros.js'
import { arcoEntre, giroDe, proyectar, puntoEnBola, seVe, trazadoDeArco } from '../../src/components/logros/pantallas/vuelta/geometria.ts'
import { preparar, ponerViajes, abrirPerfil, CIUDADES, VIAJES_DE_EJEMPLO } from './_v83_preparar.mjs'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push({ regla, texto })
    console.log(`  FALLO [${regla}] ${texto}`)
  }
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

/** Una ruta mínima como las guardadas: origen, destinos (cada uno un tramo, con una parada en sus coordenadas) y fechas. */
// (V86b) «La vuelta al mundo» cuenta los viajes ACABADOS: por defecto el viaje dura 4 días y ya acabó (salvo que se pase `fin`).
const masDias = (iso, n) => new Date(new Date(`${iso}T12:00:00Z`).getTime() + n * 86400000).toISOString().slice(0, 10)
const ruta = (origen, destinos, inicio, fin = inicio ? masDias(inicio, 4) : undefined) => ({
  id: 'x',
  destination: destinos[0],
  answers: { dateRange: inicio ? { start: inicio, end: fin } : undefined, originPlace: origen ? { name: origen, fullName: `${origen}, x`, coordinates: { lat: CIUDADES[origen].lat, lng: CIUDADES[origen].lng }, countryCode: CIUDADES[origen].pais } : undefined },
  days: destinos.map((c, i) => ({ id: `d${i}`, dayNumber: i + 1, city: c, stops: [{ id: `s${i}`, name: c, coordinates: { lat: CIUDADES[c].lat, lng: CIUDADES[c].lng } }] })),
})
const HOY = '2026-11-28'

/* 1. La cuenta de km */
console.log('1. La cuenta de kilómetros (shared/logros/kilometros.js)')
{
  const bcn = ruta('Barcelona', ['Roma'], '2026-10-01')
  const v = viajeParaLaVuelta(bcn, HOY)
  debe(v && Math.abs(v.km - 860) / 860 < 0.02, 'bcn-roma', `Barcelona → Roma, SOLO IDA (V110d): ${v?.km?.toFixed(0)} km (unos 860, margen del 2 %; antes 1.720 con la vuelta)`)
  debe(Math.abs(distanciaKm(CIUDADES.Barcelona, CIUDADES.Roma) - v.km) < 0.01, 'en-linea-recta', 'es la distancia en línea recta (círculo máximo) de la ida, sin la vuelta a casa (V110d)')

  const dos = viajesDeLaVuelta([{ id: 'a', route: bcn }, { id: 'b', route: ruta('Barcelona', ['Roma'], '2026-05-01') }], HOY)
  const filas = recorridosDe(dos)
  debe(Math.abs(kmTotales(dos) - 2 * v.km) < 0.01, 'repetido-suma-dos-veces', `el mismo recorrido dos veces suma dos veces: ${kmTotales(dos).toFixed(0)} km`)
  debe(filas.length === 1 && filas[0].viajes === 2 && filas[0].nombre === 'Barcelona → Roma' && Math.abs(filas[0].km - 2 * v.km) < 0.01, 'una-sola-fila', `y sale en UNA fila «${filas[0]?.nombre} · ${filas[0]?.viajes} viajes»`)

  const multi = viajeParaLaVuelta(ruta('Barcelona', ['Roma', 'Florencia'], '2026-10-01'), HOY)
  const tres = distanciaKm(CIUDADES.Barcelona, CIUDADES.Roma) + distanciaKm(CIUDADES.Roma, CIUDADES.Florencia)
  debe(multi && Math.abs(multi.km - tres) < 0.01, 'dos-destinos-dos-tramos', `un viaje con dos destinos suma sus dos idas: ${multi?.km?.toFixed(0)} = ${tres.toFixed(0)} km (origen → A → B, sin la vuelta a casa, V110d)`)
  debe(kmDeRecorrido(CIUDADES.Barcelona, [CIUDADES.Roma, CIUDADES.Florencia]) === multi.km, 'misma-funcion', 'la función de recorrido da lo mismo que la del viaje')

  debe(viajeParaLaVuelta(ruta('Barcelona', ['Roma'], '2026-12-15'), HOY) === null, 'sin-empezar', 'un viaje que aún no ha empezado no cuenta')
  debe(viajeParaLaVuelta(ruta('Barcelona', ['Roma'], HOY), HOY) === null && viajeParaLaVuelta(ruta('Barcelona', ['Roma'], HOY), HOY, true) !== null, 'empieza-hoy', '(V86b) el viaje que empieza hoy está en curso y no cuenta; si se cierra, sí')
  debe(viajeParaLaVuelta(ruta('Barcelona', ['Roma'], null), HOY) === null, 'sin-fechas', 'un viaje sin fechas no cuenta')
  debe(viajeParaLaVuelta(ruta(null, ['Roma'], '2026-10-01'), HOY) === null, 'sin-origen', 'un viaje sin origen no suma (no se inventa)')
  const conBorrado = viajesDeLaVuelta([{ id: 'a', route: bcn }], HOY)
  debe(kmTotales(conBorrado) < kmTotales(dos), 'borrado', 'un viaje borrado (que ya no está en la lista) no cuenta')
  const lista = kmPorViaje([{ id: 'a', route: bcn }, { id: 'p', route: ruta('Madrid', ['Sevilla'], '2027-01-01') }], HOY)
  debe(lista.length === 1 && lista[0].trip_id === 'a' && lista[0].inicio === '2026-10-01', 'lista-para-el-servidor', 'para el servidor: solo los viajes acabados, con su día y sus km')
  debe(textoDeKm(25980) === '25.980' && textoDeKm(999) === '999' && textoDeKm(5000) === '5.000', 'miles', 'los miles llevan punto («5.000», «25.980»)')

  // Las metas
  debe(JSON.stringify(METAS_VUELTA.map((m) => m.km)) === '[1000,5000,10000,20000,40075,60113,80150,120225,384400]' && VUELTA_COMPLETA_KM === 40075, 'nueve-metas', '(V90) las 9 metas: las 5 de la primera vuelta (1.000 · 5.000 · 10.000 · 20.000 · 40.075) y 60.113 · 80.150 · 120.225 · 384.400')
  debe(metasConseguidas(999).length === 0, 'meta-999', '999 km: ninguna medalla')
  debe(metasConseguidas(1000).length === 1 && metasConseguidas(1000)[0].nombre === 'Los primeros mil', 'meta-1000', '1.000 km: la primera («Los primeros mil»)')
  debe(metasConseguidas(40075).length === 5 && metasConseguidas(40075)[4].nombre === 'La vuelta al mundo', 'meta-40075', '40.075 km: las cinco, la última «La vuelta al mundo»')
  debe(siguienteMeta(25980)?.faltan === 14095 && siguienteMeta(40075)?.km === 60113 && siguienteMeta(384400) === null, 'siguiente', `con 25.980 km faltan ${siguienteMeta(25980)?.faltan} (14.095) para la vuelta; con 40.075 la siguiente es la «Vuelta y media»; con 384.400 no hay siguiente`)
  debe(faltanParaLaVuelta(25980) === 14095 && Math.round(fraccionDeVuelta(25980) * 100) === 65, 'cifras-del-dibujo', 'las cifras de Design: 65 % y «Te faltan 14.095 km»')
  debe(fraccionDeVuelta(90000) === 1, 'anillo-tope', 'el anillo no pasa de lleno')
}

/* 2. El servidor: el logro */
console.log('2. El servidor: el logro «La vuelta al mundo»')
{
  const datos = cargarDatos()
  const def = datos.viajero.logros.find((d) => d.id === 'vuelta_al_mundo')
  debe(def && def.activo !== false && def.version === 1 && def.escalones.map((e) => e.n).join() === '1000,5000,10000,20000,40075,60113,80150,120225,384400', 'logro-encendido', 'el logro está encendido (versión 1) con sus 9 metas en km (V90)')
  debe(def?.escalones.map((e) => e.nombre).join('|') === 'Los primeros mil|Gran recorrido|Un cuarto de vuelta al mundo|Media vuelta al mundo|La vuelta al mundo|Vuelta y media|Dos vueltas al mundo|Tres vueltas al mundo|De la Tierra a la Luna', 'nombres', 'con sus 9 nombres')
  const gana = (km) => calcular({ datos, hechos: [], viajes: {}, cuenta: { alta_cuenta: '2026-01-01T00:00:00Z' }, ahora: '2026-11-28T10:00:00Z', km })
  const claves = (m) => [...m.values()].filter((i) => i.logro === 'viajero:vuelta_al_mundo').map((i) => Number(i.escalon)).sort((a, b) => a - b)
  debe(claves(gana([])).length === 0, 'sin-km', 'sin viajes acabados no se gana nada')
  debe(claves(gana([{ trip_id: 'a', inicio: '2026-01-10', km: 999 }])).length === 0, 'servidor-999', '999 km: sin medalla')
  debe(claves(gana([{ trip_id: 'a', inicio: '2026-01-10', km: 1000 }])).join() === '1000', 'servidor-1000', '1.000 km: la primera')
  debe(claves(gana([{ trip_id: 'a', inicio: '2026-01-10', km: 30000 }, { trip_id: 'b', inicio: '2026-02-10', km: 10075 }])).join() === '1000,5000,10000,20000,40075', 'servidor-40075', '40.075 km: la última, y todas las de antes')
  const dosViajes = gana([{ trip_id: 'a', inicio: '2026-01-10', km: 600 }, { trip_id: 'b', inicio: '2026-03-10', km: 600 }])
  const it = [...dosViajes.values()].find((i) => i.logro === 'viajero:vuelta_al_mundo' && i.escalon === '1000')
  debe(it?.trip_id === 'b' && String(it.en).startsWith('2026-03-10'), 'se-gana-en-el-viaje-que-lo-cruza', 'la primera meta se gana en el viaje con el que la suma llega a ella')
  const rep = gana([{ trip_id: 'a', inicio: '2026-01-10', km: 1720 }, { trip_id: 'b', inicio: '2026-02-10', km: 1720 }])
  debe(claves(rep).join() === '1000', 'repetido-en-el-servidor', 'el mismo recorrido dos veces (3.440 km) suma las dos veces')
  // EXP: sin poner
  const exp = JSON.parse(leer('data/logros/exp.json'))
  // (V86b) La EXP la decidió Eric (V86): 25 · 100 · 175 · 350 · 1.000.
  debe(JSON.stringify(exp.viajero.vuelta_al_mundo) === JSON.stringify({ 1000: 25, 5000: 100, 10000: 175, 20000: 350, 40075: 1000, 60113: 1250, 80150: 1500, 120225: 2000, 384400: 3000 }), 'exp-puesta', 'la EXP de «La vuelta al mundo»: 25 · 100 · 175 · 350 · 1.000 (decidida por Eric) y, V90, 1.250 · 1.500 · 2.000 · 3.000')
  const items = gana([{ trip_id: 'a', inicio: '2026-01-10', km: 12000 }])
  const g = construirGanados({ datos, catalogos: {}, items, cuentan: [], viajes: {}, perfil: { vitrina: { baldas: {}, titulo: null } }, ahora: new Date('2026-11-28T10:00:00Z'), km: [{ trip_id: 'a', inicio: '2026-01-10', km: 12000 }] })
  const fila = g.viajero.flatMap((x) => x.filas).find((f) => f.id === 'vuelta_al_mundo')
  debe(fila && fila.cuenta?.n === 12000 && fila.escalon === 10000 && fila.siguiente?.n === 20000 && fila.siguiente?.faltan === 8000, 'fila-de-todos-mis-logros', `la fila de «Todos mis logros»: ${fila?.cuenta?.n} km, la que toca 10.000, siguiente 20.000 (faltan ${fila?.siguiente?.faltan})`)
  debe(cuentasDeFamilias({ datos, items, cuentan: [], viajes: {}, km: [{ km: 1.4 }, { km: 2.2 }] }).vuelta_al_mundo === 4, 'cuenta-redondeada', 'la cuenta de la familia redondea al km')
  const ficha = fila?.siguiente
  debe(ficha && /Gran|Media/.test(String(ficha.nombre)) || ficha?.nombre === 'Media vuelta al mundo', 'siguiente-con-nombre', 'la siguiente meta lleva su nombre')

  // La vitrina del Perfil: las REALES de las elegidas
  const itemsV = new Map([
    ['*|viajero:paises|3', { clave: '*|viajero:paises|3', logro: 'viajero:paises', escalon: '3', destino: '*', en: '2026-03-01T10:00:00Z' }],
    ['*|viajero:viajes|1', { clave: '*|viajero:viajes|1', logro: 'viajero:viajes', escalon: '1', destino: '*', en: '2026-04-01T10:00:00Z' }],
    ['*|viajero:destinos|1', { clave: '*|viajero:destinos|1', logro: 'viajero:destinos', escalon: '1', destino: '*', en: '2026-05-01T10:00:00Z' }],
    ['*|viajero:vuelta_al_mundo|1000', { clave: '*|viajero:vuelta_al_mundo|1000', logro: 'viajero:vuelta_al_mundo', escalon: '1000', destino: '*', en: '2026-06-01T10:00:00Z' }],
  ])
  const sin = resumenDeVitrina({ items: itemsV })
  debe(sin.recientes.length === 3 && sin.logros === 4, 'vitrina-sin-elegir', 'sin elegir nada: los 3 últimos que ganó (como siempre)')
  const elegida = resumenDeVitrina({ items: itemsV, guardada: { baldas: { viajero: ['*|viajero:paises|3', '*|viajero:vuelta_al_mundo|1000'] }, titulo: null } })
  debe(elegida.recientes.map((r) => r.logro).join() === 'viajero:paises,viajero:vuelta_al_mundo', 'vitrina-elegida', `eligiendo dos, salen ESAS dos: ${elegida.recientes.map((r) => r.logro)}`)
  debe(resumenDeVitrina({ items: new Map() }).logros === 0 && resumenDeVitrina({ items: new Map() }).recientes.length === 0, 'vitrina-vacia', 'sin logros: 0 y ninguna medalla')
}

/* 3. La geometría de la bola */
console.log('3. La bola: lo de detrás no se ve')
{
  const g = giroDe(0, 0) // el centro de la bola es (0°, 0°)
  const delante = proyectar(0, 0, g)
  const detras = proyectar(0, 180, g)
  debe(seVe(delante) && !seVe(detras), 'detras-no-se-ve', 'un punto de la cara de atrás no se ve; uno de delante, sí')
  debe(puntoEnBola({ lat: 0, lng: 170 }, g, 170, 170, 138).visible === false && puntoEnBola({ lat: 10, lng: 20 }, g, 170, 170, 138).visible === true, 'marcas', 'las bolitas de atrás se esconden y las de delante salen')
  const arco = arcoEntre({ lat: 41.4, lng: 2.2 }, { lat: 40.7, lng: -74 })
  const q = arco.en(0.5)
  debe(q.r > 1.05, 'levantado', `el arco va levantado sobre la bola (${q.r.toFixed(3)} radios)`)
  const e = arco.en(0)
  debe(Math.abs(e.lat - 41.4) < 0.01 && Math.abs(arco.en(1).lng - -74) < 0.01 && Math.abs(e.r - 1) < 1e-9, 'extremos', 'empieza en el origen y acaba en el destino, pegado a la bola')
  const todoDetras = trazadoDeArco(arcoEntre({ lat: 0, lng: 170 }, { lat: 0, lng: 175 }), g, 170, 170, 138)
  debe(todoDetras === '', 'arco-de-atras', 'un arco que queda entero detrás de la bola no se dibuja')
  const entero = trazadoDeArco(arco, giroDe(-35, 40), 170, 170, 138)
  debe(entero.startsWith('M') && (entero.match(/M/g) ?? []).length >= 1, 'arco-de-delante', 'un arco de delante sí')
}

/* 4. El código */
console.log('4. El código')
{
  const vit = sinComentarios(leer('src/components/logros/pantallas/perfil/VitrinaDelPerfil.tsx'))
  debe(!/data-mas-de-vitrina|Poner un logro|M12 5v14M5 12h14/.test(vit), 'sin-mas', 'la vitrina del Perfil no lleva «+»')
  // (V130a) El texto sale de `shared/textos` con t(): la vitrina usa la clave y la clave dice lo de siempre.
  debe(vit.includes("t('perfil.vitrina_del_perfil.elige_los_logros_que_quieres')") && leer('shared/textos/idiomas/es/perfil.vitrina_del_perfil.js').includes(`'perfil.vitrina_del_perfil.elige_los_logros_que_quieres': "Elige los logros que quieres presumir"`), 'textos-vitrina', '(V96c) «Elige los logros que quieres presumir» en la vacía (sin botón «Mis logros ›»: lo cubre la tarjeta «Mis logros»)')
  const cuerpo = sinComentarios(leer('src/components/logros/pantallas/perfil/CuerpoConLogros.tsx'))
  debe(!/bolaParaTodos/.test(cuerpo) && /FilaDeTarjetas|filaDeTarjetas/.test(cuerpo) && /comoTarjeta/.test(cuerpo), 'fuera-la-bola', 'fuera la bola grande del Perfil: una fila con dos tarjetas')
  // (V93c §3) Sin viajes «Mis viajes» no sale: ya no hay [Crea tu primer viaje]; en este archivo, ningún degradado dorado a mano.
  debe(!/data-sin-viajes|data-crear-primer-viaje/.test(cuerpo) && !/linear-gradient\(135deg,#(F3E2B0|F6E7BD)/.test(cuerpo), 'boton-dorado-unico', 'sin «Mis viajes» vacío y sin dorados a mano')
  const tarj = leer('src/components/logros/pantallas/perfil/TarjetasDelPerfil.tsx')
  debe(['japon', 'capadocia', 'nueva_york'].every((f) => tarj.includes(`/fotos/entrada/${f}.webp`)) && ['japon', 'capadocia', 'nueva_york'].every((f) => fs.existsSync(`public/fotos/entrada/${f}.webp`)), 'postales', 'las 3 postales son Japón, Capadocia y Nueva York (nuestras fotos)')
  const nuevos = ['src/components/logros/pantallas/VueltaAlMundo.tsx', 'src/components/logros/pantallas/vuelta/GloboDeLaVuelta.tsx', 'src/components/logros/pantallas/vuelta/geometria.ts', 'src/components/logros/pantallas/vuelta/tramos.ts', 'src/components/logros/pantallas/perfil/TarjetasDelPerfil.tsx', 'src/lib/vueltaAlMundo.ts', 'shared/logros/kilometros.js']
  for (const f of nuevos) {
    const t = sinComentarios(leer(f))
    debe(!/supabase|fetch\(|\/api\//.test(t), 'sin-consultas-' + f.split('/').pop(), `${f.split('/').pop()}: ninguna consulta a Supabase ni a la API (solo mira los viajes del móvil)`)
    debe(!/from 'mapbox-gl'|from 'maplibre-gl'|from 'three'|from 'd3|from 'cobe'|from 'globe\.gl'/.test(t), 'sin-libreria-' + f.split('/').pop(), `${f.split('/').pop()}: ninguna librería pesada`)
  }
  const g = leer('src/components/logros/pantallas/vuelta/GloboDeLaVuelta.tsx')
  debe(/onPointerDown/.test(sinComentarios(g)) && !/onClick/.test(sinComentarios(g)), 'se-mueve-con-el-dedo', '(V86b) la bola se mueve con el dedo (arrastrar) y tocar no enseña etiquetas')
  debe(/IntersectionObserver/.test(g) && /visibilitychange/.test(g) && /reducirMovimiento/.test(g) && /pausada/.test(g), 'se-para', 'se para fuera de la vista, en segundo plano, con otra pantalla encima y con «reducir movimiento»')
  const v = sinComentarios(leer('src/components/logros/pantallas/VueltaAlMundo.tsx'))
  debe(!/\bsello\b/i.test(v) && !/\bsello\b/i.test(sinComentarios(tarj)) && !/\bsello\b/i.test(vit), 'sin-sello', 'ningún «sello» en los textos (medalla)')
  debe(/BOTON_ORO/.test(v) && /Compartir/.test(v), 'compartir-dorado', '[Compartir] en dorado (BOTON_ORO)')
  debe(/vuelta_mundo/.test(leer('src/components/logros/pantallas/PantallasHost.tsx')), 'se-carga-al-abrir', 'la pantalla se baja solo al abrirla (PantallasHost, import dinámico)')
}

/* 5. En la app */
console.log('5. En la app (un Chrome, demo de logros)')
const P = await preparar()
const { app, ev, esperar } = P
const J = async (js) => {
  const r = await ev(js)
  return typeof r === 'string' && /^[[{]/.test(r) ? JSON.parse(r) : r
}
try {
  await ponerViajes(P)
  await ev("import('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: null }); return true })")
  await abrirPerfil(P)
  const total = kmTotales(viajesDeLaVuelta(VIAJES_DE_EJEMPLO.map(([id, o, d, ini, dias]) => ({ id, route: ruta(o, d, new Date(Date.now() + ini * 86400000).toISOString().slice(0, 10), new Date(Date.now() + (ini + dias) * 86400000).toISOString().slice(0, 10)) })), new Date().toISOString().slice(0, 10)))
  const perfil = await J(`JSON.stringify((() => {
    const d = document.querySelector('[role="dialog"][aria-label="Perfil"]')
    const vit = d.querySelector('[data-vitrina-del-perfil]')
    const tv = d.querySelector('[data-tarjeta-vuelta-mundo]')
    const td = d.querySelector('[data-tarjeta-donde-ir]')
    const r = (e) => { const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), y: Math.round(b.top) } }
    return {
      vitrinaBotones: Array.from(vit.querySelectorAll('button:not([data-abrir-vitrina])')).map((b) => b.innerText.trim()),
      mas: Boolean(d.querySelector('[data-mas-de-vitrina-cabecera]')) || Boolean(vit.querySelector('[aria-label*="Poner un logro"]')),
      piezas: vit.querySelectorAll('[data-hueco-de-vitrina="pieza"]').length,
      nombresDebajo: Array.from(vit.querySelectorAll('[data-hueco-de-vitrina="pieza"]')).some((h) => h.innerText.trim().length > 0),
      bolaGrande: Boolean(d.querySelector('[data-mapa-primera-vez]')),
      tarjetas: tv && td ? { vuelta: r(tv), donde: r(td), km: tv.dataset.km, texto: tv.innerText.replace(/\\s+/g, ' ') } : null,
      orden: [vit, d.querySelector('[data-mis-viajes]'), tv].map((e) => e && Math.round(e.getBoundingClientRect().top)),
      postales: td ? Array.from(td.querySelectorAll('img')).map((i) => i.getAttribute('src')) : [],
      verTodos: d.querySelector('[data-ver-todos]')?.innerText.trim(),
    }
  })())`)
  debe(!perfil.mas && perfil.piezas === 3 && perfil.vitrinaBotones.every((t) => t === ''), 'vitrina-sin-mas', '(V96c) la vitrina: 3 medallas, sin «+» y sin botón de texto (cada pieza abre su ficha)')
  debe(!perfil.nombresDebajo, 'sin-nombre-debajo', 'las medallas van sin nombre debajo')
  debe(!perfil.bolaGrande, 'bola-grande-fuera', 'la bola grande ya no está en el Perfil')
  debe(perfil.tarjetas && perfil.tarjetas.vuelta.w === perfil.tarjetas.donde.w && perfil.tarjetas.vuelta.h === perfil.tarjetas.donde.h && perfil.tarjetas.vuelta.y === perfil.tarjetas.donde.y, 'dos-tarjetas-iguales', `las dos tarjetas del mismo tamaño: ${JSON.stringify(perfil.tarjetas?.vuelta)} y ${JSON.stringify(perfil.tarjetas?.donde)}`)
  debe(perfil.postales.length === 3 && perfil.postales.every((s) => /\/fotos\/entrada\/(japon|capadocia|nueva_york)\.webp$/.test(s)), 'tres-postales', `siempre las 3 postales: ${perfil.postales.join(' ')}`)
  debe(perfil.tarjetas && Number(perfil.tarjetas.km) === Math.round(total), 'tarjeta-km', `la tarjeta dice los km de la cuenta: ${perfil.tarjetas?.km} = ${Math.round(total)}`)
  debe(perfil.tarjetas && /\d+\.\d{3} km/.test(perfil.tarjetas.texto) && !/\bkm\b.*\bkm\b/.test(perfil.tarjetas.texto.replace(/ /g, ' ')), 'tarjeta-solo-km', `debajo solo los km: «${perfil.tarjetas?.texto}»`)
  debe(perfil.orden[0] < perfil.orden[1] === false && perfil.orden[2] > perfil.orden[0], 'orden', `de arriba abajo: Mis viajes, Mi vitrina, (pasaporte), tarjetas: ${perfil.orden}`)

  // Las dos cosas que se tocan en el Perfil: la tarjeta de las postales (abre el globo grande de siempre) y «N logros ›» (abre «Todos mis logros»)
  await ev("document.querySelector('[data-tarjeta-donde-ir]').click(); true")
  const globo = await esperar("Boolean(document.querySelector('[data-globo-destinos]'))", 40, 300)
  debe(globo, 'postales-abren-el-globo', 'tocar la tarjeta «¿A dónde te apetece ir?» abre el globo a pantalla completa de siempre')
  await ev("import('/src/components/primeraVez/../../lib/primeraVez.ts').then((m) => { m.usePrimeraVezUi.getState().abrirGlobo(false); return true })").catch(() => undefined)
  await app.esp(600)
  await ev("document.querySelector('[data-tarjeta-mis-logros]').click(); true")
  const todos = await esperar("Boolean(document.querySelector('[data-pantalla-logros]'))", 40, 300)
  debe(todos, 'vitrina-abre-todos-mis-logros', '(V96c) la tarjeta «Mis logros» abre «Todos mis logros»')
  await ev("import('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })")
  await app.esp(600)

  // La pantalla grande
  await ev("document.querySelector('[data-tarjeta-vuelta-mundo]').click(); true")
  const abierta = await esperar("Boolean(document.querySelector('[data-vuelta-pantalla]')) && Boolean(document.querySelector('[data-globo-vuelta]'))", 60, 300)
  debe(abierta, 'se-abre', 'tocar la tarjeta abre «La vuelta al mundo»')
  const t0 = await J("JSON.stringify({ n: document.querySelector('[data-vuelta-numero]').innerText.trim(), tramos: document.querySelector('[data-globo-vuelta]').dataset.tramos, marcas: document.querySelector('[data-globo-vuelta]').dataset.marcas })")
  await app.esp(2600)
  // (V93c) En el Chrome de pruebas (que pinta sin tarjeta gráfica) el primer fotograma de la pantalla puede tardar bastantes segundos: se espera a que el número llegue (con tarjeta gráfica va a 60 por segundo; ver DECISIONES_V93c).
  await esperar(`document.querySelector('[data-vuelta-numero]')?.innerText.trim().startsWith('${textoDeKm(total)}')`, 60, 500)
  const pant = await J(`JSON.stringify((() => {
    const n = document.querySelector('[data-vuelta-numero]')
    const filas = Array.from(document.querySelectorAll('[data-recorrido]')).map((f) => f.innerText.replace(/\\s+/g, ' ').trim())
    const metas = Array.from(document.querySelectorAll('[data-meta]')).map((m) => m.dataset.meta + ':' + m.dataset.conseguida)
    const g = document.querySelector('[data-globo-vuelta]')
    return { n: n.dataset.kmNumero, texto: n.innerText.replace(/\\s+/g, ' ').trim(), filas, metas, porcentaje: document.querySelector('[data-vuelta-porcentaje]').innerText, siguiente: document.querySelector('[data-siguiente-meta]').innerText.replace(/\\s+/g, ' '), compartir: Boolean(document.querySelector('[data-compartir-vuelta]')), pointer: getComputedStyle(g).pointerEvents, tierra: document.querySelector('[data-tierra]').getAttribute('d')?.length ?? 0, anillo: document.querySelector('[data-anillo]').dataset.anillo, marcas: Array.from(g.querySelectorAll('[data-marca]')).map((m) => m.dataset.marca + ':' + m.getAttribute('opacity')) }
  })())`)
  debe(/^[\d.]+ km$/.test(pant.texto) && pant.texto.startsWith(textoDeKm(total)), 'numero-sube-hasta-el-total', `el número sube hasta el total: ${t0.n} → ${pant.texto}`)
  debe(pant.filas.length === 4 && pant.filas[0].startsWith('Barcelona → Nueva York') && pant.filas.some((f) => /^Barcelona → Roma · 2 viajes/.test(f)), 'recorridos', `«Tus recorridos»: una fila por recorrido, de más km a menos; Roma repetido en UNA fila: ${pant.filas.join(' | ')}`)
  const kms = pant.filas.map((f) => Number(f.match(/([\d.]+) km$/)[1].replace('.', '')))
  debe(kms.every((k, i) => i === 0 || kms[i - 1] >= k), 'orden-de-recorridos', `ordenados de más km a menos: ${kms}`)
  debe(pant.metas.join() === '1000:1,5000:1,10000:1,20000:0,40075:0,60113:0,80150:0,120225:0,384400:0', 'metas-en-color-y-silueta', `9 metas (V90), las conseguidas en color y las demás en silueta: ${pant.metas}`)
  debe(/27 %/.test(pant.porcentaje) && /Te faltan 8\.\d{3} km para «Media vuelta al mundo»/.test(pant.siguiente) && pant.compartir, 'textos-de-pantalla', `«${pant.porcentaje.replace(/\n/g, ' ')}» y «${pant.siguiente}» y [Compartir]`)
  debe(pant.pointer === 'auto' && pant.tierra > 500, 'bola-con-el-dedo', '(V86b) la bola recibe el dedo (se mueve con él) y tiene las costas dibujadas')
  debe(Number(t0.tramos) >= 4 && pant.marcas.some((m) => m.startsWith('origen')) && pant.marcas.some((m) => m.startsWith('destino')), 'arcos-y-bolitas', `arcos (${t0.tramos}) y bolitas de origen y de destino (${t0.marcas})`)
  debe(Math.abs(Number(pant.anillo) - total / VUELTA_COMPLETA_KM) < 0.001, 'anillo', `el anillo se llena según los km (${pant.anillo})`)

  // Gira sola
  const d1 = await ev("document.querySelector('[data-tierra]').getAttribute('d')")
  await app.esp(1500)
  const d2 = await ev("document.querySelector('[data-tierra]').getAttribute('d')")
  debe(d1 !== d2, 'gira-sola', 'la bola gira sola (las costas cambian de un momento a otro)')
  // La luz viaja
  const luces = await J(`JSON.stringify(Array.from(document.querySelectorAll('[data-luz]')).map((g) => Array.from(g.querySelectorAll('circle')).filter((c) => Number(c.getAttribute('opacity')) > 0).length))`)
  await app.esp(800)
  const luces2 = await J(`JSON.stringify(Array.from(document.querySelectorAll('[data-luz]')).map((g) => Array.from(g.querySelectorAll('circle')).filter((c) => Number(c.getAttribute('opacity')) > 0).length))`)
  debe(luces.concat(luces2).some((n) => n > 0), 'luz-viaja', `por los arcos viaja una luz (círculos encendidos: ${luces} … ${luces2})`)
  // Se para cuando otra pantalla la tapa
  await ev("import('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'todos', pestana: 'todos' }); return true })")
  await app.esp(2500)
  const p1 = await ev("document.querySelector('[data-pantalla-logros=\"La vuelta al mundo\"] [data-tierra]')?.getAttribute('d')")
  await app.esp(1500)
  const p2 = await ev("document.querySelector('[data-pantalla-logros=\"La vuelta al mundo\"] [data-tierra]')?.getAttribute('d')")
  debe(p1 && p1 === p2, 'se-para-tapada', 'con otra pantalla encima, la bola se para (no gasta batería)')
  await ev("import('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().volver(); return true })")
  await app.esp(1500)
  const r1 = await ev("document.querySelector('[data-tierra]').getAttribute('d')")
  await app.esp(1200)
  let r2 = await ev("document.querySelector('[data-tierra]').getAttribute('d')")
  for (let i = 0; i < 60 && r1 === r2; i++) { await app.esp(500); r2 = await ev("document.querySelector('[data-tierra]').getAttribute('d')") }
  debe(r1 !== r2, 'vuelve-a-girar', 'al volver a verse, la bola sigue girando')
  await ev("document.querySelector('[data-cerrar-vuelta]').click(); true")
  await app.esp(600)

  // Sin viajes todavía (PV3)
  await ev("__imp('/src/store/usePerfilUi.ts').then((m) => { m.usePerfilUi.getState().cerrar?.(); return true })")
  await app.esp(800)
  await ponerViajes(P, [])
  await ev("localStorage.setItem('trazo:demo:primera_vez_nueva', 'si'); true")
  await app.esp(1200)
  await abrirPerfil(P)
  await app.esp(2500)
  const vacio = await J(`JSON.stringify((() => {
    const d = document.querySelector('[role="dialog"][aria-label="Perfil"]')
    const vit = d.querySelector('[data-vitrina-del-perfil]')
    return {
      sinNada: Boolean(vit.querySelector('[data-silueta-de-vitrina]')), // (V102b) sin ningún logro ganado: siluetas y otro texto
      misViajes: Boolean(d.querySelector('[data-mis-viajes]')), boton: Boolean(d.querySelector('[data-crear-primer-viaje]')), verTodos: Boolean(d.querySelector('[data-ver-todos]')), lapiz: Boolean(d.querySelector('[data-mis-viajes] button[aria-label*="ditar"]')),
      vitrina: vit.dataset.vitrinaVacia, boton2: Array.from(vit.querySelectorAll('button:not([data-abrir-vitrina])')).map((b) => b.innerText.trim()), luces: vit.querySelectorAll('[data-hueco-de-vitrina="vacio"]').length, elige: vit.querySelector('[data-elige-tus-logros]')?.innerText.trim(),
      elY: vit.querySelector('[data-elige-tus-logros]')?.getBoundingClientRect().top, lucesY: Math.max(...Array.from(vit.querySelectorAll('[data-hueco-de-vitrina="vacio"]')).map((h) => h.getBoundingClientRect().top + 130)),
      km: d.querySelector('[data-tarjeta-vuelta-mundo]')?.innerText.replace(/\\s+/g, ' ').trim(),
    }
  })())`)
  debe(!vacio.misViajes && !vacio.boton && !vacio.verTodos && !vacio.lapiz, 'pv3-sin-viajes', '(V93c §3) sin viajes, «Mis viajes» no sale (ni «Ver todos» ni lápiz)')
  debe(vacio.vitrina === '1' && vacio.luces === 3 && vacio.boton2.length === 0 && vacio.elige === (vacio.sinNada ? 'Tus primeros logros brillarán aquí' : 'Elige los logros que quieres presumir'), 'pv3-vitrina-vacia', `vitrina vacía: 3 luces, «${vacio.boton2}» y «${vacio.elige}», sin otro botón`)
  debe(vacio.elY >= vacio.lucesY - 20, 'pv3-texto-debajo', 'el texto va debajo de las luces')
  debe(/^La vuelta al mundo 0 km$/.test(vacio.km), 'pv3-cero-km', `«La vuelta al mundo» con 0 km: «${vacio.km}»`)
} finally {
  app.cerrar()
}

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log(` - [${f.regla}] ${f.texto}`)
  process.exitCode = 1
}
process.exit(process.exitCode ?? 0)
