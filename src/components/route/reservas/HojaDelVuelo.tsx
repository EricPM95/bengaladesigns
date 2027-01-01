import { vaEnBrazos } from '../../../lib/billetesDelGrupo'
import { cambioSi, preguntarSiCambiar } from '../../../lib/papelDiceOtra'
import { aplicarLoLeidoDeLaTarjeta } from '../../../lib/tarjetaLeida'
import { yaEstanTodas } from '../../../lib/yaEstanTodas'
import { codigoDeLado } from '../../../lib/aeropuertosCiudad'
import { useAeropuertosDePuntos } from '../../../lib/codigosDeAeropuerto'
import { GRIS_ES_UNA_TARJETA, TITULO_ES_UNA_TARJETA } from '../../../lib/reservaDelVuelo'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'
import { localizadorDeLaTarjeta } from '../../../lib/localizador'
import { LaReservaEnHoja } from './LaReservaEnHoja'
import { guardarReservaDelVuelo } from './EsLaReserva'
import { usePaseParaDocumentos } from '../../../lib/pago'
import type { HojaDelPapel } from './SubirEnHoja'
import { claveDocumentoDeMedio } from './BotonesDeReserva'
import { SubirEnHoja } from './SubirEnHoja'
import { aerolineaDe, companiaAlEscribirElNumero, companiasQueEmpiezan, sugerirAerolineas } from '../../../lib/aerolineas'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import type { CodigoDelBillete } from '../../../store/useBilleteStore'
import { ConHojaDeEliminar } from './BotonesDeReserva'
import { useNombreDelDestino } from '../../../lib/nombreDelDestino'
import { Icono } from '../../ui/Icono'
import { CampoDeHora } from '../../ui/HojaDeHora'
import { ESTILO_PREGUNTA } from '../../ui/PersonasCuadradas'
import { HojaAbajo } from './HojaAbajo'
import { CuadradoFecha } from '../../ui/CuadradoFecha'
import type { NombreIcono } from '../../../lib/iconos'
import { escalaVacia, MAX_ESCALAS, type TramoDeEscala } from '../../../lib/escalasYUnion'
import { ciudadSola, vueloQueNoCuadra } from '../../../lib/vuelosConEscala'
import { PapeleraRoja } from './BotonesDeReserva'
import { BloqueSubirPapel } from './BloqueSubirPapel'
import { useComprobarTarjeta, type ContextoDeTarjeta } from './ComprobarTarjeta'
import { FilaQueNoCuadra } from './HojaRevisaLasHoras'
import { Asterisco } from '../../ui/MarcaDeCampo'
import { Casilla, TarjetasDeEmbarque, type DatosDeTarjeta } from './TarjetasDeEmbarque'
import { guardarLoDePersona } from './ComprobarTarjeta'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { tipoDelTramo } from '../../../lib/espejoDeBilletes'
import { useSyncStore } from '../../../store/useSyncStore'
import { diaEntero } from '../../../lib/billete'
import { useBilleteStore } from '../../../store/useBilleteStore'
import { conCapturas, leerBCBP } from '../../../lib/billeteLeer'
import { VisorDeDocumento } from './DocumentoDeReserva'
import { AyudaDeGuardar, CabeceraDeFormulario } from '../../ui/Formulario'
import { useEsLaReserva } from './EsLaReserva'
import { apuntarActualizado } from '../../../lib/actualizadoConPapel'
import { useAvisoDeLaReserva } from '../../../lib/avisoDeLaReserva'
import { nombreDeBCBP, leerApodos } from '../../../lib/billetesDelGrupo'
import { tramoDelCodigo } from '../../../lib/nombresDelBillete'
import { duenoDeLaTarjeta, nombreAjenoEnTarjeta } from '../../../lib/papelDelViaje'

/**
 * LA HOJA DEL VUELO (Tanda 10N9; `Piezas/Reservas Cada Uno` 02 y 02b), la misma para quien pone el suyo (invitado) y para el administrador: las pestañas «Ida» y «Vuelta» (siempre así, sin día ni hora, con un ✓ si ese lado está puesto),
 * el día, el aeropuerto, la rueda de la hora de dos columnas (hora : minutos) y, pegado al pie de la hoja, UN solo botón «Guardar el vuelo». Sin precio. La rueda NO tiene [Guardar]: nada se guarda hasta pulsar el botón.
 */
export interface LadoDeHoja {
  /** false = ese lado va en coche: no se edita. */
  activo: boolean
  hora: string | null
  punto: string | null
  /** «yyyy-mm-dd» del día (el elegido, o el único del viaje). */
  fecha: string | null
  /** Ya había algo guardado en este lado. */
  hecho: boolean
  /** (V131b §2) Lo que ya estaba guardado, cuando la hoja llega rellena con un papel: si no cuadra, se pregunta. */
  antes?: { fecha: string | null; leido: string | null; hora: string | null; otraHora: string | null; localizador: string }
  /** Los días que se ofrecen (el invitado: los tres primeros o últimos). Con `diasFijos`, solo el del viaje y no se puede cambiar. */
  dias: { iso: string; texto: string }[]
  diasFijos?: boolean
  /** Los puntos para elegir (Fiumicino, Ciampino…). */
  puntos: string[]
  /** «Aeropuerto», «Estación», «Puerto». */
  etiquetaPunto: string
  /** Con un solo punto o ninguno, un campo de texto libre (el invitado). */
  puntoLibre?: boolean
  /** Hay que elegir el punto para guardar este lado (el administrador, con varios puntos). */
  puntoObligatorio?: boolean
  llega: boolean
  /** (V123g) Tramo en coche o autocaravana: la hoja corta, solo «Hora de salida». */
  coche?: boolean
  /** (V123g) El medio de este lado (las chapitas): si cambia, lo escrito en este lado empieza de cero. */
  medio?: string
  /** (V123g) La cabecera y el botón de ESTE lado («Tu tren», [Guardar el tren]); sin ella, los de la hoja. */
  cabecera?: { titulo: string; boton: string; kicker: string; icono: NombreIcono }
  /** (10S5) Ya viene tocado (los datos se han leído de un billete y hay que guardarlos aunque el viajero no toque nada). */
  tocado?: boolean
  /** (V133d §1) Este lado es un tren, autobús o ferry SUELTO (ver `SueltoDeHoja`). */
  suelto?: boolean
  /** (10N10, 10S3) Las casillas de Design: el otro lado (casilla en blanco para escribir y su hora, opcionales), referencia y aerolínea. Solo el administrador las lleva. */
  extras?: { codigo: string; compania: string; otroPunto: string; otraHora: string | null; /** (10S5) «Barcelona (El Prat)»: lo que sale en «Sales de» / «Llegas a» mientras el viajero no haya escrito nada (la ciudad de la primera pantalla y, si solo tiene un aeropuerto, el aeropuerto). */ /** (10S6) El ejemplo en gris de la casilla cuando la ciudad tiene varios aeropuertos: «Londres (Heathrow)». */ otroPuntoEjemplo?: string; otroPuntoPorDefecto?: string; /** (10S5) Lo privado del billete: localizador, terminal, asiento y (tren, autobús) coche. */ /** (V129a §5) El equipaje de toda la reserva (sin él, no sale la casilla). */ equipajeReserva?: string; privados?: { codigo?: CodigoDelBillete | null; localizador: string; terminal: string; asiento: string; coche: string; /** (V113q) «Más datos». */ embarque?: string | null; puerta?: string; equipaje?: string; altura?: string }; conCoche?: boolean; etiquetaCodigo?: string; etiquetaCompania?: string; /** (V105a) «vuelo», «tren»… */ nombre?: string; /** El icono del medio, en medio de los dos lados. */ icono: NombreIcono }
}
export interface LadoGuardado {
  hora: string
  punto: string | null
  fecha: string | null
  /** El viajero ha tocado este lado en esta hoja (o ya estaba hecho). */
  puesto: boolean
  codigo: string
  compania: string
  otroPunto: string
  otraHora: string | null
  localizador: string
  terminal: string
  asiento: string
  coche: string
  /** (V133d §1) Ferry suelto: el vehículo que va a bordo. */
  matricula: string
  /** (V113q) «Más datos»: hora de embarque, puerta o andén, equipaje. */
  embarque: string | null
  puerta: string
  equipaje: string
  /** (V133e §1) Solo en tren: «Altura / Piso» del vagón. */
  altura?: string
  /** (V129a §5) El de toda la reserva. */
  equipajeReserva?: string
  /** (V120b §4) La tarjeta puesta, cambiada o quitada en «Tu billete» (`undefined`: no se ha tocado). */
  codigoTarjeta?: CodigoDelBillete | null
  /** (V105a) Los demás vuelos de este lado (vacío = directo), en el orden en que se vuela y con «sale de» ya encadenado. */
  escalas: TramoDeEscala[]
  /** (V105a) De qué escala guardada viene cada uno (null = nuevo): para que su tarjeta de embarque no cambie de vuelo. */
  origenes: (number | null)[]
}

/** (V105a) Lo que la hoja necesita para el vuelo con escala: las ciudades de casa y del destino y las escalas ya guardadas. */
export interface EscalasDeHoja {
  /** La ciudad de salida del viaje, tal cual («Barcelona»), y con su aeropuerto («Barcelona (El Prat)»). */
  casa: string
  casaEtiqueta: string
  destino: string
  ida: TramoDeEscala[]
  vuelta: TramoDeEscala[]
  /** La papelera de una escala ya guardada la borra en el momento (`origen`: su puesto entre las guardadas). */
  quitarYa?: (lado: 'ida' | 'vuelta', origen: number) => void
}

type Otro = TramoDeEscala & { origen: number | null }
interface LadoCon {
  con: boolean
  otros: Otro[]
  /** Del vuelo de siempre, con escala: la ciudad de la escala (ida: de donde sale; vuelta: a donde llega) y su otra hora. */
  ciudad: string
  horaEscala: string | null
}

const misma = (a: string, b: string): boolean => Boolean(a.trim()) && ciudadSola(a).toLocaleLowerCase('es') === ciudadSola(b).toLocaleLowerCase('es')
const escrito = (e: TramoDeEscala): boolean => Boolean(e.compania.trim() || e.codigo.trim() || e.de.trim() || e.a.trim() || e.salida || e.llegada)

/** Lo guardado, sin lo que se rellenó solo (así, si cambia el «llega a» de un vuelo, cambia el «sale de» del siguiente). */
function ladoConInicial(vuelta: boolean, lista: TramoDeEscala[], casa: string, otroPunto: string, otraHora: string | null): LadoCon {
  if (lista.length === 0) return { con: false, otros: [], ciudad: '', horaEscala: null }
  const otros: Otro[] = lista.map((e, i) => ({ ...e, origen: i }))
  for (let i = 0; i < otros.length; i++) {
    const anterior = i > 0 ? lista[i - 1].a : vuelta ? otroPunto : casa
    if (misma(otros[i].de, anterior)) otros[i] = { ...otros[i], de: '' }
  }
  if (vuelta && misma(otros[otros.length - 1].a, casa)) otros[otros.length - 1] = { ...otros[otros.length - 1], a: '' }
  return { con: true, otros, ciudad: misma(otroPunto, casa) ? '' : otroPunto, horaEscala: otraHora }
}

const CAJA_HORA = 'flex h-[60px] w-full min-w-0 items-center justify-between rounded-[18px] campo-marmol px-3.5 text-left'

/** (V113q, Design «Tu vuelo, con más datos») El título pequeño de cada sección: letra de máquina dorada y una línea fina que se desvanece. */
function TituloDeSeccion({ children, datos }: { children: ReactNode; datos: string }) {
  return (
    <div className="mt-2 flex items-center gap-2.5" data-seccion={datos}>
      <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.2em', color: '#8E6820', textTransform: 'uppercase' }}>{children}</span>
      <span className="h-px flex-1" style={{ background: 'linear-gradient(90deg,rgba(181,138,46,.55),rgba(181,138,46,.1))' }} />
    </div>
  )
}

const HORA_DE_SERIE = { ida: '11:15', vuelta: '18:05' } as const

function Pastilla({ activa, onClick, children, dato }: { activa: boolean; onClick?: () => void; children: ReactNode; dato?: Record<string, string> }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activa}
      {...dato}
      className="zona-toque inline-flex h-10 items-center gap-1.5 rounded-full px-[15px] text-[14px] font-semibold"
      style={activa ? { background: '#1C2230', color: '#F3D88F' } : { background: '#FFFDF8', border: '1px solid rgba(28,34,48,.18)', color: '#1C2230' }}
    >
      {activa && <Icono nombre="hecho" size={14} grosor={3} style={{ color: '#E9C77A' }} />}
      {children}
    </button>
  )
}

