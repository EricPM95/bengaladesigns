import { isValidElement, type ReactNode } from 'react'
import { resumenDeFilas } from './FilasDeDatos'
import { datosDeLaEntradaEnFilas } from './DatosDeLaEntrada'
import type { Persona } from '../../../store/useViajeCompartido'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import type { UsoDeDocumentos } from '../../../hooks/useDocumentosDeLaEntrada'
import { conCodigo as docConCodigo } from '../../../lib/entradasPorPersona'
import { pieDelQrGrande, rotuloDelBloqueDeOtro, textosDeLaEntradaEnGrupo, tituloDelQrGrande, type TextosDeLaEntradaEnGrupo, type TipoDeReservaEnGrupo } from '../../../lib/entradaEnGrupo'
import { nombreDe } from '../../../store/useViajeCompartido'
import { CodigoPantallaCompleta } from './TarjetaBillete'
import { MasDatosPlegable } from './BilletesEnGrupo'
import { FilaUnQr, LosDeCadaUnoDeLaEntrada } from './ReservaEnGrupo'
import { esNino } from '../../../lib/quienVa'
import { TituloDeSeccionDeHoja } from './MasDatosDeHoja'
import type { DocumentoDelBloque } from './DatosDeLaEntrada'
import { sinEntradaDe } from '../../../lib/archivosDeReserva'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'

/**
 * (V113x; Design «Reservas en grupo · entradas y excursiones») LO COMÚN de la entrada, la excursión y el Free Tour en grupo: los textos (`useTextosEnGrupo`), lo que va por dentro (`CuerpoEnGrupo`)
 * y el QR en grande con varias personas (`CodigoGrande`). Las tarjetas (`TarjetaEntradaDesign`, `TarjetaExcursionDesign`) solo la montan; no hay otra forma de pintarlo.
 * Sin consultas a Supabase (los documentos ya los trae `useDocumentosDeLaEntrada`).
 */

/** Los textos de la tarjeta según el grupo y el documento. `gente` = quienes van en ESTA reserva (ya sin quien no va). */
/** (V133b) Quienes de esta reserva «no necesitan entrada». Sale de los documentos ya cargados (ninguna consulta). */
export function useExentos(uso: UsoDeDocumentos): string[] {
  const docs = useDocumentosDeEntrada((s) => s.docs)
  return sinEntradaDe(docs, uso.tipo, uso.refId)
}

export function useTextosEnGrupo(tipo: TipoDeReservaEnGrupo, uso: UsoDeDocumentos, gente: Persona[], hayDocumento: boolean): TextosDeLaEntradaEnGrupo {
  const hayGrupo = useViajeCompartido((s) => s.gente.length >= 2)
  const exentos = useExentos(uso)
  return textosDeLaEntradaEnGrupo({
    tipo,
    modo: uso.modo,
    hayGrupo,
    quienes: gente.map((p) => ({ nombre: nombreDe(p) || '', esYo: p.esYo, esAdmin: p.esAdmin, nino: esNino(p), sinEntrada: exentos.includes(p.id), tiene: uso.lista.some((x) => x.personaId === p.id && docConCodigo(x.doc)) })),
    conCodigo: uso.lista.filter((x) => docConCodigo(x.doc)).length,
    hayDocumento,
  })
}

/**
 * Lo que va dentro de la tarjeta abierta (cada hijo es un bloque de `.bloques-del-billete`, V119b). Viajando solo: la lista de siempre. En grupo: «Más datos» plegado y, debajo, los de cada uno (un QR por persona; los demás con ✓ o «+ Añadir la de Leo»)
 * o las caras («EN ESTA EXCURSIÓN») si es un solo QR para todos o aún no hay documento.
 */
export function CuerpoEnGrupo({
  textos,
  uso,
  gente,
  lista,
  datos,
  palabra,
  onAbrirQr,
  onSubirVarias,
}: {
  textos: TextosDeLaEntradaEnGrupo
  uso: UsoDeDocumentos
  gente: Persona[]
  /** La lista fina de datos (`DatosDeLaEntrada`); puede ser null si no hay ningún dato. */
  lista: ReactNode
  datos: string
  palabra: 'entrada' | 'reserva'
  onAbrirQr: (personaId: string) => void
  onSubirVarias?: (personaId?: string) => void
}) {
  const exentos = useExentos(uso)
   if (!textos.enGrupo) return <>{lista}</>
  // (V120e) Un papel para todos (o ninguno aún): UN desplegable con los datos; quién va se ve en las caras de la fila.
  if (!textos.porPersona) {
    if (!textos.filaUnQr) return <>{lista}</>
    // (V132c §1) UNA fila con las caras de quien va: con el QR de todos (E2/E3), o sin él en un Free Tour (E4, «Quién va»).
    return (
      <>
        <div data-fila-un-qr-de={datos}>
          {textos.filaUnQr === 'caras' && <TituloDeSeccionDeHoja datos="quien-va-tarjeta">Quién va</TituloDeSeccionDeHoja>}
          <FilaUnQr gente={gente} onAbrirQr={textos.filaUnQr === 'qr' ? () => onAbrirQr(uso.yoId ?? gente[0]?.id ?? '') : undefined} />
        </div>
        {lista}
      </>
    )
  }
  // TÚ primero (la lista ya viene así).
  // (V133b) Quien «no necesita entrada» sale con «Acceso sin entrada».
  const filas = uso.lista.map((x) => ({ persona: gente.find((p) => p.id === x.personaId) ?? ({ id: x.personaId, nombre: x.nombre, foto: null, esAdmin: false } as Persona), tiene: docConCodigo(x.doc), puedo: uso.puedeSubir(x.personaId), sinEntrada: exentos.includes(x.personaId), yo: x.esMio }))
  return (
    <>
      <LosDeCadaUnoDeLaEntrada filas={filas} palabra={palabra} datos={datos} onAbrir={onAbrirQr} onAnadir={(id) => onSubirVarias?.(id)} />
      {lista && !(isValidElement<Parameters<typeof datosDeLaEntradaEnFilas>[0]>(lista) && datosDeLaEntradaEnFilas(lista.props).filas.length === 0) && (
        <div data-mas-datos-entrada={datos}>
          <MasDatosPlegable resumen={isValidElement<Parameters<typeof datosDeLaEntradaEnFilas>[0]>(lista) ? resumenDeFilas(datosDeLaEntradaEnFilas(lista.props).filas) : 'Nº de reserva, precio…'}>{lista}</MasDatosPlegable>
        </div>
      )}
    </>
  )
}

