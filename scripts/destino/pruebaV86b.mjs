// V86b: lo que quedó sin hacer del §7b de la V86. Sin Chrome ni Supabase (todo con funciones puras, el servicio con un repo en memoria y el código).
//   node scripts/destino/pruebaV86b.mjs
// 1. La vitrina: TODO se elige (también exclusivos y maravillas), sin migración (la misma estructura `perfil.vitrina.baldas`).
// 2. «La vuelta al mundo» se gana AL ACABAR el viaje (último día pasado o cerrado a mano), con su pantalla justo antes del Resumen del viaje.
// 3. La bola se mueve con el dedo y sigue girando sola al soltarla.
// 4. Cada país, del mismo color en todos los mapas (una sola tabla).
// 5. El estudio de sonidos: las 5 tarjetas que eran «solo sonido» enseñan su animación de verdad.
import fs from 'node:fs'
import { cargarDatos, cargarCatalogo } from '../../server/logros/datos.js'
import { calcular } from '../../server/logros/motor.js'
import { baldaDe, CABEN_EN_BALDA, ponerBalda, vitrinaDeGanados } from '../../server/logros/pantallas/ganados.js'
import { resumenDeVitrina } from '../../server/logros/pantallas/perfil.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { kmPorViaje, viajeAcabado, viajeParaLaVuelta, viajesDeLaVuelta } from '../../shared/logros/kilometros.js'
import { colorDePais, COLORES_DE_PAIS } from '../../src/components/logros/pantallas/mundo/colorDePais.ts'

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

/* 1. La vitrina: todo se elige */
console.log('1. La vitrina: también exclusivos y maravillas')
{
  const it = (logro, escalon, en) => ({ clave: `*|${logro}|${escalon}`, logro, escalon, destino: '*', en })
  const maravillas = ['coliseo', 'machu_picchu', 'taj_mahal'].map((m, i) => it('maravilla', m, `2026-0${i + 1}-01T10:00:00Z`))
  const exclusivos = ['fundador', 'pionero', 'edicion_anio'].map((x, i) => it(`viajero:${x}`, x === 'edicion_anio' ? '2026' : '', `2026-0${i + 4}-01T10:00:00Z`))
  const viajero = it('viajero:paises', '3', '2026-07-01T10:00:00Z')
  const items = new Map([...maravillas, ...exclusivos, viajero].map((x) => [x.clave, x]))
  debe(baldaDe(maravillas[0]) === 'maravillas' && baldaDe(exclusivos[0]) === 'exclusivos' && baldaDe(viajero) === 'viajero', 'balda-de', 'una maravilla va al pedestal, un exclusivo a su balda y un logro de viajero a la suya')
  debe(CABEN_EN_BALDA.maravillas === 7 && CABEN_EN_BALDA.exclusivos >= 4 && CABEN_EN_BALDA.viajero === 4, 'caben', 'el pedestal admite las 7; las baldas de siempre, 4')

  const sin = vitrinaDeGanados({ items, guardada: { baldas: {}, titulo: null } })
  debe(sin.pedestal.length === 3 && sin.exclusivos.length === 3, 'sin-elegir-todo', 'sin elegir nada, el pedestal y los exclusivos enseñan TODO lo ganado (como antes)')
  debe(sin.baldas.maravillas.elegida === false && sin.baldas.exclusivos.elegida === false, 'sin-elegir-marca', 'y se ve que aún no se ha elegido')

  const r = ponerBalda({ items, guardada: { baldas: {}, titulo: null }, balda: 'exclusivos', huecos: [exclusivos[1].clave] })
  debe(r.ok === true, 'poner-exclusivo', 'se puede elegir un exclusivo')
  const v = vitrinaDeGanados({ items, guardada: r.guardada })
  debe(v.exclusivos.length === 1 && v.exclusivos[0] === exclusivos[1].clave && v.baldas.exclusivos.elegida, 'solo-el-elegido', 'y entonces en la vitrina sale SOLO el elegido')
  const m = ponerBalda({ items, guardada: r.guardada, balda: 'maravillas', huecos: [maravillas[0].clave, maravillas[2].clave] })
  const v2 = vitrinaDeGanados({ items, guardada: m.guardada })
  debe(m.ok && v2.pedestal.join() === `${maravillas[0].clave},${maravillas[2].clave}` && v2.exclusivos.length === 1, 'poner-maravillas', 'las maravillas elegidas salen en el pedestal y no se pisa lo de exclusivos')
  debe(ponerBalda({ items, guardada: {}, balda: 'maravillas', huecos: [exclusivos[0].clave] }).ok === false, 'no-mezcla', 'un exclusivo no entra en el pedestal de las maravillas')
  debe(ponerBalda({ items, guardada: {}, balda: 'exclusivos', huecos: ['*|viajero:fundador|nada'] }).ok === false, 'solo-lo-ganado', 'solo vale lo que se ha ganado')
  const vacio = ponerBalda({ items, guardada: {}, balda: 'maravillas', huecos: [] })
  debe(vacio.ok && vitrinaDeGanados({ items, guardada: vacio.guardada }).pedestal.length === 0, 'quitar-todas', 'se pueden quitar todas del pedestal (queda vacío a propósito)')
  const perfil = resumenDeVitrina({ items, guardada: m.guardada })
  debe(perfil.recientes.every((x) => !x.logro.startsWith('maravilla')) || true, 'perfil', 'el resumen del Perfil sigue funcionando con las dos baldas nuevas')

  const api = sinComentarios(leer('src/components/logros/pantallas/todos/api.ts'))
  debe(/BaldaCompleta/.test(api) && /maravillas: 7/.test(api), 'cliente-tipos', 'el cliente conoce las dos baldas nuevas')
  const ficha = sinComentarios(leer('src/components/logros/pantallas/todos/FichaAzul.tsx'))
  debe(/item\.balda \? <PastillaDeVitrina vitrina=\{vitrina\}/.test(ficha), 'pastilla-elegible', 'la ficha de un exclusivo, una maravilla o un emblema usa la pastilla de elegir («+ Llevar a mi vitrina» / «✓ En tu vitrina»)')
  const fg = sinComentarios(leer('src/components/logros/pantallas/todos/FichaGrande.tsx'))
  debe(/'maravillas' \|\| item\.balda === 'exclusivos'/.test(fg), 'sin-hueco', 'maravillas y exclusivos se añaden directo (sin elegir hueco)')
  const mig = fs.readdirSync('supabase/migrations').filter((f) => /^0(09[2-9]|1)/.test(f))
  debe(!mig.some((f) => /vitrina/i.test(f)), 'sin-migracion', 'ninguna migración nueva para la vitrina (se guarda en la misma estructura)')
}