/** (V123f) «¿Quién va?» de la hoja: va ANTES de las tarjetas, y ellas salen solo para los marcados. */
/** (V126a §2) Lo leído de una reserva subida con la hoja abierta. */
export interface LoLeidoEnHoja {
  aviso?: string | null
  /** (V127a §3) El papel no vale: su ventana. */
  hoja?: HojaDelPapel
  /** (V127b §4) Las escalas que trae el papel, por lado. */
  escalas?: { ida?: TramoDeEscala[]; vuelta?: TramoDeEscala[] }
  ida?: Record<string, string>
  vuelta?: Record<string, string>
}

/**
 * (V133d §1) UN TREN, AUTOBÚS O FERRY SUELTO ES ESTA MISMA HOJA, sin «Ida | Vuelta» y con su día (antes era otra hoja distinta, en `HojaReservaExtra`, que se ha borrado).
 * Solo se usa el lado «ida»: `otroPunto` = estación de salida, `otraHora` = hora de salida, `punto` = estación de llegada, `hora` = hora de llegada (aquí opcional).
 * Lo de cada persona y el papel van a SU reserva (no al vuelo del viaje): lo dice quien la abre.
 */
export interface SueltoDeHoja {
  tipo: 'tren' | 'bus' | 'ferry'
  /** Todos los días del viaje. */
  dias: { id: string; valor: string; semana: string; numero: ReactNode }[]
  /** Los ejemplos grises de las dos estaciones. */
  ejemplos: { salida: string; llegada: string }
  /** El vehículo a bordo (solo ferry). */
  matricula: string
  masAbierto: boolean
  /** Las filas por persona de esta reserva (`null`: sin cuenta todavía). */
  filas: {
    titularId: string
    datosDe: (id: string) => DatosDeTarjeta
    poner: (id: string, cambios: Partial<DatosDeTarjeta>) => void
    quitarYa: (id: string) => void
    guardadoEn: { tipo: 'tren' | 'bus' | 'ferry'; refId: string }
    desmarcar: (id: string) => void
    repartirRef: React.MutableRefObject<((f: File) => void) | null>
    sueltosRef: React.MutableRefObject<((refId: string) => void) | null>
  } | null
  /** El bloque «La reserva» de esta reserva. */
  reserva: ReactNode
  hayReserva: boolean
  /** El papel subido con el botón de junto a la X: se guarda en ESTA reserva. */
  guardarPapel: (f: File) => void
}

export interface GrupoDeHoja {
  solo: boolean
  quien: (lado: 'ida' | 'vuelta') => ReactNode
  marcados: (lado: 'ida' | 'vuelta') => string[]
  ocupadas: (lado: 'ida' | 'vuelta') => readonly string[]
  marcar: (id: string, lado?: 'ida' | 'vuelta') => void
  /** (V133e §1) «¿Va en este tren?» → No: sale SOLO de ese trayecto. */
  desmarcar?: (id: string, lado: 'ida' | 'vuelta') => void
  /** (V133c §2) Deja «¿Quién va?» tal cual estos. */
  fijar?: (ids: string[]) => void
}

/**
 * (V120b §4) LA TARJETA O EL BILLETE DE UNA PERSONA en su hoja suelta (la de «+ Añadir el de ALI»): asiento (y coche en tren y autobús), equipaje y la tarjeta, con su QR sacado en el móvil, GRATIS. Asiento (y coche en tren y autobús), equipaje y la tarjeta, con su QR sacado en el móvil, GRATIS.
 */
export function BloqueTuBillete({ avion, sinAsiento = false, conCoche = false, asiento, equipaje, coche = '', codigo, onCambia, medio = 'viaje', contexto = null }: { /** (V123e) «tren», «autobús», «ferry»: el título del bloque de subir su billete. */ medio?: string; /** (V123e §4) El vuelo y la persona con los que se compara la tarjeta. */ contexto?: ContextoDeTarjeta | null; avion: boolean; sinAsiento?: boolean; conCoche?: boolean; asiento: string; equipaje: string; coche?: string; codigo: CodigoDelBillete | null; onCambia: (cambio: { asiento?: string; equipaje?: string; coche?: string; codigo?: CodigoDelBillete | null }) => void }) {
  const [leyendo, setLeyendo] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [viendo, setViendo] = useState(false)
  const archivo = useRef<HTMLInputElement>(null)
  const rotulo = avion ? 'Tarjeta de embarque' : 'Billete'
  const foto = codigo?.tarjeta ?? codigo?.imagen ?? codigo?.dibujo ?? null
  const tarjeta = useComprobarTarjeta(avion ? contexto : null)
  const reserva = useEsLaReserva()
  const leer = async (f: File) => {
    setLeyendo(true)
    setAviso(null)
    const { leerTarjetaEnElMovil } = await import('../../../lib/billeteLeer')
    const r = await leerTarjetaEnElMovil(f)
    setLeyendo(false)
    if (!r) return setAviso('No hemos podido abrir ese archivo. Prueba con una captura.')
    // (V123e §5) Lo leído del papel manda sobre lo escrito (lo que no trae, se queda).
    const poner = () => onCambia({ codigo: r.codigo, ...(r.asiento ? { asiento: r.asiento } : {}) })
    if (!avion) {
      if (!r.conCodigo) setAviso('No hemos encontrado el código: se guarda el billete entero.')
      return poner()
    }
    // (V126b §1) Sin código de tarjeta de embarque es la reserva: no se guarda como tarjeta.
    if (reserva.parar(r.conCodigo ? r.codigo.texto : null)) return
    await tarjeta.comprobar(r.codigo, poner, () => archivo.current?.click())
  }
  const pequeno = { font: "600 12.5px 'Geist'", color: '#1C2230', border: '1px solid rgba(181,138,46,.6)', background: '#FFFDF8' } as const
  return (
    <div className="mt-2 flex flex-col gap-2.5" data-tu-billete>
      <TituloDeSeccion datos="tu-billete">{rotulo}</TituloDeSeccion>
      <div className="flex gap-2.5">
        {conCoche && <Casilla mayusculas rotulo="Coche" valor={coche} onChange={(v) => onCambia({ coche: v })} ejemplo="Ej. 003" max={20} dato={{ 'data-mas-datos-campo': 'coche' }} />}
        {!sinAsiento && <Casilla mayusculas rotulo="Asiento" valor={asiento} onChange={(v) => onCambia({ asiento: v })} ejemplo={avion ? 'Ej. 14C' : 'Ej. 01D'} max={20} dato={{ 'data-mas-datos-campo': 'asiento' }} />}
      </div>
      <Casilla rotulo="Equipaje" valor={equipaje} onChange={(v) => onCambia({ equipaje: v })} ejemplo="Ej. 1 maleta · 23 kg" max={40} dato={{ 'data-mas-datos-campo': 'equipaje' }} />
      {!avion && (
        <BloqueSubirPapel
          titulo={`Tu billete de ${medio}`}
          datos="tu-billete"
          varios
          leyendo={leyendo}
          textoLeyendo="Leyendo el código…"
          onArchivo={(f) => void leer(f)}
          atributosArchivo={{ 'data-tarjeta-archivo': '' }}
          atributosAnadir={{ 'data-tarjeta-anadir': '' }}
          puesto={foto ? (pedir) => ({
            miniatura: <img src={foto} alt={rotulo} className="h-14 w-12 flex-none rounded-lg bg-white object-cover object-top" style={{ border: '1px solid rgba(28,34,48,.12)' }} />,
            botones: (
              <span className="flex flex-none flex-wrap justify-end gap-2" data-tarjeta-puesta>
                <button type="button" onClick={() => setViendo(true)} data-tarjeta-ver className="zona-toque h-9 rounded-full px-3" style={pequeno}>Ver el billete</button>
                <button type="button" onClick={pedir} data-tarjeta-cambiar className="zona-toque h-9 rounded-full px-3" style={pequeno}>Cambiar</button>
              </span>
            ),
          }) : null}
        />
      )}
      {avion && <>
      <input ref={archivo} type="file" accept="image/*,application/pdf" multiple className="hidden" data-tarjeta-archivo onChange={(e) => { const f = conCapturas(e.target.files); e.target.value = ''; if (f) void leer(f) }} />
      {foto ? (
        <div className="flex items-center gap-2.5 rounded-[18px] p-2.5" data-tarjeta-puesta style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.55)' }}>
          <img src={foto} alt={rotulo} className="h-14 w-12 flex-none rounded-lg bg-white object-cover object-top" style={{ border: '1px solid rgba(28,34,48,.12)' }} />
          <span className="flex min-w-0 flex-1 flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setViendo(true)} data-tarjeta-ver className="zona-toque h-9 rounded-full px-3" style={pequeno}>Ver la tarjeta</button>
            <button type="button" onClick={() => archivo.current?.click()} data-tarjeta-cambiar className="zona-toque h-9 rounded-full px-3" style={pequeno}>Cambiar</button>
          </span>
        </div>
      ) : (
        <div className="flex justify-center rounded-[18px] p-3" style={{ border: '1.5px dashed rgba(181,138,46,.55)' }}>
          <button type="button" onClick={() => archivo.current?.click()} disabled={leyendo} data-tarjeta-anadir className="zona-toque h-10 rounded-full px-4" style={pequeno}>
            {leyendo ? 'Leyendo el código…' : '+ Foto o captura'}
          </button>
        </div>
      )}
      </>}
      {tarjeta.nodos}
      {reserva.nodos}
      {foto && (
        // (V129z §9) Sin enlaces de texto para quitar: la papelera, que pregunta.
        <ConHojaDeEliminar que="el código" datos="billete-codigo" onEliminar={() => onCambia({ codigo: null })}>
          {(abrir) => (
            <button type="button" onClick={abrir} data-billete-quitar-codigo aria-label="Quitar el código" className="zona-toque flex h-9 w-9 items-center justify-center self-end rounded-full border-none" style={{ background: 'rgba(184,58,58,.1)', color: '#B83A3A' }}>
              <Icono nombre="papelera" size={16} />
            </button>
          )}
        </ConHojaDeEliminar>
      )}
      {aviso && <p role="status" className="m-0 text-[12.5px] leading-[1.4] text-text/65">{aviso}</p>}
      {viendo && codigo?.paginas && <VisorDeDocumento url={codigo.paginas} titulo={rotulo} onClose={() => setViendo(false)} />}
      {viendo && foto && !codigo?.paginas &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label="Tu tarjeta" data-tarjeta-grande className="fixed inset-0 flex items-center justify-center p-5" style={{ zIndex: 320, background: 'var(--azul-noche-degradado)' }}>
            <CruzDeHoja onCerrar={() => setViendo(false)} oscura estilo={{ top: 'max(10px, env(safe-area-inset-top))', right: 14 }} />
            <img src={foto} alt={rotulo} className="max-h-full max-w-full rounded-[18px] bg-white" />
          </div>,
          document.body,
        )}
    </div>
  )
}

