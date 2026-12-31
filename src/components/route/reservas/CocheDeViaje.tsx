import { useEffect, useState } from 'react'
import { conQuienCompartes, yaCompartes } from '../../../lib/yaVas'
import { useRouteStore } from '../../../store/useRouteStore'
import { useExploreAperturaStore } from '../../../store/useExploreAperturaStore'
import { useSubirReservaStore } from '../../../store/useSubirReservaStore'
import { quitarConDeshacer } from '../../../store/useAddFlowStore'
import { useCoincidencias } from './CoincideConTuVisita'
import { adaptarDiasDeCoche } from '../../../lib/adaptarVuelos'
import { buildCarRentalLink } from '../../../lib/vehicleRentalLinks'
import { useMonedaViajero } from '../../../lib/moneda'
import { HojaReservaCoche } from './ReservaDelCoche'
import { TarjetaDeCoche } from './TarjetaDeCoche'
import { CochesMios } from './CocheMio'
import { useMiCocheDelViaje, type CocheAjeno } from '../../../hooks/useMiCocheDelViaje'
import { avisarDeOtro, avisarVuelo, TarjetaDePregunta } from './VuelosDelGrupo'
import { ponerFilaDeReserva } from './CompartidoAlojCoche'
import { useViajeCompartido, nombreDe } from '../../../store/useViajeCompartido'
import { nombreVisible } from '../../../lib/nombrePersona'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { claveDeCoche } from '../../../lib/reservaEnGrupo'
import { CabeceraBloque, ICONOS } from './BloqueReservas'
import { BloqueClaro } from './PiezasDesignReservas'
import { Icono } from '../../ui/Icono'
import type { DatosReservaCocheLeida } from '../../../lib/billeteLeer'

/**
 * (V113f; Design «Reservas-Coche» 1 a 5; antes LZ2b1 y V106c) El bloque «Coche» de RESERVAS en los destinos de coche (Lanzarote y los que vengan).
 * SIN COCHE: «¿Ya tienes coche?» [Añadir mi coche] (blanco) y «¿Aún no?» [Buscar coche] (el único dorado, con el enlace de afiliado), y debajo, con una rayita dorada encima, «¿No vas a conducir? Mira las excursiones con recogida en tu hotel».
 *   [Añadir mi coche] abre la puerta de siempre («Tu coche»: [Subir reserva] con candado sin pase y [Añadir a mano]); el formulario es `HojaReservaCoche`. Dentro del bloque ya no hay campos ni [Reservar coche].
 * CON COCHE: `TarjetaDeCoche` (como la del alojamiento, sin lunas) con su fila «Datos del coche». «Mi coche» (`answers.coche === 'propio'`): solo el coche y las fechas del viaje. «Listo» con cualquiera de los dos.
 * El resto de coches (se añaden con «+ Añadir otra reserva») salen como tarjetas debajo. La ruta y los trayectos son los mismos con los dos.
 * Consultas a Supabase: ninguna.
 */
