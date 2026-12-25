import { useState, type ReactNode } from 'react'
import type { CodigoDelBillete } from '../../../store/useBilleteStore'
import { useBilleteStore } from '../../../store/useBilleteStore'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { leerBCBP } from '../../../lib/billeteLeer'
import { ciudadDeSalida } from '../../../lib/billete'
import { aprenderNombre } from '../../../lib/nombresDelBillete'
import { nombreDeBCBP, nombreDePila } from '../../../lib/billetesDelGrupo'
import { tipoDelTramo } from '../../../lib/espejoDeBilletes'
import { nombreVisible } from '../../../lib/nombrePersona'
import { nombreAjenoEnTarjeta, revisarTarjetaDelVuelo } from '../../../lib/papelDelViaje'
import { HojaOpciones, OpcionTarjeta, ICONOS_OPCION } from '../../ui/HojaOpciones'
import { BotonHoja } from '../../ui/Hoja'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'

export interface ContextoDeTarjeta {
  kind: 'arrival' | 'departure'
  fecha: string | null
  numeros: readonly (string | null | undefined)[]
  otroPunto?: string | null
  conEscalas?: boolean
  /** De quién es la tarjeta que se sube; sin decirlo, la mía. */
  personaId?: string | null
}

/** La tarjeta, a la fila de otra persona del viaje (y, si soy yo, también a mi billete de siempre). */
function guardarTarjetaDe(kind: 'arrival' | 'departure', personaId: string, codigo: CodigoDelBillete) {
  const tripId = useSyncStore.getState().activeTripId
  const tipo = tipoDelTramo(kind)
  if (!tripId || !tipo) return
  const yoId = useViajeCompartido.getState().gente.find((p) => p.esYo)?.id ?? null
  const b = leerBCBP(codigo.texto ?? null)
  const previo = useDocumentosDeEntrada.getState().docs.find((d) => d.tipo === tipo && d.refId === kind && d.clave === personaId) ?? null
  const nombre = nombreDeBCBP(codigo.texto ?? null)
  useDocumentosDeEntrada.getState().poner(tripId, {
    tipo, refId: kind, clave: personaId, subidoPor: yoId ?? personaId, para: previo?.para ?? [], nombre: nombre ?? previo?.nombre ?? null,
    localizador: b?.localizador ?? previo?.localizador ?? null, personas: null, codigo,
    datos: { ...(previo?.datos ?? {}), asiento: b?.asiento ?? previo?.datos?.asiento ?? null, numero: b ? `${b.companiaCodigo}${b.vuelo}`.toUpperCase() : (previo?.datos?.numero ?? null) },
  })
  if (personaId === yoId) {
    const local = useBilleteStore.getState().datos[kind] ?? null
    useBilleteStore.getState().poner(tripId, kind, {
      horaRoma: local?.horaRoma ?? null, localizador: b?.localizador ?? local?.localizador ?? null, terminal: local?.terminal ?? null, asiento: b?.asiento ?? local?.asiento ?? null, coche: local?.coche ?? null,
      embarque: local?.embarque ?? null, puerta: local?.puerta ?? null, equipaje: local?.equipaje ?? null, codigo, codigoFuera: local?.codigoFuera ?? null, dueno: yoId,
    }, { sinEspejo: true })
  }
}

/**
 * (V123e §4) LA TARJETA DE EMBARQUE, ¿ES DE ESTE VUELO Y DE ESTA PERSONA? `comprobar` llama a `aceptar` solo si lo es (o si no se puede saber); si no, sale su hoja y no se guarda nada.
 * Todo en el móvil: sin IA y sin consultas.
 */
