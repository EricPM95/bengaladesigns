import { guardarSinLeer } from './ReservasSubidas'
import { desviarSiNoEsDeAqui } from '../../../lib/queEsElPapel'
import { conCapturas } from '../../../lib/billeteLeer'
import { esNino } from '../../../lib/quienVa'
import { LeyendoConQr } from './LeyendoConQr'
import { nombreVisible } from '../../../lib/nombrePersona'
import { textoBotonTarjetas } from '../../../lib/asignarTarjetas'
import { BotonTarjetas } from './BotonTarjetas'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { preguntaQuitarMiEntrada } from '../../../lib/queEliminar'
import { D_QR } from './BotonesDeReserva'
import { useRef, useState, type ReactNode } from 'react'
import { leerEntrada, type DatosEntradaLeida } from '../../../lib/billeteLeer'
import type { BilleteDeEntrada } from '../../../store/useBilleteStore'
import { entradaConCodigo } from '../../../store/useBilleteStore'
import { CodigoPantallaCompleta } from './TarjetaBillete'
import { preguntaQuitarEntrada, queEliminarEntrada } from '../../../lib/queEliminar'
import type { Persona } from '../../../store/useViajeCompartido'
import { BotonAnadirDocumento, IconoDeDocumento, LapizDeReserva, PapeleraRoja } from './BotonesDeReserva'
import { Trazo } from './PiezasDesignReservas'
import { ReservaPlegable, useFotoDeLaEntrada } from './ReservaPlegable'
import { CoincideDeReserva } from './CoincideConTuVisita'
import type { Stop } from '../../../lib/types'
import { chapitaDeEntradas } from '../../../lib/billetesDelGrupo'
import { useDocumentosDeLaEntrada } from '../../../hooks/useDocumentosDeLaEntrada'
import { conCodigo as docConCodigo } from '../../../lib/entradasPorPersona'
import type { Reservation } from '../../../lib/bookings'
import { BloqueDelCodigo, DatosDeLaEntrada, accesoDeLaEntrada, type DocumentoDelBloque } from './DatosDeLaEntrada'
import { Etiqueta } from '../../ui/Etiqueta'
import { TextoDeFilaConDocumento } from './FilasDeDatos'
import { CarasPequenas } from './ReservaEnGrupo'
import { CodigoGrande, CuerpoEnGrupo, useExentos, useTextosEnGrupo } from './EntradaEnGrupo'
import { rotuloDeTalon } from '../../../lib/entradaEnGrupo'
import { useDestinationExcursions } from '../../../lib/destinationExcursions'

/**
 * (10S7 §3 y §4) LA ENTRADA CON SU BILLETE (`Piezas/Entradas Billete` E1 a E3 y el botón del código de `Entradas Lista` L2). Lo mismo que el billete del vuelo (10S5), para las entradas y el Free Tour:
 *   · E1 [Añadir tu entrada] «Desde el PDF, una foto o una captura.» → la app lee el día, la hora, cuántas personas y el localizador y guarda el código.
 *   · E2 con su billete: «2 personas», «Localizador ABC123» y el código en pequeño con «Toca para ampliar».
 *   · E3 el código a pantalla completa (el mismo de la tarjeta de embarque).
 * Todo lo del billete es de esta persona: se guarda en su móvil (y en su fila privada, 0070) y se ve sin internet.
 */

const QR = D_QR

/** El botón del código de L2: el cuadradito (redondo, dorado claro) de la derecha de una entrada reservada que tiene su billete. */
export function BotonCodigoDeEntrada({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Ver el código de tu entrada" data-entrada-codigo-boton className="zona-toque flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full" style={{ background: '#F3E3B2' }}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={QR} />
      </svg>
    </button>
  )
}

/**
 * E1: [Añadir tu entrada]. Abre el selector de archivos, lee la entrada y devuelve los datos (`onLeida`). Si no se puede leer nada, lo dice y deja añadirla a mano.
 * (10S8 §2) SIN pase lleva el candado dorado y, al tocarlo, abre el aviso pequeño del pase en vez del selector; con pase, nunca candado. Sin la línea «Desde el PDF, una foto o una captura.» (Design no la lleva).
 */
