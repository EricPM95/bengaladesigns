// (V100, Parte A) Las 200 rutas de Roma y Lanzarote (revisarRutas.mjs, el motor de la app sin red ni puertos) y los arreglos de la tanda.
// Lo que queda sin arreglar está en PENDIENTES, ruta a ruta: se enseña SIEMPRE en la salida y no tapa nada nuevo (una ruta que no esté en la lista hace fallar la prueba).
//   node scripts/destino/pruebaV100_rutas.mjs
import { revisar, describir, casos } from './revisarRutas.mjs'

// regla -> [qué es, rutas conocidas (número de caso, con xN si falla N veces en esa ruta)]
const PENDIENTES = {
  dia_y_noche_mismo_dia: ['pregunta 1 (día y noche el mismo día)', '001 005x2 006 008 009x2 011 013x4 015 017x2 019 022 023x4 024x3 025 026 027 030x2 033x3 034 035 036 037x2 039 040x3 041 042 043 045 046 047x2 048x2 049 051 053 055x3 056 057 059 063 064 065x2 067x4 069x6 071 072x2 073 075x2 078x3 079x2 080 081 083x3 085 086 088 089x2 091 093x4 095x2 096 097 099x2 101 103x4 104 109x4 110x2 111 112x2 113x4 114 115 116 117 119 120'],
  dia_y_noche_seguidos: ['pregunta 1 (día y noche en días seguidos)', '003x4 004x5 009 010x3 014 018x4 019x3 020x3 024x3 025x5 028x4 030 032x3 038x4 039x5 043x5 044x4 048 050x3 053x5 054 058x4 059x5 060x4 064x3 068x3 070x5 073x5 074x5 077x3 078 084x5 085x3 087x2 094 095 098x5 099x3 100x4 108x4 110 114x3 118x5'],
  imprescindible_en_pendientes: ['pendiente (un imprescindible solo en «Lugares pendientes»)', '003 038'],
  comida_tarde: ['pregunta 3 (comida después de las 15:00 en el día del Vaticano)', '005 009 017 025 029 035 037 045 047 055 063 067 075 083 087 095 103 104 105 112 115'],
  foto_de_noche_de_dia: ['pregunta 2 (fotos de Navidad al anochecer en paradas de día: puestas a propósito)', '008x2 015x2 022 033x2 040x2 047x2 065x2 072x2 079x2 090 097x2 104x2 111x2'],
  antes_de_llegar: ['pregunta 6 (aterrizas a las 08:30 y el día 1 empieza a las 08:00)', '012x3 050x3 054x3 102x3'],
  orden_fuerte_no_primero: ['pendiente (el Coliseo no va el día 1; son fechas con cierres)', '015 043'],
  vuelta_vacia: ['pregunta 5 (vuelo a las 20:30 y día de vuelta sin paradas)', '025 039 056 070 084 101 115 125 190'],
  free_tour_quita_su_sitio: ['pregunta 7 (con Free Tour, Navona o Panteón sin parada propia)', '038x2 100 114'],
  orden_rigido_ultimo: ['pendiente (los Museos el último día; son fechas con cierres)', '043'],
  repetido_sitio: ['pregunta 8 (un sitio por el que se pasa dos días)', '095 108'],
  dia_con_titulo_de_otro: ['pregunta 4 (Lanzarote: al poner vuelos las paradas cambian de día, pero no el título, la comida ni los km)', '125 130 133 140 150 153 154 158 160 164 174 175 178 187 188 189 195 198'],
  coche_sin_trayecto: ['pregunta 4 (lo movido de día no lleva trayecto en coche)', '129 130 132 133 139 140 150x2 153 160 164 174 185 189 195'],
  dia_vacio: ['pregunta 4 (un día entero se queda sin paradas)', '160 170'],
}

