import { useRef, useState, type ReactNode } from 'react'
import type { Reservation } from '../../../lib/bookings'
import type { Route } from '../../../lib/types'
import { leerEntrada, type DatosEntradaLeida } from '../../../lib/billeteLeer'
import { entradaConCodigo } from '../../../store/useBilleteStore'
import { useBilletesDeEntradas } from '../../../hooks/useBilleteEntrada'
import { useDocumentosDeLaEntrada } from '../../../hooks/useDocumentosDeLaEntrada'
import { useEntradasDelGrupo } from '../../../hooks/useEntradasDelGrupo'
import { conCodigo as docConCodigo, esParaVarios } from '../../../lib/entradasPorPersona'
import { AddReservationSheet, type ReservationTarget } from './AddReservationSheet'
import { CodigoPantallaCompleta } from './TarjetaBillete'
import { CodigoGrande, CuerpoEnGrupo, useTextosEnGrupo } from './EntradaEnGrupo'
import { CarasPequenas } from './ReservaEnGrupo'
import { TextoDeFilaConDocumento } from './FilasDeDatos'
import { yaNoEstan, type EntradaDeAlguien } from '../../../lib/entradasDelGrupo'
import { BloqueDelCodigo, DatosDeLaEntrada, accesoDeLaEntrada, type DocumentoDelBloque } from './DatosDeLaEntrada'
import { leerImporte } from '../../../lib/dinero'
import { precioEnVista } from '../../../lib/moneda'
import { idsIncluidos } from '../../../lib/reservasGrupo'
import { nombreDe } from '../../../store/useViajeCompartido'
import { cuandoDeLaReserva } from './EntradasYFreeTour'
import { HojaAnadirDocumento } from './HojaAnadirDocumento'
import { HojaEntradasDeCadaUno, useSubirEntradasDirecto } from './HojaEntradasDeCadaUno'
import { usePreguntaDeDia } from './PreguntaDeDiaDelDocumento'

/**
 * (V69, apartado 6; Eric, 26-nov: «nunca un botón que no hace nada») EL BOTÓN [Ver entrada] DE LA FICHA DE LA PARADA (pestaña «Entradas», recuadro verde «TU ENTRADA»). Antes no hacía nada (`onVerEntrada={() => undefined}`).
 *   · CON documento (el QR guardado de esta entrada): lo abre. Un solo código, a pantalla completa (`CodigoPantallaCompleta`); varias personas, el bloque oscuro que se desliza de la V65 (`BloqueDelCodigo`, un código por persona, el tuyo primero), y de ahí cada uno a pantalla completa.
 *   · SIN documento: el botón dice «Subir tu entrada» y hace lo mismo que el botón de la tarjeta de RESERVAS: la hoja pequeña de la V64 («Subir foto o archivo» / «Escribir los datos»; sin pase, el aviso del pase) y, tras subir, «Revisa los datos».
 *     Una entrada de varias personas abre «Las entradas de cada uno».
 *   · Si la entrada es de otra persona y no hay documento para ti (te cubre la del dueño): no hay nada que ver ni que subir, así que el botón NO sale (`texto: null`).
 * Es la MISMA lectura de documentos que la tarjeta de RESERVAS (el hook de la V65 y el billete guardado en el móvil): 0 KB de red nuevos; solo al subir un archivo se pide la lectura de siempre.
 */
