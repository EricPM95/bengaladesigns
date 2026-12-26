// PRUEBA V125g (sin navegador ni servidor): grupos que van juntos (Roma y Lanzarote), Reorganizar en un viaje compartido y avisos de otra persona sin [Deshacer].
//   node scripts/destino/pruebaV125g.mjs
import fs from 'node:fs'
import { casos, generar } from './revisarRutas.mjs'
import { arrancarMotor } from './_v100_motor.mjs'
import { queCambioEnElViaje, textoDelAviso } from '../../shared/avisos/textos.js'

let n = 0
const fallos = []
const debe = (cond, texto) => {
  n++
  if (!cond) {
    fallos.push(texto)
    console.log('✗', texto)
  }
}
const leer = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const DATOS = { Roma: JSON.parse(leer('data/pipeline_v2/roma.json')), Lanzarote: JSON.parse(leer('data/pipeline_v2/lanzarote.json')) }

// 1. Los datos: cada destino con su lista, y cada nombre existe.
for (const [destino, datos] of Object.entries(DATOS)) {
  const sitios = new Set(datos.places.map((p) => p.name))
  debe(Array.isArray(datos.van_juntos) && datos.van_juntos.length > 0, `${destino}: sin \`van_juntos\``)
  for (const g of datos.van_juntos ?? []) {
    for (const s of g.sitios) debe(sitios.has(s), `${destino} · ${g.nombre}: «${s}» no existe en los datos`)
    for (const s of g.nucleo ?? []) debe(g.sitios.includes(s), `${destino} · ${g.nombre}: «${s}» está en el núcleo y no en el grupo`)
  }
}
debe(leer('data/dias/lanzarote/_a_mano.json').includes('van_juntos'), 'Lanzarote: `van_juntos` se perdería al regenerar sus datos (falta en _a_mano.json)')
debe(leer('server/index.js').includes('juntos: data.van_juntos'), 'el servidor no manda los grupos a la app')

// 2. El motor: la ruta inicial no parte los grupos; al adaptarla a los vuelos, el grupo sigue junto cuando hay días enteros de sobra.
const motor = await arrancarMotor()
const lista = [...casos(60), ...[3, 4, 5].flatMap((d) => ['13:00', '17:00'].map((l) => ({ ...casos(60)[0], id: `E-${l}-${d}`, dias: d, llegada: l, vuelta: null, gustos: [], excursion: null })))]
const noche = (s) => s.isNightExperience || s.isNightView
const cuenta = {}
for (const c of lista) {
  const r = await generar(motor, c)
  for (const g of DATOS[c.destino].van_juntos) {
    const clave = `${c.destino} · ${g.nombre}`
    cuenta[clave] ??= { juntos: 0, repartidos: 0 }
    const dias = new Set(r.antes.days.flatMap((d) => (d.stops.some((s) => !noche(s) && g.sitios.includes(s.name)) ? [d.dayNumber] : [])))
    debe(dias.size <= 1, `${c.id} · ${g.nombre}: la ruta inicial lo reparte en ${[...dias]}`)
    for (const dia of r.antes.days) {
      const estaban = dia.stops.filter((s) => !noche(s) && g.sitios.includes(s.name)).map((s) => s.name)
      if (estaban.length < 2) continue
      const ahora = estaban.map((nombre) => r.ruta.days.find((d) => d.stops.some((s) => !noche(s) && s.name === nombre))?.dayNumber ?? 'P')
      cuenta[clave][new Set(ahora).size > 1 ? 'repartidos' : 'juntos']++
    }
  }
}
console.log('Al adaptar a los vuelos:', cuenta)
for (const [clave, v] of Object.entries(cuenta)) debe(v.repartidos <= v.juntos * 0.4, `${clave}: repartido demasiadas veces (${v.repartidos} de ${v.juntos + v.repartidos})`)
debe((cuenta['Lanzarote · Jameos del Agua y Cueva de los Verdes']?.repartidos ?? 0) === 0, 'Lanzarote: Jameos y Cueva de los Verdes se separan')

// 3. Los avisos.
debe(/^ha reorganizado los días del viaje$/.test(queCambioEnElViaje({ cambio: { accion: { tipo: 'reorganizar', n: 3 } } })), 'el aviso no dice «ha reorganizado los días del viaje»')
const propuesta = { tipo: 'recomendacion', payload: { autor: 'ALI', accion: 'reorganizar', n_cambios: 7 } }
debe(textoDelAviso(propuesta) === 'ALI te propone reorganizar los días', `la propuesta de reorganizar dice «${textoDelAviso(propuesta)}»`)
const sql = leer('supabase/migrations/0112_aviso_de_reorganizar.sql')
debe(sql.includes("'accion', new.payload ->> 'accion'"), '0112 no pasa `accion` al aviso')

const vuelos = leer('src/components/route/reservas/VuelosDelGrupo.tsx')
const deOtro = vuelos.match(/avisarDeOtro\(/g)?.length ?? 0
debe(deOtro >= 4, `los avisos que llegan de otro (alojamiento, vuelo, pago) deben ir sin botón (hay ${deOtro - 1} de 3)`)
debe(!/avisarVuelo\([^\n]*te ha añadido/.test(vuelos), 'un «te ha añadido» sigue con [Deshacer]')
debe(/const avisarDeOtro[\s\S]{0,300}previous: null|function avisarDeOtro[\s\S]{0,300}previous: null/.test(vuelos), 'avisarDeOtro lleva [Deshacer]')
debe(leer('src/components/route/freeDay/UndoToast.tsx').includes('data-aviso-de-otro'), 'el aviso de otro no se pinta sin botón')

// 4. Reorganizar en un viaje compartido.
const host = leer('src/components/reorganizar/ReorganizarHost.tsx')
for (const t of ['¿Reorganizamos los días del viaje?', 'Cambia la ruta de todos.', 'Reorganizar los días', 'Reorganizar mis días', 'proponerReorganizar']) debe(host.includes(t), `Reorganizar: falta «${t}»`)
debe(leer('src/lib/proponerReorganizar.ts').includes("accion: 'reorganizar'") && !/useRouteStore\.setState|reorganizarDias\(/.test(leer('src/lib/proponerReorganizar.ts')), 'proponer no debe cambiar la ruta')
debe(leer('src/lib/tarjetasDePropuesta.ts').includes('El grupo aterriza a las'), 'falta «El grupo aterriza a las…»')

console.log(`pruebaV125g: ${n - fallos.length} bien, ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)