export function HojaDelVuelo({
  titulo = 'Tu vuelo',
  equipajeLeido,
  textoGuardar = 'Guardar el vuelo',
  lados,
  extra,
  onGuardar,
  onClose,
  ladoInicial = 'ida',
  datos = 'mi-vuelo',
  guardaSiempre = false,
  aviso,
  escalas,
  masDatos = false,
  conVuelo = false,
  titular = null,
  grupo,
  bajoPestanas,
  leerReserva,
  suelto,
}: {
  /** (V133d §1) Un tren, autobús o ferry suelto. */
  suelto?: SueltoDeHoja
  /** (V125c §1) «Subir reserva» arriba, al cambiar un vuelo ya puesto: se rellena desde el papel. */
  /** (V126a §2) Con pase: lee la reserva que se sube desde el botón de junto a la X y devuelve lo que rellenar de cada lado. */
  leerReserva?: (archivo: File) => Promise<LoLeidoEnHoja>
  /** (V123g) Lo que va justo debajo de «Ida | Vuelta»: las chapitas del medio. */
  bajoPestanas?: (lado: 'ida' | 'vuelta') => ReactNode
  /** (V123f) Con varias personas: «¿Quién va?» y las tarjetas de cada una. */
  grupo?: GrupoDeHoja
  /** (V123e §4) De quién son los datos privados de la hoja (sin decirlo, los míos). */
  titular?: string | null
  /** (V120c) Sin escalas pero con la compañía y el número (el vuelo aparte de una persona). */
  conVuelo?: boolean
  /** (V113q) Se abre «Más datos» y la hoja baja hasta ahí ([Escribir los datos] de un billete ya guardado). */
  masDatos?: boolean
  /** (V105a) El vuelo con escala (Directo / Con escala). Sin esto (el invitado) la hoja no lo ofrece. */
  escalas?: EscalasDeHoja
  titulo?: string
  textoGuardar?: string
  lados: { ida: LadoDeHoja; vuelta: LadoDeHoja }
  extra?: ReactNode | ((lado: 'ida' | 'vuelta') => ReactNode)
  onGuardar: (ida: LadoGuardado, vuelta: LadoGuardado) => void
  onClose: () => void
  ladoInicial?: 'ida' | 'vuelta'
  datos?: string
  /** El invitado guarda siempre los dos lados con lo que enseña la rueda (como antes); el administrador, solo los que ha puesto (no se inventa ninguna hora). */
  guardaSiempre?: boolean
  /** (10S5) «Hemos leído tu billete. Revísalo.» arriba, tras añadir el PDF o la foto. */
  aviso?: ReactNode
  /** (V129y §2) El equipaje que la reserva dice de cada persona (por su id). */
  equipajeLeido?: Record<string, string>
}) {
  const nombreDelDestino = useNombreDelDestino() // (LZ2b1) el ejemplo en gris de la casilla no es de Roma en Lanzarote
  const primero = lados[ladoInicial].activo ? ladoInicial : ladoInicial === 'ida' ? 'vuelta' : 'ida'
  const [lado, setLado] = useState<'ida' | 'vuelta'>(primero)
  const inicialDe = () => {
    // (V105a) Con escala guardada, el «sale de» y la otra hora guardados son de la escala: lo del «Directo» arranca con la ciudad de casa y sin hora.
    const conGuardada = (k: 'ida' | 'vuelta') => (escalas?.[k].length ?? 0) > 0
    // (10S9) Una hora que pone la app es un ejemplo en gris hasta que el viajero la elige: sin hora guardada, el borrador va VACÍO (`null`); el ejemplo (HORA_DE_SERIE) solo se pinta en gris.
    const parte = (k: 'ida' | 'vuelta') => ({ hora: (lados[k].hora ?? null) as string | null, punto: lados[k].punto, fecha: lados[k].fecha ?? lados[k].dias[0]?.iso ?? null, tocado: lados[k].tocado ?? false, codigo: lados[k].extras?.codigo ?? '', compania: lados[k].extras?.compania ?? '', otroPunto: (conGuardada(k) ? '' : lados[k].extras?.otroPunto) || lados[k].extras?.otroPuntoPorDefecto || '', otraHora: conGuardada(k) ? null : (lados[k].extras?.otraHora ?? null), localizador: lados[k].extras?.privados?.localizador ?? '', terminal: lados[k].extras?.privados?.terminal ?? '', asiento: lados[k].extras?.privados?.asiento ?? '', coche: lados[k].extras?.privados?.coche ?? '', embarque: lados[k].extras?.privados?.embarque ?? null, puerta: lados[k].extras?.privados?.puerta ?? '', equipaje: lados[k].extras?.privados?.equipaje ?? '', altura: lados[k].extras?.privados?.altura ?? '', equipajeReserva: lados[k].extras?.equipajeReserva ?? '', matricula: k === 'ida' ? (suelto?.matricula ?? '') : '' })
    return { ida: parte('ida'), vuelta: parte('vuelta') }
  }
  const [borrador, setBorrador] = useState(inicialDe)
  const cambia = (k: 'ida' | 'vuelta', cambio: Partial<{ hora: string | null; punto: string | null; fecha: string | null; codigo: string; compania: string; otroPunto: string; otraHora: string | null; localizador: string; terminal: string; asiento: string; coche: string; embarque: string | null; puerta: string; equipaje: string; equipajeReserva: string; matricula: string; altura: string }>) => setBorrador((previo) => ({ ...previo, [k]: { ...previo[k], ...cambio, tocado: previo[k].tocado || 'hora' in cambio || 'punto' in cambio || 'fecha' in cambio } }))

  const conDeInicio = (): { ida: LadoCon; vuelta: LadoCon } => {
    const de = (k: 'ida' | 'vuelta') => ladoConInicial(k === 'vuelta', escalas?.[k] ?? [], escalas?.casa ?? '', lados[k].extras?.otroPunto ?? '', lados[k].extras?.otraHora ?? null)
    return { ida: de('ida'), vuelta: de('vuelta') }
  }
  const [con, setCon] = useState<{ ida: LadoCon; vuelta: LadoCon }>(conDeInicio)
  // (V131b §2) La hoja que llega rellena con un papel y había algo guardado distinto: se pregunta una vez, al abrirse.
  const yaPreguntado = useRef(false)
  useEffect(() => {
    if (yaPreguntado.current) return
    yaPreguntado.current = true
    const con = (['ida', 'vuelta'] as const).filter((k) => lados[k].antes)
    const cambios = con.flatMap((k) => cambiosDeUnLado(k, lados[k].antes!, { ...borrador[k], fecha: lados[k].antes!.leido }, con.length > 1))
    void preguntarSiCambiar('reserva', cambios).then((si) => {
      if (si) return
      for (const k of con) {
        const a = lados[k].antes!
        cambia(k, { hora: a.hora, otraHora: a.otraHora, ...(a.localizador ? { localizador: a.localizador } : {}) })
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const tocar = (k: 'ida' | 'vuelta') => setBorrador((previo) => ({ ...previo, [k]: { ...previo[k], tocado: true } }))
  const cambiaCon = (k: 'ida' | 'vuelta', cambio: Partial<LadoCon>) => {
    setCon((previo) => ({ ...previo, [k]: { ...previo[k], ...cambio } }))
    tocar(k)
  }
  const ponerConEscala = (k: 'ida' | 'vuelta') => {
    const c = con[k]
    // La hora del directo que ya se sabía es la del vuelo que sale de casa (ida) o la del que llega a casa (vuelta).
    const nuevo: Otro = { ...escalaVacia(), ...(k === 'ida' ? { salida: borrador[k].otraHora } : { llegada: borrador[k].otraHora }), origen: null }
    cambiaCon(k, { con: true, otros: c.otros.length ? c.otros : [nuevo] })
  }

  const [tarjetas, setTarjetas] = useState<{ ida?: CodigoDelBillete | null; vuelta?: CodigoDelBillete | null }>({})
  // (V123f §1) «Más datos», plegado; solo se abre solo con [Rellenar a mano] de un billete ya guardado.
  const [masAbierto, setMasAbierto] = useState(masDatos || (suelto?.masAbierto ?? false))
  // (V123f) Lo de las demás personas, en borrador hasta [Guardar].
  const [otros, setOtros] = useState<Record<'ida' | 'vuelta', Record<string, Partial<DatosDeTarjeta>>>>({ ida: {}, vuelta: {} })
  const yoId = useViajeCompartido((s) => s.gente.find((p) => p.esYo)?.id ?? null)
  const docs = useDocumentosDeEntrada((s) => s.docs)
  const titularId = suelto?.filas?.titularId ?? titular ?? yoId ?? 'yo'
  const masRef = useRef<HTMLDivElement>(null)
  // (V123g) Al cambiar el medio de un lado, lo escrito en él era de otro vehículo: ese lado vuelve a empezar (con lo guardado, si se vuelve al de antes).
  const [medios, setMedios] = useState({ ida: lados.ida.medio, vuelta: lados.vuelta.medio })
  if (medios.ida !== lados.ida.medio || medios.vuelta !== lados.vuelta.medio) {
    const nuevos = (['ida', 'vuelta'] as const).filter((k) => medios[k] !== lados[k].medio)
    const b0 = inicialDe()
    const c0 = conDeInicio()
    setMedios({ ida: lados.ida.medio, vuelta: lados.vuelta.medio })
    setBorrador((p) => ({ ...p, ...Object.fromEntries(nuevos.map((k) => [k, b0[k]])) }))
    setCon((p) => ({ ...p, ...Object.fromEntries(nuevos.map((k) => [k, c0[k]])) }))
    setTarjetas((p) => ({ ...p, ...Object.fromEntries(nuevos.map((k) => [k, undefined])) }))
    setOtros((p) => ({ ...p, ...Object.fromEntries(nuevos.map((k) => [k, {}])) }))
  }
  useEffect(() => {
    if (!masDatos) return
    const t = window.setTimeout(() => masRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350)
    return () => window.clearTimeout(t)
  }, [masDatos])
  const l = lados[lado]
  // (V132h §2) Cada botón de aeropuerto, con su código y su nombre oficial (de los datos).
  const aeropuertos = useAeropuertosDePuntos(nombreDelDestino.split(',')[0]!.trim(), l.puntos, l.etiquetaPunto === 'Aeropuerto')
  const b = borrador[lado]
  // (10S9) Un lado cuenta como «puesto» (✓ en su pestaña y se guarda) cuando el viajero ha elegido su hora y ese lado ya estaba hecho o lo ha tocado (el invitado guarda siempre los dos lados). El ejemplo en gris no cuenta.
  const queda = (k: 'ida' | 'vuelta') => lados[k].activo && (Boolean(suelto) || guardaSiempre || lados[k].hecho || borrador[k].tocado)
  // (V133d) En un transporte suelto manda la hora de SALIDA; la de llegada es opcional.
  const puesto = (k: 'ida' | 'vuelta') => queda(k) && (suelto ? borrador[k].otraHora != null : borrador[k].hora != null)
  // Un lado que hay que guardar (o que se ha empezado a rellenar) y no tiene hora elegida frena el botón.
  const faltaHora = (['ida', 'vuelta'] as const).find((k) => queda(k) && (suelto ? borrador[k].otraHora : borrador[k].hora) == null) ?? null
  const faltaSuelto = Boolean(suelto) && (!borrador.ida.otroPunto.trim() || !(borrador.ida.punto ?? '').trim() || !borrador.ida.fecha)
  // Cada lado que se va a guardar con punto obligatorio y sin punto frena el botón.
  const faltaPunto = (['ida', 'vuelta'] as const).find((k) => puesto(k) && lados[k].puntoObligatorio && lados[k].puntos.length > 0 && !borrador[k].punto) ?? null
  const hayAlgo = puesto('ida') || puesto('vuelta')
  /**
   * (V111c, Eric) En el formulario del vuelo TODOS los campos llevan * menos el precio: para guardar hay que rellenarlos (aerolínea, número de vuelo, de dónde sale y su hora; con escala, los mismos en cada vuelo).
   * La app avisa de lo que falta con «Rellena lo marcado con * para guardar». Solo el formulario del administrador (el que lleva `extras`); el del invitado se queda como estaba.
   */
  const campoSinRellenar = (k: 'ida' | 'vuelta'): boolean => {
    const ex = lados[k].extras
    if (!ex || !escalas) return false
    const c = con[k]
    const b2 = borrador[k]
    const vacio = (t: string | null | undefined): boolean => !(t ?? '').trim()
    if (!c.con) return vacio(b2.otroPunto) || !b2.otraHora
    const casa = escalas.casaEtiqueta
    const esIda = k === 'ida'
    const otrosFalta = c.otros.some((e, i) => {
      const deDefecto = i > 0 ? c.otros[i - 1].a.trim() : esIda ? casa : c.ciudad.trim()
      const llegaACasa = !esIda && i === c.otros.length - 1
      return !e.salida || !e.llegada || (vacio(e.de) && vacio(deDefecto)) || (vacio(e.a) && !llegaACasa)
    })
    const ciudadDefecto = esIda ? (c.otros[c.otros.length - 1]?.a.trim() ?? '') : ''
    return otrosFalta || (vacio(c.ciudad) && vacio(ciudadDefecto)) || !c.horaEscala
  }
  const faltaCampos = (['ida', 'vuelta'] as const).some((k) => puesto(k) && campoSinRellenar(k))
  const puedeGuardar = hayAlgo && !faltaPunto && !faltaHora && !faltaCampos && !faltaSuelto
  /** (V105a) Los vuelos de un lado en orden, con sus horas (para avisar de que no cuadran). */
  const horasDe = (k: 'ida' | 'vuelta', otros: Otro[] = con[k].otros) => {
    const principal = k === 'ida' ? { salida: con[k].horaEscala, llegada: borrador[k].hora } : { salida: borrador[k].hora, llegada: con[k].horaEscala }
    return k === 'ida' ? [...otros, principal] : [principal, ...otros]
  }
  /** «La app ordena los vuelos por hora»: si con el orden escrito las horas no cuadran y ordenando las escalas por su salida sí, se guardan ordenadas. */
  const ordenados = (k: 'ida' | 'vuelta'): Otro[] => {
    const otros = con[k].otros
    if (otros.length < 2 || vueloQueNoCuadra(horasDe(k)) == null || otros.some((e) => !e.salida)) return otros
    const porHora = [...otros].sort((a, x) => (a.salida ?? '').localeCompare(x.salida ?? ''))
    return vueloQueNoCuadra(horasDe(k, porHora)) == null ? porHora : otros
  }
  /** Lo de la escala tal como se guarda (ver `vuelosConEscala.ts`). Sin nada escrito en la escala, es un directo. */
  const escalasAGuardar = (k: 'ida' | 'vuelta'): Pick<LadoGuardado, 'escalas' | 'origenes' | 'otroPunto' | 'otraHora'> => {
    const c = con[k]
    if (!escalas || !lados[k].extras) return { escalas: [], origenes: [], otroPunto: borrador[k].otroPunto, otraHora: borrador[k].otraHora }
    if (!c.con || !(c.otros.some(escrito) || c.ciudad.trim() || c.horaEscala)) {
      // «Directo»: la otra hora que ya se sabía por la escala (salir de casa; llegar a casa) no se pierde.
      return { escalas: [], origenes: [], otroPunto: borrador[k].otroPunto, otraHora: borrador[k].otraHora ?? (k === 'ida' ? c.otros[0]?.salida : c.otros[c.otros.length - 1]?.llegada) ?? null }
    }
    const otros = ordenados(k)
    const reordenados = otros !== c.otros
    const lista: TramoDeEscala[] = []
    let anterior = k === 'ida' ? escalas.casaEtiqueta : c.ciudad.trim()
    otros.forEach((e, i) => {
      const de = (reordenados ? '' : e.de.trim()) || anterior
      const a = e.a.trim() || (k === 'vuelta' && i === otros.length - 1 ? escalas.casaEtiqueta : '')
      anterior = a
      lista.push({ compania: nombre === 'vuelo' ? aerolineaDe(e.compania, e.codigo) : e.compania, codigo: nombre === 'vuelo' ? e.codigo.toUpperCase() : e.codigo, salida: e.salida, llegada: e.llegada, de, a })
    })
    const otroPunto = c.ciudad.trim() || (k === 'ida' ? (lista[lista.length - 1]?.a ?? '') : (otros[0]?.de.trim() ?? ''))
    return { escalas: lista, origenes: otros.map((e) => e.origen), otroPunto, otraHora: c.horaEscala }
  }
  const tramoDe = (k: 'ida' | 'vuelta') => (k === 'ida' ? ('arrival' as const) : ('departure' as const))
  /** Lo de una persona en un lado: la del titular va en el borrador de la hoja; lo de las demás, sobre su fila compartida. */
  const datosDe = (k: 'ida' | 'vuelta', id: string): DatosDeTarjeta => {
    if (suelto?.filas) return suelto.filas.datosDe(id)
    const tipo = tipoDelTramo(tramoDe(k))
    const fila = docs.find((d) => d.tipo === tipo && d.refId === tramoDe(k) && d.clave === id)
    // (V127d) Mi fila: lo de la hoja y, si aquí no hay nada, lo que otra persona subió a mi nombre.
    if (id === titularId) return { asiento: borrador[k].asiento || (fila?.datos?.asiento ?? ''), equipaje: borrador[k].equipaje || (fila?.datos?.equipaje ?? '') || (equipajeLeido?.[id] ?? '') || (borrador[k].equipajeReserva ?? ''), coche: borrador[k].coche || (fila?.datos?.coche ?? ''), codigo: tarjetas[k] !== undefined ? tarjetas[k]! : (lados[k].extras?.privados?.codigo ?? fila?.codigo ?? null), pisoArriba: otros[k][id]?.pisoArriba ?? fila?.datos?.pisoArriba }
    return { asiento: fila?.datos?.asiento ?? '', equipaje: (fila?.datos?.equipaje ?? '') || (equipajeLeido?.[id] ?? '') || (borrador[k].equipajeReserva ?? ''), coche: fila?.datos?.coche ?? '', codigo: fila?.codigo ?? null, enBrazos: vaEnBrazos(fila, useViajeCompartido.getState().gente.find((p) => p.id === id)?.edad), pisoArriba: fila?.datos?.pisoArriba, ...otros[k][id] }
  }
  const ponerDe = (k: 'ida' | 'vuelta', id: string, cambios: Partial<DatosDeTarjeta>) => {
    tocar(k)
    if (suelto?.filas) return suelto.filas.poner(id, cambios)
    // (V129y §1) El equipaje es de cada persona: al cambiar el de una, el que era de toda la reserva se reparte antes a las demás (así se puede borrar o cambiar solo el suyo).
    if ('equipaje' in cambios && borrador[k].equipajeReserva) {
      for (const otro of marcadosEn(k)) {
        if (otro === id) continue
        const suyo = datosDe(k, otro).equipaje
        if (!suyo) continue
        if (otro === titularId) cambia(k, { equipaje: suyo })
        else setOtros((o) => ({ ...o, [k]: { ...o[k], [otro]: { ...o[k][otro], equipaje: suyo } } }))
      }
      cambia(k, { equipajeReserva: '' })
    }
    // (V129y §5) Sin localizador de la reserva, el de la primera tarjeta es el de la reserva.
    const delCodigo = cambios.codigo ? localizadorDeLaTarjeta({ codigo: cambios.codigo }) : null
    // Con varias de golpe manda la primera: se mira lo que haya en ese momento.
    if (delCodigo) setBorrador((previo) => (previo[k].localizador.trim() ? previo : { ...previo, [k]: { ...previo[k], localizador: delCodigo } }))
    // (V132e §2) «Piso de arriba» no está en el billete de siempre: también el mío va a su fila al guardar.
    if (id !== titularId || 'pisoArriba' in cambios) return setOtros((o) => ({ ...o, [k]: { ...o[k], [id]: { ...o[k][id], ...cambios } } }))
    const { codigo, ...resto } = cambios
    if (codigo !== undefined) setTarjetas((t) => ({ ...t, [k]: codigo }))
    cambia(k, resto)
  }
  /** La papelera confirmada borra de verdad en el momento; el resto de la hoja sigue esperando a [Guardar]. */
  const quitarTarjetaYa = (k: 'ida' | 'vuelta', id: string) => {
    if (suelto?.filas) return suelto.filas.quitarYa(id)
    const leg = tramoDe(k)
    const tipo = tipoDelTramo(leg)
    const tripId = useSyncStore.getState().activeTripId
    if (docs.some((d) => d.tipo === tipo && d.refId === leg && d.clave === id)) guardarLoDePersona(leg, id, { codigo: null })
    else if (id === titularId) {
      const mio = useBilleteStore.getState().datos[leg]
      if (mio?.codigo) useBilleteStore.getState().poner(tripId, leg, { ...mio, codigo: null })
    }
    if (id === titularId) setTarjetas((t) => ({ ...t, [k]: null }))
    else setOtros((o) => ({ ...o, [k]: { ...o[k], [id]: { ...o[k][id], codigo: null } } }))
  }
  /** (V129y §4) Sin pase el papel solo se guarda; pero una tarjeta de embarque se sabe gratis (su QR): no es la reserva y no se guarda como tal. */
  const [esTarjeta, setEsTarjeta] = useState(false)
  const guardarSinPase = async (leg: 'arrival' | 'departure', f: File) => {
    if (nombre === 'vuelo') {
      const { leerCodigosEnElMovil, leerBCBP: bcbp } = await import('../../../lib/billeteLeer')
      const leido = await leerCodigosEnElMovil(f).catch(() => null)
      if (leido?.conCodigo && leido.codigos.some((c) => bcbp(c.texto))) return setEsTarjeta(true)
    }
    await guardarReservaDelVuelo(leg, f)
  }
  const marcadosEn = (k: 'ida' | 'vuelta'): string[] => {
    const ids = grupo && !grupo.solo ? grupo.marcados(k) : []
    return ids.length > 0 ? ids : [titularId]
  }
  const guardar = () => {
    if (!puedeGuardar) return
    // Antes de guardar: a quién hay que escribirle lo suyo (solo a los marcados).
    const deLosDemas = (['ida', 'vuelta'] as const).flatMap((k) => (puesto(k) ? Object.entries(otros[k]).filter(([id]) => marcadosEn(k).includes(id)).map(([id, cambios]) => ({ k, id, cambios })) : []))
    const salida = (k: 'ida' | 'vuelta'): LadoGuardado => ({ hora: borrador[k].hora ?? '', punto: borrador[k].punto, fecha: borrador[k].fecha, puesto: puesto(k), codigo: nombre === 'vuelo' ? borrador[k].codigo.toUpperCase() : borrador[k].codigo, compania: nombre === 'vuelo' ? aerolineaDe(borrador[k].compania, borrador[k].codigo) : borrador[k].compania, ...escalasAGuardar(k), localizador: borrador[k].localizador, terminal: borrador[k].terminal, asiento: borrador[k].asiento, coche: borrador[k].coche, embarque: borrador[k].embarque, puerta: borrador[k].puerta, equipaje: borrador[k].equipaje || (equipajeLeido?.[titularId] ?? ''), equipajeReserva: lados[k].extras?.equipajeReserva === undefined ? undefined : borrador[k].equipajeReserva, codigoTarjeta: tarjetas[k], matricula: borrador[k].matricula, altura: borrador[k].altura })
    // (V129y §2) Y el equipaje que la reserva dice de cada uno, a su fila.
    for (const k of ['ida', 'vuelta'] as const) {
      if (!puesto(k)) continue
      for (const id of marcadosEn(k)) {
        const suyo = equipajeLeido?.[id]
        if (!suyo || id === titularId) continue
        const ya = deLosDemas.find((x) => x.k === k && x.id === id)
        if (ya) ya.cambios = { equipaje: suyo, ...ya.cambios }
        else deLosDemas.push({ k, id, cambios: { equipaje: suyo } })
      }
    }
    onGuardar(salida('ida'), salida('vuelta'))
    for (const x of deLosDemas) guardarLoDePersona(tramoDe(x.k), x.id, x.cambios)
  }
  // (V133d §2) De qué medio es esta hoja: el papel de otra cosa (una entrada, un hotel) se manda a la suya.
  const nombreDeMedio = lados[lado].extras?.nombre
  const bloqueDeLaHoja = nombreDeMedio === 'tren' ? 'tren' : nombreDeMedio === 'autobús' ? 'bus' : nombreDeMedio === 'ferry' ? 'ferry' : lados[lado].coche ? 'coche' : 'vuelo'
  const pestanas = (['ida', 'vuelta'] as const).filter((k) => lados[k].activo)
  const campo = 'h-12 w-full rounded-[14px] campo-marmol px-3.5 text-[15px] text-text outline-none focus:border-text/50'
  /** (V116b) Dónde está lo que falta, para marcarlo al tocar [Guardar] apagado (nunca una frase de una hora concreta encima del botón). */
  const ladoQueFalta = faltaPunto ?? faltaHora ?? (['ida', 'vuelta'] as const).find((k) => puesto(k) && campoSinRellenar(k)) ?? lado
  const loQueFalta = (): string[] => {
    const k = ladoQueFalta
    const x = borrador[k]
    const c = con[k]
    const vacio = (t: string | null | undefined): boolean => !(t ?? '').trim()
    const salida: string[] = []
    const si = (cond: unknown, selector: string) => cond && salida.push(selector)
    if (suelto) {
      si(!x.fecha, '[data-extra-dias]')
      si(!x.otraHora, '[data-extra-hora]')
      si(vacio(x.otroPunto), '[data-extra-campo="origen"]')
      si(vacio(x.punto), '[data-extra-campo="destino"]')
      return salida
    }
    si(!x.hora, '[data-mi-vuelo-campo-hora]')
    si(lados[k].puntoObligatorio && lados[k].puntos.length > 1 && !x.punto, '[data-mi-vuelo-punto-lista]')
    if (lados[k].extras && escalas) {
      if (!c.con) {
        si(vacio(x.otroPunto), '[data-mi-vuelo-otro-punto]')
        si(!x.otraHora, '[data-mi-vuelo-otra-hora]')
      } else {
        c.otros.forEach((e, i) => {
          si(!e.salida, `[data-escala="${i}"] [data-escala-salida]`)
          si(!e.llegada, `[data-escala="${i}"] [data-escala-llegada]`)
        })
        si(vacio(c.ciudad) && vacio(k === 'ida' ? c.otros[c.otros.length - 1]?.a : ''), '[data-escala-ciudad]')
        si(!c.horaEscala, '[data-mi-vuelo-otra-hora]')
      }
    }
    return salida
  }
  const pie = (
    <>
      <button
        type="button"
        onClick={guardar}
        disabled={!puedeGuardar}
        data-mi-vuelo-guardar
        data-guardar-vuelo={datos}
        data-guardar-extra={suelto?.tipo}
        className="h-[54px] w-full rounded-full btn-champan text-[16px] font-bold transition-transform active:scale-[.98] disabled:opacity-40"
      >
        {l.cabecera?.boton ?? textoGuardar}
      </button>
      <AyudaDeGuardar falta={!puedeGuardar} faltan={loQueFalta} alTocar={() => setLado(ladoQueFalta)} />
    </>
  )
  const tituloDeLado = (texto: string, nota: 'opcional' | 'obligatoria' | null) => (
    <div className="flex items-baseline">
      <span style={{ font: "700 14.5px 'Geist'", color: '#1C2230' }}>
        {texto}
        {nota === 'obligatoria' && <Asterisco />}
      </span>
    </div>
  )
  // (10S6) «Llegas a» hacía pensar en Roma: el lado de fuera de la vuelta es «Aeropuerto de llegada» (estación, puerto); el de la ida sigue siendo «Sales de».
  const sale = lado === 'ida' ? 'Sales de' : `${l.etiquetaPunto} de llegada`
  /* El lado de fuera (Barcelona): casilla en blanco para escribir, opcional. La app no propone nada. */
  const bloqueOtroPunto = (
    <div className="flex flex-col gap-3" data-mi-vuelo-otro-lado>
      {tituloDeLado(sale, 'obligatoria')}
      <input
        value={b.otroPunto}
        onChange={(e) => cambia(lado, { otroPunto: e.target.value })}
        maxLength={60}
        autoComplete="off"
        aria-label={sale}
        placeholder={l.extras?.otroPuntoEjemplo ?? ''}
        data-mi-vuelo-otro-punto
        className="h-[54px] w-full min-w-0 rounded-[15px] campo-marmol px-3.5 text-[15px] font-medium text-text outline-none placeholder:font-normal placeholder:text-text/35 focus:border-text/50"
        style={{ borderColor: 'rgba(28,34,48,.12)' }}
      />
    </div>
  )
  /* (10S6) La hora, siempre igual en toda la app: la casilla abre la hoja de la hora desde abajo (✓ guarda, papelera quita, tocar fuera guarda). Vacía: hora de ejemplo en gris y el reloj, sin raya. */
  const claseCaja = 'flex h-[54px] w-full items-center justify-between rounded-[15px] campo-marmol px-3.5 text-left'
  const campoHoraRoma = (
    <div data-mi-vuelo-campo-hora>
      <CampoDeHora valor={b.hora} onChange={(h) => h && cambia(lado, { hora: h })} titulo={l.llega ? 'Hora de llegada' : 'Hora de salida'} etiqueta={l.llega ? 'Llega a las' : 'Sale a las'} ejemplo={HORA_DE_SERIE[lado]} quitable={false} className={claseCaja} datos="roma" />
    </div>
  )
  const campoHoraOtra = (
    <div data-mi-vuelo-otra-hora>
      <CampoDeHora valor={b.otraHora} onChange={(h) => cambia(lado, { otraHora: h })} titulo={lado === 'ida' ? 'Hora de salida' : 'Hora de llegada'} etiqueta={<>{lado === 'ida' ? 'Sale a las' : 'Llega a las'}<Asterisco /></>} ejemplo={lado === 'ida' ? '08:30' : '20:35'} quitable={false} className={claseCaja} datos="otra" />
    </div>
  )
  /* El lado de Roma: Fiumicino o Ciampino (o Termini y Tiburtina, o el puerto) en cuadrados. */
  const bloquePuntoRoma = (
    <div className="flex flex-col gap-3" data-mi-vuelo-punto-lista>
      {tituloDeLado(`${l.etiquetaPunto} de ${l.llega ? 'llegada' : 'salida'}`, l.puntoObligatorio ? 'obligatoria' : null)}
      <div className="flex gap-2">
        {l.puntos.map((p) => {
          const activa = (b.punto ?? (l.puntos.length === 1 ? p : null)) === p
          return (
            <button
              key={p}
              type="button"
              aria-pressed={activa}
              data-mi-vuelo-punto-opcion={p}
              onClick={() => cambia(lado, { punto: p })}
              className="flex h-[54px] flex-1 items-center justify-center gap-1.5 rounded-[16px] px-2 text-[15px] font-semibold"
              style={activa ? { background: '#1C2230', color: '#FBF3E2', border: '1px solid #1C2230' } : { background: '#FFFDF8', border: '1px solid rgba(28,34,48,.14)', color: '#1C2230' }}
            >
              {activa && <Icono nombre="hecho" size={15} grosor={2.6} style={{ color: '#F3D88F' }} />}
              {aeropuertos[p] ? (
                <span className="flex min-w-0 flex-col leading-tight">
                  <span data-punto-codigo>{nombreDelDestino.split(',')[0]!.trim()} ({aeropuertos[p]!.iata})</span>
                  <span className="truncate text-[11px] font-medium opacity-65" data-punto-nombre>{aeropuertos[p]!.nombre}</span>
                </span>
              ) : p}
            </button>
          )
        })}
      </div>
    </div>
  )
  const divisor = l.extras ? (
    <div className="flex items-center gap-2.5 py-px" aria-hidden="true" data-mi-vuelo-medio>
      <span className="h-px flex-1" style={{ background: 'rgba(28,34,48,.16)' }} />
      <span className="flex h-7 w-7 items-center justify-center rounded-full" style={{ background: '#FFFDF8', border: '1.5px solid #B58A2E', color: '#1C2230' }}>
        <Icono nombre={l.extras.icono} size={15} style={{ transform: l.extras.icono === 'avion' ? 'rotate(45deg)' : undefined }} />
      </span>
      <span className="h-px flex-1" style={{ background: 'rgba(28,34,48,.16)' }} />
    </div>
  ) : null
  // (V113p) El aviso del pase ya NO va dentro de esta hoja: está en el bloque «Llegada y vuelta» de RESERVAS, debajo del billete de la vuelta (`AvisoDelPaseEnBloque`).
  const lineaPase = null
  // ── (V105a) Directo / Con escala ──────────────────────────────────────────
  const c = con[lado]
  const nombre = l.extras?.nombre ?? 'vuelo'
  const Nombre = nombre.charAt(0).toUpperCase() + nombre.slice(1)
  const conEscala = Boolean(escalas && l.extras && c.con)
  const esIda = lado === 'ida'
  const ciudadDestino = ciudadSola(escalas?.destino ?? '')
  const compania = l.extras?.etiquetaCompania ?? 'Aerolínea'
  const esVueloAqui = nombre === 'vuelo'
  // (V125e §3) Al escribir el número, la aerolínea se pone sola, bien escrita.
  const conNumero = (x: { compania?: string; codigo?: string }, antes: { compania: string; codigo: string }) => {
    if (!esVueloAqui || x.codigo === undefined) return x
    const codigo = x.codigo.toUpperCase()
    // (V131a §11) Al momento: con las 2 letras sale; al borrar o dejar de coincidir, se quita.
    return { ...x, codigo, compania: companiaAlEscribirElNumero(antes, codigo) }
  }
  /** (V131a §11) Con un solo carácter, las que empiezan así, para tocar una. */
  const listaPorLetra = (codigo: string, poner: (x: { codigo: string }) => void) => {
    const lista = esVueloAqui ? companiasQueEmpiezan(codigo) : []
    return lista.length === 0 ? null : (
      <div className="flex flex-wrap gap-1.5" data-aerolineas-por-letra>
        {lista.map((c) => (
          <button key={c.codigo} type="button" onClick={() => poner({ codigo: c.codigo })} data-aerolinea-por-letra={c.codigo} className="rounded-full border-none px-3 py-2 text-[13px] font-semibold text-text" style={{ background: '#FBF1DC' }}>
            {c.codigo} · {c.nombre}
          </button>
        ))}
      </div>
    )
  }
  const casillasVuelo = (valores: { compania: string; codigo: string }, poner: (x: { compania?: string; codigo?: string }) => void, dato: string) => (
    <div className="flex flex-col gap-2">
    <div className="flex gap-2.5">
      <Casilla rotulo={compania} valor={valores.compania} onChange={(v) => poner({ compania: v })} ejemplo={esVueloAqui ? 'Ej. Vueling' : suelto?.tipo === 'ferry' ? 'Fred. Olsen' : suelto?.tipo === 'tren' ? 'Iryo' : suelto?.tipo === 'bus' ? 'Alsa' : ''} max={40} dato={{ 'data-vuelo-compania': dato, ...(suelto ? { 'data-extra-campo': 'compania' } : {}) }} />
      <Casilla rotulo={`Nº de ${nombre}`} valor={valores.codigo} onChange={(v) => poner(conNumero({ codigo: v }, valores))} ejemplo={esVueloAqui ? 'Ej. VY 6100' : ''} max={20} dato={{ 'data-vuelo-codigo': dato, ...(suelto ? { 'data-extra-campo': 'numero' } : {}) }} />
    </div>
    {listaPorLetra(valores.codigo, (x) => poner(conNumero(x, valores)))}
    </div>
  )
  // (V125e §4, Design «menos campos obligatorios») En un vuelo directo, arriba solo el número, con la aerolínea debajo en gris; «Aerolínea» va en «Más datos».
  const principalVuelo = esVueloAqui ? (
    <div className="flex flex-col gap-2">
      <div className="flex">
        <Casilla rotulo="Nº de vuelo" valor={b.codigo} onChange={(v) => cambia(lado, conNumero({ codigo: v }, b))} ejemplo="Ej. VY1802" max={20} dato={{ 'data-vuelo-codigo': 'principal' }} />
      </div>
      {listaPorLetra(b.codigo, (x) => cambia(lado, conNumero(x, b)))}
      {b.compania.trim() && (
        <span className="flex items-center gap-2 px-1" data-aerolinea-sola style={{ font: "600 13px 'Geist'", color: 'rgba(28,34,48,.55)' }}>
          <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full" style={{ background: '#F6EEDD', color: '#8E6820' }}><Icono nombre="avion" size={12} /></span>
          {b.compania}
        </span>
      )}
    </div>
  ) : casillasVuelo({ compania: b.compania, codigo: b.codigo }, (x) => cambia(lado, x), 'principal')
  const cambiaOtro = (i: number, x: Partial<TramoDeEscala>) => cambiaCon(lado, { otros: c.otros.map((e, j) => (j === i ? { ...e, ...x } : e)) })
  // (V129x §1) Quitar una escala pregunta antes; después no hay [Deshacer].
  const quitarOtro = (i: number) => {
    const origen = c.otros[i]?.origen
    if (origen != null) escalas?.quitarYa?.(lado, origen)
    const otros = c.otros.filter((_, j) => j !== i).map((e) => (origen != null && e.origen != null && e.origen > origen ? { ...e, origen: e.origen - 1 } : e))
    cambiaCon(lado, otros.length ? { otros } : { otros, con: false })
  }
  // La cadena: de dónde sale cada vuelo si no se escribe.
  const salePorDefecto = (i: number): string => (i > 0 ? c.otros[i - 1].a.trim() : esIda ? (escalas?.casaEtiqueta ?? '') : c.ciudad.trim())
  const cabeceraDeVuelo = (kicker: string, titulo: string, papelera?: () => void) => (
    <div className="flex items-end justify-between gap-2">
      <span className="flex min-w-0 flex-col gap-[3px]">
        <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#8E6820' }} data-escala-titulo>{kicker}</span>
        <span className="[overflow-wrap:anywhere]" style={{ font: "700 17px 'Geist'", color: '#1C2230' }} data-escala-trayecto>{titulo}</span>
      </span>
      {papelera && (
        <span className="-mb-1.5 -mr-2 flex-none" data-escala-quitar>
          <PapeleraRoja onClick={papelera} boton="Sí, quitar" etiqueta="Quitar la escala" que={`tu escala ${esIda ? 'de la ida' : 'de la vuelta'}`} datos="escala-hoja" />
        </span>
      )}
    </div>
  )
  /** (V129z §6) «Barcelona → Roma» en códigos con lo que se sabe de cada lado: «BCN → FCO». */
  const rutaEnCodigos = (texto: string): string => {
    const [de, a] = texto.split(' → ')
    if (!de || !a) return texto
    const esIda = lado === 'ida'
    const casa = b.otroPunto.trim() || l.extras?.otroPuntoPorDefecto || (esIda ? de : a)
    const ciudad = esIda ? a : de
    const alli = b.punto ? `${ciudadSola(ciudad)} (${b.punto})` : ciudad
    return esIda ? `${codigoDeLado(casa)} → ${codigoDeLado(alli)}` : `${codigoDeLado(alli)} → ${codigoDeLado(casa)}`
  }
  const tituloDeTrayecto = (de: string, a: string): string => {
    const x = ciudadSola(de)
    const y = ciudadSola(a)
    return x && y ? `${x} → ${y}` : x ? `Desde ${x}` : y ? `Hacia ${y}` : `Siguiente ${nombre}`
  }
  const otroVuelo = (i: number, numero: number, ultimo: boolean) => {
    const e = c.otros[i]
    const de = e.de.trim() || salePorDefecto(i)
    const llegaACasa = !esIda && ultimo
    const a = e.a.trim() || (llegaACasa ? (escalas?.casaEtiqueta ?? '') : '')
    return (
      <div key={`otro-${i}`} className="flex flex-col gap-2.5" data-escala={i}>
        {cabeceraDeVuelo(ultimo ? `ÚLTIMO ${nombre.toUpperCase()}` : `${nombre.toUpperCase()} ${numero}`, llegaACasa ? 'Llegas a casa' : tituloDeTrayecto(de, a), () => quitarOtro(i))}
        {casillasVuelo(e, (x) => cambiaOtro(i, x), String(i))}
        <div className="flex gap-2.5">
          <Casilla obligatoria rotulo="Sale de" valor={e.de} onChange={(v) => cambiaOtro(i, { de: v })} ejemplo={salePorDefecto(i) || 'Se rellena solo'} dato={{ 'data-escala-de': '' }} />
          <Casilla obligatoria rotulo="Llega a" valor={e.a} onChange={(v) => cambiaOtro(i, { a: v })} ejemplo={llegaACasa ? (escalas?.casaEtiqueta ?? '') : '¿Dónde haces escala?'} dato={{ 'data-escala-a': '' }} />
        </div>
        <div className="flex gap-2.5">
          <div className="min-w-0 flex-1" data-escala-salida>
            <CampoDeHora valor={e.salida} onChange={(h) => cambiaOtro(i, { salida: h })} titulo="Hora de salida" etiqueta={<>Sale a las<Asterisco /></>} ejemplo="08:30" className={CAJA_HORA} quitable={false} datos={`escala-${i}-salida`} />
          </div>
          <div className="min-w-0 flex-1" data-escala-llegada>
            <CampoDeHora valor={e.llegada} onChange={(h) => cambiaOtro(i, { llegada: h })} titulo="Hora de llegada" etiqueta={<>Llega a las<Asterisco /></>} ejemplo="10:45" className={CAJA_HORA} quitable={false} datos={`escala-${i}-llegada`} />
          </div>
        </div>
      </div>
    )
  }
  const anadirEscala = c.otros.length < MAX_ESCALAS && (
    <button
      type="button"
      onClick={() => {
        const nuevo: Otro = { ...escalaVacia(), origen: null }
        cambiaCon(lado, { otros: esIda ? [...c.otros, nuevo] : [...c.otros.slice(0, -1), nuevo, ...c.otros.slice(-1)] })
      }}
      data-anadir-escala={lado}
      className="zona-toque flex h-[46px] w-full flex-none items-center justify-center rounded-full bg-transparent text-[14.5px] font-semibold"
      style={{ border: '1.5px dashed #B58A2E', color: '#6E5018' }}
    >
      + Añadir otra escala
    </button>
  )
  const malo = conEscala ? vueloQueNoCuadra(horasDe(lado, ordenados(lado))) : null
  const avisoHoras = malo != null && (
    <div data-vuelo-horas-no-cuadran>
      {/* (V106d) La misma fila que todos los avisos de «no cuadra». */}
      <FilaQueNoCuadra titulo="Revisa las horas" detalle={`El ${nombre} ${malo + 1} sale antes de que llegue el ${nombre} ${malo}.`} datos="vuelo-escalas" />
    </div>
  )
  const vuelosConEscala = conEscala && (
    <div className="mt-5 flex flex-col gap-3" data-mi-vuelo-lados={lado} data-escalas={lado}>
      {esIda ? (
        <>
          {c.otros.map((_, i) => otroVuelo(i, i + 1, false))}
          {anadirEscala}
          {divisor}
          <div className="flex flex-col gap-2.5" data-vuelo-principal>
            {cabeceraDeVuelo(`ÚLTIMO ${nombre.toUpperCase()}`, ciudadDestino ? `Llegas a ${ciudadDestino}` : 'Llegada')}
            {principalVuelo}
            <div className="flex gap-2.5">
              <Casilla obligatoria rotulo="Sale de" valor={c.ciudad} onChange={(v) => cambiaCon(lado, { ciudad: v })} ejemplo={c.otros[c.otros.length - 1]?.a.trim() || 'Se rellena solo'} dato={{ 'data-escala-ciudad': '' }} />
              <div className="min-w-0 flex-1" data-mi-vuelo-otra-hora>
                <CampoDeHora valor={c.horaEscala} onChange={(h) => cambiaCon(lado, { horaEscala: h })} titulo="Hora de salida" etiqueta={<>Sale a las<Asterisco /></>} ejemplo="09:55" quitable={false} className={CAJA_HORA} datos="otra" />
              </div>
            </div>
          </div>
          {bloquePuntoRoma}
          {tituloDeLado('Llega a las', 'obligatoria')}
          {campoHoraRoma}
        </>
      ) : (
        <>
          <div className="flex flex-col gap-2.5" data-vuelo-principal>
            {cabeceraDeVuelo(`${nombre.toUpperCase()} 1`, ciudadDestino ? `Sales de ${ciudadDestino}` : 'Salida')}
            {principalVuelo}
            {bloquePuntoRoma}
            <div className="flex">
              <Casilla obligatoria rotulo="Llega a" valor={c.ciudad} onChange={(v) => cambiaCon(lado, { ciudad: v })} ejemplo="¿Dónde haces escala?" dato={{ 'data-escala-ciudad': '' }} />
            </div>
            {tituloDeLado('Sale a las', 'obligatoria')}
            <div className="flex gap-2.5">
              <div className="min-w-0 flex-1" data-mi-vuelo-campo-hora>
                <CampoDeHora valor={b.hora} onChange={(h) => h && cambia(lado, { hora: h })} titulo="Hora de salida" etiqueta="Sale a las" ejemplo={HORA_DE_SERIE[lado]} quitable={false} className={CAJA_HORA} datos="roma" />
              </div>
              <div className="min-w-0 flex-1" data-mi-vuelo-otra-hora>
                <CampoDeHora valor={c.horaEscala} onChange={(h) => cambiaCon(lado, { horaEscala: h })} titulo="Hora de llegada" etiqueta={<>Llega a las<Asterisco /></>} ejemplo="18:25" quitable={false} className={CAJA_HORA} datos="otra" />
              </div>
            </div>
          </div>
          {c.otros.slice(0, -1).map((_, i) => otroVuelo(i, i + 2, false))}
          {anadirEscala}
          {divisor}
          {c.otros.length > 0 && otroVuelo(c.otros.length - 1, c.otros.length + 1, true)}
        </>
      )}
      {avisoHoras}
      {lineaPase}
    </div>
  )
  /* La tarjeta «Vuelo de ida» con [Directo | Con escala]. */
  const tarjetaTipo = escalas && l.extras && (
    <div className="mt-4 flex flex-col gap-3 rounded-[22px] p-3.5" data-vuelo-tipo={conEscala ? 'escala' : 'directo'} style={{ background: 'linear-gradient(160deg,#FFFDF8,#FBF3E2)', border: '1.5px solid rgba(181,138,46,.55)', boxShadow: '0 10px 20px -16px rgba(110,80,24,.6)' }}>
      <div className="flex items-center gap-2.5">
        <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full" style={{ background: '#1C2230', color: '#F3D88F' }}>
          <Icono nombre={l.extras.icono} size={17} style={{ transform: l.extras.icono === 'avion' ? 'rotate(45deg)' : undefined }} />
        </span>
        <span style={{ font: "700 17px 'Geist'" }}>
          {Nombre} de {lado}
        </span>
      </div>
      <div role="tablist" className="flex rounded-full p-1" style={{ background: '#F1E7D4' }}>
        {(
          [
            ['directo', 'Directo', !c.con],
            ['escala', 'Con escala', c.con],
          ] as const
        ).map(([id, texto, activa]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activa}
            data-vuelo-con={id}
            onClick={() => {
              if (activa) return
              if (id === 'directo') cambiaCon(lado, { con: false })
              else ponerConEscala(lado)
            }}
            className="h-10 flex-1 rounded-full border-none text-[15px]"
            style={activa ? { background: '#1C2230', color: '#FFFDF8', fontWeight: 700, boxShadow: '0 6px 12px -8px rgba(14,21,48,.8)' } : { background: 'transparent', color: '#5F6470', fontWeight: 600 }}
          >
            {texto}
          </button>
        ))}
      </div>
    </div>
  )
  /* (V113q, Design A) «Vuelo directo» con «+ Añadir escala» a la derecha, discreto: al tocarlo sale el bloque de escala de siempre (con «Con escala» puesto); si se vuelve a «Directo», vuelve la fila fina. */
  const filaDirecta = escalas && l.extras && !c.con && (
    <div className="mt-4 flex h-[52px] items-center justify-between rounded-[18px] campo-marmol px-4" data-vuelo-tipo="directo">
      <span style={{ font: "500 15px 'Geist'", color: '#1C2230' }}>{Nombre} directo</span>
      <button type="button" onClick={() => ponerConEscala(lado)} data-vuelo-con="escala" className="zona-toque border-none bg-transparent p-0" style={{ font: "500 13.5px 'Geist'", color: 'rgba(28,34,48,.55)' }}>
        + Añadir escala
      </button>
    </div>
  )
  /* (V113q; V123f §1) «Más datos», plegado, lo común del vuelo: terminal, hora de embarque, puerta y localizador (en tren, autobús y ferry, andén y nº de reserva). Escribir es gratis: sin candados. */
  const esVuelo = nombre === 'vuelo'
  const conCocheMas = Boolean(l.extras?.conCoche)
  const masDatosBloque = l.extras && (
    <div ref={masRef} className="mt-2" data-mas-datos={masAbierto ? 'abierto' : 'cerrado'}>
      <TituloDeSeccion datos="mas-datos">Más datos</TituloDeSeccion>
      <div className="mt-3 rounded-[22px] p-3" style={{ background: 'linear-gradient(160deg,#FFFDF8,#FBF3E2)', border: '1.5px solid rgba(181,138,46,.45)' }}>
        <button type="button" onClick={() => setMasAbierto((a) => !a)} aria-expanded={masAbierto} data-mas-datos-boton className="zona-toque flex w-full items-center gap-3 border-none bg-transparent p-1 text-left">
          {!masAbierto && (
            <span aria-hidden="true" className="flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full" style={{ border: '1.5px solid rgba(181,138,46,.6)', color: '#8E6820' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            </span>
          )}
          <span className="flex min-w-0 flex-1 flex-col">
            <span style={{ font: "700 16px 'Geist'", color: '#1C2230' }}>Más datos</span>
            {!masAbierto && <span style={{ font: "400 12.5px/1.35 'Geist'", color: 'rgba(28,34,48,.55)' }}>{esVuelo ? 'Aerolínea, terminal, localizador, embarque y puerta' : nombre === 'tren' ? 'Andén, nº de reserva y altura' : 'Andén y nº de reserva'}</span>}
          </span>
          <span aria-hidden="true" className="flex-none" style={{ color: 'rgba(28,34,48,.55)', transform: masAbierto ? 'rotate(180deg)' : undefined }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
          </span>
        </button>
        {masAbierto && (
          <div className="mt-3 flex flex-col gap-2.5" data-mas-datos-campos>
            {esVuelo && !conEscala && (
              <div className="flex flex-col gap-1.5" data-mas-datos-campo="aerolinea">
                <div className="flex">
                  <Casilla rotulo="Aerolínea" valor={b.compania} onChange={(v) => cambia(lado, { compania: v })} ejemplo="Ej. Vueling" max={40} dato={{ 'data-vuelo-compania': 'principal' }} />
                </div>
                {sugerirAerolineas(b.compania).map((n) => (
                  <button key={n} type="button" onClick={() => cambia(lado, { compania: n })} data-aerolinea-sugerida={n} className="flex items-center gap-2 rounded-[14px] border-none px-3 py-2.5 text-left" style={{ background: '#FBF1DC', font: "600 14.5px 'Geist'", color: '#1C2230' }}>
                    <span style={{ color: '#8E6820', display: 'inline-flex' }}><Icono nombre="avion" size={13} /></span>
                    {n}
                  </button>
                ))}
                <span className="px-1" style={{ font: "400 12px/1.35 'Geist'", color: 'rgba(28,34,48,.55)' }}>Solo si el número de vuelo no la reconoce.</span>
              </div>
            )}
            {esVuelo && (
              <div className="flex gap-2.5">
                <Casilla mayusculas rotulo="Terminal" valor={b.terminal} onChange={(v) => cambia(lado, { terminal: v })} ejemplo="Ej. T1" max={20} dato={{ 'data-mas-datos-campo': 'terminal' }} />
                <div className="min-w-0 flex-1" data-mas-datos-campo="embarque">
                  <CampoDeHora valor={b.embarque} onChange={(h) => cambia(lado, { embarque: h })} titulo="Hora de embarque" etiqueta="Embarque" ejemplo="07:50" textoVacio="Ej. 07:50" className={CAJA_HORA} datos="embarque" />
                </div>
              </div>
            )}
            <div className="flex gap-2.5">
              <Casilla mayusculas rotulo={esVuelo ? 'Puerta' : 'Andén'} valor={b.puerta} onChange={(v) => cambia(lado, { puerta: v })} ejemplo={esVuelo ? 'Ej. B12' : 'Ej. 5'} max={20} dato={{ 'data-mas-datos-campo': 'puerta' }} />
              <Casilla rotulo={esVuelo ? 'Localizador' : 'Nº de reserva'} valor={b.localizador} onChange={(v) => cambia(lado, { localizador: v })} ejemplo="Ej. K7Q2XM" max={20} dato={{ 'data-mas-datos-campo': 'localizador', ...(suelto ? { 'data-extra-campo': 'localizador' } : {}) }} />
            </div>
            {nombre === 'tren' && (
              <div className="flex">
                <Casilla rotulo="Altura / Piso" valor={b.altura} onChange={(v) => cambia(lado, { altura: v })} ejemplo="Ej. Piso de arriba" max={30} dato={{ 'data-mas-datos-campo': 'altura', ...(suelto ? { 'data-extra-campo': 'altura' } : {}) }} />
              </div>
            )}
            {/* (V133d) Lo que solo tiene un transporte suelto: el vehículo del ferry y, sin cuenta todavía (sin filas), el coche y el asiento. */}
            {suelto?.tipo === 'ferry' && (
              <div className="flex">
                <Casilla mayusculas rotulo="Vehículo a bordo" valor={b.matricula} onChange={(v) => cambia(lado, { matricula: v })} ejemplo="Matrícula" max={20} dato={{ 'data-mas-datos-campo': 'matricula', 'data-extra-campo': 'matricula' }} />
              </div>
            )}
            {suelto && !suelto.filas && (
              <div className="flex gap-2.5">
                {suelto.tipo !== 'ferry' && <Casilla mayusculas rotulo="Coche" valor={b.coche} onChange={(v) => cambia(lado, { coche: v })} ejemplo="Ej. 003" max={20} dato={{ 'data-extra-campo': 'coche' }} />}
                <Casilla mayusculas rotulo="Asiento" valor={b.asiento} onChange={(v) => cambia(lado, { asiento: v })} ejemplo="Ej. 12A" max={20} dato={{ 'data-extra-campo': 'asiento' }} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
  const conPase = usePaseParaDocumentos() === 'con'
  const subirALaHoja = useRef<((archivo: File) => void) | null>(null)
  // (V132b §1) Tren, autobús y ferry: la reserva subida aquí reparte sus billetes por persona.
  const repartirReservaRef = useRef<((archivo: File) => void) | null>(null)
  const [reservaSubida, setReservaSubida] = useState<{ ida?: boolean; vuelta?: boolean }>({})
  /** (V126a §2, V126b §1) Con pase: el papel rellena la hoja. Si trae tarjetas de embarque, cada una va a la fila de su persona; si es la reserva, sale el aviso de arriba. */
  const rellenarConReserva = async (f: File): Promise<string | HojaDelPapel | null> => {
    if (!leerReserva) return null
    const { leerCodigosEnElMovil } = await import('../../../lib/billeteLeer')
    const codigos = (await leerCodigosEnElMovil(f).catch(() => null))?.codigos.filter((x) => leerBCBP(x.texto)) ?? []
    const gente = useViajeCompartido.getState().gente
    const tripId = useSyncStore.getState().activeTripId
    const yo = gente.find((p) => p.esYo)
    // (V124b §2) Viajando solo, una tarjeta con el nombre de otra persona no se guarda.
    if (gente.length <= 1 && codigos.length > 0) {
      const ajenos = codigos.map((x) => nombreAjenoEnTarjeta(x.texto, yo, tripId))
      if (yo && ajenos.every(Boolean)) return `Esta tarjeta es de ${ajenos[0]}, no de ${(yo.nombre ?? '').trim().toLocaleUpperCase('es-ES') || 'ti'}.`
    }
    const r = await leerReserva(f)
    if (r.hoja) return r.hoja
    if (r.aviso) return r.aviso
    const activos = (['ida', 'vuelta'] as const).filter((k) => r[k] && lados[k].activo)
    // (V131b §2) Si no cuadra el día, la hora o el nº de reserva con lo escrito, se pregunta antes de tocar nada.
    const distintos = activos.flatMap((k) => cambiosDeUnLado(k, { ...borrador[k], fecha: lados[k].hecho || borrador[k].tocado ? borrador[k].fecha : null }, r[k]!, activos.length > 1))
    const usarElPapel = await preguntarSiCambiar('reserva', distintos)
    for (const k of activos) {
      const { localizador, asiento, ...todo } = r[k]!
      const resto = { ...todo }
      // El día lo marcan las fechas del viaje.
      if (lados[k].hecho) delete (resto as { fecha?: unknown }).fecha
      if (!usarElPapel) {
        if ((borrador[k].hora ?? '') !== '') delete (resto as { hora?: unknown }).hora
        if ((borrador[k].otraHora ?? '') !== '') delete (resto as { otraHora?: unknown }).otraHora
      }
      // (V123f) El localizador que ya hay no se sobrescribe. Con tarjetas, el asiento es el de cada persona.
      cambia(k, { ...resto, ...(asiento && codigos.length === 0 ? { asiento } : {}), ...(localizador && (!borrador[k].localizador.trim() || usarElPapel) ? { localizador } : {}) })
      tocar(k)
      const lista = r.escalas?.[k]
      if (escalas && lista?.length) cambiaCon(k, ladoConInicial(k === 'vuelta', lista, escalas.casa, resto.otroPunto ?? borrador[k].otroPunto, resto.otraHora ?? null))
    }
    let aviso: string | null = null
    for (const codigo of codigos) {
      const k = activos.length === 1 ? activos[0] : tramoDelCodigo(codigo.texto, lados.ida.fecha, lados.vuelta.fecha, tramoDe(lado)) === 'arrival' ? 'ida' : 'vuelta'
      const nombre = nombreDeBCBP(codigo.texto)
      const id = gente.length <= 1 ? titularId : duenoDeLaTarjeta(nombre, gente, leerApodos(tripId))?.id
      if (!id || !marcadosEn(k).includes(id)) {
        aviso = `No hemos sabido de quién es la tarjeta${nombre ? ` de ${nombre}` : ''}. Súbela en su fila.`
        continue
      }
      const asiento = leerBCBP(codigo.texto)?.asiento
      ponerDe(k, id, { codigo, ...(asiento ? { asiento } : {}) })
    }
    // (V129o ampliación §2) Si es la reserva (sin tarjetas de embarque), además se guarda en su bloque.
    if (suelto) {
      suelto.guardarPapel(f)
      return aviso
    }
    if (codigos.length === 0) for (const k of activos) void guardarReservaDelVuelo(tramoDe(k), f)
    if (codigos.length === 0 && activos.length > 0) useAvisoDeLaReserva.getState().mostrar(yaEstanTodas(activos.map(tramoDe)))
    return aviso
  }
  return (
    <HojaAbajo titleId="hoja-mi-vuelo" onClose={onClose} capa={110} pie={pie} junto={leerReserva && <SubirEnHoja alProcesar={subirALaHoja} bloque={bloqueDeLaHoja} clave={claveDocumentoDeMedio(lados[lado].extras?.nombre === 'tren' ? 'tren' : lados[lado].extras?.nombre === 'autobús' ? 'bus' : lados[lado].extras?.nombre === 'ferry' ? 'ferry' : 'avion')} leer={rellenarConReserva} />}>
      <div className="contents" data-hoja-reserva-extra={suelto?.tipo}>
      <CabeceraDeFormulario datos={suelto ? { 'data-extra-titulo': '' } : undefined} icono={l.cabecera?.icono ?? (nombre === 'vuelo' ? 'avion' : (l.extras?.icono ?? 'avion'))} kicker={l.cabecera?.kicker ?? (nombre === 'vuelo' ? 'Llegada y vuelta' : `${lado === 'ida' ? 'IDA' : 'VUELTA'} · ${nombre.toUpperCase()}`)} titulo={l.cabecera?.titulo ?? titulo} id="hoja-mi-vuelo" tamano={28} />
      {aviso}
      {pestanas.length > 1 && (
        <div className="mt-4 grid grid-cols-2 gap-2" role="tablist">
          {pestanas.map((k) => {
            const activa = lado === k
            // (10S9) Las pestañas dicen siempre «Ida» y «Vuelta», sin día ni hora; con un ✓ si ese lado ya está puesto.
            const marcada = puesto(k)
            return (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={activa}
                data-mi-vuelo-lado={k}
                data-mi-vuelo-puesto={marcada ? "1" : "0"}
                onClick={() => setLado(k)}
                className="flex h-11 items-center justify-center gap-1.5 rounded-[14px] text-[14px] font-semibold"
                style={activa ? { background: '#1C2230', color: '#F3D88F' } : { background: '#FFFDF8', border: '1px solid rgba(28,34,48,.18)', color: '#1C2230' }}
              >
                {marcada && <Icono nombre="hecho" size={14} grosor={3}  style={{ color: activa ? '#F3D88F' : '#2B7F45' }} />}
                <span>{k === 'ida' ? 'Ida' : 'Vuelta'}</span>
              </button>
            )
          })}
        </div>
      )}
      {bajoPestanas?.(lado)}
      {escalas && l.extras ? (c.con ? tarjetaTipo : filaDirecta) : null}
      {suelto && (
        <div className="mt-5" data-extra-dias>
          <span style={ESTILO_PREGUNTA}>Día<Asterisco /></span>
          <div className="-mx-6 mt-2 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Día de tu reserva" style={{ scrollSnapType: 'x proximity' }}>
            {suelto.dias.map((day) => {
              const elegido = b.fecha === day.valor
              return (
                <button
                  key={day.id}
                  type="button"
                  aria-pressed={elegido}
                  data-dia-cuadrado={day.id}
                  data-elegida={elegido ? '1' : '0'}
                  onClick={() => cambia(lado, { fecha: day.valor })}
                  className="relative flex h-[72px] w-[72px] flex-none flex-col items-center justify-center gap-0.5 rounded-2xl"
                  style={{ scrollSnapAlign: 'start', border: `1px solid ${elegido ? '#1C2230' : 'rgba(181,138,46,.14)'}`, background: elegido ? 'var(--azul-noche-degradado)' : '#FFFDF9', boxShadow: elegido ? '0 12px 20px -14px rgba(14,21,48,.7)' : '0 1px 2px rgba(28,34,48,.05), 0 10px 18px -14px rgba(28,34,48,.3)', color: elegido ? '#F3D88F' : '#1C2230' }}
                >
                  <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.12em', opacity: 0.7 }}>{day.semana}</span>
                  <span style={{ font: "400 26px/1 'Instrument Serif',serif" }}>{day.numero}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
      {l.dias.length > 0 && (
        <div className="mt-5" data-mi-vuelo-dias>
          <span style={ESTILO_PREGUNTA}>{l.llega ? 'Día de llegada' : l.extras ? 'Día de vuelta' : 'Día de salida'}</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {l.dias.map((d) =>
              l.diasFijos ? (
                <span key={d.iso} data-mi-vuelo-dia={d.iso} className="flex w-full items-center gap-3 rounded-[18px] border border-text/15 bg-[#FFFDF8] px-3 py-2.5 text-[15px] font-semibold text-text">
                  <CuadradoFecha semana={new Intl.DateTimeFormat('es-ES', { weekday: 'short' }).format(new Date(`${d.iso}T12:00:00`)).replace('.', '')} numero={Number(d.iso.slice(8, 10))} tam="pequeno" />
                  {d.texto.charAt(0).toUpperCase() + d.texto.slice(1)}
                </span>
              ) : (
                <Pastilla key={d.iso} activa={b.fecha === d.iso} onClick={() => cambia(lado, { fecha: d.iso })} dato={{ 'data-mi-vuelo-dia': d.iso }}>
                  {d.texto.charAt(0).toUpperCase() + d.texto.slice(1)}
                </Pastilla>
              ),
            )}
          </div>
        </div>
      )}
      {l.coche ? (
        // (V123g, Design «Casos raros» 11, T5) En coche o autocaravana solo se pone la hora de salida: sin billete ni QR.
        <div className="mt-5" data-mi-vuelo-campo-hora data-mi-vuelo-coche={lado}>
          <div className="mb-2">{tituloDeLado('Hora de salida', 'obligatoria')}</div>
          <CampoDeHora valor={b.hora} onChange={(h) => h && cambia(lado, { hora: h })} titulo="Hora de salida" etiqueta="Hora de salida" ejemplo="10:00" quitable={false} datos="salida-en-coche" />
        </div>
      ) : conEscala ? (
        vuelosConEscala
      ) : l.extras ? (
        <div className="mt-5 flex flex-col gap-3" data-mi-vuelo-lados={lado}>
          {(escalas || conVuelo) && nombre !== 'viaje en coche' && (
            <>
              <TituloDeSeccion datos="el-vuelo">El {nombre}</TituloDeSeccion>
              {!esVueloAqui && tituloDeLado(`${compania} y ${nombre}`, null)}
              {principalVuelo}
            </>
          )}
          <TituloDeSeccion datos="salida-y-llegada">Salida y llegada</TituloDeSeccion>
          {suelto ? (
            <>
              <div className="flex">
                <Casilla obligatoria rotulo={suelto.tipo === 'ferry' ? 'Sale de' : 'Estación de salida'} valor={b.otroPunto} onChange={(v) => cambia(lado, { otroPunto: v })} ejemplo={suelto.ejemplos.salida} dato={{ 'data-extra-campo': 'origen', 'data-mi-vuelo-otro-punto': '' }} />
              </div>
              <div data-extra-hora data-mi-vuelo-otra-hora>
                <CampoDeHora valor={b.otraHora} onChange={(h) => cambia(lado, { otraHora: h })} titulo="Hora de salida" etiqueta={<>Sale a las<Asterisco /></>} ejemplo="08:30" quitable={false} className={claseCaja} datos={`extra-${suelto.tipo}-hora`} />
              </div>
              {divisor}
              <div className="flex">
                <Casilla obligatoria rotulo={suelto.tipo === 'ferry' ? 'Llega a' : 'Estación de llegada'} valor={b.punto ?? ''} onChange={(v) => cambia(lado, { punto: v })} ejemplo={suelto.ejemplos.llegada} dato={{ 'data-extra-campo': 'destino' }} />
              </div>
              <div data-extra-llegada data-mi-vuelo-campo-hora>
                <CampoDeHora valor={b.hora} onChange={(h) => cambia(lado, { hora: h })} titulo="Hora de llegada" etiqueta="Llega a las" ejemplo="11:15" quitable className={claseCaja} datos={`extra-${suelto.tipo}-llegada`} />
              </div>
            </>
          ) : lado === 'ida' ? (
            <>
              {bloqueOtroPunto}
              {campoHoraOtra}
              {divisor}
              {bloquePuntoRoma}
              {tituloDeLado('Llega a las', 'obligatoria')}
              {campoHoraRoma}
              {lineaPase}
            </>
          ) : (
            <>
              {bloquePuntoRoma}
              {tituloDeLado('Sale a las', 'obligatoria')}
              {campoHoraRoma}
              {lineaPase}
              {divisor}
              {bloqueOtroPunto}
              {campoHoraOtra}
            </>
          )}
        </div>
      ) : (
        <>
        {l.puntos.length > 1 ? (
          <div className="mt-5" data-mi-vuelo-punto-lista>
            <span style={ESTILO_PREGUNTA}>
              {l.llega
                ? `${l.etiquetaPunto} de llegada`
                : `${l.etiquetaPunto} de salida`}
              {l.puntoObligatorio && <Asterisco />}
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {l.puntos.map((p) => {
                const activa = b.punto === p
                return (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={activa}
                    data-mi-vuelo-punto-opcion={p}
                    onClick={() => cambia(lado, { punto: p })}
                    className="flex h-[52px] items-center justify-center gap-1.5 rounded-[16px] px-2 text-[14.5px] font-semibold"
                    style={activa ? { background: '#1C2230', color: '#FBF3E2' } : { background: '#FFFDF8', border: '1px solid rgba(28,34,48,.14)', color: '#1C2230' }}
                  >
                    {activa && <Icono nombre="hecho" size={14} grosor={3} style={{ color: '#E9C77A' }} />}
                    {aeropuertos[p] ? (
                      <span className="flex min-w-0 flex-col leading-tight">
                        <span data-punto-codigo>{nombreDelDestino.split(',')[0]!.trim()} ({aeropuertos[p]!.iata})</span>
                        <span className="truncate text-[11px] font-medium opacity-65" data-punto-nombre>{aeropuertos[p]!.nombre}</span>
                      </span>
                    ) : p}
                  </button>
                )
              })}
            </div>
          </div>
        ) : l.puntoLibre ? (
          <label className="mt-5 flex flex-col gap-1.5">
            <span style={ESTILO_PREGUNTA}>{`${l.etiquetaPunto} de ${lado === 'ida' ? 'llegada' : 'salida'}`}</span>
            <input value={b.punto ?? ''} onChange={(e) => cambia(lado, { punto: e.target.value })} maxLength={40} placeholder={`Aeropuerto de ${nombreDelDestino.split(',')[0]!.trim()}`} autoComplete="off" data-mi-vuelo-punto className={campo} />
          </label>
        ) : null}
        <div className="mt-4" data-mi-vuelo-campo-hora>
          <div className="mb-2">{tituloDeLado(l.llega ? 'Llega a las' : 'Sale a las', 'obligatoria')}</div>
          <CampoDeHora valor={b.hora} onChange={(h) => h && cambia(lado, { hora: h })} titulo={l.llega ? 'Hora de llegada' : 'Hora de salida'} etiqueta={l.llega ? 'Llega' : 'Sale'} ejemplo={HORA_DE_SERIE[lado]} quitable={false} datos="roma" />
        </div>
        </>
      )}
      {suelto ? <div className="mt-5">{suelto.reserva}</div> : l.extras && !l.coche && (
        <LaReservaEnHoja
          key={`reserva-${lado}`}
          tipo="vuelo"
          bloque={bloqueDeLaHoja}
          refId={tramoDe(lado)}
          leer={async () => ({ leida: false })}
          onLeida={() => undefined}
          subirYa={(f) => {
            if (!esVueloAqui) {
              setReservaSubida((r) => ({ ...r, [lado]: true }))
              repartirReservaRef.current?.(f)
            }
            if (conPase && subirALaHoja.current) subirALaHoja.current(f)
            else void guardarSinPase(tramoDe(lado), f)
          }}
        />
      )}
      {esTarjeta && <HojaPapelNoCuadra datos="tarjeta" titulo={TITULO_ES_UNA_TARJETA} gris={GRIS_ES_UNA_TARJETA} onClose={() => setEsTarjeta(false)} />}
      {grupo && !grupo.solo && !l.coche && (
        <div className="mt-5" data-mi-vuelo-quien>
          <TituloDeSeccion datos="quien-va">Quién va</TituloDeSeccion>
          <div className="mt-3">{grupo.quien(lado)}</div>
        </div>
      )}
      {l.extras && (!suelto || suelto.filas) && (
        <TarjetasDeEmbarque
          key={lado}
          puntoDestino={suelto ? null : (borrador[lado].punto ?? (lados[lado].puntos.length === 1 ? lados[lado].puntos[0]! : null))}
          hayReserva={suelto ? suelto.hayReserva : Boolean(reservaSubida[lado]) || docs.some((d) => d.tipo === 'vuelo' && d.refId === tramoDe(lado) && d.clave === 'comun' && d.datos?.archivo)}
          repartirRef={suelto?.filas?.repartirRef ?? repartirReservaRef}
          sueltosRef={suelto?.filas?.sueltosRef}
          guardadoEn={suelto?.filas?.guardadoEn}
          desmarcar={suelto?.filas?.desmarcar ?? (grupo && !grupo.solo && grupo.desmarcar ? (id) => grupo.desmarcar!(id, lado) : undefined)}
          avion={esVuelo}
          medio={nombre}
          conCoche={conCocheMas}
          marcados={marcadosEn(lado)}
          titularId={titularId}
          datosDe={(id) => datosDe(lado, id)}
          poner={(id, cambios) => ponerDe(lado, id, cambios)}
          quitarYa={(id) => quitarTarjetaYa(lado, id)}
          localizadorReserva={borrador[lado].localizador}
          alLeerTodo={suelto ? undefined : (d) => {
            // (V131a §4) La tarjeta se guarda al momento: lo suyo del vuelo (terminal, embarque, puerta) también, sin esperar a [Guardar].
            aplicarLoLeidoDeLaTarjeta(tramoDe(lado), d, null)
            const hay = (v: string | null | undefined) => (v ?? '').trim()
            void preguntarSiCambiar('billete', cambioSi('reserva', 'Localizador', borrador[lado].localizador, d.localizador)).then((si) => {
              if (si && hay(d.localizador)) cambia(lado, { localizador: hay(d.localizador) })
            })
            cambia(lado, {
              ...(hay(d.origen.terminal) ? { terminal: hay(d.origen.terminal) } : {}),
              ...(hay(d.origen.puerta) ? { puerta: hay(d.origen.puerta) } : {}),
              ...(hay(d.horaEmbarque) ? { embarque: hay(d.horaEmbarque) } : {}),
              ...(nombre === 'tren' && hay(d.altura) ? { altura: hay(d.altura) } : {}),
              // (V131b §2) Un localizador distinto del escrito se pregunta (arriba).
              ...(hay(d.localizador) && !hay(borrador[lado].localizador) ? { localizador: hay(d.localizador) } : {}),
              // El mismo número escrito de otra forma («VY6100» y «VY 6100») se queda como está.
              ...(hay(d.numero) && hay(d.numero).replace(/\s/g, '').toUpperCase() !== borrador[lado].codigo.replace(/\s/g, '').toUpperCase() ? { codigo: hay(d.numero) } : {}),
              ...(hay(d.compania) ? { compania: aerolineaDe(hay(d.compania), hay(d.numero) || borrador[lado].codigo) } : {}),
            })
          }}
          grande={{
            titulo: suelto ? ([b.otroPunto, b.punto].filter(Boolean).join(' → ') || titulo) : escalas ? (lado === 'ida' ? `${ciudadSola(escalas.casa)} → ${ciudadSola(escalas.destino)}` : `${ciudadSola(escalas.destino)} → ${ciudadSola(escalas.casa)}`) : esVuelo ? rutaEnCodigos(titulo) : titulo,
            cuando: suelto ? (b.otraHora ?? '') : diaEntero(b.fecha ?? l.fecha),
            vuelta: lado === 'vuelta',
            datos: ([[esVuelo ? 'VUELO' : 'TREN', b.codigo], ['EMBARQUE', b.embarque], ['TERMINAL', b.terminal]] as const).flatMap(([rotulo, v]) => ((v ?? '').trim() ? [{ rotulo, valor: (v ?? '').trim() }] : [])),
          }}
          // (V123f §1) El localizador es uno por reserva: el de la tarjeta solo entra si no hay ninguno.
          alLeer={(codigo) => {
            const loc = leerBCBP(codigo.texto ?? null)?.localizador
            if (loc) setBorrador((p) => (p[lado].localizador.trim() ? p : { ...p, [lado]: { ...p[lado], localizador: loc } }))
          }}
          contexto={suelto ? { kind: 'arrival', fecha: /^\d{4}-/.test(b.fecha ?? '') ? b.fecha : null, numeros: [], otroPunto: b.otroPunto } : { kind: tramoDe(lado), fecha: b.fecha ?? l.fecha, numeros: [b.codigo, ...(conEscala ? c.otros.map((o) => o.codigo) : [])], otroPunto: b.otroPunto, conEscalas: conEscala, personaId: titular, ponerNumero: (n) => { apuntarActualizado(`vuelo:${tramoDe(lado)}`, [{ rotulo: 'vuelo', antes: b.codigo, despues: n }]); cambia(lado, { codigo: n }) } }}
          marcar={grupo && !grupo.solo ? (id) => grupo.marcar(id, lado) : undefined}
          fijarQuienVa={grupo && !grupo.solo ? grupo.fijar : undefined}
          ocupadas={grupo?.ocupadas(lado)}
        />
      )}
      {masDatosBloque}
      {extra && !l.coche && (
        <>
          <div className="mt-6">
            <TituloDeSeccion datos="precio">Precio</TituloDeSeccion>
          </div>
          <div className="mt-3 flex flex-col gap-5" data-mi-vuelo-extra>{typeof extra === 'function' ? extra(lado) : extra}</div>
        </>
      )}
      </div>
    </HojaAbajo>
  )
}

/** (V131b §2) Lo de un lado que el papel contradice: el día, la hora de salida, la de llegada y el localizador. En la ida, la salida es la hora de fuera; en la vuelta, la de aquí. */
function cambiosDeUnLado(k: 'ida' | 'vuelta', escrito: { fecha?: string | null; hora?: string | null; otraHora?: string | null; localizador?: string }, leido: { fecha?: string | null; hora?: string | null; otraHora?: string | null; localizador?: string | null }, los2: boolean) {
  const de = los2 ? ` de la ${k}` : ''
  const salida = k === 'ida' ? 'otraHora' : 'hora'
  const llegada = k === 'ida' ? 'hora' : 'otraHora'
  return [
    ...cambioSi('dia', `Día${de}`, escrito.fecha, leido.fecha).map((c) => ({ ...c, fijo: true })),
    ...cambioSi('hora', `Salida${de}`, escrito[salida], leido[salida], `la ${k} sale`),
    ...cambioSi('hora', `Llegada${de}`, escrito[llegada], leido[llegada], `la ${k} llega`),
    ...cambioSi('reserva', `Localizador${de}`, escrito.localizador, leido.localizador),
  ]
}
