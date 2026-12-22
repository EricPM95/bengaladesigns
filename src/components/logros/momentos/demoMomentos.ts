import type { Momento } from '../../../lib/logros'
import { apuntarGemasDeSitio } from './gemasDeSitio'
import { useLogrosStore } from '../../../store/useLogrosStore'
import { datosDePrueba, datosDePruebaViajero, type EstadoLogros, type ResumenLogros } from './api'
import { filaVacia } from './fila'
import { useMomentosUI } from './useMomentosUI'
import { useRouteStore } from '../../../store/useRouteStore'
import romaLogros from '../../../../data/logros/roma.json'
import viajeroLogros from '../../../../data/logros/viajero.json'

/**
 * PRUEBAS DE LOS MOMENTOS (Tanda 8B, SOLO en desarrollo: se carga con `import()` desde `MomentosHost` y no entra en la versión de producción).
 * En la consola del navegador (con `?logros=on&cuentas=on`):
 *
 *   window.__momentos.lanzar('sello')            un momento suelto: sello · sello_evo · suma · coleccion · coliseo · emblema · pais · destino · maravilla · patrimonio · viajero · ademas
 *   window.__momentos.lanzar('emblema:panteon')  el emblema que quieras (sus ids: foro_romano, museos_vaticanos, plaza_san_pedro, basilica_san_pedro, panteon,
 *                                                fontana_de_trevi, boca_de_la_verdad, ojo_cerradura, catacumbas, plaza_de_espana, castillo_de_santangelo, madrugador, nocturno)
 *   window.__momentos.repetir('panteon')         la escena de un emblema ya guardado (sin frase ni suspense)
 *   window.__momentos.serieCompleta()            un Visto que lo da todo: sello, colecciones, el Coliseo, y «Y además…»
 *   window.__momentos.serieFinal7()              la séptima maravilla: «El final de las 7 maravillas» (8B4)
 *   window.__momentos.resumenDia() · resumenViaje('wow'|'con_ganas') · compartirLogro() · compartirViaje() · hoja() · primerDia()
 *
 * Los datos del servidor (estado y resumen) se sustituyen por unos de ejemplo; todo lo que sale es de Roma y sale de la forma real de `server/logros/momentos.js`.
 */
const en = '2026-10-14T09:12:00.000Z'

/**
 * Los números de verdad de un viaje, desde cero (8B3). Un escenario dice qué había ya VISTO ANTES de la serie; la serie suma encima y el estado que se enseña (insignias, sello,
 * secretos) es el de DESPUÉS. Así el sello, las insignias, los textos de debajo y el resumen dicen lo mismo.
 *   'coliseo': el Coliseo es el primer sitio del viaje. Tras la serie: imprescindibles 1/8 (sello en bronce), joyas 1/4, antigua 1/6, 1 secreto (el Coliseo).
 *   's2':      antes ya estaban Coliseo, Foro, Trevi y Museos; el Panteón es el 4.º imprescindible (sello a plata) y cierra las 4 joyas. Sin emblema (se ve con ubicación, sin foto).
 *   'viaje':   un viaje ya acabado, con varias cosas ganadas (para el resumen del viaje y compartir).
 */
type Escenario = 'coliseo' | 's2' | 'viaje'
const IMPRESCINDIBLES = ['coliseo', 'foro_romano_y_palatino', 'fontana_de_trevi', 'panteon', 'piazza_navona', 'plaza_de_espana', 'castillo_de_santangelo', 'trastevere']
const JOYAS = ['coliseo', 'fontana_de_trevi', 'panteon', 'museos_vaticanos']
const ANTIGUA = ['coliseo', 'foro_romano_y_palatino', 'largo_di_torre_argentina', 'castillo_de_santangelo', 'circo_maximo', 'termas_de_caracalla']
const col = (id: string, nombre: string, sitios: string[], vistos: string[], extra: { en_tu_ruta?: boolean } = {}) => ({ id, nombre, n: vistos.length, total: sitios.length, completa: vistos.length === sitios.length, en_tu_ruta: extra.en_tu_ruta ?? true, nuevo_hoy: true, sitios: sitios.map((x) => ({ sitio: x, visto: vistos.includes(x) })) })
// El total sale de los datos (Tanda 10: Roma esconde 14 secretos).
const TOTAL_SECRETOS = romaLogros.emblemas.length
const secretos = (ids: string[]) => ({ total: TOTAL_SECRETOS, encontrados: ids.length, texto: ids.length ? `${ids.length} de ${TOTAL_SECRETOS} secretos encontrados` : `Roma esconde ${TOTAL_SECRETOS} secretos`, encontrados_lista: ids.map((id) => ({ id, nombre: '', linea: '', en })) })
const GRADOS_SELLO = [[1, 'bronce', 'Primeros pasos en Roma'], [4, 'plata', 'Roma te atrapa'], [6, 'oro', 'Roma en el corazón'], [8, 'diamante', 'Todos los caminos']] as const