export function CocheDeViaje({ abierto = false }: { abierto?: boolean }) {
  useMonedaViajero()
  const coincide = useCoincidencias()
  // (6-nov, RETOQUES 5c) Como «Entradas y Free Tour»: cerrado al entrar; el viajero lo abre y lo cierra, y la ficha «Alquiler coche» del resumen lo abre.
  const [desplegadoUsuario, setDesplegadoUsuario] = useState<boolean | null>(null)
  useEffect(() => setDesplegadoUsuario(null), [abierto])
  const desplegado = desplegadoUsuario ?? abierto
  const route = useRouteStore((state) => state.route)
  const propio = route?.answers.coche === 'propio'
  const rentalBooking = useRouteStore((state) => state.rentalVehicleBooking)
  const otrosCoches = useRouteStore((state) => state.otrosCoches)
  const cambiarCocheEn = useRouteStore((state) => state.cambiarCocheEn)
  const quitarCocheEn = useRouteStore((state) => state.quitarCocheEn)
  const setCocheDeViaje = useRouteStore((state) => state.setCocheDeViaje)
  const setMode = useRouteStore((state) => state.setMode)
  const pedir = useExploreAperturaStore((state) => state.pedir)
  const [hoja, setHoja] = useState(false)
  /** Lo que acaba de leer la app de un archivo (para rellenar la hoja); null si la hoja se abre a mano o para cambiar lo guardado. */
  const [leidos, setLeidos] = useState<DatosReservaCocheLeida | null>(null)
  /** (V106c) Qué coche de la lista se está cambiando en la hoja (0 = el primero). */
  const [indiceEnHoja, setIndiceEnHoja] = useState(0)
  const abrirHoja = (datosLeidos: DatosReservaCocheLeida | null, indice = 0) => {
    setLeidos(datosLeidos)
    setIndiceEnHoja(indice)
    setHoja(true)
  }
  const cocheEnHoja = indiceEnHoja === 0 ? rentalBooking : (otrosCoches[indiceEnHoja - 1] ?? null)
  // (V124b §2) Quien solo «recomienda» tiene además sus propios coches.
  const { soloRecomienda } = usePermisosDelViaje()
  // (V129g §1) «Tengo coche» = voy en alguno o lo puse; el de otra persona no cuenta.
  const { tengo: hayCoche, preguntar, sinCoche } = useMiCocheDelViaje()
  const { url } = buildCarRentalLink()

  return (
    <div data-bloque-coche={propio ? 'propio' : 'alquiler'} className="relative">
      {/* (6-nov, RETOQUES 5c) «SÚPER RECOMENDADO»: sin coche. Cuelga del borde de arriba a la derecha: no tapa ni el estado ni la flecha. */}
      {!hayCoche && !sinCoche && (
        <span
          data-coche-super-recomendado
          className="absolute right-4 top-[-9px] z-[1] rounded-full px-2.5 py-[3px]"
          style={{ background: '#F3E3B2', color: '#6B4E12', border: '1px solid rgba(181,138,46,.45)', font: "600 10px 'Geist Mono',monospace", letterSpacing: '.12em', textTransform: 'uppercase' }}
        >
          Súper recomendado
        </span>
      )}
      <BloqueClaro bloque="coche">
        <span data-cabecera-coche className="block">
          <CabeceraBloque
            icono={ICONOS.coche}
            titulo="Coche"
            datos="coche"
            onClick={() => setDesplegadoUsuario(!desplegado)}
            estado={sinCoche ? 'Sin coche' : `${route?.destination ?? ''} · ${hayCoche ? 'Listo' : 'Falta'}`}
            hecho={hayCoche || sinCoche}
            ninguna={sinCoche}
            abierto={desplegado}
            atributos={{ 'data-coche-estado': hayCoche ? 'listo' : sinCoche ? 'sin-coche' : 'falta' }}
            className="px-0.5"
          />
        </span>
        {desplegado && (
          <>
            {hayCoche ? (
              <div className="flex flex-col gap-3" data-coches-lista>
                {propio && !rentalBooking ? (
                  <TarjetaDeCoche
                    coche={null}
                    propio
                    onEditar={() => abrirHoja(null)}
                    onQuitar={() => quitarConDeshacer('Coche quitado del viaje', () => { setCocheDeViaje('alquiler'); void adaptarDiasDeCoche({ cambioDeCoche: true }) })}
                  />
                ) : rentalBooking && (
                  <>
                    <TarjetaDeCoche
                      coche={rentalBooking}
                      indice={0}
                      total={1 + otrosCoches.length}
                      onEditar={(l) => abrirHoja(l, 0)}
                      onQuitar={() => quitarConDeshacer('Alquiler quitado del viaje', () => quitarCocheEn(0))}
                      coincidencias={coincide.delCoche(rentalBooking?.id ?? 'coche-1')}
                    />
                    {/* (V106c) Los coches de más (se añaden con «+ Añadir otra reserva»): cada uno, su tarjeta. */}
                    {otrosCoches.map((otro, i) => (
                      <TarjetaDeCoche
                        key={otro.id ?? i}
                        coche={otro}
                        indice={i + 1}
                        total={1 + otrosCoches.length}
                        onEditar={(l) => abrirHoja(l, i + 1)}
                        onQuitar={() => quitarConDeshacer('Alquiler quitado del viaje', () => quitarCocheEn(i + 1))}
                        coincidencias={coincide.delCoche(otro.id ?? `coche-${i + 2}`)}
                      />
                    ))}
                  </>
                )}
                <CochesMios />
              </div>
            ) : (
              <div className="flex flex-col gap-2.5" data-coche-vacio>
                {preguntar && <PreguntaDelCoche ajeno={preguntar} />}
                <span className="text-[14px] font-medium" data-coche-ya-tienes>¿Ya tienes coche?</span>
                <button
                  type="button"
                  onClick={() => useSubirReservaStore.getState().pedirPuerta('coche')}
                  data-anadir-coche
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold transition-transform active:scale-[.98] btn-claro"
                >
                  <Icono nombre={ICONOS.coche} size={15} />
                  Añadir mi coche
                </button>
                <span className="mt-1 text-[14px] font-medium">¿Aún no?</span>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-coche-reservar
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full btn-champan text-[14.5px] font-semibold transition-transform active:scale-[.98]"
                >
                  <Icono nombre={ICONOS.lupa} size={15} />
                  Buscar coche
                </a>
              </div>
            )}

            {soloRecomienda && hayCoche && (
              <button type="button" data-anadir-coche-mio onClick={() => useSubirReservaStore.getState().pedirPuerta('coche')} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold btn-claro">
                <Icono nombre={ICONOS.coche} size={15} />
                Añadir mi coche
              </button>
            )}

            {/* (V129g §2, Design «¿No vas a conducir?» B) Una pastilla crema que se toca entera. */}
            <button
              type="button"
              data-no-conduces
              onClick={() => {
                pedir({ categoria: 'excursiones', origen: null })
                setMode('explore')
              }}
              className="flex w-full flex-none items-center justify-between gap-2 rounded-[14px] px-3.5 py-2.5 text-left active:scale-[.99]"
              style={{ background: '#FBF3E2', border: '1px solid rgba(181,138,46,.35)', marginTop: 10 }}
            >
              <span style={{ font: "400 13.5px/1.35 'Geist'", color: 'rgba(28,34,48,.65)' }}>
                ¿No vas a conducir? <b style={{ color: '#6E4E14', fontWeight: 700 }}>Ver excursiones</b>
              </span>
              <span aria-hidden="true" className="flex-none" style={{ color: '#8E6820', fontWeight: 700 }}>›</span>
            </button>
          </>
        )}
      </BloqueClaro>

      {hoja && (
        <HojaReservaCoche
          key={`${leidos ? 'leida' : 'manual'}-${indiceEnHoja}`}
          reserva={cocheEnHoja}
          leidos={leidos}
          fechasDelViaje={{ start: route?.answers.dateRange?.start ?? '', end: route?.answers.dateRange?.end ?? '' }}
          permitirMiCoche={indiceEnHoja === 0 && otrosCoches.length === 0}
          miCocheInicial={indiceEnHoja === 0 && propio && !rentalBooking}
          conParaQuien
          claveDePara={claveDeCoche(cocheEnHoja, indiceEnHoja)}
          onMiCoche={() => {
            setHoja(false)
            setLeidos(null)
            setCocheDeViaje('propio')
            if (rentalBooking) quitarCocheEn(0)
            void adaptarDiasDeCoche({ cambioDeCoche: true })
          }}
          onGuardar={(reserva) => {
            const cambiaLaHora = indiceEnHoja === 0 && (propio || reserva.horaRecogida !== (rentalBooking?.horaRecogida ?? null) || reserva.horaDevolucion !== (rentalBooking?.horaDevolucion ?? null))
            if (propio) setCocheDeViaje('alquiler')
            cambiarCocheEn(indiceEnHoja, reserva)
            setHoja(false)
            setLeidos(null)
            // Con pase, la hora de recogida cuenta en el día de llegada y la de devolución en el último día: se rehacen.
            if (cambiaLaHora) void adaptarDiasDeCoche({ cambioDeCoche: true })
          }}
          onQuitar={
            cocheEnHoja
              ? () => {
                  setHoja(false)
                  setLeidos(null)
                  quitarConDeshacer('Alquiler quitado del viaje', () => quitarCocheEn(indiceEnHoja))
                }
              : undefined
          }
          onClose={() => {
            setHoja(false)
            setLeidos(null)
          }}
        />
      )}
    </div>
  )
}