export function useComprobarTarjeta(contexto: ContextoDeTarjeta | null | undefined): { comprobar: (codigo: CodigoDelBillete, aceptar: () => void, subirOtra: () => void) => Promise<void>; nodos: ReactNode } {
  const gente = useViajeCompartido((s) => s.gente)
  const [fallo, setFallo] = useState<{ que: 'vuelo'; gris: string; subirOtra: () => void } | { que: 'persona'; nombre: string; codigo: CodigoDelBillete; personaId: string; subirOtra: () => void } | null>(null)
  const [eligiendo, setEligiendo] = useState(false)
  const [elegida, setElegida] = useState<string | null>(null)

  const comprobar = async (codigo: CodigoDelBillete, aceptar: () => void, subirOtra: () => void) => {
    const route = useRouteStore.getState().route
    if (!contexto || !route || !leerBCBP(codigo.texto ?? null)) return aceptar()
    const vuelo = await revisarTarjetaDelVuelo(codigo.texto, {
      kind: contexto.kind,
      fecha: contexto.fecha,
      numeros: contexto.numeros,
      destino: { ciudad: route.destination },
      ciudadFuera: contexto.otroPunto?.trim() || ciudadDeSalida(route) || null,
      conEscalas: contexto.conEscalas,
    })
    if (vuelo) return setFallo({ que: 'vuelo', gris: vuelo.gris, subirOtra })
    const todos = useViajeCompartido.getState().gente
    const persona = todos.find((p) => (contexto.personaId ? p.id === contexto.personaId : p.esYo)) ?? null
    const ajeno = nombreAjenoEnTarjeta(codigo.texto, persona, useSyncStore.getState().activeTripId)
    if (ajeno && persona) return setFallo({ que: 'persona', nombre: ajeno, codigo, personaId: persona.id, subirOtra })
    aceptar()
  }

  const cerrar = () => {
    setFallo(null)
    setEligiendo(false)
    setElegida(null)
  }
  const otras = fallo?.que === 'persona' ? gente.filter((p) => p.id !== fallo.personaId) : []
  const nombreDe = (id: string | null) => {
    const p = gente.find((x) => x.id === id)
    return p ? nombreVisible(p.nombre) || nombreDePila(p) || 'Alguien' : 'Alguien'
  }
  const nodos = (
    <>
      {fallo?.que === 'vuelo' && (
        <HojaPapelNoCuadra datos="otro-vuelo" titulo="Esta tarjeta no parece de tu vuelo" gris={fallo.gris} onClose={cerrar} principal={{ texto: 'Subir otra', onClick: () => { const f = fallo.subirOtra; cerrar(); f() } }} secundario={{ texto: 'Cancelar', onClick: cerrar }} />
      )}
      {fallo?.que === 'persona' && !eligiendo && (
        <HojaPapelNoCuadra
          datos="otra-persona"
          titulo={`Esta tarjeta es de ${fallo.nombre}, no de ${nombreDe(fallo.personaId)}`}
          onClose={cerrar}
          principal={{ texto: 'Subir otra', onClick: () => { const f = fallo.subirOtra; cerrar(); f() } }}
          secundario={otras.length > 0 ? { texto: 'Es de otra persona del viaje: elegir', onClick: () => setEligiendo(true) } : { texto: 'Cancelar', onClick: cerrar }}
        />
      )}
      {fallo?.que === 'persona' && eligiendo && (
        <HojaOpciones onCerrar={cerrar} etiqueta={fallo.nombre} titulo="¿Quién es?" datos="tarjeta-de-quien" z={130}>
          {otras.map((p) => (
            <OpcionTarjeta key={p.id} icono={ICONOS_OPCION.llave} titulo={nombreDe(p.id)} elegida={elegida === p.id} onClick={() => setElegida(p.id)} atributos={{ 'data-tarjeta-de-quien': p.id }} />
          ))}
          <BotonHoja tipo="principal" disabled={!elegida} datos="tarjeta-de-quien-confirmar" onClick={() => { if (!elegida || !contexto) return; guardarTarjetaDe(contexto.kind, elegida, fallo.codigo); aprenderNombre(useSyncStore.getState().activeTripId, nombreDeBCBP(fallo.codigo.texto ?? null) ?? fallo.nombre, gente.find((p) => p.id === elegida)!); cerrar() }}>
            {elegida ? `Es de ${nombreDe(elegida)}` : 'Elige quién es'}
          </BotonHoja>
        </HojaOpciones>
      )}
    </>
  )
  return { comprobar, nodos }
}