const estadoBase = (acabado: boolean, escenario: Escenario = 'viaje'): EstadoLogros => {
  const imp = escenario === 'coliseo' ? ['coliseo'] : escenario === 's2' ? ['coliseo', 'foro_romano_y_palatino', 'fontana_de_trevi', 'panteon'] : IMPRESCINDIBLES.slice(0, 6)
  const joyas = escenario === 'coliseo' ? ['coliseo'] : escenario === 's2' ? JOYAS : ['coliseo', 'fontana_de_trevi', 'panteon']
  const antigua = escenario === 'coliseo' ? ['coliseo'] : ['coliseo', 'foro_romano_y_palatino']
  const g = [...GRADOS_SELLO].filter(([desde]) => imp.length >= desde).pop()
  const hoy = acabado ? '2026-10-25' : '2026-10-17'
  const lista = escenario === 'coliseo' ? ['coliseo'] : escenario === 's2' ? ['coliseo'] : ['coliseo', 'panteon', 'fontana_de_trevi']
  return {
    ok: true,
    destino: 'roma',
    ciudad: 'Roma',
    sellos: [
      { id: 'roma', nombre: 'Roma', grado: g ? g[1] : null, nombre_grado: g ? g[2] : null, linea: g ? `${imp.length === 1 ? 'Has visto tu primer imprescindible.' : `${imp.length} de 8 imprescindibles.`}` : null, n: imp.length, total: 8, siguiente: null, alcanzados: GRADOS_SELLO.filter(([d]) => imp.length >= d).map(([, x]) => x) },
      { id: 'vaticano', nombre: 'El Vaticano', grado: null, nombre_grado: null, linea: null, n: 0, total: 3, siguiente: null, alcanzados: [] },
    ],
    colecciones: [
      col('imprescindibles', 'Los imprescindibles de Roma', IMPRESCINDIBLES, imp),
      col('cuatro_joyas', 'Las 4 joyas de Roma', JOYAS, joyas),
      col('roma_antigua', 'La Roma antigua', ANTIGUA, antigua),
      col('miradores', 'Los miradores', ['janiculo', 'pincio', 'naranjos'], [], { en_tu_ruta: false }),
    ],
    secretos: secretos(lista),
    pendiente: { sorpresas: 0, pedazos: 0, dias_para_reclamar: acabado ? 27 : null, texto: acabado ? 'Te quedan 27 días para reclamar tus 2 sorpresas de Roma' : null },
    puntito: false,
    viaje: { id: 'demo', inicio: '2026-10-17', fin: '2026-10-20', hoy },
  }
}

const resumenBase = (tipo: 'wow' | 'con_ganas', acabado: boolean): ResumenLogros => ({
  ok: true,
  ganado: [
    { clave: 'roma|sello|roma:plata', logro: 'sello', escalon: 'roma:plata', destino: 'roma', en },
    { clave: '*|viajero:paises|1', logro: 'viajero:paises', escalon: '1', destino: '*', en },
    { clave: '*|viajero:patrimonios|1', logro: 'viajero:patrimonios', escalon: '1', destino: '*', en },
  ],
  por_categoria: { sello: 1, pedazo: 4, coleccion: 1, emblema: 3, viajero: 2, patrimonio: 1 },
  pendiente: estadoBase(acabado).pendiente,
  texto_viaje: tipo === 'wow' ? '¡Wow! Tu viaje a Roma fue increíble…' : 'Roma se ha quedado con ganas de verte otra vez: aún esconde 9 secretos…',
  texto_viaje_tipo: tipo,
})

const m = (o: Partial<Momento> & { tipo: Momento['tipo'] }): Momento => ({ nombre: '', primera_vez: true, ...o }) as Momento
/** (V39B) Una maravilla recién ganada: `tiene` son las del viajero (la última es la nueva); el nombre y la línea salen de los datos de la app (`data/logros/viajero.json › maravillas`), no escritos aparte. */
const maravillaGanada = (tiene: string[]): Momento => {
  const id = tiene[tiene.length - 1]!
  const d = (viajeroLogros.maravillas as Record<string, { nombre: string; linea: string }>)[id]!
  return m({ tipo: 'maravilla', cat: 'maravilla', clave: `*|maravilla|${id}`, id, n: tiene.length, maravillas: tiene, nombre: d.nombre, linea: d.linea, en })
}