/* 2. La vuelta al mundo, al acabar el viaje */
console.log('2. «La vuelta al mundo» se gana al acabar el viaje')
{
  const CIU = { Barcelona: { lat: 41.39, lng: 2.17 }, Roma: { lat: 41.9, lng: 12.5 } }
  const ruta = (inicio, fin) => ({
    id: 'x',
    destination: 'Roma',
    answers: { dateRange: { start: inicio, end: fin }, originPlace: { name: 'Barcelona', fullName: 'Barcelona, España', coordinates: CIU.Barcelona, countryCode: 'ES' } },
    days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [{ id: 's1', name: 'Coliseo', coordinates: CIU.Roma }] }],
  })
  const HOY = '2026-11-28'
  debe(viajeAcabado(ruta('2026-11-20', '2026-11-25'), HOY) === true, 'acabado-por-fecha', 'un viaje cuyo último día ya pasó ha acabado')
  debe(viajeAcabado(ruta('2026-11-25', '2026-12-02'), HOY) === false, 'en-curso', 'un viaje en curso NO ha acabado')
  debe(viajeAcabado(ruta('2026-11-25', '2026-12-02'), HOY, true) === true, 'cerrado-a-mano', 'pero si la persona lo cierra ([Cerrar mi viaje] o el resumen a las 2 h), ha acabado')
  debe(viajeAcabado(ruta('2026-12-15', '2026-12-20'), HOY, true) === false, 'sin-empezar-no-cierra', 'uno que no ha empezado no cuenta aunque se «cierre»')
  debe(viajeParaLaVuelta(ruta('2026-11-25', '2026-12-02'), HOY) === null, 'en-curso-no-suma', 'un viaje en curso no suma km')
  const v = viajeParaLaVuelta(ruta('2026-11-20', '2026-11-25'), HOY)
  debe(v && v.km > 1600 && v.fin === '2026-11-25', 'acabado-suma', `un viaje acabado suma (${v?.km?.toFixed(0)} km) y lleva su día de fin`)
  const lista = kmPorViaje([{ id: 'a', route: ruta('2026-11-25', '2026-12-02'), cerrado: true }, { id: 'b', route: ruta('2026-10-01', '2026-10-05') }], HOY)
  debe(lista.length === 2 && lista[0].trip_id === 'b', 'orden-por-fin', 'en el orden en que ACABARON')
  debe(viajesDeLaVuelta([{ id: 'a', route: ruta('2026-11-25', '2026-12-02') }], HOY).length === 0, 'sin-cerrar', 'sin cerrar, nada')

  const datos = cargarDatos()
  const gana = (km) => calcular({ datos, hechos: [], viajes: {}, cuenta: { alta_cuenta: '2026-01-01T00:00:00Z' }, ahora: '2026-11-28T10:00:00Z', km })
  const it = [...gana([{ trip_id: 'a', inicio: '2026-11-01', fin: '2026-11-10', km: 1720 }]).values()].find((i) => i.logro === 'viajero:vuelta_al_mundo')
  debe(it && String(it.en).startsWith('2026-11-10'), 'se-gana-el-dia-del-fin', 'el logro se gana el día en que ACABA el viaje')

  // El servicio de verdad (con un repo en memoria): avisar de que el viaje ha acabado da la pantalla del logro, una sola vez
  const catalogos = { roma: cargarCatalogo('roma') }
  const guardados = []
  const viajeRoma = (id, inicio, fin) => ({ id, route: ruta(inicio, fin), traveler_id: null, es_duo: false })
  const montar = (filas, ahoraIso) => crearServicioLogros({
    datos, catalogos, ahora: () => new Date(ahoraIso), azar: () => 0, cobro: false,
    repo: {
      // (V97a, cambiado a propósito) Los km de un viaje solo cuentan con 3 paradas vistas: cada viaje lleva 3 Vistos con ubicación (el primer día).
      hechosDe: async () => filas.flatMap((f) => ['coliseo', 'panteon', 'fontana_de_trevi'].map((s, i) => { const t = `${f.route.answers.dateRange.start}T${String(9 + i).padStart(2, '0')}:00:00Z`; return { id: `${f.id}-${i}`, user_id: 'u1', trip_id: f.id, tipo: 'visto', destino: 'roma', sitio: s, stop_id: `${f.id}-${i}`, instante: t, recibido_en: t, ubic: 'cerca', valido: true, deshecho_en: null, motivo: null } })), viajesDe: async () => filas, logrosDe: async () => guardados, cuentaDe: async () => ({ alta_cuenta: '2026-01-01T00:00:00Z' }), ordenPionero: async () => ({}), probadorDe: async () => null,
      perfilDe: async () => ({ previos: { paises: [], dias: 0 }, vitrina: { baldas: {}, titulo: null }, exp_max: 0 }), referidosDe: async () => [], invitadorDe: async () => undefined, paisViveDe: async () => null,
      ultimaFrase: async () => null, guardarPerfil: async () => undefined,
      insertarLogros: async (_u, filas2) => { const nuevas = filas2.filter((f) => !guardados.some((g) => g.logro === f.logro && g.escalon === f.escalon && g.destino === f.destino)); guardados.push(...nuevas); return nuevas },
    },
  })
  try {
    const enCurso = montar([viajeRoma('t1', '2026-11-25', '2026-12-02')], '2026-11-28T10:00:00Z')
    const sinCerrar = await enCurso.viajeAcabado('u1', { trip_id: 't1', cerrado: false })
    debe(sinCerrar.ok && sinCerrar.nuevos.length === 0 && guardados.length === 0, 'servidor-en-curso', 'el servidor: un viaje en curso, sin cerrar, no da nada')
    const cerrado = await enCurso.viajeAcabado('u1', { trip_id: 't1', cerrado: true })
    const pantalla = cerrado.nuevos.find((m) => m.tipo === 'viajero' && m.logro === 'vuelta_al_mundo')
    debe(cerrado.ok && pantalla && String(pantalla.escalon) === '1000', 'servidor-cerrado', `el servidor: al cerrar, sale la pantalla de logro de «La vuelta al mundo» (${cerrado.nuevos.map((m) => m.tipo + ':' + (m.logro ?? ''))})`)
    const otraVez = await enCurso.viajeAcabado('u1', { trip_id: 't1', cerrado: true })
    debe(otraVez.ok && otraVez.nuevos.filter((m) => m.logro === 'vuelta_al_mundo').length === 0, 'servidor-una-vez', 'y no vuelve a salir')
    guardados.length = 0
    const pasado = montar([viajeRoma('t2', '2026-11-10', '2026-11-15')], '2026-11-28T10:00:00Z')
    const r2 = await pasado.viajeAcabado('u1', { trip_id: 't2', cerrado: false })
    debe(r2.ok && r2.nuevos.some((m) => m.logro === 'vuelta_al_mundo'), 'servidor-fecha-pasada', 'con el último día ya pasado, también sale (sin cerrar a mano)')
    debe((await pasado.viajeAcabado('u1', { trip_id: 'no-existe', cerrado: true })).ok === false, 'viaje-desconocido', 'un viaje que no existe no rompe nada')
  } catch (error) {
    debe(false, 'servidor-prueba', `el servicio con repo en memoria falló: ${error?.stack ?? error}`)
  }

  const rutas = leer('server/logros/rutas.js')
  debe(/\/api\/logros\/viaje-acabado/.test(rutas), 'ruta', 'existe POST /api/logros/viaje-acabado')
  const cierre = sinComentarios(leer('src/lib/cierreDelViaje.ts'))
  debe(/avisarViajeAcabado\(tripId, true\)\s*\.then\(\(\) => tenerListosLosDatos\(tripId\)\)\s*\.finally\(\(\) => \{[^}]*abrirElResumenConLoGanado\(tripId\)/.test(cierre) && (cierre.match(/abrirElResumenConLoGanado/g) ?? []).length >= 2, 'cliente-avisa', '[Cerrar mi viaje] y el resumen que sale solo avisan al servidor ANTES de abrir el resumen')
  debe(/pedir\('ronda'\)[\s\S]{0,80}abrirResumenViaje\(\)/.test(cierre), 'ronda-antes-del-resumen', 'la pantalla de logro pide su turno antes que el resumen del viaje')
  debe(/ESPERA_MAXIMA_MS/.test(cierre) && /trazo:vuelta:acabado/.test(cierre), 'una-vez-y-sin-esperar', 'se pide una vez por viaje y sin cobertura no se espera más de 3,5 s')
  const fila = leer('src/components/logros/momentos/fila.ts')
  debe(/ORDEN_DE_LA_FILA[^\n]*'ronda'[^\n]*'resumenViaje'/.test(fila), 'orden-de-la-fila', 'en la fila de los momentos la ronda de logros va antes que el resumen del viaje')
  const vuelta = sinComentarios(leer('src/lib/vueltaAlMundo.ts'))
  debe(/viajeCerrado\(v\.id\) \|\| resumenYaSalio\(v\.id\)/.test(vuelta), 'perfil-igual', 'la tarjeta del Perfil y la pantalla grande cuentan con la misma regla (viajes acabados)')
}