/** El QR en grande: empieza en el tuyo (o en el que se toca) y se desliza (Tú · Alicia · Luis · Leo); si es un solo QR, «Un solo QR para los 4». */
export function CodigoGrande({ docs, inicio, titulo, cuando, pieNormal, personas, modo, onClose, rotulo = 'Tu entrada', paraIds, faltan = [], onSubir, puedeSubir }: { /** (V129o §2) Quienes aún no tienen la suya: salen en el carrusel con [Subir entrada]. */ faltan?: { clave: string; nombre: string }[]; onSubir?: (personaId: string) => void; puedeSubir?: (personaId: string) => boolean; docs: DocumentoDelBloque[]; inicio: string | null; titulo: string; cuando: string; pieNormal: string; personas: number; modo: UsoDeDocumentos['modo']; onClose: () => void; /** (V113z) «TU ENTRADA» / «EXCURSIÓN». */ rotulo?: string; /** (V113z) Con un solo QR para todos: quiénes van (sus caras arriba, «Para 4 personas»). */ paraIds?: string[] }) {
  const primero = docs.find((d) => d.clave === inicio) ?? docs[0]
  if (!primero) return null
  const nombreDe = (d: DocumentoDelBloque) => (d.tuya ? 'TÚ' : d.nombre || 'Alguien')
  const otros = docs.filter((d) => d !== primero).map((d) => ({ nombre: nombreDe(d), codigo: d.codigo, pie: `Entrada de ${d.nombre || 'otra persona'}`, personaId: d.clave === 'comun' ? null : d.clave }))
  const sinLaSuya = modo === 'porPersona' && onSubir ? faltan.filter((x) => !docs.some((d) => d.clave === x.clave)) : []
  const claves = [primero.clave, ...docs.filter((d) => d !== primero).map((d) => d.clave), ...sinLaSuya.map((x) => x.clave)]
  otros.push(...sinLaSuya.map((x) => ({ nombre: x.nombre || 'Alguien', codigo: null as never, pie: `Entrada de ${x.nombre || 'otra persona'}`, personaId: x.clave })))
  const sinCodigo = sinLaSuya.length > 0 ? { puede: (i: number) => puedeSubir?.(claves[i]) ?? true, subir: (i: number) => {
    // El selector se abre dentro del mismo toque (el iPhone lo bloquea si no) y la tarjeta grande se cierra.
    onSubir?.(claves[i])
    onClose()
  } } : undefined
  return <CodigoPantallaCompleta sinCodigo={sinCodigo} codigo={primero.codigo} titulo={tituloDelQrGrande(titulo, personas)} cuando={cuando} pie={pieDelQrGrande(personas, modo, primero.tuya === false && primero.nombre ? `Entrada de ${primero.nombre}` : pieNormal)} nombreDelPrimero={nombreDe(primero)} otros={otros} rotulo={rotulo} quienId={primero.clave === 'comun' ? null : primero.clave} paraIds={modo === 'comun' ? paraIds : undefined} onClose={onClose} />
}

/** (E) El título pequeño sobre la tarjeta de quien va a otra hora: «ENTRADA DE MARTA» (como «VUELO DE ANA»). Nada si la reserva es mía. */
export function RotuloDeBloqueDeOtro({ tipo, gente }: { tipo: TipoDeReservaEnGrupo; gente: Persona[] }) {
  const hayGrupo = useViajeCompartido((s) => s.gente.length >= 2)
  const texto = rotuloDelBloqueDeOtro(tipo, hayGrupo, gente.map((p) => ({ nombre: nombreDe(p) || '', esYo: p.esYo, esAdmin: p.esAdmin })))
  if (!texto) return null
  return (
    <span data-rotulo-bloque-de-otro style={{ font: "700 10px 'Geist Mono',monospace", letterSpacing: '.18em', color: '#8E6820' }}>
      {texto}
    </span>
  )
}