const MOMENTOS: Record<string, () => Momento[]> = {
  sello: () => [m({ tipo: 'sello', cat: 'sello', clave: 'roma|sello|roma:bronce', sello: 'roma', destino: 'roma', grado: 'bronce', nombre: 'Primeros pasos en Roma', linea: 'Has visto tu primer imprescindible.', en })],
  sello_s2: () => [m({ tipo: 'sello', cat: 'sello', clave: 'roma|sello|roma:plata', sello: 'roma', destino: 'roma', grado: 'plata', nombre: 'Roma te atrapa', linea: '4 de 8 imprescindibles.', en })],
  sello_evo: () => [m({ tipo: 'sello', cat: 'sello', clave: 'roma|sello|roma:plata', sello: 'roma', destino: 'roma', grado: 'plata', nombre: 'Roma te atrapa', linea: '4 de 8 imprescindibles.', en })],
  sello_diamante: () => [m({ tipo: 'sello', cat: 'sello', clave: 'roma|sello|roma:diamante', sello: 'roma', destino: 'roma', grado: 'diamante', nombre: 'Todos los caminos', linea: 'Todos los imprescindibles de Roma.', en })],
  sello_vaticano: () => [m({ tipo: 'sello', cat: 'sello', clave: 'vaticano|sello|vaticano:plata', sello: 'vaticano', destino: 'vaticano', grado: 'plata', nombre: 'Has cruzado la frontera', linea: 'Has visto tu primer sitio del Vaticano.', en })],
  suma: () => [m({ tipo: 'suma', cat: 'pedazo', coleccion: 'miradores', destino: 'roma', nombre: 'Los miradores', n: 1, total: 3, sitios: ['janiculo'], linea: '1 de 3' })],
  suma_varias: () => [
    m({ tipo: 'suma', cat: 'pedazo', coleccion: 'imprescindibles', destino: 'roma', nombre: 'Los imprescindibles de Roma', n: 1, total: 8, sitios: ['coliseo'], linea: '1 de 8' }),
    m({ tipo: 'suma', cat: 'pedazo', coleccion: 'cuatro_joyas', destino: 'roma', nombre: 'Las 4 joyas de Roma', n: 1, total: 4, sitios: ['coliseo'], linea: '1 de 4' }),
    m({ tipo: 'suma', cat: 'pedazo', coleccion: 'roma_antigua', destino: 'roma', nombre: 'La Roma antigua', n: 1, total: 6, sitios: ['coliseo'], linea: '1 de 6' }),
  ],
  coleccion: () => [m({ tipo: 'coleccion', cat: 'coleccion', clave: 'roma|coleccion|cuatro_joyas', id: 'cuatro_joyas', destino: 'roma', nombre: 'Las 4 joyas de Roma', linea: 'Cuatro joyas, cuatro recuerdos para siempre.', en })],
  coliseo: () => [m({ tipo: 'emblema', cat: 'emblema', clave: 'roma|emblema|coliseo', id: 'coliseo', destino: 'roma', nombre: 'Una maravilla del mundo', linea: 'El mayor anfiteatro de la Antigüedad.', momento: false, maravilla: 'coliseo', sitio: 'coliseo', sitio_nombre: 'Coliseo', frase: '¡Eh! Aquí hay algo…', en }), { ...maravillaGanada(['coliseo']), sitio: 'coliseo', sitio_nombre: 'Coliseo' }],
  emblema: () => MOMENTOS['emblema:panteon'](),
  pais: () => [m({ tipo: 'pais', cat: 'pais', clave: '*|pais|Italia', pais: 'Italia', n: 1, nombre: 'Tu país número 1: Italia', en })],
  destino: () => [m({ tipo: 'destino_nuevo', cat: 'destino_nuevo', clave: '*|destino_nuevo|roma', destino: 'roma', n: 1, nombre: 'Tu destino número 1: Roma', en })],
  medalla: () => [maravillaGanada(['coliseo'])],
  final7: () => [m({ tipo: 'maravilla', cat: 'maravilla', clave: '*|maravilla|taj_mahal', id: 'taj_mahal', n: 7, nombre: 'El Taj Mahal', linea: 'La séptima maravilla del mundo.', en })],
  /** (V39B) «Una maravilla nueva» con la 4.ª (el Cristo Redentor, 4 de 7: tres monedas ya en oro y la cuarta que encaja). */
  maravilla4: () => [maravillaGanada(['coliseo', 'gran_muralla', 'petra', 'cristo_redentor'])],
  maravilla: () => [maravillaGanada(['coliseo', 'petra'])],
  patrimonio: () => [m({ tipo: 'patrimonio', cat: 'patrimonio', clave: 'roma|patrimonio|centro_historico_de_roma', id: 'centro_historico_de_roma', n: 1, nombre: 'Centro histórico de Roma', en })],
  viajero: () => [m({ tipo: 'viajero', cat: 'viajero', clave: '*|viajero:paises|3', logro: 'paises', escalon: '3', destino: '*', nombre: 'Trotamundos', linea: 'Países distintos que has visitado con la app.', en })],
  ademas: () => [
    m({ tipo: 'patrimonio', cat: 'patrimonio', clave: 'roma|patrimonio|centro_historico_de_roma', id: 'centro_historico_de_roma', n: 1, nombre: 'Centro histórico de Roma', en }),
    m({ tipo: 'destino_nuevo', cat: 'destino_nuevo', clave: '*|destino_nuevo|roma', destino: 'roma', n: 1, nombre: 'Tu destino número 1: Roma', en }),
    m({ tipo: 'viajero', cat: 'viajero', clave: '*|viajero:paises|1', logro: 'paises', escalon: '1', destino: '*', nombre: 'Primera medalla', linea: 'Países distintos que has visitado con la app.', en }),
  ],
}
for (const id of ['foro_romano', 'museos_vaticanos', 'plaza_san_pedro', 'basilica_san_pedro', 'panteon', 'fontana_de_trevi', 'boca_de_la_verdad', 'ojo_cerradura', 'catacumbas', 'plaza_de_espana', 'castillo_de_santangelo', 'madrugador', 'nocturno']) {
  MOMENTOS[`emblema:${id}`] = () => [m({ tipo: 'emblema', cat: 'emblema', clave: `roma|emblema|${id}`, id, destino: 'roma', nombre: '', linea: '', momento: id === 'madrugador' || id === 'nocturno', frase: 'Pero… ¿qué es esto?', en })]
}