/** (V129g §1) «¿Vas en el coche de ERIC?»: [Sí] entra en ese coche (y en su gasto); [No] la pregunta se va y queda el bloque de «sin coche». */
function PreguntaDelCoche({ ajeno }: { ajeno: CocheAjeno }) {
  const gente = useViajeCompartido((st) => st.gente)
  const { puedeEditar } = usePermisosDelViaje()
  const yoId = gente.find((p) => p.esYo)?.id ?? null
  const nombre = nombreVisible(nombreDe(gente.find((p) => p.id === (useRouteStore.getState().route?.pagadoPorDe?.[ajeno.clave]?.[0] ?? ajeno.duenoId)) ?? null) || '') || 'otra persona'
  if (!yoId) return null
  const responder = (va: boolean) => ponerFilaDeReserva('coche', ajeno.ref, yoId, { respuesta: { va, en: new Date().toISOString() } })
  return (
    <TarjetaDePregunta
      datos={{ 'data-pregunta-coche': ajeno.ref }}
      titulo={`¿Vas en el coche de ${nombre}?`}
      linea={[ajeno.coche.coche || ajeno.coche.provider || 'Coche de alquiler', ajeno.coche.lugarRecogida].filter(Boolean).join(' · ')}
      si={{
        texto: 'Sí',
        hacer: () => {
          const devolver = responder(true)
          const antes = useRouteStore.getState().route?.cuentasEntre?.[ajeno.clave] ?? null
          const entra = puedeEditar && !ajeno.quienes.includes(yoId)
          if (entra) useRouteStore.getState().setCuentasEntre(ajeno.clave, [...ajeno.quienes, yoId])
          // (V132d §3) La frase de siempre, con quien administra el viaje.
          avisarVuelo(yaCompartes('coche', (nombreDe(conQuienCompartes(gente, ajeno.quienes, yoId)) || 'el grupo').toUpperCase()), () => {
            devolver()
            if (entra) useRouteStore.getState().setCuentasEntre(ajeno.clave, antes)
          })
        },
      }}
      no={{ texto: 'No', hacer: () => { responder(false); avisarDeOtro('Apuntado: no vas en ese coche') } }}
    />
  )
}
