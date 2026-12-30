import { useState } from 'react'
import { VisorDeDocumento } from './DocumentoDeReserva'
import { MasDatosPlegable } from './BilletesEnGrupo'
import { guardarArchivoDeReserva } from './CompartidoAlojCoche'
import { preguntaQuitarMiCoche, preguntaQuitarMiPlazaDelCoche } from '../../../lib/queEliminar'
import { vaEnLaClave } from '../../../lib/reservaCompartida'
import { ponerFilaDeReserva } from './CompartidoAlojCoche'
import { avisarVuelo } from './VuelosDelGrupo'
import { LineaActualizadoConPapel } from '../../ui/LineaActualizadoConPapel'
import type { ReactNode } from 'react'
import { D_FILAS, ListaFinaDeDatos, TextoDeFilaConDocumento, type FilaFina } from './FilasDeDatos'
import { CarasPequenas } from './ReservaEnGrupo'
import { claveDeCoche, precioDeMiParte, textosDeLaReserva } from '../../../lib/reservaEnGrupo'
import { laVeo } from '../../../lib/reservaCompartida'
import { FilaConComoLlegar } from './FilaConComoLlegar'
import { FilaDeArchivo, useDocsDelViaje } from './CompartidoAlojCoche'
import { useRouteStore } from '../../../store/useRouteStore'
import { useViajeCompartido, nombreDe } from '../../../store/useViajeCompartido'
import { quitarConDeshacer } from '../../../store/useAddFlowStore'
import { IconoDeDocumento, LapizDeReserva, PapeleraRoja, SoloParaMirarLaReserva } from './BotonesDeReserva'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { usePuedoBorrarLaReserva } from '../../../hooks/usePuedoBorrarLaReserva'
import { ReservaPlegable } from './ReservaPlegable'
import { BotonAnadirReservaCoche } from './ReservaDelCoche'
import { LineaCoincideEnReservas } from './CoincideConTuVisita'
import { queEliminarCoche } from '../../../lib/queEliminar'
import { fechaCorta } from '../../../lib/nombreDeDia'
import { precioEnVista } from '../../../lib/moneda'
import { precioGuardado, type Importe } from '../../../lib/dinero'
import type { GeneralBooking } from '../../../lib/readiness'
import type { DatosReservaCocheLeida } from '../../../lib/billeteLeer'

/**
 * (V113f; Design «Reservas-Coche» 4 y 5) LA TARJETA DEL COCHE guardado, UNA sola pieza para el bloque «Coche» de los destinos de coche y para «Coche de alquiler» de los demás:
 * la del alojamiento (`ReservaPlegable lunas`) sin lunas, con el coche entre las dos fechas y «3 DÍAS»; arriba a la derecha el lápiz y la papelera; debajo, la fila fina «Datos del coche» (V113d), que despliega la recogida,
 * la devolución y «Tu reserva» con [Añade tu reserva] (con candado sin pase). «Mi coche»: solo el coche y las fechas, sin reserva, sin precio y sin desplegable.
 * Consultas a Supabase: ninguna (todo sale del viaje).
 */
const DIA_EN_MS = 86_400_000