// (V3) Los 11 emblemas de Lanzarote: lo mismo que manda el servidor (el id de `data/logros/lanzarote.json`; nombre y línea vacíos = los de la escena).
for (const id of ['timanfaya', 'jameos', 'cueva_de_los_verdes', 'mirador_del_rio', 'fundacion_manrique', 'el_golfo', 'la_geria', 'la_graciosa', 'papagayo', 'lz_madrugador', 'atardecer_atlantico']) {
  MOMENTOS[`emblema:${id}`] = () => [m({ tipo: 'emblema', cat: 'emblema', clave: `lanzarote|emblema|${id}`, id, destino: 'lanzarote', nombre: '', linea: '', momento: id === 'lz_madrugador' || id === 'atardecer_atlantico', frase: '¡Eh! Aquí hay algo…', en })]
}
const resumenExp = (nivel: number, en_nivel: number): import('../../../lib/logros').ResumenDeExpMovil => ({ exp: nivel * 1000 + en_nivel, nivel, rango: 'Explorador', rango_ix: 1, estrellas: 1, leyenda_estrellas: 0, exp_en_nivel: en_nivel, exp_para_siguiente: 1000, falta: 1000 - en_nivel })

/**
 * (P2a) El resumen del día y el del viaje SOLO se enseñan con un viaje abierto (V63 §5: nunca el de un viaje que no existe). Los atajos de desarrollo dejan un viaje de ejemplo (Roma, 4 días, una parada por día)
 * si no hay ninguno, para que el resumen se abra y suene como en la app de verdad. Con un viaje ya abierto no toca nada.
 */
function ponerViajeDeEjemplo() {
  if (useRouteStore.getState().route) return
  if ((window as unknown as { __estudioVisor?: unknown }).__estudioVisor) return // dentro del estudio de sonidos (y sus pruebas) el resumen se enseña sin viaje, como siempre
  const parada = (n: number, nombre: string) => ({ id: `demo-p${n}`, name: nombre, time: '10:00', durationMinutes: 60, checkedInAt: null })
  const dia = (n: number, nombre: string) => ({ id: `demo-d${n}`, dayNumber: n, city: 'Roma', stops: [parada(n, nombre)], meals: [] })
  useRouteStore.setState({
    route: {
      id: 'prueba-v38c',
      destination: 'Roma',
      country: 'Italia',
      origin: 'Madrid',
      createdAt: '2026-10-01',
      intensity: 1,
      answers: { origin: 'Madrid', days: 4, dateRange: { start: '2026-10-17', end: '2026-10-20' } },
      days: [dia(1, 'Coliseo'), dia(2, 'Panteón'), dia(3, 'Fontana de Trevi'), dia(4, 'Piazza Navona')],
    },
  } as never)
}

