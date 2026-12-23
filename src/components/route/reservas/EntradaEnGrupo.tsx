import { isValidElement, useState, type ReactNode } from 'react'
import { resumenDeFilas } from './FilasDeDatos'
import { datosDeLaEntradaEnFilas } from './DatosDeLaEntrada'
import type { Persona } from '../../../store/useViajeCompartido'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import type { UsoDeDocumentos } from '../../../hooks/useDocumentosDeLaEntrada'
import { conCodigo as docConCodigo } from '../../../lib/entradasPorPersona'
import { pieDelQrGrande, rotuloDelBloqueDeOtro, textosDeLaEntradaEnGrupo, tituloDelQrGrande, type TextosDeLaEntradaEnGrupo, type TipoDeReservaEnGrupo } from '../../../lib/entradaEnGrupo'
import { nombreDe } from '../../../store/useViajeCompartido'
import { CodigoPantallaCompleta } from './TarjetaBillete'
import { HojaCambiarMiBillete, MasDatosPlegable } from './BilletesEnGrupo'
import { CarasDeLaReserva, LosDeCadaUnoDeLaEntrada } from './ReservaEnGrupo'
import type { DocumentoDelBloque } from './DatosDeLaEntrada'

/**
 * (V113x; Design «Reservas en grupo · entradas y excursiones») LO COMÚN de la entrada, la excursión y el Free Tour en grupo: los textos (`useTextosEnGrupo`), lo que va por dentro (`CuerpoEnGrupo`)
 * y el QR en grande con varias personas (`CodigoGrande`). Las tarjetas (`TarjetaEntradaDesign`, `TarjetaExcursionDesign`) solo la montan; no hay otra forma de pintarlo.
 * Sin consultas a Supabase (los documentos ya los trae `useDocumentosDeLaEntrada`).
 */

/** Los textos de la tarjeta según el grupo y el documento. `gente` = quienes van en ESTA reserva (ya sin quien no va). */
export function useTextosEnGrupo(tipo: TipoDeReservaEnGrupo, uso: UsoDeDocumentos, gente: Persona[], hayDocumento: boolean): TextosDeLaEntradaEnGrupo {
  const hayGrupo = useViajeCompartido((s) => s.gente.length >= 2)
  return textosDeLaEntradaEnGrupo({
    tipo,
    modo: uso.modo,
    hayGrupo,
    quienes: gente.map((p) => ({ nombre: nombreDe(p) || '', esYo: p.esYo, esAdmin: p.esAdmin })),
    conCodigo: uso.lista.filter((x) => docConCodigo(x.doc)).length,
    hayDocumento,
  })
}

/**
 * Lo que va dentro de la tarjeta abierta. Viajando solo: la lista de siempre. En grupo: «Más datos» plegado y, debajo, «Los de cada uno» (un QR por persona; los demás con ✓ o «+ Añadir la de Leo»;
 * «Cambiar mi entrada») o las caras («EN ESTA EXCURSIÓN») si es un solo QR para todos o aún no hay documento.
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
  onSubirOtra,
  onEscribir,
}: {
  textos: TextosDeLaEntradaEnGrupo
  uso: UsoDeDocumentos
  gente: Persona[]
  /** La lista fina de datos (`DatosDeLaEntrada`); puede ser null si no hay ningún dato. */
  lista: ReactNode
  datos: string
  palabra: 'entrada' | 'reserva'
  onAbrirQr: (personaId: string) => void
  onSubirVarias?: () => void
  onSubirOtra: () => void
  onEscribir?: () => void
}) {
  const [cambiando, setCambiando] = useState(false)
  if (!textos.enGrupo) return <>{lista}</>
  const mia = uso.lista.find((x) => x.esMio) ?? null
  const filas = uso.lista
    .filter((x) => !x.esMio)
    .map((x) => ({ persona: gente.find((p) => p.id === x.personaId) ?? ({ id: x.personaId, nombre: x.nombre, foto: null, esAdmin: false } as Persona), tiene: docConCodigo(x.doc), puedo: uso.puedeSubir(x.personaId) }))
  return (
    <>
      {lista && (
        <div data-mas-datos-entrada={datos}>
          <MasDatosPlegable resumen={isValidElement<Parameters<typeof datosDeLaEntradaEnFilas>[0]>(lista) ? resumenDeFilas(datosDeLaEntradaEnFilas(lista.props).filas) : 'Nº de reserva, precio…'}>{lista}</MasDatosPlegable>
        </div>
      )}
      {textos.porPersona ? (
        <LosDeCadaUnoDeLaEntrada filas={filas} palabra={palabra} datos={datos} onAbrir={onAbrirQr} onAnadir={() => onSubirVarias?.()} onCambiarMia={mia && docConCodigo(mia.doc) ? () => setCambiando(true) : undefined} />
      ) : (
        gente.length > 0 && <CarasDeLaReserva gente={gente} titulo={textos.tituloDeCaras} datos="entrada" />
      )}
      {cambiando && (
        <HojaCambiarMiBillete
          palabra="billete"
          subtitulo={palabra === 'entrada' ? 'Tu entrada' : 'Tu reserva'}
          titulo={`Cambiar mi ${palabra}`}
          textoSubir={`Subir otra ${palabra}`}
          textoQuitar={`Quitar mi ${palabra}`}
          onSubir={onSubirOtra}
          onCorregir={() => onEscribir?.()}
          onQuitar={() => uso.yoId && uso.quitar(uso.yoId)}
          onClose={() => setCambiando(false)}
        />
      )}
    </>
  )
}

/** El QR en grande: empieza en el tuyo (o en el que se toca) y se desliza (Tú · Alicia · Luis · Leo); si es un solo QR, «Un solo QR para los 4». */
export function CodigoGrande({ docs, inicio, titulo, cuando, pieNormal, personas, modo, onClose, rotulo = 'Tu entrada', paraIds }: { docs: DocumentoDelBloque[]; inicio: string | null; titulo: string; cuando: string; pieNormal: string; personas: number; modo: UsoDeDocumentos['modo']; onClose: () => void; /** (V113z) «TU ENTRADA» / «EXCURSIÓN». */ rotulo?: string; /** (V113z) Con un solo QR para todos: quiénes van (sus caras arriba, «Para 4 personas»). */ paraIds?: string[] }) {
  const primero = docs.find((d) => d.clave === inicio) ?? docs[0]
  if (!primero) return null
  const nombreDe = (d: DocumentoDelBloque) => (d.tuya ? 'Tú' : d.nombre || 'Alguien')
  const otros = docs.filter((d) => d !== primero).map((d) => ({ nombre: nombreDe(d), codigo: d.codigo, pie: `Entrada de ${d.nombre || 'otra persona'}`, personaId: d.clave === 'comun' ? null : d.clave }))
  return <CodigoPantallaCompleta codigo={primero.codigo} titulo={tituloDelQrGrande(titulo, personas)} cuando={cuando} pie={pieDelQrGrande(personas, modo, primero.tuya === false && primero.nombre ? `Entrada de ${primero.nombre}` : pieNormal)} nombreDelPrimero={nombreDe(primero)} otros={otros} rotulo={rotulo} quienId={primero.clave === 'comun' ? null : primero.clave} paraIds={modo === 'comun' ? paraIds : undefined} onClose={onClose} />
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