// Las rutas donde se vio cada arreglo, escritas aquí para que no cambien si cambia el reparto de las 200 (F-095 es la R-095 de ahora).
const FIJOS = [
  {"id":"F-023","destino":"Roma","dias":5,"inicio":"2027-03-26","llegada":"12:30","vuelta":null,"quien":{"companion":"group","companionGroupSize":4},"gustos":["mercadillos_navidenos"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-065","destino":"Roma","dias":5,"inicio":"2027-12-30","llegada":"12:30","vuelta":null,"quien":{"companion":"solo"},"gustos":["barrios_sabores","arte_museos"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-089","destino":"Roma","dias":5,"inicio":"2027-09-04","llegada":"12:30","vuelta":"17:00","quien":{"companion":"family","companionAdults":2,"companionChildrenAges":[6,10]},"gustos":["naturaleza_vistas"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-096","destino":"Roma","dias":6,"inicio":"2027-09-04","llegada":"12:30","vuelta":null,"quien":{"companion":"family","companionAdults":2,"companionChildrenAges":[6,10]},"gustos":["arte_museos","naturaleza_vistas"],"ft":null,"excursion":null,"cronotipo":"night","zona":null,"coche":null},
  {"id":"F-113","destino":"Roma","dias":5,"inicio":"2027-06-17","llegada":"12:30","vuelta":null,"quien":{"companion":"solo"},"gustos":["barrios_sabores"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-006","destino":"Roma","dias":6,"inicio":"2027-05-05","llegada":"12:30","vuelta":null,"quien":{"companion":"family","companionAdults":2,"companionChildrenAges":[6,10]},"gustos":["arte_museos"],"ft":"sin_hora","excursion":null,"cronotipo":"night","zona":null,"coche":null},
  {"id":"F-010","destino":"Roma","dias":4,"inicio":"2027-07-30","llegada":"12:30","vuelta":"17:00","quien":{"companion":"group","companionGroupSize":4},"gustos":[],"ft":"sin_hora","excursion":"excursion","cronotipo":"early","zona":null,"coche":null},
  {"id":"F-106","destino":"Roma","dias":4,"inicio":"2027-06-17","llegada":"17:00","vuelta":"08:00","quien":{"companion":"group","companionGroupSize":4},"gustos":["arte_museos"],"ft":"sin_hora","excursion":"excursion","cronotipo":"early","zona":null,"coche":null},
  {"id":"F-003","destino":"Roma","dias":3,"inicio":"2027-08-13","llegada":"17:00","vuelta":null,"quien":{"companion":"family","companionAdults":2,"companionChildrenAges":[6,10]},"gustos":["mercadillos_navidenos"],"ft":null,"excursion":null,"cronotipo":"night","zona":null,"coche":null},
  {"id":"F-071","destino":"Roma","dias":5,"inicio":"2027-08-15","llegada":"08:30","vuelta":null,"quien":{"companion":"group","companionGroupSize":4},"gustos":["naturaleza_vistas"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-095","destino":"Roma","dias":5,"inicio":"2027-05-05","llegada":"08:30","vuelta":"20:30","quien":{"companion":"couple"},"gustos":["arte_museos"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-117","destino":"Roma","dias":3,"inicio":"2027-08-13","llegada":"12:30","vuelta":"17:00","quien":{"companion":"couple"},"gustos":[],"ft":null,"excursion":null,"cronotipo":"night","zona":null,"coche":null},
  {"id":"F-005","destino":"Roma","dias":5,"inicio":"2027-02-14","llegada":"08:30","vuelta":"20:30","quien":{"companion":"couple"},"gustos":["barrios_sabores","arte_museos"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-016","destino":"Roma","dias":4,"inicio":"2027-03-26","llegada":"17:00","vuelta":"08:00","quien":{"companion":"family","companionAdults":2,"companionChildrenAges":[6,10]},"gustos":["barrios_sabores","arte_museos"],"ft":null,"excursion":"excursion","cronotipo":"early","zona":null,"coche":null},
  {"id":"F-047","destino":"Roma","dias":5,"inicio":"2027-12-23","llegada":"17:00","vuelta":"08:00","quien":{"companion":"couple"},"gustos":["arte_museos","naturaleza_vistas"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-083","destino":"Roma","dias":5,"inicio":"2027-01-11","llegada":"22:30","vuelta":"12:00","quien":{"companion":"family","companionAdults":2,"companionChildrenAges":[6,10]},"gustos":["barrios_sabores","arte_museos"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-012","destino":"Roma","dias":6,"inicio":"2027-01-26","llegada":"08:30","vuelta":null,"quien":{"companion":"couple"},"gustos":["mercadillos_navidenos"],"ft":"12:00","excursion":null,"cronotipo":"night","zona":null,"coche":null},
  {"id":"F-034","destino":"Roma","dias":4,"inicio":"2027-03-28","llegada":"17:00","vuelta":null,"quien":{"companion":"couple"},"gustos":["barrios_sabores","arte_museos"],"ft":"sin_hora","excursion":"excursion","cronotipo":"early","zona":null,"coche":null},
  { ...casos(200).find((c) => c.id === 'R-095'), id: 'F-095b' },
]
const conocidas = (texto) => new Map(texto.split(' ').map((x) => { const [id, n] = x.split('x'); return [`R-${id}`, Number(n ?? 1)] }))
let bien = 0
const mal = []
const comprueba = (ok, que) => { if (ok) bien++; else { mal.push(que); console.log(`  FALLA ${que}`) } }

const todo = await revisar({ n: 200, progreso: true, aparte: FIJOS })
const esFijo = (id) => id.startsWith('F-')
const r = { ...todo, casos: todo.casos.filter((c) => !esFijo(c.id)), rutas: todo.rutas.filter((x) => !esFijo(x.caso.id)), fallos: todo.fallos.filter((f) => !esFijo(f.caso)) }
const casoDe = new Map(todo.casos.map((c) => [c.id, c]))
const de = (regla, id) => (id ? todo : r).fallos.filter((f) => f.regla === regla && (!id || f.caso === id))

comprueba(r.casos.length === 200 && r.rutas.length === 200 && r.errores.length === 0 && r.casos.every((c) => c.dias >= 2 && c.dias <= 6), `200 rutas de 2 a 6 días generadas sin errores (${r.rutas.length}, ${r.errores.length} errores)`)
comprueba(r.bloqueadas.length === 0, `ninguna foto se pide fuera (Wikipedia/Unsplash): ${r.bloqueadas.length} intentos`)

// ── Los arreglos de la V100, con las rutas donde se vieron ──
const sin = (regla, ids, que) => { for (const id of ids) comprueba(casoDe.has(id) && de(regla, id).length === 0, `${que}: ${id} (${describir(casoDe.get(id))})`) }
sin('repetido_sitio', ['F-023', 'F-065', 'F-089', 'F-096', 'F-113'], 'arreglo 1, al llegar no se repite la Plaza de España en otro día')
sin('repetido_noche', ['F-006', 'F-010', 'F-106'], 'arreglo 1, la Fontana de noche no sale dos días')
sin('cerrado_a_esa_hora', ['F-003', 'F-071', 'F-095', 'F-117'], 'arreglo 2, con horario partido no se adelanta al cierre de mediodía')
sin('horas_montadas', ['F-005', 'F-016', 'F-023', 'F-047', 'F-065', 'F-083'], 'arreglo 3, nada pisa el desayuno ni el paseo de noche')
sin('foto_falta', ['F-006', 'F-012', 'F-034'], 'arreglo 4, la Plaza de España y el Free Tour llevan foto')
sin('foto_falta', ['F-095b'], 'arreglo 5, el Coliseo lleva su foto el día que también se ve desde la terraza')

// ── Todo lo demás: cero, salvo lo que está en PENDIENTES ──
const reglas = new Set([...r.fallos.map((f) => f.regla), ...Object.keys(PENDIENTES)])
console.log('\nPENDIENTES (conocidos, sin arreglar; ver docs/dias/REVISION_RUTAS_V100.md):')
for (const regla of reglas) {
  const [que, lista] = PENDIENTES[regla] ?? [null, null]
  const permitido = lista ? conocidas(lista) : new Map()
  const cuenta = new Map()
  for (const f of de(regla)) cuenta.set(f.caso, (cuenta.get(f.caso) ?? 0) + 1)
  const nuevos = [...cuenta].filter(([id, n]) => n > (permitido.get(id) ?? 0))
  comprueba(nuevos.length === 0, `${regla}: ${nuevos.length} ruta(s) fuera de lo conocido, p. ej. ${nuevos[0]?.[0]} → ${de(regla, nuevos[0]?.[0])[0]?.texto}`)
  if (que && cuenta.size) console.log(`  ${regla}: ${de(regla).length} en ${cuenta.size} rutas — ${que}`)
  const yaNo = [...permitido.keys()].filter((id) => !cuenta.has(id))
  if (yaNo.length) console.log(`  (${regla}: ya no fallan ${yaNo.join(', ')}; se pueden quitar de la lista)`)
}

console.log(`\npruebaV100_rutas: ${bien} bien, ${mal.length} fallos · ${new Set(r.fallos.map((f) => f.caso)).size} de 200 rutas con algún pendiente conocido`)
process.exit(mal.length ? 1 : 0)