function ponerDatos(acabado = false, tipo: 'wow' | 'con_ganas' = 'wow', escenario: Escenario = 'viaje') {
  datosDePrueba.estado = estadoBase(acabado, escenario)
  // El resumen del día sale de lo que se enseña en cada serie; solo el del viaje lleva el suyo hecho.
  datosDePrueba.resumen = escenario === 'viaje' ? resumenBase(tipo, acabado) : null
  datosDePruebaViajero.v = {
    ok: true,
    logros: [
      { id: 'paises', grupo: 'mundo', nombre: null, linea: null, escalones: [{ n: 1, nombre: 'Primera medalla', ganado: true }, { n: 3, nombre: 'Trotamundos', ganado: false }] },
      { id: 'patrimonios', grupo: 'mundo', nombre: null, linea: null, escalones: [{ n: 1, nombre: 'Testigo de la historia', ganado: true }] },
    ],
  }
}

function lanzar(tipo: string, opciones: { primeraVez?: boolean } = {}) {
  ponerDatos()
  const lista = (MOMENTOS[tipo] ?? (() => []))()
  if (opciones.primeraVez === false) lista.forEach((x) => ((x as Momento).primera_vez = false, delete (x as Record<string, unknown>).frase))
  useLogrosStore.getState().recibir({ ok: true, nuevos: lista })
  return lista.length
}

