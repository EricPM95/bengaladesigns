import { useBillete } from '../../../hooks/useBillete'
import { useBilletesDelTramo } from '../../../hooks/useBilletesDelTramo'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { type CodigoDelBillete } from '../../../store/useBilleteStore'
import { nombreDePila } from '../../../lib/billetesDelGrupo'
import { nombreVisible } from '../../../lib/nombrePersona'
import type { Route } from '../../../lib/types'
import { CodigoPantallaCompleta, type PaginaDeCodigo } from './TarjetaBillete'
import { useSubirTarjetas } from './SubirTarjetas'

/**
 * (V125c §4) LA TARJETA GRANDE DE UN VUELO (tren, bus, ferry) ya guardado: una por cada persona que va, la mía primero; quien no la tiene puede subirla desde ahí. La usan RESERVAS, DÍAS y HOY.
 * Se monta siempre (la comprobación de lo subido sale con la tarjeta ya cerrada). Sin consultas nuevas: lee las filas que ya se sincronizan.
 */
export function TarjetaGrandeDelVuelo({ route, kind, avion, abierta, onClose, titulo, cuando, datos = [], persona = null }: { /** (V129o 4b) Se abre en el billete de esta persona (el QR pequeño de su fila). */ persona?: string | null; route: Route; kind: 'arrival' | 'departure'; avion: boolean; abierta: boolean; onClose: () => void; titulo: string; cuando: string; datos?: { rotulo: string; valor: string }[] }) {
  const esIda = kind === 'arrival'
  const uso = useBilletesDelTramo(route, kind)
  const { billete } = useBillete(kind, (esIda ? route.arrivalFlightTime : route.departureFlightTime) ?? null)
  const rol = usePermisosDelViaje().rol
  const yoId = uso.yoId
  const grupo = uso.tipo ? uso.grupo : null
  const demas = grupo?.hayGrupo ? grupo.losDemas : []
  const conQr = (c: CodigoDelBillete | null | undefined) => (c && (c.dibujo || c.imagen) ? c : null)
  const mio = conQr(billete?.codigo) ?? conQr(grupo?.yo?.doc?.codigo)
  const miAsiento = billete?.asiento ?? grupo?.yo?.asiento ?? null
  const paginas: (PaginaDeCodigo & { id: string | null })[] = [
    { nombre: 'TÚ', codigo: mio, pie: miAsiento ? `Asiento ${miAsiento}` : '', personaId: yoId, asiento: miAsiento, id: yoId },
    ...demas.map((f) => ({ nombre: nombreVisible(nombreDePila(f.persona)) || 'Alguien del viaje', codigo: conQr(f.doc?.codigo), pie: f.asiento ? `Asiento ${f.asiento}` : '', personaId: f.persona.id as string | null, asiento: f.asiento, id: f.persona.id as string | null })),
  ]

  // (V127a §2) Una sola regla para subir, venga de donde venga.
  const subir = useSubirTarjetas(kind)
  const tocada = Math.max(0, paginas.findIndex((p) => persona !== null && p.id === persona))

  return (
    <>
      {subir.nodos}
      {abierta && (
        <CodigoPantallaCompleta
          codigo={paginas[0].codigo}
          otros={paginas.slice(1)}
          inicial={tocada}
          nombreDelPrimero={paginas[0].nombre}
          quienId={paginas[0].personaId}
          asiento={paginas[0].asiento}
          pie={paginas[0].pie}
          datos={datos}
          rotulo={avion ? 'Tu tarjeta de embarque' : 'Tu billete'}
          titulo={titulo}
          cuando={cuando}
          embarque={{
            avion,
            puede: (i) => paginas[i].id === yoId || rol !== 'recomendar',
            subir: (i) => {
              subir.pedir(paginas[i].id)
              onClose()
            },
          }}
          onClose={onClose}
        />
      )}
    </>
  )
}
