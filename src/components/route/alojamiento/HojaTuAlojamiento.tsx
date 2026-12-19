import { useMemo, useState } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { referenciasDelViaje, type LugarPhoton } from '../../../lib/buscarLugarPhoton'
import { HojaAbajo } from '../reservas/HojaAbajo'
import { EliminarTexto } from '../reservas/BloqueReservas'
import { ConHojaDeEliminar } from '../reservas/BotonesDeReserva'
import { queEliminarAlojamiento } from '../../../lib/queEliminar'
import { precioDeAlojamiento, nochesTexto, type TuAlojamiento } from '../../../lib/tuAlojamiento'
import { TEXTO_TARJETA_PASE_ALOJAMIENTO } from '../../../lib/avisoPaseTextos'
import { DateField } from '../../ui/DateField'
import { addDaysToIso } from '../../../lib/dateRange'
import { nochesEntre } from '../../../lib/reservaAlojamiento'
import { Icono } from '../../ui/Icono'
import { useDineroDeReserva } from '../reservas/DineroDeReserva'
import type { Importe } from '../../../lib/dinero'
import { usePasePintable } from '../../../lib/pago'
import { abrirAvisoPase } from '../../../lib/avisoPase'
import { CandadoRedondo } from '../../pase/Candado'
import { TarjetaOscuraDelPase } from '../../pase/TarjetaOscuraDelPase'
import { BotonComoLlegarAlojamiento } from './BotonComoLlegarAlojamiento'
import { MapaDelAlojamiento, MapaPequenoDelAlojamiento, ListaDeSugerencias, useBusquedaDeLugares, type PuntoAlojamiento } from '../reservas/MapaDelAlojamiento'
import { BOTON_CLARO } from '../../ui/botonesOro'

export interface ZonaParaElegir {
  id: string
  nombre: string
  sub?: string
}

/** Lo que devuelve [Guardar el alojamiento] además del hotel: la zona elegida, la dirección (con pase) y el dinero (para quién, quién pagó). */
export interface DatosDelAlojamiento {
  zona: string | null
  /** La dirección del hotel (solo con pase; null = sin tocar / vacía). */
  direccion: string | null
  para: string[]
  pagado: string[] | null
  solo: boolean
  todos: string[]
  precio: Importe | null
  /** (V45) El punto puesto en el mapa. undefined = no se ha tocado (se conserva el que hubiera). */
  punto?: PuntoAlojamiento | null
}