const api = {
  lanzar,
  repetir: (id: string) => lanzar(`emblema:${id}`.replace('emblema:coliseo', 'coliseo'), { primeraVez: false }),
  /** Un Visto que lo da todo, en el orden del servidor y con los números de verdad: el Coliseo como PRIMER sitio del viaje. */
  serieCompleta: () => api.serieColiseo(),
  /** C0: el Coliseo como primer sitio de Roma, igual que el servidor: 1 pedazo en sus 3 colecciones, el emblema con su maravilla, el sello que nace en bronce («1 de 8»), país 1 Italia y destino 1 Roma. */
  serieColiseo: () => {
    ponerDatos(false, 'wow', 'coliseo')
    datosDePrueba.resumen = null // el resumen del día cuenta solo lo que sale en la serie
    const sumas = MOMENTOS.suma_varias()
    // El orden del servidor (ajustes.json › orden_momentos): pedazos, emblema, sello, país, destino y, juntas en «Y además…», la maravilla y el Patrimonio (8B4: sin pantalla de la medalla).
    const [emblema, maravilla] = MOMENTOS.coliseo()
    const todo = [...sumas, emblema, ...MOMENTOS.sello(), ...MOMENTOS.pais(), ...MOMENTOS.destino(), maravilla, ...MOMENTOS.patrimonio()]
    useLogrosStore.getState().recibir({ ok: true, nuevos: todo })
    return todo.length
  },
  /**
   * (V112d) Una parada CON PELÍCULA tal como la manda el servidor (el emblema con su `sitio` y `sitio_nombre`), para ver «Lo que has ganado en…»: 'coliseo' (maravilla, Patrimonio, Viajero fundador y 3 colecciones),
   * 'foro' (2 colecciones), 'panteon' (2 colecciones y la medalla que sube a bronce), 'san_pedro' (una colección que se completa) y 'solo' (el emblema sin gemas). `lz` pone el de Lanzarote (Timanfaya).
   */
  serieLoGanado: (caso: 'coliseo' | 'foro' | 'panteon' | 'san_pedro' | 'solo' | 'lz' | 'coliseo_gema_antes' | 'lz_gema_antes' = 'coliseo') => {
    ponerDatos(false, 'wow', 's2')
    datosDePrueba.resumen = null
    const e = (id: string, sitio: string, sitio_nombre: string, nombre: string, destino = 'roma') => m({ tipo: 'emblema', cat: 'emblema', clave: `${destino}|emblema|${id}`, id, destino, nombre, linea: '', momento: false, sitio, sitio_nombre, frase: '¡Eh! Aquí hay algo…', en })
    const su = (coleccion: string, nombre: string, n: number, total: number, sitio: string, destino = 'roma') => m({ tipo: 'suma', cat: 'pedazo', coleccion, destino, nombre, n, total, sitios: [sitio], linea: `${n} de ${total}` })
    // Lo que ya llevaba el viajero de cada colección (para que la insignia salga con sus piezas de color).
    const vistos = (...x: [string, string, string[], string[]][]) => {
      datosDePrueba.estado = { ...estadoBase(false, 's2'), colecciones: x.map(([id, nombre, sitios, v]) => col(id, nombre, sitios, v)) }
    }
    const IMP = IMPRESCINDIBLES
    const PEQ = ['museos_vaticanos_y_capilla_sixtina', 'basilica_de_san_pedro', 'plaza_de_san_pedro']
    let todo: Momento[] = []
    if (caso === 'coliseo') {
      vistos(['imprescindibles', 'Los imprescindibles de Roma', IMP, ['coliseo']], ['cuatro_joyas', 'Las 4 joyas de Roma', JOYAS, ['coliseo']], ['roma_antigua', 'La Roma antigua', ANTIGUA, ['coliseo']])
      const [em, mar] = MOMENTOS.coliseo()
      const fundador = m({ tipo: 'viajero', cat: 'viajero', clave: '*|viajero:fundador|', logro: 'fundador', escalon: '', destino: 'roma', nombre: 'VIAJERO FUNDADOR', linea: 'Estuviste aquí desde el primer año', en })
      todo = [su('imprescindibles', 'Los imprescindibles de Roma', 1, 8, 'coliseo'), su('cuatro_joyas', 'Las 4 joyas de Roma', 1, 4, 'coliseo'), su('roma_antigua', 'La Roma antigua', 1, 6, 'coliseo'), em, mar, ...MOMENTOS.patrimonio(), fundador]
    } else if (caso === 'coliseo_gema_antes') {
      // (V113c §2) La gema llegó ANTES (por [Visto]) y salió en la tarjeta pequeña; la foto con el emblema llega ahora: la ronda NO lleva esa gema, pero «Lo que has ganado en…» la enseña igual.
      vistos(['imprescindibles', 'Los imprescindibles de Roma', IMP, ['coliseo']], ['cuatro_joyas', 'Las 4 joyas de Roma', JOYAS, ['coliseo']], ['roma_antigua', 'La Roma antigua', ANTIGUA, ['coliseo']])
      apuntarGemasDeSitio([su('imprescindibles', 'Los imprescindibles de Roma', 1, 8, 'coliseo'), su('cuatro_joyas', 'Las 4 joyas de Roma', 1, 4, 'coliseo'), su('roma_antigua', 'La Roma antigua', 1, 6, 'coliseo')])
      const [em, mar] = MOMENTOS.coliseo()
      todo = [em, mar, ...MOMENTOS.patrimonio()]
    } else if (caso === 'foro') {
      vistos(['imprescindibles', 'Los imprescindibles de Roma', IMP, ['coliseo', 'foro_romano_y_palatino']], ['roma_antigua', 'La Roma antigua', ANTIGUA, ['coliseo', 'foro_romano_y_palatino']])
      todo = [su('imprescindibles', 'Los imprescindibles de Roma', 2, 8, 'foro_romano_y_palatino'), su('roma_antigua', 'La Roma antigua', 2, 6, 'foro_romano_y_palatino'), e('foro_romano', 'foro_romano_y_palatino', 'Foro Romano y Palatino', 'Donde empezó todo')]
    } else if (caso === 'panteon') {
      vistos(['imprescindibles', 'Los imprescindibles de Roma', IMP, ['coliseo', 'foro_romano_y_palatino', 'panteon']], ['cuatro_joyas', 'Las 4 joyas de Roma', JOYAS, ['coliseo', 'panteon']])
      todo = [su('imprescindibles', 'Los imprescindibles de Roma', 3, 8, 'panteon'), su('cuatro_joyas', 'Las 4 joyas de Roma', 2, 4, 'panteon'), e('panteon', 'panteon', 'Panteón', 'Bajo una cúpula de casi 2.000 años'), ...MOMENTOS.sello()]
    } else if (caso === 'san_pedro') {
      vistos(['pais_mas_pequeno', 'El país más pequeño del mundo', PEQ, PEQ], ['bernini', 'La Roma de Bernini', ['piazza_navona', 'elefantino_de_bernini', 'plaza_de_san_pedro', 'basilica_de_san_pedro', 'puente_santangelo'], ['piazza_navona', 'basilica_de_san_pedro']])
      todo = [su('pais_mas_pequeno', 'El país más pequeño del mundo', 3, 3, 'basilica_de_san_pedro'), su('bernini', 'La Roma de Bernini', 2, 5, 'basilica_de_san_pedro'), m({ tipo: 'coleccion', cat: 'coleccion', clave: 'roma|coleccion|pais_mas_pequeno', id: 'pais_mas_pequeno', destino: 'roma', nombre: 'El país más pequeño del mundo', linea: 'Los tres lugares del Vaticano.', en }), e('basilica_san_pedro', 'basilica_de_san_pedro', 'Basílica de San Pedro', 'Sobre la tumba de San Pedro')]
    } else if (caso === 'solo') {
      todo = [e('foro_romano', 'foro_romano_y_palatino', 'Foro Romano y Palatino', 'Donde empezó todo')]
    } else {
      datosDePrueba.estado = { ...estadoBase(false, 's2'), destino: 'lanzarote', ciudad: 'Lanzarote', colecciones: [col('lz_imprescindibles', 'Los imprescindibles de Lanzarote', ['montanas_del_fuego', 'jameos_del_agua', 'cueva_de_los_verdes', 'mirador_del_rio', 'fundacion_cesar_manrique', 'el_golfo_y_el_charco_de_los_clicos', 'la_geria_y_sus_bodegas'], ['montanas_del_fuego']), col('tierra_de_fuego', 'Tierra de fuego', ['montanas_del_fuego', 'cueva_de_los_verdes', 'los_hervideros', 'volcan_del_cuervo', 'caldera_blanca', 'las_grietas_montana_blanca', 'ciudad_estratificada_rofera_de_teseguite'], ['montanas_del_fuego'])] }
      const gl = [su('lz_imprescindibles', 'Los imprescindibles de Lanzarote', 1, 7, 'montanas_del_fuego', 'lanzarote'), su('tierra_de_fuego', 'Tierra de fuego', 1, 7, 'montanas_del_fuego', 'lanzarote')]
      const el = e('timanfaya', 'montanas_del_fuego', 'Montañas del Fuego', 'El calor de la tierra', 'lanzarote')
      if (caso === 'lz_gema_antes') apuntarGemasDeSitio(gl)
      todo = caso === 'lz_gema_antes' ? [el] : [...gl, el]
    }
    useLogrosStore.getState().recibir({ ok: true, nuevos: todo })
    return todo.length
  },
  /** (V3) La fila de los momentos de uno en uno: 2 pedazos de la MISMA colección y una subida de nivel. Salen 2 cosas, no 3: los 2 pedazos juntos y, al cerrar, la subida de nivel (tras el resumen del día de la ronda). */
  serieFila: () => {
    // (V2) Coherente: el estado de ejemplo «s2» ya tiene 4 imprescindibles vistos (el Coliseo, el Foro, Trevi y el Panteón), así que el centro de la insignia y el pie dicen «4 de 8».
    ponerDatos(false, 'wow', 's2')
    datosDePrueba.resumen = null
    const sumas = [
      m({ tipo: 'suma', cat: 'pedazo', coleccion: 'imprescindibles', destino: 'roma', nombre: 'Los imprescindibles de Roma', n: 3, total: 8, sitios: ['fontana_de_trevi'], linea: '3 de 8' }),
      m({ tipo: 'suma', cat: 'pedazo', coleccion: 'imprescindibles', destino: 'roma', nombre: 'Los imprescindibles de Roma', n: 4, total: 8, sitios: ['panteon'], linea: '4 de 8' }),
    ]
    useLogrosStore.getState().recibir({ ok: true, nuevos: sumas, exp: { ganada: 405, antes: resumenExp(1, 800), despues: resumenExp(2, 205), sube_de_nivel: true } })
    return sumas.length
  },
  /** (8B5) «Y además…» con una SEGUNDA maravilla (Petra, 2 de 7): la medalla con el Coliseo y Petra en oro, «Tu segunda maravilla» y el Patrimonio número 2. */
  serieSegundaMaravilla: () => {
    ponerDatos(false, 'wow', 'viaje')
    datosDePrueba.resumen = null
    const todo = [...MOMENTOS.maravilla(), m({ tipo: 'patrimonio', cat: 'patrimonio', clave: '*|patrimonio|petra', id: 'petra', n: 2, nombre: 'Petra', en })]
    useLogrosStore.getState().recibir({ ok: true, nuevos: todo })
    return todo.length
  },
  /** (8C1) «Y además…» con los dibujos nuevos de los logros de viajero (los del Dashboard): destinos 25, viajes 15, Ojo de lince, Tres ciudades de oro y Las cuatro estaciones. */
  serieViajeros: () => {
    ponerDatos(false, 'wow', 'viaje')
    datosDePrueba.resumen = null
    const v = (logro: string, escalon: string, nombre: string, linea: string) => m({ tipo: 'viajero', cat: 'viajero', clave: `*|viajero:${logro}|${escalon}`, logro, escalon, destino: '*', nombre, linea, exp: 0, en })
    const todo = [
      v('destinos', '25', 'Pasión por el mundo', 'Haz viajes a ciudades nuevas.'),
      v('viajes', '15', 'Viajero de ida y vuelta', 'Completa viajes con la app.'),
      v('cazador_emblemas', '10', 'Ojo de lince', 'Encuentra Emblemas Ocultos.'),
      v('tres_oro', '', 'Tres ciudades de oro', 'Consigue la medalla de oro en 3 ciudades.'),
      v('cuatro_estaciones', '', 'Las cuatro estaciones', 'Viaja en primavera, verano, otoño e invierno.'),
    ]
    useLogrosStore.getState().recibir({ ok: true, nuevos: todo })
    return todo.length
  },
  /** (8C1) La EXP, el nivel y el rango de un viajero de ejemplo: `exp('normal' | 'roma100' | 'cero' | 'n10' | 'n50' | 'leyenda')`. Panel de pruebas, no una pantalla de la app (esas llegarán con Design). */
  exp: (preset = 'normal') => void import('../../../dev/ExpPrueba').then((m) => m.abrirExpPrueba(preset)),
  /** F7: la séptima maravilla, con «El final de las 7 maravillas» (la única animación de la medalla). */
  serieFinal7: () => {
    ponerDatos(false, 'wow', 'viaje')
    datosDePrueba.resumen = null
    const todo = MOMENTOS.final7()
    useLogrosStore.getState().recibir({ ok: true, nuevos: todo })
    return todo.length
  },
  /** S2: el Panteón como 4.º imprescindible (sello de bronce a plata) y última joya (cierra «Las 4 joyas»). Sin emblema ni maravilla: se ve con ubicación, sin foto. */
  serieS2: () => {
    ponerDatos(false, 'wow', 's2')
    datosDePrueba.resumen = null
    const sumas = [
      m({ tipo: 'suma', cat: 'pedazo', coleccion: 'imprescindibles', destino: 'roma', nombre: 'Los imprescindibles de Roma', n: 4, total: 8, sitios: ['panteon'], linea: '4 de 8' }),
      m({ tipo: 'suma', cat: 'pedazo', coleccion: 'cuatro_joyas', destino: 'roma', nombre: 'Las 4 joyas de Roma', n: 4, total: 4, sitios: ['panteon'], linea: '4 de 4' }),
    ]
    const todo = [...sumas, ...MOMENTOS.coleccion(), ...MOMENTOS.sello_s2()]
    useLogrosStore.getState().recibir({ ok: true, nuevos: todo })
    return todo.length
  },
  resumenDia: () => {
    ponerViajeDeEjemplo()
    ponerDatos()
    useMomentosUI.getState().abrirResumenDia()
  },
  /** (V79) El resumen de un día en que se ganan países nuevos, cada uno con el TOTAL que llevaba (`n`): el 1.º y el 2.º, la medalla del nivel 1; el 3.º, la de Trotamundos. Ej.: resumenDiaPaises([['Italia', 4]]). */
  resumenDiaPaises: (paises: [string, number][]) => {
    ponerViajeDeEjemplo()
    ponerDatos()
    datosDePrueba.resumen = { ...resumenBase('wow', false), ganado: paises.map(([pais, n]) => ({ clave: `*|pais|${pais}`, logro: 'pais', escalon: pais, destino: '*', en, n })), por_categoria: { pais: paises.length } }
    useMomentosUI.getState().abrirResumenDia()
  },
  resumenViaje: (tipo: 'wow' | 'con_ganas' = 'wow') => {
    ponerViajeDeEjemplo()
    ponerDatos(true, tipo)
    useMomentosUI.getState().abrirResumenViaje()
  },
  compartirLogro: () => {
    ponerDatos()
    useMomentosUI.getState().abrirCompartir({ tipo: 'logro', momento: MOMENTOS['emblema:fontana_de_trevi']().map((x) => ({ ...x, nombre: 'Volverás a Roma', linea: 'Dice la leyenda que quien lanza una moneda de espaldas, vuelve.' }))[0] })
  },
  compartirViaje: () => {
    ponerDatos(true)
    useMomentosUI.getState().abrirCompartir({ tipo: 'viaje' })
  },
  hoja: () => {
    ponerDatos()
    useMomentosUI.getState().abrirHojaLogros()
  },
  cerrar: () => {
    const u = useMomentosUI.getState()
    u.terminarRonda()
    useMomentosUI.setState({ fila: filaVacia() }) // (V3) también se vacía la fila: nada espera ni se está enseñando
    u.cerrarResumenDia()
    u.cerrarResumenViaje()
    u.cerrarCompartir()
    u.cerrarHojaLogros()
    u.ponerPrimerDia(false)
  },
  primerDia: () => useMomentosUI.getState().ponerPrimerDia(true),
  /** `datos(false, 'wow', 'coliseo' | 's2' | 'viaje')`: el estado de ejemplo de un escenario (ver arriba). */
  datos: ponerDatos,
  puntito: (v = true) => useLogrosStore.getState().ponerPuntito(v),
  tipos: Object.keys(MOMENTOS),
}
;(window as unknown as { __momentos: typeof api }).__momentos = api
export default api