export function BotonAnadirEntrada({ onSinLeer, onLeida, año, datos = 'entrada-anadir', onAMano, borde = false, alPulsar }: { /** (V136b §2) Sin lectura: guarda el archivo. true = guardado (no hace falta el error). */ onSinLeer?: (archivo: File) => Promise<boolean>; onLeida: (datos: DatosEntradaLeida) => void; /** (V65) Una entrada de más de una persona: en vez de la hoja pequeña y el selector, abre «Las entradas de cada uno». */ alPulsar?: () => void; año?: number; datos?: string; /** (V45 §1) El botón de borde «+ Sube tu entrada» de la tarjeta guardada. */ borde?: boolean; /** (10S9b §1) «o escribe los datos a mano» (solo con pase): abre «Datos de la entrada» vacía. */ onAMano?: () => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const alElegir = async (archivo: File | undefined) => {
    if (!archivo) return
    // (V133d §2) Si el papel es claramente de otra cosa, va a su sitio y aquí no se guarda.
    if (await desviarSiNoEsDeAqui(archivo, 'entrada')) return
    setLeyendo(true)
    setError(null)
    // (V136b §2) Sin lectura, el archivo se guarda igual.
    const sinLeer = async (aviso: string) => {
      if (!(await onSinLeer?.(archivo))) setError(aviso)
    }
    try {
      const leida = await leerEntrada(archivo, { anioPorDefecto: año })
      // (10S8 §1) Si el servidor no pudo leer (límite del día, archivo grande, sin sesión), se enseña su texto exacto.
      if (leida.aviso) await sinLeer(leida.aviso)
      else if (leida.fuentes.length === 0 && !leida.codigo) await sinLeer('No hemos podido leer la entrada. Puedes añadir los datos a mano.')
      else onLeida(leida)
    } catch {
      await sinLeer('No hemos podido leer la entrada. Puedes añadir los datos a mano.')
    } finally {
      setLeyendo(false)
      if (ref.current) ref.current.value = ''
    }
  }
  return (
    <div className="flex flex-col gap-2.5">
      {leyendo && <LeyendoConQr que="entrada" />}
      <input ref={ref} type="file" multiple accept="application/pdf,image/*" className="hidden" data-entrada-archivo={datos} onChange={(e) => void alElegir(conCapturas(e.target.files))} />
      <BotonAnadirDocumento estilo={borde ? 'fila' : 'dorado'} texto={leyendo ? 'Leyendo tu entrada…' : 'Sube tus entradas'} clave="documento_entrada" datos={datos} icono={<Trazo d="entrada" size={18} color="#4A3510" grosor={1.9} />} onAnadir={() => !leyendo && (alPulsar ? alPulsar() : ref.current?.click())} aMano={alPulsar ? undefined : onAMano} />
      {error && (
        <span role="status" data-entrada-error className="text-center text-[12.5px] leading-snug text-accent-red">
          {error}
        </span>
      )}
    </div>
  )
}

/** Cuántas personas, en palabras: «1 persona», «2 personas». */
export const textoPersonas = (n: number) => `${n} ${n === 1 ? 'persona' : 'personas'}`

/**
 * (10S8 §4) LA ENTRADA COMO DESIGN (`Piezas/Entradas Billete` E1 y E2; también el Free Tour): la tarjeta crema con «En tu ruta» pequeño, el sitio grande y su lápiz (sitio, día y hora), el día y la hora en sus cajas,
 * la sección de los datos con su lápiz (para quién, precio, localizador), el código con «Toca para ampliar», [Añadir tu entrada] (candado sin pase) y la papelera.
 * Todo lo del billete es de esta persona: se guarda en su móvil y se ve sin internet, con o sin pase. Sin lápices, papelera ni botón (`soloVer`): la entrada que el dueño reservó para ti.
 */
export function TarjetaEntradaDesign({
  chip,
  nombre,
  hora,
  gente,
  precio,
  billete,
  cuando,
  nota,
  soloVer = false,
  onLapizArriba,
  onLapizDatos,
  puedeTodos,
  onSalir,
  onQuitar,
  onLeida,
  año,
  extra,
  reservaId,
  datos,
  onSubirVarias,
  compro,
  documentos,
  paraTodos,
  reserva,
  compradorId,
  parada,
  ciudad = '',
  freeTour = false,
  avisoFuera,
}: {
  /** (V106a §2) La parada de ese sitio (de ella sale la foto pequeña de la tarjeta cerrada), la ciudad y si es el Free Tour. */
  parada?: Stop | null
  ciudad?: string
  freeTour?: boolean
  /** (V111b §6) «Ya no está en tu ruta» + [Ponerla otra vez]: va DENTRO de la tarjeta. */
  avisoFuera?: ReactNode
  /** (V108d) Solo sale cuando avisa de algo («Ya no está en tu ruta»); ya no hay «En tu ruta». */
  chip?: string
  nombre: string
  diaRotulo: string
  diaGrande: string
  hora: string
  gente: Persona[]
  precio: string | null
  billete: BilleteDeEntrada | null
  cuando: string
  nota?: string
  soloVer?: boolean
  onLapizArriba?: () => void
  onLapizDatos?: () => void
  /** (V129b §1) ¿Puede quitarla para todos? (administrador o «Puede editar», o es suya). */
  puedeTodos?: boolean
  /** (V127c §4) «Solo la mía»: salgo de la visita. */
  onSalir?: () => void
  onQuitar?: () => void
  onLeida: (datos: DatosEntradaLeida) => void
  año?: number
  extra?: ReactNode
  /** (V108e) El id de la reserva guardada: para la línea «Coincide con tu visita a…» del final de la tarjeta. */
  reservaId?: string
  datos?: string
  /** (V52 §5b) El id de la reserva: la línea naranja «Esta entrada es del… Revisa que sea la buena» + [Es correcta] sale dentro de la tarjeta. */
  claveDeAviso?: string
  /** (V65) Entrada de más de una persona: [+ Sube tu entrada] va directo a elegir los archivos (`useSubirEntradasDirecto`). */
  onSubirVarias?: (personaId?: string) => void
  /** (V65 §1) En el móvil de quien NO la compró: el nombre de quien la compró («Tú y Eric · La compró Eric»). */
  compro?: string | null
  /** (V65 §2) Los códigos del bloque oscuro (uno por persona, el tuyo primero). Sin esto, el del billete guardado. */
  documentos?: DocumentoDelBloque[]
  /** (V65 §2) Un solo código para todos: «ENTRADA PARA 4». */
  paraTodos?: number | null
  /** (V65 §2) La reserva: de ella salen los documentos de cada persona (el hook de la V65). Sin ella, solo el billete guardado. */
  reserva?: Pick<Reservation, 'refId' | 'paraQuien'> & Partial<Pick<Reservation, 'dateIso' | 'dayNumber' | 'meetingPoint'>>
  compradorId?: string | null
}) {
  const foto = useFotoDeLaEntrada(parada, nombre, ciudad, freeTour)
  const uso = useDocumentosDeLaEntrada(reserva ?? null, 'entrada', compradorId)
  const conDoc = uso.lista.filter((x) => docConCodigo(x.doc))
  // «Un QR por persona»: el mío primero y los demás deslizando; «un solo QR para todos»: uno, «ENTRADA PARA N».
  const deLaLista: DocumentoDelBloque[] | undefined = uso.modo === 'unico' || conDoc.length === 0 ? undefined : uso.modo === 'comun' ? [{ clave: 'comun', codigo: conDoc[0].doc!.codigo!, tuya: true }] : conDoc.map((x) => ({ clave: x.personaId, codigo: x.doc!.codigo!, nombre: x.nombre, tuya: x.esMio }))
  const paraTodosEf = paraTodos ?? (uso.modo === 'comun' ? uso.lista.length : null)
  const [ampliado, setAmpliado] = useState<DocumentoDelBloque | null>(null)
  // (V64 §2) [Cambiar] de la línea naranja: subir otra vez (el mismo selector de archivos de siempre) o escribir los datos.
  const otroArchivo = useRef<HTMLInputElement>(null)
  const subirOtra = async (archivo: File | undefined) => {
    if (!archivo) return
    // (V133d §2) Si el papel es claramente de otra cosa, va a su sitio y aquí no se guarda.
    if (await desviarSiNoEsDeAqui(archivo, 'entrada')) return
    try {
      const leida = await leerEntrada(archivo, { anioPorDefecto: año })
      if (!leida.aviso && (leida.fuentes.length > 0 || leida.codigo)) onLeida(leida)
      else if (reserva) await guardarSinLeer('entrada', reserva.refId, [archivo], reserva.paraQuien)
    } catch {
      if (reserva) await guardarSinLeer('entrada', reserva.refId, [archivo], reserva.paraQuien)
      // Sin lectura no cambia nada: la entrada se queda como estaba.
    } finally {
      if (otroArchivo.current) otroArchivo.current.value = ''
    }
  }
  const docs: DocumentoDelBloque[] = documentos ?? deLaLista ?? (entradaConCodigo(billete) ? [{ clave: 'mio', codigo: billete.codigo, tuya: true }] : [])
  const conCodigo = docs.length > 0
  // (V129s §5) El icono de arriba es de QUIEN MIRA: mi código (o el único para todos); el de otra persona no lo pone en blanco.
  const miDoc = docs.find((x) => x.tuya) ?? null
  const subirLaMia = Boolean(onSubirVarias && uso.modo === 'porPersona' && uso.yoId)
  const exentos = useExentos(uso)
  const faltanLista = uso.modo === 'porPersona' ? uso.lista.filter((x) => !docConCodigo(x.doc) && !exentos.includes(x.personaId)).map((x) => ({ clave: x.personaId, nombre: x.nombre })) : []
  const localizador = billete?.localizador ? billete.localizador.toUpperCase() : null
  // (V113x) En grupo: «Tu entrada · 3 de 4», «Los de cada uno» o las caras, «Más datos» plegado; quien va a otra hora, su propio bloque. Quien no va no sale (no está en `gente`).
  const textos = useTextosEnGrupo(freeTour ? 'free' : 'entrada', uso, gente, conCodigo)
  // (V129a §1) En grupo y con un QR por persona, el botón de abajo dice lo que falta.
  // (V132c §1) A un niño o un bebé nunca se le reclama la entrada.
  const losNinos = new Set(gente.filter(esNino).map((p) => p.id))
  const sinSubir = uso.lista.filter((x) => !docConCodigo(x.doc) && !losNinos.has(x.personaId))
  const botonDeGrupo = !soloVer && textos.enGrupo && uso.modo === 'porPersona' && onSubirVarias && sinSubir.some((x) => uso.puedeSubir(x.personaId)) ? textoBotonTarjetas(uso.lista.filter((x) => !losNinos.has(x.personaId) || docConCodigo(x.doc)).length, sinSubir.map((x) => ({ nombre: nombreVisible(x.nombre) || 'alguien', yo: x.esMio })), 'entrada') : null
  const { soloRecomienda } = usePermisosDelViaje()
  // (V129b §1) QUITARSE = quitarse todo lo suyo. `onSalir` llega si voy. Quien puede con todo: «Solo la mía / Para todos»; quien solo recomienda (o no puede), solo la pregunta de lo suyo.
  const todos = puedeTodos ?? (!soloVer && !soloRecomienda)
  const enGrupo = Boolean(onSalir) && gente.length >= 2
  const papelera =
    onQuitar && todos ? (
      <PapeleraRoja onClick={onQuitar} etiqueta="Quitar la entrada" que={queEliminarEntrada(nombre)} datos="entrada" soloLoMio={enGrupo && onSalir ? { pregunta: preguntaQuitarEntrada(freeTour), boton: 'Solo la mía', onSolo: onSalir } : undefined} />
    ) : onSalir ? (
      <PapeleraRoja onClick={onSalir} etiqueta="Quitar mi entrada" pregunta={preguntaQuitarMiEntrada(nombre, freeTour)} que="tu entrada" datos="entrada" />
    ) : null
  // (V65 §1) «PERSONAS»: cuántas y quiénes (solo en un viaje en grupo); sin grupo, las que dice el documento.
  const personas = textos.enGrupo ? null : (billete?.personas ?? null)
  // (V115a) El punto de encuentro: lo que escribió el viajero manda; si no, el nuestro del destino (Free Tour). Dato ya cargado: sin consultas nuevas.
  const nuestroFreeTour = useDestinationExcursions(ciudad).freeTourEnFicha?.punto_de_encuentro ?? null
  const puntoEncuentro = reserva?.meetingPoint || (freeTour ? (parada?.freeTourMeetingPoint ?? nuestroFreeTour) : null)
    return (
    <ReservaPlegable
      pie={reservaId ? <CoincideDeReserva id={reservaId} /> : undefined}
      datos={datos ?? 'entrada'}
      nombreDatos={{ 'data-entrada-nombre': '' }}
      foto={foto || null}
      icono={freeTour ? 'free' : 'reservas'}
      nombre={nombre}
      linea={cuando}
      billete={{ iso: reserva?.dateIso ?? null, dayNumber: reserva?.dayNumber ?? null, rotulo: rotuloDeTalon(freeTour ? 'free' : 'entrada'), hora, textoAbajo: textos.filaConCheck ? <TextoDeFilaConDocumento tipo="entrada" rotulo={textos.rotuloDeFila} chapita={textos.enGrupo ? null : chapitaDeEntradas(uso.lista, uso.esParaVarios)} sinCheck={textos.enGrupo && !textos.check} caras={textos.conCaras ? <CarasPequenas gente={gente} tam={24} /> : null} detalle={textos.enGrupo ? textos.detalle : localizador ? `Nº de reserva ${localizador}` : null} /> : 'Datos de la entrada', tituloAbierto: 'DATOS DE LA ENTRADA' }}
      iconos={(abrir) =>
        !soloVer && onLapizArriba ? (
          <>
            {/* (V45 §1) El icono del documento junto al lápiz: el QR gris con «+» si falta, dorado si está (al tocarlo, en grande, directamente). */}
            <IconoDeDocumento hay={Boolean(miDoc)} onAbrir={() => setAmpliado(miDoc ?? null)} directo={subirLaMia} onAnadir={() => (subirLaMia ? onSubirVarias?.(uso.yoId ?? undefined) : abrir())} datos="entrada" />
            <LapizDeReserva onClick={onLapizArriba} etiqueta="Cambiar el sitio, el día y la hora" datos="entrada-arriba" />
            {papelera}
          </>
        ) : (
          papelera
        )
      }
      abiertaAlInicio={textos.enGrupo && !textos.voy}
      siempre={
        <>
          <input ref={otroArchivo} type="file" multiple accept="application/pdf,image/*" className="hidden" data-entrada-archivo="cambiar" onChange={(e) => void subirOtra(conCapturas(e.target.files))} />
          {avisoFuera}
          {ampliado && <CodigoGrande faltan={faltanLista} onSubir={onSubirVarias} puedeSubir={uso.puedeSubir} docs={docs} inicio={ampliado.clave} titulo={nombre} cuando={cuando} pieNormal={billete?.localizador ? `Nº de reserva ${billete.localizador.toUpperCase()}` : ''} personas={gente.length} modo={uso.modo} rotulo="Tu entrada" paraIds={gente.map((p) => p.id)} onClose={() => setAmpliado(null)} />}
        </>
      }
    >
      {chip && <Etiqueta datos={{ 'data-entrada-chip': '1' }}>{chip}</Etiqueta>}
      {nota && (
        <span data-nota-reserva className="text-[12.5px] leading-snug text-text/60">
          {nota}
        </span>
      )}
      <div className="bloques-del-billete relative" data-seccion-datos="entrada">
        <CuerpoEnGrupo textos={textos} uso={uso} gente={gente} datos="entrada" palabra="entrada" onAbrirQr={(id) => setAmpliado(docs.find((d) => d.clave === id) ?? docs[0] ?? null)} onSubirVarias={onSubirVarias} lista={<DatosDeLaEntrada sinRotulo conDocumento={conCodigo} hora={hora} datos="entrada" puntoEncuentro={puntoEncuentro} precio={precio} localizador={localizador} personas={personas} quienes={null} compro={textos.enGrupo ? null : (compro ?? null)} acceso={accesoDeLaEntrada(nombre, hora)} />} />
      </div>
      <div data-entrada-billete={billete && (billete.localizador || conCodigo) ? 'con-billete' : 'sin-billete'} className="flex flex-col gap-3 empty:hidden">
        {/* (V113p) Un solo documento: solo el QR de arriba lo abre en grande (nada de [Ampliar] abajo). Con varias personas, el bloque que se desliza se queda. */}
        {!textos.enGrupo && conCodigo && (docs.length > 1 || faltanLista.length > 0) && <BloqueDelCodigo datos="entrada" documentos={docs} paraTodos={paraTodosEf} onAmpliar={(d) => setAmpliado(d)} faltan={faltanLista} onSubir={onSubirVarias} />}
        {botonDeGrupo && <BotonTarjetas {...botonDeGrupo} datos="entrada-grupo" onClick={() => onSubirVarias?.()} />}
        {!botonDeGrupo && !conCodigo && ((!soloVer && onLeida) || onSubirVarias) && <BotonAnadirEntrada borde onSinLeer={reserva ? (a) => guardarSinLeer('entrada', reserva.refId, [a], reserva.paraQuien) : undefined} onLeida={onLeida} año={año} datos="entrada-sin-codigo" onAMano={onLapizDatos} alPulsar={onSubirVarias ? () => onSubirVarias() : undefined} />}
        {extra}
      </div>
    </ReservaPlegable>
  )
}

/** E3: el código de la entrada a pantalla completa: el nombre y «Viernes 27 · 09:00» arriba, el código lo más grande posible y «Localizador ABC123» abajo. */
export function CodigoDeEntradaPantallaCompleta({ billete, titulo, cuando, onClose }: { billete: BilleteDeEntrada & { codigo: NonNullable<BilleteDeEntrada['codigo']> }; titulo: string; cuando: string; onClose: () => void }) {
  return <CodigoPantallaCompleta codigo={billete.codigo} titulo={titulo} cuando={cuando} pie={billete.localizador ? `Nº de reserva ${billete.localizador.toUpperCase()}` : ''} rotulo="Tu entrada" onClose={onClose} />
}
