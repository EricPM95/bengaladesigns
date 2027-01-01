// (V129d) LA RED DE SEGURIDAD: `npm run pruebaRepaso`. Lo que Eric ha aprobado en el repaso, punto por punto. Se pasa en CADA tanda, antes de subir.
//   npm run pruebaRepaso                 → todo (≈ 30 min; un solo Chrome de prueba a la vez)
//   npm run pruebaRepaso -- solo=A5,B1   → solo esos puntos
//   npm run pruebaRepaso -- listar       → qué comprueba cada punto, sin correr nada
// Junta las pruebas que ya existen (datos de mentira, sin Supabase) y casa cada comprobación con su punto. Un punto falla si una de sus comprobaciones falla o ya no aparece.
// La lectura con la IA de verdad va aparte (cuesta céntimos): node scripts/destino/lectorReal_V129c.mjs <carpeta de los archivos de prueba>
import { spawn, spawnSync } from 'node:child_process'
import net from 'node:net'

// [prueba, comprobación] — la comprobación es una expresión que tiene que salir en una línea «bien» de esa prueba.
const PUNTOS = [
  ['V133f', 'Con el pase se relee solo y lo dudoso va a la campana', [['V133f', 'sin pase no se relee'], ['V133f', 'ninguna pantalla'], ['V133f', 'se lee una vez'], ['V133f', 'punto rojo'], ['V133f', 'cosa por revisar'], ['V133f', 'pregunta S4'], ['V133f', 'no se vuelve a leer']]],
  ['V133e', 'Altura del tren, «¿Va en este tren?» y varios archivos', [['V133e', 'Altura'], ['V133e', 'Va en este tren'], ['V133e', 'de la vuelta'], ['V133e', 'dos archivos'], ['V133e', 'de lado'], ['V133e', 'guarda el archivo']]],
  ['V133d', 'Una hoja por tipo y cada papel a su sitio', [['V133d', 'tren suelto'], ['V133d', 'vuelo'], ['V133d', 'HOTEL'], ['V133d', 'hoja vieja'], ['V133d', 'Otras reservas'], ['V133d', 'DÍAS ›'], ['V133d', 'HOY ›'], ['V133d', 'EXPLORAR ›']]],
  ['V133c', 'Un QR para todos, «no cuadra» y «Seguir con 3»', [['V133c', 'más marcadas'], ['V133c', 'menos marcadas'], ['V133c', 'Seguir con 3'], ['V133c', 'La reserva'], ['V133c', 'ferry']]],
  ['V133b', 'Niños y bebés sin entrada, «Ya las tienes» y la excursión directa', [['V133b', 'bebé'], ['V133b', '3 de 3'], ['V133b', 'Ya las tienes'], ['V133b', 'Añadir tu reserva']]],
  ['V133a', 'Cada QR a su persona, sin dueño y «¿De quién es?»', [['V133a', 'cada QR a su persona'], ['V133a', 'una foto'], ['V133a', '«Otra persona»']]],
  ['V132f', 'Autobús y ferry, varias reservas y «¿De quién es cada uno?»', [['V132f', 'B3 · un papel para todos'], ['V132f', 'V3 · quitar el segundo'], ['V132f', 'N1 · tocando el QR']]],
  ['V132g', 'Entradas: «+ Subir otra reserva» y «Otra» como una entrada', [['V132g', '']]],
  ['V132h', 'Códigos de aeropuerto en la hoja del vuelo', [['V132h', 'las filas dicen'], ['V132h', 'botones de aeropuerto']]],
  ['V132e', 'El tren suelto, con una fila por persona y «no sale en la reserva»', [['V132e', 'T1 · sin reserva'], ['V132e', 'T6 · se pregunta por quien no sale'], ['V132e', 'T4 · el bebé abierto']]],
  ['V132b', 'Cada billete a su persona por el nombre, y «Va en brazos»', [['V132b', 'por el nombre de la página'], ['V132b', 'el bebé sigue'], ['V132b', 'dos en la página']]],
  ['V132a', 'Una sola hoja, el «+» abre los archivos y cada papel a su sitio', [['V132a', 'ninguna puerta abre la hoja vieja'], ['V132a', 'TarjetaDeTransporteHoy.*abre los archivos'], ['V132a', 'comprueba qué es el papel'], ['V132a', 'Musei Vaticani']]],
  ['A1', 'Sin pase, la ventanita: un solo [+ Añadir mi vuelo] y el bloque del pase', [['V126a', 'sin pase, un botón y el bloque del pase']]],
  ['A2', 'La hoja del vuelo sin pase: sin botón redondo, lo obligatorio y «ZZ» → Aerolínea de Prueba', [['V126a', 'el botón junto a la X, solo con pase \\(false\\)'], ['V125e', 'ZZ → Aerolínea de Prueba'], ['V125e', 'sin número ni aerolínea se puede guardar'], ['V125e', 'el número, en mayúsculas']]],
  ['A3', 'Tu tarjeta en tu fila (14C) y el desplegable cerrado', [['V125e', 'el desplegable, cerrado'], ['V125e', 'E TÚ .*14C'], ['V125f', 'sin pase el papel se queda puesto']]],
  ['A4', 'La tarjeta en grande: todos los del vuelo, tú primero; «Aún sin tarjeta»', [['V125c', 'tres, sin tarjeta ALI y PEPE'], ['V125c', 'el vuelo y «Aún sin tarjeta»']]],
  ['A5', 'La de ALICIA en la fila de otra persona va a ALI, con aviso y [Deshacer]', [['V127a', 'la hemos puesto'], ['V127a', 'Deshacer la devuelve a la fila de PEPE'], ['V127a', 'por encima de la hoja']]],
  ['A6', 'Un nombre de nadie: elegir a quién es, se guarda en la suya y la siguiente va sola', [['V125b', 'es de ROBERTO LOPEZ, no de ALI'], ['V125b', 'se guarda en su recuadro'], ['V125b', 'aprendido']]],
  ['A7', 'Alguien que no es del viaje, u otro vuelo: no se guarda nada', [['V127a', 'sin fila y de nadie: no se guarda'], ['V127a', 'es otro vuelo'], ['V127a', 'no es de tu viaje']]],
  ['A8', 'La reserva en una fila de tarjeta: «Esto es la reserva, no la tarjeta de embarque»', [['V127a', 'Esto es la reserva, no la tarjeta'], ['V126b_tarjetas', 'TarjetasDeEmbarque: la reserva no se guarda como tarjeta']]],
  ['A9', 'La papelera de una fila pregunta y borra (V129x); un archivo con varias tarjetas reparte', [['V125b_papelera', 'la de ALI ya no está'], ['V127a', 'dos a la vez']]],
  ['A10', 'Desmarcar en «¿Quién va?» quita su fila; marcarlo la devuelve', [['V127a', 'A10: sin PEPE'], ['V127a', 'A10: al marcarlo vuelve']]],
  ['B1', 'Borrar el vuelo «Para todos»: no queda nada, sin [Deshacer] (V129x)', [['V125d', 'pregunta solo el mío o para todos'], ['V125d', 'vuelo nuevo, sin 14C'], ['V125d', 'para todos: sin \\[Deshacer\\] después']]],
  ['B2', 'La reserva con pase: ida y vuelta, quién va, el precio de una vez (lector real: aparte)', [['V127b', 'el precio, también junto a la X'], ['V127b', 'van los que dice la reserva'], ['V127b', 'las dos guardadas']]],
  ['B3', '«Tarjetas de embarque · 0 de 3» cerrado; al abrir, «Súbelas cuando hagas el check-in…»', [['V127a', 'B3: «0 de 3»'], ['V127a', 'B3: al abrir']]],
  ['B4', 'Una reserva de otro viaje: aviso y no se rellena nada', [['V127b', 'junto a la X, otra reserva: Esta reserva no es de tu viaje']]],
  ['B5', 'Lo leído manda, con «Actualizado con la reserva»', [['V126a', 'la línea: Actualizado con la reserva'], ['V126a', 'rellena y marca en dorado']]],
  ['B6', 'Una tarjeta por el botón redondo va a la fila de su persona', [['V126b_tarjetas', 'una tarjeta por \\[Subir reserva\\] de la hoja va a la fila']]],
  ['B8', 'Papelera con «Puede editar»: [Solo el mío] / [Para todos], sin [Deshacer] (V129x)', [['V125d', 'con «Puede editar», como el administrador'], ['V125d', 'salgo yo y nadie más']]],
  ['B9', 'Con «Recomendar»: solo la pregunta de lo suyo', [['V125d', 'con «Recomendar», solo lo suyo']]],
  ['B10', 'Desmarcar y «¿Vas en los mismos vuelos?» / «Aún no tiene vuelo»', [['V120c', '¿Vas en los mismos vuelos'], ['V120c', 'Aún no tiene vuelo'], ['V120c', 'los avisos a quien afecta']]],
  ['V127d', 'Tu tarjeta subida por otro te sale a ti, con el mismo «N de»', [['V127d', 'llega a mi billete'], ['V127d', 'cuenta 2 de 3']]],
  ['A-mano', 'Volver a marcar a mano a alguien en «¿Quién va?»', [['V127a', 'A10: al marcarlo vuelve'], ['V120c', 'marcada ALI']]],
  ['C1', 'Hotel sin pase: la dirección pone la chincheta y «La reserva» se guarda sin candado', [['V125f', '«La reserva», sin candado'], ['V125f', 'se guarda sin candado'], ['V126b_mapa', 'hotel: lo escrito y lo leído se buscan'], ['V126b_mapa', 'gana el portal exacto']]],
  ['D1', 'Entradas: cada QR a su persona, sin preguntar', [['V124b', '4 QR para 4']]],
  ['D2', 'Un solo QR para varios: «¿Es la misma para todos?»', [['V124b', 'con \\[Sí, para todos\\]'], ['V124b', 'una sola fila con las caras'], ['V124b', 'solo mi fila']]],
  ['D3', 'Menos QR que personas: quedan «Aún sin entrada»', [['V124b', '3 QR para 4']]],
  ['E1', '/admin cuenta las lecturas; tope por viaje; la que falla no cuenta', [['V126a', 'el tope es 30'], ['V126a', '30 leídas entre cinco'], ['V129c', 'la que falla no cuenta'], ['V129c', 'Poner a 0']]],
  ['V129e', 'Coche y hotel: mapa en las dos, «Buscar en el mapa», «cómo llegar», y desde RESERVAS no se salta a DÍAS', [['V129e', 'recogida en el mapa'], ['V129e', 'en gris'], ['V129e', 'se queda en RESERVAS'], ['V129e', 'las dos con «cómo llegar»'], ['V129e', 'la dirección con «cómo llegar»']]],
  ['Pase', 'Sin pase, sin candados al subir; botón redondo y [Subir reserva] solo con pase', [['V126a', 'el botón junto a la X, solo con pase \\(true\\)'], ['V126a', 'sin pase, un botón'], ['V125f', 'se guarda sin candado']]],
  ['F1', 'Nadie ocupa el sitio de un niño: con el código general se ocupa un adulto y los niños siguen', [['V130b', 'ocupa «Adulto 2», aunque los niños'], ['V130b', 'familia con 3 adultos: se pregunta'], ['V130b', 'sin adultos libres'], ['V130b', 'ocupa «Adulto 2» y los niños siguen']]],
  ['F2', 'Los niños en verde pastel (V130f), sin cambiar al quitar a otra persona', [['V130b', 'niños en verde:'], ['V130b', 'los niños no cambian de color']]],
  ['F3', '«Personas del viaje»: CON JUTRIP y POR COMPLETAR; «Nombre y apellidos» en una hoja', [['V130b', 'dos partes:'], ['V130b', 'las cuatro filas:'], ['V130b', 'mismos datos de siempre']]],
  ['Permisos', '«Puede editar» manda en las reservas; «Recomendar», solo en lo suyo', [['V125d', 'como el administrador'], ['V123d', 'lo suyo lo cambia con «Recomendar»']]],
  // (V131b §3) «Reservas desde cero»: lo aprobado el 28 y el 29 de diciembre.
  ["R-A1", "Sin pase, la ventanita: un solo botón y el bloque del pase", [["V126a","sin pase, un botón y el bloque del pase"]]],
  ["R-A2", "La hoja del vuelo, en orden: «Sube tu reserva» antes de «¿Quién va?»", [["V129o","orden en el vuelo: la reserva, antes de"],["V129t","vuelo: «Sube tu reserva»"]]],
  ["R-A3", "Las filas de tarjetas: «TÚ», sin botón grande", [["V129t","tu fila dice TÚ"],["V129u","solo: «TÚ» y sin el botón grande"]]],
  ["R-A4", "La flecha abre Asiento y Equipaje; el asiento en mayúsculas", [["V129t","la flecha abre Asiento"],["V129y","§1: en mayúscula"]]],
  ["R-A5", "Tu tarjeta, gratis: 14C y la papelera que pregunta", [["V125e","E TÚ .*14C"],["V125f","sin pase el papel se queda puesto"],["V125b_papelera","la de ALI ya no está"]]],
  ["R-A6", "Fuera, solo para ver: sin papelera ni botón grande", [["V129s","ningún botón grande a la vista"],["V129s","las filas, sin papelera"],["V129s","«La reserva» arriba y «Más datos» el último"],["V129y","§1: fuera tampoco en «Más datos»"]]],
  ["R-A7", "Todas de golpe desde una fila", [["V127a","dos a la vez"],["V125c","PEPE LOPEZ, sin aprender, no es de nadie"]]],
  ["R-A8", "La de otra persona va a su fila, con [Deshacer]", [["V127a","la hemos puesto"],["V127a","Deshacer la devuelve a la fila de PEPE"]]],
  ["R-A9", "Tarjetas que no valen: no se guarda nada", [["V125c","LUCIA MARTIN no es de nadie"],["V127a","es otro vuelo"]]],
  ["R-A10", "«¿Es este vuelo?» si solo cambia el número", [["V127a","solo cambia el número: se pregunta"]]],
  ["R-A11", "La reserva del vuelo, gratis: se guarda sin candado", [["V125f","se guarda sin candado"],["V129s","«La reserva» sin papelera"]]],
  ["R-A12", "Cada cosa en su sitio", [["V127a","Esto es la reserva, no la tarjeta"],["V126b_tarjetas","TarjetasDeEmbarque: la reserva no se guarda como tarjeta"]]],
  ["R-A13", "El QR grande, con «Aún sin tarjeta»", [["V125c","el vuelo y «Aún sin tarjeta»"],["V125c","el QR en blanco, por encima"]]],
  ["R-A14", "El icono de arriba es de quien mira; el gris abre el selector", [["V129o","el QR gris del vuelo"],["V129o","el QR gris abre el selector"],["V129s","vuelo sin mi tarjeta: gris"]]],
  ["R-A15", "Tu tarjeta subida por otro", [["V127d","llega a mi billete"],["V127d","cuenta 2 de 3"]]],
  ["R-A17", "Llegada y vuelta a medias: «Falta añadir la vuelta»", [["V125c","la línea de la vuelta que falta"]]],
  ["R-B1", "Con pase, la ventanita", [["V126a","con pase, dos botones"]]],
  ["R-B2", "La reserva con pase: ida, vuelta, quién va y equipaje", [["V127b","van los que dice la reserva"],["V127b","las dos guardadas"],["V129y","§2: cada equipaje a su persona"]]],
  ["R-B3", "La misma reserva otra vez: nada duplicado", [["V129v","vuelve al reparto"],["V129v","ALI: la sube otra vez"]]],
  ["R-B4", "La hora del papel no cuadra: se pregunta (cambiado el 29-dic)", [["V131b","§2: sale la alerta"],["V131b","§2: con \\[No\\], se queda lo escrito"],["V131b","§2: con \\[Sí\\], se cambia"],["V131b","§2: sin línea naranja"]]],
  ["R-B5", "Una reserva de otro viaje: no se rellena nada", [["V127b","Esta reserva no es de tu viaje"]]],
  ["R-B6", "Quitarse solo de la ida y volver a subirla", [["V129v","ALI: su fila dice «no voy»"],["V129v","vuelve al reparto"]]],
  ["R-B7", "La tarjeta leída: terminal, embarque y equipaje", [["V127b","§1: terminal, embarque y equipaje leídos"]]],
  ["R-B8", "Varias capturas, una sola lectura", [["V131b","§1: una sola lectura con las tres"],["V131b","§1: un documento con las 3 páginas"]]],
  ["R-B10", "El localizador se copia y las lecturas tienen tope", [["V129x","aviso «Localizador copiado»"],["V127b","§1: tocarlo lo copia"],["V126a","el tope es 30"]]],
  ["R-C1", "Hotel sin pase: la reserva se guarda, en orden", [["V129o","orden en el hotel: la reserva, antes de"],["V125f","«La reserva», sin candado"]]],
  ["R-C2", "El hotel por fuera: «La reserva», sin botón grande, icono blanco", [["V129s","hotel con su papel: blanco"],["V129z","§8: con la reserva subida, blanco, al momento"],["V129x","icono blanco: la reserva en grande"]]],
  ["R-C3", "Hotel con pase: la dirección pone la chincheta", [["V126b_mapa","hotel: lo escrito y lo leído se buscan"]]],
  ["R-C4", "El mismo hotel dos veces", [["V129v","hotel: A"]]],
  ["R-E3", "«Ya las tienes» sin pase: [Subir entrada]", [["V129s","\\[Subir entrada\\] de «Ya las tienes», también sin pase"]]],
  ["R-E4", "La hoja de una entrada, en orden y sin flecha", [["V129o","orden en la entrada"],["V129t","las entradas, sin flecha"]]],
  ["R-E5", "Un QR por persona", [["V124b","4 QR para 4"],["V129o","fuera, el QR pequeño de ALI en vez del ✓"]]],
  ["R-E6", "Una para todos y menos QR que personas", [["V124b","con \\[Sí, para todos\\]"],["V124b","3 QR para 4"],["V129o","a quien le falta, «Aún sin entrada» con \\[Subir entrada\\]"]]],
  // (V130k) «Personas del viaje»: el bloque del dinero y «Va sin la app».
  ['G1', '«El dinero» en Personas del viaje: un bloque de tarjetas, el mismo dato que el Presupuesto', [['V130k', 'cambia ahí mismo, sin hoja'], ['V130k', 'y al revés']]],
  ['G2', '«Va sin la app» a la derecha; sin edades ni lápiz (V130m)', [['V130k', 'la fila del niño'], ['V130k', 'la del bebé'], ['V130k', 'el adulto sin la app'], ['V130k', 'ninguna edad en Personas']]],
  ['R-V1', 'Hojas de reserva: sin la etiqueta «Va a la cuenta común»', [['V131c', 'vuelo · junto · niño: precio sin etiqueta'], ['V131c', 'hotel · suyo · amigos: precio sin etiqueta']]],
  ['R-V2', 'Hojas de reserva: sin la línea del reparto bajo el precio', [['V131c', 'vuelo · suyo · niño: precio sin etiqueta ni reparto'], ['V131c', 'entrada · parejas · amigos: precio sin etiqueta ni reparto']]],
  // (V130l) El presupuesto por tipo y por día.
  // (V130n) DÍAS.
  ['D-P1', 'DÍAS: un viaje recién creado, sin «Lugares pendientes»', [['V130n', 'viaje reci'], ['V130n', 'sigue sin salir']]],
  ['D-P2', 'DÍAS: sin trayecto antes de la primera parada y «···» sin [Deshacer] (solo al quitar)', [['V130n', 'antes de la primera parada'], ['V130n', 'mover no saca'], ['V130n', 'quitar s']]],
  // (V130o) DÍAS.
  ['D-C1', 'DÍAS: el coche de alquiler junto al vuelo (debajo al llegar, encima al volver)', [['V130o', 'debajo del vuelo de llegada'], ['V130o', 'encima del vuelo de vuelta'], ['V130o', 'en su hueco']]],
  ['D-C2', 'DÍAS: el bloque de comida y cena no abre pantalla al tocarlo', [['V130o', 'no abre ninguna pantalla'], ['V130o', 'cada una con su bot']]],
  // (V131d) DÍAS: el último día.
  ['D-U1', 'DÍAS: el último día, el coche y el vuelo juntos y arriba; «muy justo» y sin vuelo', [['V131d', 'unido al vuelo'], ['V131d', 'muy justo en naranja'], ['V131d', 'Falta tu vuelo de vuelta']]],
  ['D-U2', 'DÍAS: cómo llegar arriba a la derecha de la caja LUGAR', [['V131d', 'arriba a la derecha de LUGAR']]],
  // (V131e) «Ver por fuera» y Personas.
  ['D-F1', 'DÍAS: «Ver por fuera» la primera vez, y sin [Deshacer] en los dos sentidos', [['V131e', 'la frase'], ['V131e', 'sin \\[Deshacer\\]'], ['V131e', 'la segunda vez']]],
  ['D-F2', 'Personas del viaje: [Añadir a alguien] en dorado', [['V130k', 'en dorado']]],
  ['R-S1', 'Restaurantes: tocar uno no abre ficha', [['V130p', 'no abre ficha']]],
  ['R-S2', 'Restaurantes: [Añadir] o [Elegir] según de dónde se venga', [['V130p', 'en EXPLORAR dice'], ['V130p', 'desde \\[Ver restaurantes'], ['V130p', 'desde \\[Cambiar de restaurante']]],
  ['P-1', 'Presupuesto: cada gasto en su categoría, sin «Ruta» ni «Extras»', [['V130l', 'cada tipo en su categor'], ['V130l', 'sin los bloques']]],
  ['P-2', 'Presupuesto: Cuenta común sin «Has pagado / Te toca», filtros por día y la fila de deudas', [['V130l', 'la tarjeta:'], ['V130l', 'solo los de ese d'], ['V130l', 'variante 1'], ['V130l', 'variante 5']]],
  ['P-3', 'Añadir un gasto: orden, seis categorías y «¿Cuándo?»', [['V130l', 'el orden de la hoja'], ['V130l', 'se guarda con categor']]],
]
const SIN_APP = new Set(['V129c', 'V126b_mapa', 'V126b_tarjetas'])