export function useVerEntrada({ route, reservation, target, cubiertaPorElDueno, esFreeTour = false, puntoDeEncuentro = null }: { /** (V114b, punto 9) Dónde es el punto de encuentro (Free Tour): una fila más de la lista, solo si el dato existe. */ puntoDeEncuentro?: string | null; /** (V108d) El Free Tour no lleva precio en «DATOS DE LA ENTRADA». */ esFreeTour?: boolean; route: Route | null; reservation: Reservation | null; target: ReservationTarget | null; cubiertaPorElDueno: boolean }): { texto: string | null; alPulsar: () => void; nodos: ReactNode; /** (V108d) «DATOS DE LA ENTRADA» (las cajitas y su lápiz), las mismas piezas que la tarjeta abierta de RESERVAS (null sin ningún dato). */ datos: ReactNode; /** (V108d) El bloque azul noche del código de RESERVAS para la tarjeta verde (null sin código). */ bloque: ReactNode; /** El primer código, para el icono blanco de arriba. */ abrirCodigo: (() => void) | null; /** En grupo, la fila cerrada del billete como en RESERVAS («✓ Tu entrada · 3 de 4»); null viajando solo. */ fila: ReactNode } {
  const billetes = useBilletesDeEntradas()
  const grupo = useEntradasDelGrupo()
  const mia = reservation ? (grupo.esInvitado ? grupo.mias.some((m) => m.id === reservation.id) : grupo.reservasDelDueno.some((m) => m.id === reservation.id)) : true
  const compradorId = reservation && !mia ? (grupo.deOtros.find((x) => x.reserva.id === reservation.id)?.compradorId ?? null) : null
  const uso = useDocumentosDeLaEntrada(reservation, 'entrada', compradorId)
  const { preguntar: preguntarDia, hoja: hojaDeDia } = usePreguntaDeDia()
  const [ampliado, setAmpliado] = useState<DocumentoDelBloque | null>(null)
  const [subir, setSubir] = useState(false)
  const [cadaUno, setCadaUno] = useState(false)
  const directo = useSubirEntradasDirecto('entrada')
  const [sheet, setSheet] = useState<ReservationTarget | null>(null)
  const [error, setError] = useState<string | null>(null)
  const archivo = useRef<HTMLInputElement>(null)

  const billete = reservation ? billetes.de(reservation.refId) : null
  const conDoc = uso.lista.filter((x) => docConCodigo(x.doc))
  const deLaLista: DocumentoDelBloque[] | undefined = uso.modo === 'unico' || conDoc.length === 0 ? undefined : uso.modo === 'comun' ? [{ clave: 'comun', codigo: conDoc[0].doc!.codigo!, tuya: true }] : conDoc.map((x) => ({ clave: x.personaId, codigo: x.doc!.codigo!, nombre: x.nombre, tuya: x.esMio }))
  const docs: DocumentoDelBloque[] = deLaLista ?? (entradaConCodigo(billete) ? [{ clave: 'mio', codigo: billete.codigo, tuya: true }] : [])
  const paraTodos = uso.modo === 'comun' ? uso.lista.length : null

  // (V113x, V113d) En grupo, la ficha se ve como la tarjeta de RESERVAS: quién va (sin quien tiene la suya a otra hora), «Los de cada uno» y «Más datos» plegado.
  const enGrupo = grupo.gente.length >= 2
  const todas: EntradaDeAlguien[] = [...grupo.deOtros, ...(grupo.esInvitado ? grupo.mias.map((r) => ({ reserva: r, compradorId: grupo.yoId ?? '' })) : grupo.reservasDelDueno.map((r) => ({ reserva: r, compradorId: grupo.gente.find((p) => p.esAdmin)?.id ?? '' })))]
  const salieron = enGrupo && reservation ? yaNoEstan({ reserva: reservation, compradorId: todas.find((x) => x.reserva.id === reservation.id)?.compradorId ?? '' }, todas) : []
  const gente = reservation && route && enGrupo ? idsIncluidos(reservation, grupo.gente).filter((id) => !salieron.includes(id)).map((id) => grupo.gente.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => Boolean(p)) : []
  const textos = useTextosEnGrupo(esFreeTour ? 'free' : 'entrada', uso, gente, docs.length > 0)

  const alPulsar = () => {
    if (!reservation || !route) return
    if (docs.length > 0) setAmpliado(docs[0])
    else if (esParaVarios(reservation)) setCadaUno(true)
    else setSubir(true)
  }

  const anio = route?.answers.dateRange ? Number(route.answers.dateRange.start.slice(0, 4)) : undefined
  const alElegir = async (f: File | undefined) => {
    if (!f || !reservation || !target) return
    setError(null)
    try {
      const leida: DatosEntradaLeida = await leerEntrada(f, { anioPorDefecto: anio })
      if (leida.aviso) setError(leida.aviso)
      else if (leida.fuentes.length === 0 && !leida.codigo) setError('No hemos podido leer la entrada. Puedes añadir los datos a mano.')
      else preguntarDia(reservation, { fecha: leida.fecha, hora: leida.hora }, 'entrada', null, (existing, usar) => setSheet({ ...target, existing, lectura: usar ? leida : { ...leida, fecha: null, hora: null } }))
    } catch {
      setError('No hemos podido leer la entrada. Puedes añadir los datos a mano.')
    } finally {
      if (archivo.current) archivo.current.value = ''
    }
  }

  const nodos = (
    <>
      <input ref={archivo} type="file" accept="application/pdf,image/*" className="hidden" data-entrada-archivo="ficha" onChange={(e) => void alElegir(e.target.files?.[0])} />
      {error && (
        <span role="status" data-entrada-error className="text-center text-[12.5px] leading-snug text-accent-red">
          {error}
        </span>
      )}
      {ampliado && reservation && textos.enGrupo && <CodigoGrande faltan={uso.modo === 'porPersona' ? uso.lista.filter((x) => !docConCodigo(x.doc)).map((x) => ({ clave: x.personaId, nombre: x.nombre })) : []} onSubir={reservation && esParaVarios ? () => setSubir(true) : undefined} puedeSubir={uso.puedeSubir} docs={docs} inicio={ampliado.clave} titulo={reservation.name} cuando={route ? cuandoDeLaReserva(route, reservation) : ''} pieNormal={billete?.localizador ? `Nº de reserva ${billete.localizador.toUpperCase()}` : ''} personas={gente.length} modo={uso.modo} rotulo="Tu entrada" paraIds={gente.map((p) => p.id)} onClose={() => setAmpliado(null)} />}
      {ampliado && reservation && !textos.enGrupo && <CodigoPantallaCompleta rotulo="Tu entrada" codigo={ampliado.codigo} titulo={reservation.name} cuando={route ? cuandoDeLaReserva(route, reservation) : ''} pie={ampliado.tuya === false && ampliado.nombre ? `Entrada de ${ampliado.nombre}` : billete?.localizador ? `Nº de reserva ${billete.localizador.toUpperCase()}` : ''} onClose={() => setAmpliado(null)} />}
      {subir && <HojaAnadirDocumento clave="documento_entrada" onSubir={() => archivo.current?.click()} onEscribir={() => reservation && target && setSheet({ ...target, existing: reservation, masDatos: true })} onClose={() => setSubir(false)} />}
      {directo.nodos}
      {cadaUno && reservation && <HojaEntradasDeCadaUno reserva={reservation} tipo="entrada" año={anio} onClose={() => setCadaUno(false)} />}
      {hojaDeDia}
      {sheet && route && <AddReservationSheet route={route} target={sheet} onClose={() => setSheet(null)} />}
    </>
  )
  // (V113p) Como RESERVAS: un solo documento lo abre el QR de arriba (nada de bloque ni [Ampliar]); con varios o faltando alguno, el bloque que se desliza.
  const faltan = uso.modo === 'porPersona' ? uso.lista.filter((x) => !docConCodigo(x.doc)).map((x) => ({ clave: x.personaId, nombre: x.nombre })) : []
  const bloque = docs.length > 0 && (docs.length > 1 || faltan.length > 0) && reservation && !textos.enGrupo ? (
    <BloqueDelCodigo
      datos="ficha"
      documentos={docs}
      paraTodos={paraTodos}
      onAmpliar={(d) => setAmpliado(d)}
      faltan={faltan}
      onSubir={esParaVarios(reservation) ? () => setCadaUno(true) : undefined}
    />
  ) : null
  // (V108d) «DATOS DE LA ENTRADA»: las mismas cajitas y el mismo lápiz que la tarjeta abierta de RESERVAS, del mismo documento y la misma reserva.
  const precioLeido = reservation && !esFreeTour ? leerImporte(reservation.precio) : null
  const localizador = billete?.localizador ? billete.localizador.toUpperCase() : null
  const personas = textos.enGrupo ? null : (billete?.personas ?? null)
  const compro = reservation && !mia && !textos.enGrupo ? (nombreDe(grupo.gente.find((p) => p.id === compradorId)) || grupo.nombreAdmin || 'El dueño') : null
  const acceso = reservation ? accesoDeLaEntrada(reservation.name, reservation.time) : null
  // (V115a) Lo que escribió el viajero manda; si no, el nuestro (Free Tour).
  const punto = reservation?.meetingPoint || (esFreeTour ? puntoDeEncuentro : null)
  const hayDatos = Boolean(precioLeido || localizador || personas || acceso || punto)
  const lista = hayDatos ? <DatosDeLaEntrada sinRotulo={textos.enGrupo} conDocumento={docs.length > 0} hora={reservation?.time ?? null} datos="entrada" precio={precioLeido ? precioEnVista(precioLeido) : null} localizador={localizador} personas={personas} quienes={null} compro={compro} acceso={acceso} puntoEncuentro={punto} /> : null
  const datos = reservation && (hayDatos || textos.enGrupo) ? (
    <div className="bloques-del-billete relative" data-seccion-datos="entrada" data-datos-ficha>
      <CuerpoEnGrupo textos={textos} uso={uso} gente={gente} datos="entrada" palabra="entrada" onAbrirQr={(id) => setAmpliado(docs.find((d) => d.clave === id) ?? docs[0] ?? null)} onSubirVarias={reservation && esParaVarios(reservation) ? (fila) => directo.pedir(reservation, fila ?? null) : undefined} lista={lista} />
    </div>
  ) : null
  const fila = textos.filaConCheck ? <TextoDeFilaConDocumento tipo="entrada" rotulo={textos.rotuloDeFila} sinCheck={textos.enGrupo && !textos.check} caras={textos.conCaras ? <CarasPequenas gente={gente} tam={24} /> : null} detalle={textos.detalle} /> : null
  // Sin documento y la entrada no es mía (me cubre la del dueño): nada que ver ni que subir: el botón no sale.
  const sinNadaQueHacer = docs.length === 0 && (cubiertaPorElDueno || !mia)
  // (V108c, Eric) El botón dice solo «Subir tu entrada»; sin pase lleva el candado pequeño (lo pone la tarjeta) y al tocarlo sale el aviso del pase.
  return { texto: sinNadaQueHacer || docs.length > 0 ? null : 'Sube tus entradas', alPulsar, nodos, datos, bloque, abrirCodigo: docs.length > 0 ? () => setAmpliado(docs[0]) : null, fila: textos.enGrupo ? fila : null }
}