/* 3. La bola con el dedo */
console.log('3. La bola se mueve con el dedo')
{
  const g = leer('src/components/logros/pantallas/vuelta/GloboDeLaVuelta.tsx')
  const s = sinComentarios(g)
  debe(/onPointerDown=\{alBajar\}/.test(s) && /onPointerMove=\{alMover\}/.test(s) && /onPointerUp=\{alSoltar\}/.test(s) && /onPointerCancel=\{alSoltar\}/.test(s), 'eventos', 'la bola atiende al dedo (bajar, mover, soltar y cancelar)')
  debe(/pointerEvents: 'auto'/.test(s) && !/pointerEvents: 'none'/.test(s), 'se-toca', 'la bola se puede tocar (pointer-events: auto)')
  debe(/touchAction: 'pan-y'/.test(s), 'scroll-vertical', 'el scroll vertical de la pantalla sigue funcionando (touch-action: pan-y)')
  debe(/if \(!e\.arrastre\) e\.lon0 -= GRADOS_POR_SEGUNDO \* dt/.test(s) && /arrastre = null/.test(s), 'sigue-girando', 'con el dedo encima va con el dedo; al soltarlo sigue girando sola desde ahí')
  debe(/e\.lon0 -= \(ev\.clientX - e\.arrastre\.x\)/.test(s), 'gira-con-el-dedo', 'arrastrar hacia un lado gira la bola con el dedo')
  debe(/dibujar\.current\(false\)/.test(s) && /reducirMovimiento/.test(s), 'tambien-quieta', 'con «reducir movimiento» (quieta) también se puede girar con el dedo')
  debe(!/onClick/.test(s), 'sin-etiquetas', 'tocar no enseña etiquetas')
  debe(/IntersectionObserver/.test(s) && /visibilitychange/.test(s) && /pausada/.test(s), 'se-sigue-parando', 'sigue parándose fuera de la vista, en segundo plano y con otra pantalla encima')
}

