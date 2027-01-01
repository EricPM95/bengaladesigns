import { desviarSiNoEsDeAqui, bloqueDeMedio } from '../../../lib/queEsElPapel'
import { apuntarActualizado } from '../../../lib/actualizadoConPapel'
import { LineaActualizadoConPapel } from '../../ui/LineaActualizadoConPapel'
import { useComprobarTarjeta } from './ComprobarTarjeta'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'
import { TITULO_NO_ES_DE_TU_VIAJE, type LineaDeNoCuadra } from '../../../lib/papelDelViaje'
import { revisarBilleteDelViaje } from '../../../lib/papelDelViaje'
import { ciudadDeSalida } from '../../../lib/billete'
import { useRouteStore } from '../../../store/useRouteStore'
import { useRef, useState } from 'react'
import type { MiTramo } from '../../../lib/loSuyo'
import { conCapturas, leerBillete } from '../../../lib/billeteLeer'
import { useBillete } from '../../../hooks/useBillete'
import { useBilleteStore, type LegDelBillete } from '../../../store/useBilleteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { diaEntero } from '../../../lib/billete'
import { CodigoPantallaCompleta, ImagenDelCodigo } from './TarjetaBillete'
import { BotonAnadirDocumento, PapeleraRoja, claveDocumentoDeMedio } from './BotonesDeReserva'
import { queEliminarTramo } from '../../../lib/queEliminar'

/**
 * EL BILLETE DE QUIEN NO ES EL ADMINISTRADOR (10S5): debajo de su tarjeta «Llegada y vuelta», para su ida y su vuelta, [Añadir tarjeta de embarque] (o su billete), el mismo billete privado que el del administrador
 * (solo en su móvil y en su fila privada de la 0070; nadie más lo ve). Aquí el archivo se lee y se guarda directo: código, asiento, localizador y terminal. Las horas y los aeropuertos ya los puso en su vuelo.
 */