const ETIQUETA = { font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase' as const, color: 'rgba(28,34,48,.55)' }
/** (V105a) La casilla de siempre de esta hoja: blanca, con su rótulo pequeño dentro. */
const CASILLA = 'flex w-full items-center gap-2.5 rounded-[16px] border border-text/15 bg-white px-3.5 py-2.5 text-left'

/** (V105a; Design «Hoja alojamiento» A) Sin pase, «¿Dónde te alojas?» y «Dirección del hotel» son dos casillas como la del nombre, con su candado pequeño a la derecha: al tocarlas, la página del pase. */
function CasillaConCandado({ rotulo, ejemplo, dato }: { rotulo: string; ejemplo: string; dato: string }) {
  return (
    <button type="button" onClick={() => abrirAvisoPase('alojamiento')} data-alojamiento-candado={dato} className={CASILLA}>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span style={ETIQUETA}>{rotulo}</span>
        <span className="text-[15px] text-text/35">{ejemplo}</span>
      </span>
      <CandadoRedondo diametro={24} datos={`alojamiento-${dato}`} />
    </button>
  )
}

/**
 * LA HOJA «TU ALOJAMIENTO» (Tanda 10N11 §2; `Piezas/Vuelo Reservas` 08, 08o, 08p, 08q), en este orden:
 *   1. «Nombre del hotel» y [Buscar alojamiento].
 *   2. La zona y la dirección. SIN PASE: un bloque pequeño en gris con el candado (¿Dónde te alojas? / Dirección del hotel; al tocarlo, el aviso del pase) y la línea del pase.
 *      CON PASE, la primera vez: la lista de zonas a la vista. Con la zona ya elegida: desplegable cerrado («TU ZONA · Prati» con ✓); al tocarlo se abren las demás. Debajo, «Dirección» y [Cómo llegar a tu alojamiento].
 *   3. «¿Para quién es el alojamiento?», «¿Cuánto ha costado en total?», «¿Quién lo ha pagado?» (todos marcados), la línea de a dónde va el dinero y [Guardar el alojamiento].
 */
export function HojaTuAlojamiento({
  actual,
  zonas = [],
  zonaActual = null,
  direccionActual = null,
  puntoActual = null,
  para = null,
  pagado = null,
  onGuardar,
  onEliminar,
  onBuscar,
  onClose,
  textoGuardar = 'Guardar el alojamiento',
  estanciaInicial = null,
  conNoches = false,
  esExtra = false,
  sinDireccion = false,
}: {
  ciudad?: string
  noches?: number
  actual: TuAlojamiento | null
  zonas?: ZonaParaElegir[]
  zonaActual?: string | null
  direccionActual?: string | null
  /** (V45) El punto del alojamiento ya puesto en el mapa. */
  puntoActual?: PuntoAlojamiento | null
  /** (V45; desde la V109b no hace falta: el mapa sale siempre, con o sin pase) */
  conMapa?: boolean
  para?: readonly string[] | null
  pagado?: readonly string[] | null
  onGuardar: (hotel: TuAlojamiento | null, datos: DatosDelAlojamiento) => void
  onEliminar: () => void
  /** [Buscar alojamiento]: el mapa. */
  onBuscar?: () => void
  onClose: () => void
  textoGuardar?: string
  /** (V109b) Las noches con las que se abre la ficha (las del hotel, o las que faltan si es nuevo). */
  estanciaInicial?: { entrada: string | null; salida: string | null } | null
  /** (V109b) Sale el campo «Noches» (solo si el viaje tiene fechas). */
  conNoches?: boolean
  /** (V109b) Un alojamiento que no es el primero: la zona es del viaje y no se elige aquí. */
  esExtra?: boolean
  /** (V109b) La hoja del invitado (lo suyo): no guarda dirección ni punto, así que no los pide. */
  sinDireccion?: boolean
}) {
  const estadoPase = usePasePintable()
  const conPase = estadoPase === 'con'
  const sinPase = estadoPase === 'sin'
  const conZonas = zonas.length > 0
  const [nombre, setNombre] = useState(actual?.name ?? '')
  const [zona, setZona] = useState<string | null>(zonaActual)
  const [direccion, setDireccion] = useState(direccionActual ?? '')
  const [punto, setPunto] = useState<PuntoAlojamiento | null>(puntoActual)
  const [puntoTocado, setPuntoTocado] = useState(false)
  const [mapaAbierto, setMapaAbierto] = useState(false)
  // (V50) Lo que el viajero ESCRIBE en «O escribe la dirección» (no la dirección guardada de antes): solo eso busca. Photon, al dejar de escribir (≥ 700 ms, ≥ 3 letras), ~1-3 KB por búsqueda; ninguna llamada a Supabase.
  const [consultaDir, setConsultaDir] = useState('')
  const route = useRouteStore((st) => st.route)
  const referencias = useMemo(() => referenciasDelViaje(route), [route])
  const busquedaDir = useBusquedaDeLugares(consultaDir, referencias)
  const elegirSugerencia = (l: LugarPhoton) => {
    setPunto({ lat: l.lat, lng: l.lng, direccion: l.direccion })
    setPuntoTocado(true)
    setDireccion(l.direccion)
    setConsultaDir('')
    busquedaDir.limpiar()
  }
  const [desplegada, setDesplegada] = useState(false)
  const [entrada, setEntrada] = useState(estanciaInicial?.entrada ?? '')
  const [salida, setSalida] = useState(estanciaInicial?.salida ?? '')
  const [nochesTocadas, setNochesTocadas] = useState(false)
  const nochesElegidas = nochesEntre(entrada || null, salida || null)
  const dinero = useDineroDeReserva({ para, pagado, precio: precioDeAlojamiento(actual), marcarTodos: true, pagadoTodos: true })
  const nombreLimpio = nombre.trim()
  const direccionLimpia = direccion.trim()
  const puede = Boolean(nombreLimpio) || (conPase && !esExtra && conZonas && Boolean(zona))
  const todos = zonas.some((z) => z.id === 'nose') ? zonas : [...zonas, { id: 'nose', nombre: 'Aún no lo sé', sub: 'Lo elegiré más tarde' }]
  const elegida = todos.find((z) => z.id === zona) ?? null
  const guardar = () => {
    if (!puede) return
    // (10S7 §5) La reserva del hotel (A2) se conserva al guardar «Tu alojamiento»: solo cambian el nombre y el precio.
    // (V109b) Se conserva todo lo del hotel (reserva, punto propio…); «Noches» solo se guarda si el viajero lo ha tocado (o ya había): por defecto, todo el viaje.
    const estancia = conNoches && entrada && salida && (nochesTocadas || actual?.estancia || (esExtra && !actual)) ? { entrada, salida } : (actual?.estancia ?? null)
    const hotel = nombreLimpio ? { ...(actual ?? {}), name: nombreLimpio, precio: dinero.precio.importe, ...(estancia ? { estancia } : {}) } : null
    const total = dinero.precio.importe
    onGuardar(hotel, {
      // Sin pase no se toca la zona (la dirección sí: es gratis desde la V109b).
      zona: conPase && !esExtra ? zona : zonaActual,
      direccion: direccionLimpia || null,
      para: dinero.paraIds,
      pagado: dinero.paraIds.length > 1 && total ? dinero.pagadoIds : null,
      solo: dinero.solo,
      todos: dinero.gente.map((p) => p.id),
      precio: total,
      punto: puntoTocado ? punto : undefined,
    })
  }

  const tarjetaZona = (z: ZonaParaElegir, onElegir: () => void) => {
    const activa = zona === z.id
    return (
      <button
        key={z.id}
        type="button"
        aria-pressed={activa}
        data-zona-opcion={z.id}
        onClick={onElegir}
        className="flex min-h-[56px] w-full items-center gap-3 rounded-[16px] px-3 py-2 text-left transition-colors"
        style={activa ? { background: '#1C2230', color: '#FBF3E2', border: '1px solid #1C2230' } : { background: '#FFFDF8', color: '#1C2230', border: '1px solid rgba(28,34,48,.12)' }}
      >
        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-[11px]" style={{ background: activa ? 'rgba(243,216,143,.16)' : '#F5E3AE', color: activa ? '#F3D88F' : '#6F4E37' }}>
          <Icono nombre={z.id === 'nose' ? 'info' : 'ubicacion'} size={16} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[14.5px] font-bold leading-tight">{z.nombre}</span>
          {z.sub && (
            <span className="text-[12px] leading-tight" style={{ color: activa ? 'rgba(251,243,226,.75)' : 'rgba(28,34,48,.55)' }}>
              {z.sub}
            </span>
          )}
        </span>
        <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full" style={activa ? { background: '#E9C77A', color: '#1C2230' } : { border: '1.5px solid rgba(28,34,48,.25)' }}>
          {activa && <Icono nombre="hecho" size={13} grosor={3} />}
        </span>
      </button>
    )
  }

  return (
    <HojaAbajo
      titleId="hoja-tu-alojamiento"
      onClose={onClose}
      capa={110}
      pie={
        <>
          <button type="button" onClick={guardar} disabled={!puede} data-guardar-alojamiento className="h-[54px] w-full rounded-full btn-champan text-[16px] font-bold transition-transform active:scale-[.98] disabled:opacity-40">
            {textoGuardar}
          </button>
          {actual && (
            <div className="mt-1 flex justify-center">
              {/* (V86 §1) Borrar siempre pregunta: la hoja de confirmar de siempre. */}
              <ConHojaDeEliminar que={queEliminarAlojamiento()} datos="alojamiento-hoja" onEliminar={onEliminar}>
                {(abrir) => <EliminarTexto texto="Eliminar" onClick={abrir} />}
              </ConHojaDeEliminar>
            </div>
          )}
        </>
      }
    >
      <h2 data-titulo-de-hoja="1" id="hoja-tu-alojamiento" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[26px] leading-none text-text">
        Tu alojamiento
      </h2>
      <label className="mt-5 flex flex-col gap-1.5 rounded-[16px] border border-text/15 bg-white px-3.5 py-2.5">
        <span style={ETIQUETA}>Nombre del hotel</span>
        <input value={nombre} onChange={(event) => setNombre(event.target.value)} maxLength={80} placeholder="Escribe el nombre" autoComplete="off" data-alojamiento-nombre className="w-full bg-transparent text-[15px] text-text outline-none placeholder:text-text/35" />
      </label>
      {conNoches && (
        <div className="mt-3 flex flex-col gap-[7px]" data-alojamiento-noches>
          {/* (V109b, Design «Varios alojamientos» A) «Noches»: Entrada → Salida, dos cajas como las fechas del coche, y la pastilla «2 NOCHES». Por defecto, todo el viaje. La salida no se duerme. */}
          <span className="flex items-center justify-between gap-2">
            <span style={{ font: "700 14.5px 'Geist'" }}>Noches</span>
            {nochesElegidas ? (
              <span data-alojamiento-noches-pastilla className="rounded-full px-2.5 py-1" style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.12em', background: '#1C2230', color: '#F3D88F' }}>
                {nochesTexto(nochesElegidas).toUpperCase()}
              </span>
            ) : null}
          </span>
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1" data-alojamiento-noches-campo="entrada">
              <DateField
                value={entrada}
                onChange={(v) => {
                  setEntrada(v)
                  setNochesTocadas(true)
                  // La salida siempre es posterior a la entrada: si no lo es, pasa al día siguiente.
                  if (!salida || salida <= v) setSalida(addDaysToIso(v, 1))
                }}
                title="Día de entrada"
                placeholder="Entrada"
                rotulo="ENTRADA"
                className="flex h-[54px] w-full min-w-0 items-center justify-between rounded-[16px] border border-[rgba(181,138,46,.5)] bg-white px-3 text-left text-[15px] font-semibold"
              />
            </div>
            <span aria-hidden="true" style={{ color: '#B58A2E', font: "600 16px 'Geist'" }}>→</span>
            <div className="min-w-0 flex-1" data-alojamiento-noches-campo="salida">
              <DateField
                value={salida}
                onChange={(v) => {
                  setSalida(v)
                  setNochesTocadas(true)
                }}
                title="Día de salida"
                placeholder="Salida"
                rotulo="SALIDA"
                min={entrada ? addDaysToIso(entrada, 1) : undefined}
                className="flex h-[54px] w-full min-w-0 items-center justify-between rounded-[16px] border border-[rgba(181,138,46,.5)] bg-white px-3 text-left text-[15px] font-semibold"
              />
            </div>
          </div>
        </div>
      )}
      {onBuscar && (
        <button type="button" onClick={onBuscar} data-alojamiento-buscar className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-transparent text-[14.5px] font-semibold transition-transform active:scale-[.98]" style={{ border: '1.5px solid #B58A2E', color: '#6F4E37' }}>
          <Icono nombre="lupa" size={15} />
          Buscar alojamiento
        </button>
      )}

      <div className="mt-5 flex flex-col gap-3" data-alojamiento-con-pase={conPase ? '' : undefined} data-alojamiento-sin-pase={sinPase ? '' : undefined}>
        {/* (V109b §1, Eric: la dirección es gratis) La dirección y el mapa salen con o sin pase, sin candado. La ZONA sigue siendo del pase (es lo que organiza los días): sin pase, la casilla con candado. */}
        {!esExtra && sinPase && <CasillaConCandado rotulo="¿Dónde te alojas?" ejemplo="Elige tu zona" dato="zona" />}
        {!esExtra && conPase && conZonas && (
          <div className="flex flex-col gap-2.5" data-zonas-alojamiento>
            <button type="button" aria-expanded={desplegada} data-zona-desplegable onClick={() => setDesplegada((d) => !d)} className={CASILLA}>
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span style={ETIQUETA}>¿Dónde te alojas?</span>
                <span className={`text-[15px] ${elegida ? 'font-semibold text-text' : 'text-text/35'}`} data-zona-elegida>
                  {elegida ? elegida.nombre : 'Elige tu zona'}
                </span>
              </span>
              <Icono nombre="abajo" size={16} style={{ color: '#8A8F98', transform: desplegada ? 'rotate(180deg)' : undefined }} />
            </button>
            {desplegada && (
              <div className="flex flex-col gap-2.5" data-zonas-abiertas data-zonas-lista>
                {todos.map((z) =>
                  tarjetaZona(z, () => {
                    setZona(z.id)
                    setDesplegada(false)
                  }),
                )}
              </div>
            )}
          </div>
        )}
        {!sinDireccion && (
        <div className="flex flex-col gap-[7px]" data-alojamiento-punto-bloque>
          <span style={{ font: "700 14.5px 'Geist'" }}>Dirección</span>
          {punto ? (
            <MapaPequenoDelAlojamiento punto={punto} onCambiar={() => setMapaAbierto(true)} />
          ) : (
            <button type="button" onClick={() => setMapaAbierto(true)} data-alojamiento-poner-en-mapa className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[16px] text-[15px] font-bold transition-transform active:scale-[.98]" style={BOTON_CLARO /* (V100c, Eric) en claro: el dorado de la hoja es [Guardar el alojamiento] */}>
              <Icono nombre="ubicacion" size={17} />
              Pon tu alojamiento en el mapa
            </button>
          )}
        </div>
        )}
        {!sinDireccion && !punto && (
          <label className="flex flex-col gap-1.5 rounded-[16px] border border-text/15 bg-white px-3.5 py-2.5">
            <span style={ETIQUETA}>O escribe la dirección</span>
            <input value={direccion} onChange={(event) => {
                setDireccion(event.target.value)
                setConsultaDir(event.target.value)
              }} maxLength={160} placeholder="Escribe la dirección" autoComplete="street-address" data-alojamiento-direccion className="w-full bg-transparent text-[15px] text-text outline-none placeholder:text-text/35" />
          </label>
        )}
        {!sinDireccion && !punto && <ListaDeSugerencias resultados={busquedaDir.resultados} buscando={busquedaDir.buscando} sinResultados={busquedaDir.sinResultados} ciudad={route?.destination ?? ''} onElegir={elegirSugerencia} />}
        {!sinDireccion && mapaAbierto && (
          <MapaDelAlojamiento
            inicial={punto}
            onVolver={() => setMapaAbierto(false)}
            onElegido={(p) => {
              setPunto(p)
              setPuntoTocado(true)
              setDireccion(p.direccion)
              setMapaAbierto(false)
            }}
          />
        )}
        {!sinDireccion && direccionLimpia && <BotonComoLlegarAlojamiento direccion={direccionLimpia} punto={esExtra ? punto : undefined} />}
        {sinPase && <TarjetaOscuraDelPase clave="alojamiento" datos="alojamiento-hoja" texto={TEXTO_TARJETA_PASE_ALOJAMIENTO} />}
      </div>

      <div className="mt-6 flex flex-col gap-5" data-alojamiento-dinero>
        {dinero.bloque('alojamiento')}
      </div>
    </HojaAbajo>
  )
}