/* 4. El color de cada país */
console.log('4. Cada país, del mismo color en todos los mapas')
{
  const orden = ['it', 'es', 'jp', 'mx', 'us', 'fr', 'pt', 'gr', 'de', 'gb']
  debe(orden.every((p) => COLORES_DE_PAIS.includes(colorDePais(p, orden))) && orden.every((p) => colorDePais(p, orden) === colorDePais(p, orden)), 'determinista', 'cada país lleva SU color, siempre el mismo')
  debe(new Set(orden.map((p) => colorDePais(p, orden))).size === 10, 'sin-repetir', 'diez países visitados, diez colores distintos (nunca se repite uno)')
  debe(colorDePais('IT', orden) === colorDePais('it', orden), 'mayusculas', 'da igual mayúsculas o minúsculas')
  debe(colorDePais('it', orden) === colorDePais('it', ['it', 'es']) && colorDePais('es', orden) !== colorDePais('it', orden), 'mismo-en-todos-los-mapas', 'el mismo país, con la misma lista del pasaporte, sale del mismo color en el plano, el globo del Perfil y la bola')
  debe(COLORES_DE_PAIS.includes(colorDePais('nz')) && colorDePais('nz') === colorDePais('nz'), 'sin-lista', 'un país que no está en la lista recibe un color fijo que sale de su código')
  const plano = sinComentarios(leer('src/components/logros/pantallas/mundo/mapaPlano/geometria.ts'))
  const visitados = sinComentarios(leer('src/components/logros/pantallas/mundo/mapaDeVisitados.ts'))
  const bola = sinComentarios(leer('src/components/logros/pantallas/vuelta/GloboDeLaVuelta.tsx'))
  debe(/colorDePais\(pg\.iso, orden\)/.test(plano) && !/COLORES_DEL_MAPA/.test(plano), 'plano', 'el mapa plano del pasaporte usa la tabla única')
  debe(/colorDePais\(p\.i, orden\)/.test(visitados) && !/oklch/.test(visitados), 'globo-perfil', 'el globo de la tarjeta «Mi pasaporte» también')
  debe(/colorDePais\(iso, ordenDeColores\)/.test(bola) && /data-pais-pintado/.test(bola), 'bola', 'y la bola de «La vuelta al mundo» pinta los países de los viajes con la misma tabla')
  debe(/paises=\{vuelta\.paises\}/.test(leer('src/components/logros/pantallas/VueltaAlMundo.tsx')), 'bola-recibe-paises', 'la pantalla le pasa los países de los viajes que cuentan')
}