function UnTramo({ kind, tramo, medio, yoId }: { kind: LegDelBillete; tramo: MiTramo; medio: 'avion' | 'tren' | 'bus' | 'ferry'; yoId: string | null }) {
  const tripId = useSyncStore((s) => s.activeTripId)
  const { billete } = useBillete(kind, null)
  const poner = useBilleteStore((s) => s.poner)
  const quitar = useBilleteStore((s) => s.quitar)
  const archivo = useRef<HTMLInputElement>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [ampliado, setAmpliado] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const esIda = kind === 'arrival'
  // (V123e §3 y §4) ¿Es del viaje? ¿De mi vuelo y mía?
  const [noDelViaje, setNoDelViaje] = useState<LineaDeNoCuadra[] | null>(null)
  const tarjeta = useComprobarTarjeta({ kind, fecha: tramo.fecha ?? null, numeros: [tramo.codigo], personaId: yoId })
  const nombre = medio === 'avion' ? 'tarjeta de embarque' : 'billete'
  const conCodigo = Boolean(billete?.codigo && (billete.codigo.dibujo || billete.codigo.imagen))
  const alElegir = async (f: File | undefined) => {
    if (!f) return
    // (V133d §2) Si el papel es claramente de otra cosa, va a su sitio y aquí no se guarda.
    if (await desviarSiNoEsDeAqui(f, bloqueDeMedio(medio))) return
    setLeyendo(true)
    try {
      const d = await leerBillete(f, { modo: medio })
      setAviso(d.aviso)
      if (d.aviso && !d.codigo && !d.localizador && !d.asiento) return
      const route = useRouteStore.getState().route
      if (route) {
        const rango = route.answers.dateRange
        const fallo = revisarBilleteDelViaje(d, { kind, destino: { ciudad: route.destination }, ciudadFuera: ciudadDeSalida(route) || null, inicio: rango?.start ?? null, fin: rango?.end ?? null })
        if (fallo) return setNoDelViaje(fallo.lineas)
      }
      // (V123e §5) Lo leído manda; lo que no se lee no borra lo que había.
      const guardar = () => {
        if (billete)
          apuntarActualizado(`mio:${kind}`, [
            { rotulo: 'asiento', antes: billete.asiento, despues: d.asiento },
            { rotulo: 'coche', antes: billete.coche, despues: d.coche },
            { rotulo: 'terminal', antes: billete.terminal, despues: d.origen.terminal },
            { rotulo: 'localizador', antes: billete.localizador, despues: d.localizador },
          ])
        poner(tripId, kind, {
          horaRoma: billete?.horaRoma ?? null,
          localizador: d.localizador ?? billete?.localizador ?? null,
          terminal: d.origen.terminal ?? billete?.terminal ?? null,
          asiento: d.asiento ?? billete?.asiento ?? null,
          coche: d.coche ?? billete?.coche ?? null,
          altura: d.altura ?? billete?.altura ?? null,
          codigo: d.codigo ? { texto: d.codigo.texto, formato: d.codigo.formato, imagen: d.codigo.imagen, dibujo: d.codigo.dibujo ?? null, ...(d.codigo.paginas ? { paginas: d.codigo.paginas } : {}) } : (billete?.codigo ?? null),
          codigoFuera: (esIda ? d.origen.codigo : d.destino.codigo) ?? billete?.codigoFuera ?? null,
          dueno: yoId,
        })
      }
      if (medio !== 'avion' || !d.codigo) return guardar()
      await tarjeta.comprobar(d.codigo as never, guardar, () => archivo.current?.click())
    } finally {
      setLeyendo(false)
    }
  }
  const datos = [billete?.asiento ? `Asiento ${billete.asiento}` : null, billete?.coche ? `Coche ${billete.coche}` : null, billete?.terminal ? `Terminal ${billete.terminal}` : null, billete?.localizador ? `Localizador ${billete.localizador}` : null].filter(Boolean)
  return (
    <div className="flex flex-col gap-2 border-t border-dotted pt-3" style={{ borderColor: 'rgba(28,34,48,.28)' }} data-billete-invitado={kind}>
      <span className="-my-1 flex items-center justify-between gap-2">
        <span style={{ font: "600 13.5px 'Geist'" }}>{esIda ? 'Tu ida' : 'Tu vuelta'}</span>
        {billete && <PapeleraRoja onClick={() => quitar(tripId, kind)} etiqueta={`Quitar mi ${nombre}`} que={queEliminarTramo(medio, esIda)} datos={`invitado-${kind}`} atributos={{ 'data-eliminar': 'derecha' }} />}
      </span>
      <LineaActualizadoConPapel clave={`mio:${kind}`} className="" />
      {datos.length > 0 && <span className="text-[13px] text-text/70" data-billete-invitado-datos>{datos.join(' · ')}</span>}
      {conCodigo && billete?.codigo ? (
        <button type="button" onClick={() => setAmpliado(true)} data-billete-codigo-pequeno className="flex items-center gap-3.5 text-left">
          <span className="rounded-xl bg-white p-1.5" style={{ border: '1px solid rgba(28,34,48,.14)' }}>
            <ImagenDelCodigo codigo={billete.codigo} tam={64} />
          </span>
          <span style={{ font: "600 13px 'Geist'", color: '#6E5018' }}>Toca para ampliar</span>
        </button>
      ) : (
        <BotonAnadirDocumento texto={leyendo ? 'Leyendo…' : medio === 'avion' ? 'Sube tu tarjeta de embarque' : 'Sube tu billete'} clave={claveDocumentoDeMedio(medio)} onAnadir={() => archivo.current?.click()} datos={`invitado-${kind}`} />
      )}
      {aviso && <span role="status" className="text-[12.5px] text-text/70" data-billete-aviso>{aviso}</span>}
      {tarjeta.nodos}
      {noDelViaje && <HojaPapelNoCuadra datos="viaje" titulo={TITULO_NO_ES_DE_TU_VIAJE} lineas={noDelViaje} onClose={() => setNoDelViaje(null)} />}
      <input ref={archivo} type="file" accept="application/pdf,image/*" multiple hidden data-billete-archivo onChange={(e) => void alElegir(conCapturas(e.target.files))} />
      {ampliado && billete?.codigo && (
        <CodigoPantallaCompleta codigo={billete.codigo} titulo={esIda ? 'Tu ida' : 'Tu vuelta'} cuando={[diaEntero(tramo.fecha), tramo.hora].filter(Boolean).join(' · ')} pie={[billete.asiento ? `Asiento ${billete.asiento}` : null, tramo.codigo ? `${medio === 'avion' ? 'Vuelo' : 'Tren'} ${tramo.codigo.toUpperCase()}` : null].filter(Boolean).join(' · ')} onClose={() => setAmpliado(false)} />
      )}
    </div>
  )
}

export function BilleteDelInvitado({ ida, vuelta, medio, yoId }: { ida: MiTramo | null; vuelta: MiTramo | null; medio: 'avion' | 'tren' | 'bus' | 'ferry'; yoId: string | null }) {
  if (!ida && !vuelta) return null
  return (
    <div className="flex flex-col gap-3" data-billete-del-invitado>
      {ida && <UnTramo kind="arrival" tramo={ida} medio={medio} yoId={yoId} />}
      {vuelta && <UnTramo kind="departure" tramo={vuelta} medio={medio} yoId={yoId} />}
    </div>
  )
}