const solo = process.argv.find((a) => a.startsWith('solo='))?.slice(5).split(',')
const puntos = solo ? PUNTOS.filter((p) => solo.includes(p[0])) : PUNTOS
if (process.argv.includes('listar')) {
  for (const [id, nombre, checks] of puntos) console.log(`${id} · ${nombre}\n    ${checks.map(([t, c]) => `${t}: ${c}`).join('\n    ')}`)
  process.exit(0)
}

const escucha = (puerto) => new Promise((ok) => {
  const prueba = (host, sig) => {
    const s = net.connect({ port: puerto, host }, () => { s.destroy(); ok(true) })
    s.on('error', () => (sig ? prueba(sig, null) : ok(false)))
  }
  prueba('127.0.0.1', '::1')
})
const esperar = async (puerto) => { for (let i = 0; i < 120; i++) { if (await escucha(puerto)) return true; await new Promise((x) => setTimeout(x, 500)) } return false }
const mios = []
const arrancar = (args) => { const p = spawn(process.execPath, args, { stdio: 'ignore' }); mios.push(p); return p }
if (!(await escucha(8787))) { arrancar(['server/index.js']); await esperar(8787) }
let url = process.env.APP_URL
if (!url) {
  arrancar(['node_modules/vite/bin/vite.js', '--port', '5197', '--strictPort'])
  if (!(await esperar(5197))) { console.log('No ha arrancado el Vite de pruebas.'); process.exit(1) }
  url = 'http://localhost:5197'
}

