// (V126b §1 y §3) Reserva y tarjeta de embarque sin líos, y la línea del archivo único. Sin navegador y sin Supabase.
import fs from 'node:fs'
import * as T from '../../src/lib/reservaDelVuelo.ts'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${que}`)
}
const lee = (f) => fs.readFileSync(f, 'utf8')
const R = 'src/components/route/reservas/'

console.log('A. Los textos, tal cual el encargo')
debe(T.TITULO_RESERVA_ANADIDA === 'Ya hemos añadido los datos de tu reserva' && T.GRIS_RESERVA_ANADIDA === 'Cuando hagas el check-in, sube tus tarjetas de embarque.', 'aviso tras leer la reserva')
debe(T.TITULO_ES_LA_RESERVA === 'Esto es la reserva, no la tarjeta de embarque' && T.GRIS_ES_LA_RESERVA === 'La tarjeta te la da la aerolínea al hacer el check-in, normalmente 24 h antes.', 'la reserva en una fila de tarjeta')
debe(T.BOTON_GUARDAR_LA_RESERVA === 'Guardarla como «La reserva»' && T.BOTON_USAR_LA_RESERVA === 'Usarla para rellenar el vuelo', 'sus dos botones')
debe(T.LINEA_CHECKIN === 'Súbelas cuando hagas el check-in, normalmente 24 h antes.', 'la línea del desplegable')
debe(T.LINEA_UN_SOLO_ARCHIVO === 'Cada uno puede subir la suya, o súbelas todas en un archivo y las repartimos.', 'la línea del archivo único')

console.log('B. Cuándo sale la línea del check-in')
debe(T.tocaLineaDelCheckin('2027-01-20', '2027-01-10', 0, 3), 'faltan 10 días y faltan tarjetas: sale')
debe(T.tocaLineaDelCheckin('2027-01-12', '2027-01-10', 2, 3), 'faltan 2 días: sale')
debe(!T.tocaLineaDelCheckin('2027-01-11', '2027-01-10', 0, 3), 'falta 1 día: no sale')
debe(!T.tocaLineaDelCheckin('2027-01-20', '2027-01-10', 3, 3), 'están todas: no sale')
debe(!T.tocaLineaDelCheckin(null, '2027-01-10', 0, 3), 'sin fecha: no sale')

console.log('C. El código')
const aviso = lee('src/components/ui/AvisoDeLaReserva.tsx')
debe(/AvisoArriba/.test(aviso) && /5000/.test(aviso) && !/Deshacer<|onDeshacer/.test(aviso), 'el aviso es AvisoArriba, 5 s, sin Deshacer')
debe(/<AvisoDeLaReserva \/>/.test(lee('src/components/logros/momentos/MomentosHost.tsx')), 'está montado')
debe(/useState\(false\)\n\s+const hoy|tarjetasAbiertas, setTarjetasAbiertas\] = useState\(false\)/.test(lee(R + 'TarjetaBillete.tsx').replace(/\r/g, '')), 'el desplegable empieza cerrado')
debe(/!conCodigo && !\(tarjetasAbiertas && enGrupo\?\.billetes\) && <BotonAnadirDocumento/.test(lee(R + 'TarjetaBillete.tsx')), 'abierto, el botón de abajo no sale')
for (const f of ['TarjetasDeEmbarque', 'HojaDelVuelo', 'SubirBilleteDeOtro', 'TarjetaVueloConEscalas', 'TarjetaGrandeDelVuelo']) debe(/reserva\.parar\(/.test(lee(R + f + '.tsx')), `${f}: la reserva no se guarda como tarjeta`)
debe(/reserva\.parar\(/.test(lee('src/components/route/vuelo/HojaTarjetasDelVuelo.tsx')), 'HojaTarjetasDelVuelo: igual')
debe(/secundario=\{conPase && usar/.test(lee(R + 'EsLaReserva.tsx')), '«Usarla para rellenar el vuelo», solo con pase')
debe(/ponerFilaDeReserva\('vuelo', kind, 'comun'/.test(lee(R + 'EsLaReserva.tsx')) && /<ReservaDelTramo/.test(lee(R + 'TarjetaBillete.tsx')), '«La reserva» del vuelo se guarda y se ve')
debe(/duenoDeLaTarjeta/.test(lee(R + 'HojaDelVuelo.tsx')) && /ponerDe\(k, id, \{ codigo/.test(lee(R + 'HojaDelVuelo.tsx')), 'una tarjeta por [Subir reserva] de la hoja va a la fila de su persona')
for (const f of ['TarjetasDeEmbarque', 'LasEntradas']) {
  const s = lee(R + f + '.tsx')
  debe(/\{LINEA_UN_SOLO_ARCHIVO\}/.test(s) && /varios && \(?\s*<span[^>]*data-un-solo-archivo/.test(s) && !/desde su móvil\.<\/span>/.test(s), `${f}: la línea gris, solo con 2 o más`)
}

console.log(`${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