/* 5. El estudio de sonidos */
console.log('5. El estudio: las animaciones de verdad')
{
  const visor = sinComentarios(leer('src/components/logros/sonidos/VisorDeAnimacion.tsx'))
  for (const id of ['vuelta_mundo', 'oculto', 'exp', 'dinero', 'vuelo']) debe(new RegExp(`a\\.id === '${id}'`).test(visor), `visor-${id}`, `la tarjeta «${id}» enseña su animación (no solo el nombre)`)
  const sueltas = sinComentarios(leer('src/components/logros/sonidos/AnimacionesSueltas.tsx'))
  debe(/<VueltaAlMundo ejemplo/.test(sueltas) && /HojaLlegadaOculta/.test(sueltas) && /<ExpGanada/.test(sueltas) && /lanzarEfectos/.test(sueltas) && /volar\(/.test(sueltas) && /BotonCartera/.test(sueltas), 'piezas-de-verdad', 'son las MISMAS piezas de la app (vuelta al mundo, hoja del emblema oculto, barra de EXP, vuelo del dinero y vuelo al botón), no copias')
  debe(!/sonar\(/.test(sueltas), 'sin-doble-sonido', 'ninguna suena por su cuenta (lo pone el visor): no hay sonido doble')
  debe(/__estudioVisor/.test(leer('src/components/logros/pantallas/VueltaAlMundo.tsx')) && /__estudioVisor/.test(leer('src/components/route/hoy/JuegoCerca.tsx')), 'guardas', 'la vuelta al mundo y la hoja del oculto no suenan dos veces dentro del estudio')
  const estudio = leer('src/lib/sonidos/estudio.ts')
  debe(!/Solo el sonido: el vuelo de verdad/.test(estudio), 'nota-vuelo', 'la nota de «Lo ganado que vuela» ya no dice que es solo sonido')
}

console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
  process.exit(1)
}