const pruebas = [...new Set(puntos.flatMap((p) => p[2].map(([t]) => t)))]
const bien = new Map()
const mal = new Map()
const t0 = Date.now()
for (const t of pruebas) {
  const s = Date.now()
  const r = spawnSync(process.execPath, [`scripts/destino/prueba${t}.mjs`, ...(SIN_APP.has(t) ? [] : ['app'])], { env: { ...process.env, APP_URL: url }, encoding: 'utf8', timeout: 1_800_000, maxBuffer: 64 * 1024 * 1024 })
  const lineas = `${r.stdout ?? ''}`.split('\n')
  bien.set(t, lineas.filter((l) => /^\s*(bien|ok) /.test(l)))
  const fallos = lineas.filter((l) => /^\s*(MAL|FALLO) /.test(l))
  if (r.status !== 0 && !fallos.length) fallos.push(`  MAL  no ha terminado (${(r.stderr ?? '').split('\n').find((l) => /Error/.test(l)) ?? `salida ${r.status}`})`)
  mal.set(t, fallos)
  console.log(`· prueba${t}: ${bien.get(t).length} bien, ${fallos.length} mal (${Math.round((Date.now() - s) / 1000)} s)`)
}
for (const p of mios) p.kill()

console.log('\nEL REPASO, PUNTO POR PUNTO')
let rotos = 0
for (const [id, nombre, checks] of puntos) {
  const faltan = checks.filter(([t, c]) => mal.get(t)?.some((l) => new RegExp(c, 'i').test(l)) || !bien.get(t)?.some((l) => new RegExp(c, 'i').test(l)))
  if (faltan.length) rotos++
  console.log(`  ${faltan.length ? 'FALLA' : 'bien '} ${id} · ${nombre}${faltan.length ? `\n          ${faltan.map(([t, c]) => `${t}: ${c}`).join(' · ')}` : ''}`)
}
const otros = [...mal].filter(([, f]) => f.length)
if (otros.length) console.log('\nComprobaciones en MAL:\n' + otros.map(([t, f]) => `  ${t}\n${f.slice(0, 6).join('\n')}`).join('\n'))
console.log(`\n${puntos.length} puntos, ${rotos} fallan · ${Math.round((Date.now() - t0) / 60000)} min`)
process.exit(rotos || otros.length ? 1 : 0)