/** Los días entre la recogida y la devolución (como mínimo 1). */
export function diasDeCoche(inicio: string | null | undefined, fin: string | null | undefined): number {
  if (!inicio || !fin) return 1
  const a = Date.parse(`${inicio}T12:00:00Z`)
  const b = Date.parse(`${fin}T12:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b)) return 1
  return Math.max(1, Math.round((b - a) / DIA_EN_MS))
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
/** «Mié 23 dic» (Design). */
const diaCorto = (iso: string) => `${fechaCorta(iso).slice(0, 3)} ${Number(iso.slice(8, 10))} ${MESES[Number(iso.slice(5, 7)) - 1] ?? ''}`
const fechaYHora = (iso: string | null | undefined, hora: string | null | undefined) => [iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? diaCorto(iso) : null, hora].filter(Boolean).join(' · ')
const D_LOCALIZADOR = 'M3 9a2 2 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a2 2 0 0 1 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1zM14 5v14'

export function TarjetaDeCoche({
  coche,
  propio = false,
  indice = 0,
  onEditar,
  onQuitar,
  coincidencias,
  onLeida,
  mio = false,
}: {
  /** (V124b §2) El coche propio de quien solo «recomienda»: solo suyo, sin caras ni «quién va». */
  mio?: boolean
  /** El alquiler guardado (null con «Mi coche»). */
  coche: GeneralBooking | null
  propio?: boolean
  /** 0 = el primero (el único que lleva «¿Para quién es?»). */
  indice?: number
  /** (V113v) Cuántos coches hay en el viaje (con 2 o más, «Coche 1 · Eric, Alicia, Leo»). */
  total?: number
  /** Abre la hoja del coche (con lo leído de un documento, si viene). */
  onEditar: (leidos: DatosReservaCocheLeida | null) => void
  onQuitar: () => void
  coincidencias?: Parameters<typeof LineaCoincideEnReservas>[0]['coincidencias']
  onLeida?: (leidos: DatosReservaCocheLeida) => void
}) {
  const route = useRouteStore((state) => state.route)
  const gente = useViajeCompartido((s) => s.gente)
  const docs = useDocsDelViaje()
  const puedoBorrar = usePuedoBorrarLaReserva()
  const { puedeEditar } = usePermisosDelViaje()
  // (Antes de cualquier salida: los hooks se llaman siempre, o la pantalla se rompe al dejar de ver el coche.)
  const [viendoArchivo, setViendoArchivo] = useState(false)
  if (!route) return null
  const inicio = propio ? (route.answers.dateRange?.start ?? null) : (coche?.startDate ?? null)
  const fin = propio ? (route.answers.dateRange?.end ?? null) : (coche?.endDate ?? null)
  const dias = diasDeCoche(inicio, fin)
  const precio = coche ? precioGuardado(coche) : null
  // (V113v) Quién va en este coche: los que se marcaron (o todos), menos quien ha dicho que no (V129b §1).
  const claveDelCoche = claveDeCoche(coche, indice)
  const refDelCoche = coche?.id ?? 'coche'
  const quienes = gente.filter((p) => vaEnLaClave(route, claveDelCoche, p.id, docs.find((d) => d.tipo === 'coche' && d.refId === refDelCoche && d.clave === p.id)?.datos))
  const hayGrupo = gente.length >= 2 && !propio && !mio
  // (V120d §4) Solo ves un coche si vas en él o lo pusiste tú.
  const yo = gente.find((p) => p.esYo)
  if (!laVeo({ hayGrupo, yoId: yo?.id ?? null, quienes: quienes.map((p) => p.id), puestoPor: coche?.puestoPor, soyAdmin: Boolean(yo?.esAdmin) })) return null
  const textos = textosDeLaReserva({ tipo: 'coche', quienes: quienes.map((p) => ({ id: p.id, nombre: nombreDe(p) || '', esYo: p.esYo, esAdmin: p.esAdmin })), hayGrupo })
  const subtitulo = propio ? 'Tu propio coche' : hayGrupo ? 'Coche de alquiler' : (coche?.coche ?? null)
  const hayArchivo = docs.some((d) => d.tipo === 'coche' && d.refId === (coche?.id ?? 'coche') && d.datos?.archivo)
  const precioMostrado = precioDeMiParte(precio, quienes.length, textos.mia, hayGrupo)
  const nombre = propio ? 'Mi coche' : ([coche?.provider, coche?.coche].filter(Boolean).join(' · ') || 'Coche de alquiler')
  const hayReserva = Boolean(coche?.codigo) || hayArchivo
  // (V122) Quien no administra ni puso el coche solo se quita a sí mismo (con «Puede editar», y si queda alguien en él).
  const quedan = quienes.filter((p) => p.id !== yo?.id).map((p) => p.id)
  const voy = hayGrupo && Boolean(yo && quienes.some((p) => p.id === yo.id))
  // (V129b §1) Quitarme: al momento y con [Deshacer], también con «Recomendar».
  const salirDelCoche = () => {
    if (!yo) return
    const antes = route.cuentasEntre?.[claveDelCoche] ?? null
    const devolver = ponerFilaDeReserva('coche', refDelCoche, yo.id, { respuesta: { va: false, en: new Date().toISOString() } })
    const reparte = puedeEditar && quedan.length > 0
    if (reparte) useRouteStore.getState().setCuentasEntre(claveDelCoche, quedan)
    avisarVuelo('Te has quitado del coche', () => {
      devolver()
      if (reparte) useRouteStore.getState().setCuentasEntre(claveDelCoche, antes)
    })
  }
  // (V129x §5) El icono de arriba: con la reserva subida, se abre en grande; sin ella, el selector de archivos.
  const archivoSubido = docs.find((d) => d.tipo === 'coche' && d.refId === refDelCoche && d.datos?.archivo)?.datos?.archivo ?? null
  const paraTodos = Boolean(onQuitar) && (puedeEditar || (puedoBorrar(coche?.puestoPor) && (!voy || quedan.length === 0)))
  const iconos = (abrir: () => void): ReactNode => (
    <>
      {/* (V129s §5) Fuera no hay botón grande: se sube desde este icono (blanco si el papel está, gris con «+» si no). */}
      {!propio && coche && <IconoDeDocumento hay={hayArchivo} tipo="reserva" onAbrir={() => setViendoArchivo(true)} onAnadir={abrir} abre="input[data-reserva-coche-archivo]" datos={`coche-${indice + 1}`} />}
      {viendoArchivo && archivoSubido && <VisorDeDocumento url={archivoSubido.url} titulo="La reserva" onClose={() => setViendoArchivo(false)} />}
      <LapizDeReserva onClick={() => onEditar(null)} etiqueta="Cambiar el coche" datos={`coche-${indice + 1}-arriba`} />
      {paraTodos ? (
        <PapeleraRoja onClick={onQuitar!} etiqueta="Quitar el coche" que={queEliminarCoche()} datos={`coche-${indice + 1}`} soloLoMio={voy && quedan.length > 0 ? { pregunta: preguntaQuitarMiPlazaDelCoche(), boton: 'Solo el mío', onSolo: salirDelCoche } : undefined} />
      ) : voy ? (
        <SoloParaMirarLaReserva.Provider value={false}>
          <PapeleraRoja onClick={salirDelCoche} etiqueta="Quitar mi sitio en el coche" pregunta={preguntaQuitarMiCoche()} que="tu sitio en el coche" datos={`coche-${indice + 1}`} />
        </SoloParaMirarLaReserva.Provider>
      ) : null}
    </>
  )
  return (
    <ReservaPlegable
      datos="coche"
      atributos={{ ...(mio ? { 'data-coche-mio': '' } : {}), 'data-coche-tarjeta': String(indice + 1), 'data-coche-id': coche?.id ?? '', 'data-coche-tipo': propio ? 'propio' : 'alquiler' }}
      nombreDatos={{ 'data-coche-nombre': '' }}
      foto={null}
      sinMiniatura
      icono="coche"
      nombre={nombre}
      linea={[fechaYHora(inicio, coche?.horaRecogida), fechaYHora(fin, coche?.horaDevolucion)].filter(Boolean).join(' → ') || null}
      lunas={{ sinNada: !propio && (!coche || (!coche.codigo && !coche.seguro && !precioMostrado && !coche.lugarRecogida?.trim() && !coche.lugarDevolucion?.trim() && !docs.some((d) => d.tipo === 'coche' && d.refId === (coche.id ?? 'coche') && d.datos?.archivo))), entrada: inicio, salida: fin, noches: 0, horas: { entrada: propio ? null : coche?.horaRecogida, salida: propio ? null : coche?.horaDevolucion }, textoAbajo: hayGrupo ? <TextoDeFilaConDocumento tipo="coche" rotulo={textos.rotuloDeFila} caras={<CarasPequenas gente={quienes} tam={24} />} /> : hayReserva ? <TextoDeFilaConDocumento tipo="coche" detalle={coche?.codigo ? `Código ${coche.codigo.toUpperCase()}` : null} /> : 'Datos del coche', coche: { rotulo: hayGrupo ? textos.rotuloDeBloque : indice === 0 ? 'TU COCHE' : `COCHE ${indice + 1}`, subtitulo, dias, sinFila: propio } }}
      iconos={iconos}
      pie={coche ? (<><LineaActualizadoConPapel clave={`coche:${coche.id ?? 'coche'}`} /><LineaCoincideEnReservas coincidencias={coincidencias ?? []} /></>) : undefined}
    >
      {!propio && coche && (
        <>
          {/* (V120d §4) Un solo desplegable: recogida, devolución, localizador, «La reserva», y el seguro y el precio si los hay. Las fechas y las horas ya se ven en grande. */}
          <div className="bloques-del-billete">
          <FilaDeArchivo docs={docs} tipo="coche" refId={coche.id ?? 'coche'} />
          {(() => {
            const filas: (FilaFina | null)[] = [
              coche.codigo ? { clave: 'localizador', rotulo: 'Localizador', valor: coche.codigo.toUpperCase(), d: D_LOCALIZADOR } : null,
              coche.seguro ? { clave: 'seguro', rotulo: 'Seguro', valor: coche.seguro, d: D_FILAS.llave } : null,
              precioMostrado ? { clave: 'precio', rotulo: textos.rotuloDePrecio, valor: precioEnVista(precioMostrado as Importe), eur: true } : null,
            ]
            const sitios = [
              { clave: 'lugar', palabra: 'Recogida', lugar: coche.lugarRecogida, iso: inicio, hora: coche.horaRecogida, punto: coche.puntoRecogida, modo: 'transit' as const },
              { clave: 'lugar-devolucion', palabra: 'Devolución', lugar: coche.lugarDevolucion, iso: fin, hora: coche.horaDevolucion, punto: coche.puntoDevolucion, modo: 'driving' as const },
            ].filter((x) => x.lugar?.trim())
            if (!filas.some(Boolean) && sitios.length === 0) return null
            return (
              <MasDatosPlegable resumen={[...sitios.map((x) => x.palabra), ...filas.flatMap((f) => (f ? [f.rotulo] : []))].join(', ')}>
              <div data-coche-tu-reserva data-rejilla-datos="coche">
                {sitios.map((x, i) => (
                  <FilaConComoLlegar key={x.clave} clave={x.clave} rotulo={[x.palabra, x.iso && /^\d{4}-\d{2}-\d{2}$/.test(x.iso) ? `${fechaCorta(x.iso).slice(0, 3).toLowerCase()} ${Number(x.iso.slice(8, 10))}` : null, x.hora].filter(Boolean).join(' · ')} lugar={x.lugar as string} punto={x.punto} modo={x.modo} sinRaya={i === 0} />
                ))}
                {filas.some(Boolean) && (
                  <div style={{ borderTop: sitios.length ? '1px dotted rgba(181,138,46,.35)' : undefined }}>
                    <ListaFinaDeDatos datos="coche" filas={filas} />
                  </div>
                )}
              </div>
              </MasDatosPlegable>
            )
          })()}
          </div>
          {!hayArchivo && (
            <BotonAnadirReservaCoche
              soloGuardar={(f) => void guardarArchivoDeReserva('coche', coche.id ?? 'coche', f)}
              año={Number(inicio?.slice(0, 4)) || undefined}
              onLeida={(leidos) => (onLeida ? onLeida(leidos) : onEditar(leidos))}
              onAMano={() => onEditar(null)}
            />
          )}
        </>
      )}
    </ReservaPlegable>
  )
}

/** [Quitar] con el aviso de siempre. */
export function quitarCocheConAviso(quitar: () => void) {
  quitarConDeshacer('Alquiler quitado del viaje', quitar)
}
