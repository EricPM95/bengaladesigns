import type { TipoDeTransporteCompartido } from '../../../lib/entradasPorPersona'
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
import { nombreAjenoEnTarjeta, revisarTarjetaDelVuelo, TITULO_TARJETA_NO_ES_DE_TU_VIAJE, type LineaDeNoCuadra } from '../../../lib/papelDelViaje'
import { HojaOpciones, OpcionTarjeta } from '../../ui/HojaOpciones'
import { useFotosDePerfil } from '../../../hooks/useFotosDePerfil'
import { CaraDePersona } from '../../compartir/CarasDelViaje'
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
  /** (V125b) Quienes van en este vuelo (en «¿Quién es?» los demás salen al final). Sin decirlo, los de «¿Quién va?» de la ruta. */
  van?: readonly string[]
  /** (V127a §6) Dónde se corrige el número del vuelo (la hoja lo pone en su borrador); sin decirlo, en el vuelo de todos. */
  ponerNumero?: (numero: string) => void
}

/** (V127a §6) El número escrito a mano estaba mal: se corrige para todos. (V129x §2) Lo acaba de confirmar: sin línea gris. */
export function ponerNumeroDelVuelo(kind: 'arrival' | 'departure', numero: string) {
  const route = useRouteStore.getState().route
  if (!route) return
  useRouteStore.getState().setLegCodigo(kind, numero)
}

/**
 * (V123e; V123f) Lo de UNA persona del viaje (su tarjeta, su asiento y su equipaje) a su fila compartida y, si soy yo, también a mi billete de siempre. Lo que no viene en `cambios` se queda como estaba.
 * El localizador es uno por reserva: el de la tarjeta NO sobrescribe el que ya hay. Solo al guardar (o al elegir de quién es): 1 `upsert` de la fila (≈ 5 KB).
 */
export function guardarLoDePersona(kind: 'arrival' | 'departure', personaId: string, cambios: { codigo?: CodigoDelBillete | null; asiento?: string; equipaje?: string; coche?: string; enBrazos?: boolean; pisoArriba?: boolean; deArchivo?: string }, /** (V132e §1) Una reserva suelta: su tipo y su id. No es la llegada ni la vuelta, así que no toca mi billete de siempre. */ suelta?: { tipo: TipoDeTransporteCompartido; refId: string }) {
  const tripId = useSyncStore.getState().activeTripId
  const tipo = suelta?.tipo ?? tipoDelTramo(kind)
  const refId: string = suelta?.refId ?? kind
  if (!tripId || !tipo) return
  const yoId = useViajeCompartido.getState().gente.find((p) => p.esYo)?.id ?? null
  const b = leerBCBP(cambios.codigo?.texto ?? null)
  const previo = useDocumentosDeEntrada.getState().docs.find((d) => d.tipo === tipo && d.refId === refId && d.clave === personaId) ?? null
  const codigo = cambios.codigo !== undefined ? cambios.codigo : (previo?.codigo ?? null)
  const de = (nuevo: string | undefined, antes: string | null | undefined) => (nuevo !== undefined ? nuevo.trim() || null : (antes ?? null))
  const marcas = { asiento: de(cambios.asiento, previo?.datos?.asiento), equipaje: de(cambios.equipaje, previo?.datos?.equipaje), coche: de(cambios.coche, previo?.datos?.coche), ...(cambios.enBrazos !== undefined ? { enBrazos: cambios.enBrazos } : {}), ...(cambios.pisoArriba !== undefined ? { pisoArriba: cambios.pisoArriba } : {}), ...(cambios.deArchivo !== undefined ? { deArchivo: cambios.deArchivo } : {}) }
  useDocumentosDeEntrada.getState().poner(tripId, {
    tipo, refId, clave: personaId, subidoPor: (cambios.codigo ? yoId : null) ?? previo?.subidoPor ?? yoId ?? personaId, para: previo?.para ?? [], nombre: nombreDeBCBP(cambios.codigo?.texto ?? null) ?? previo?.nombre ?? null,
    localizador: previo?.localizador ?? b?.localizador ?? null, personas: null, codigo,
    datos: { ...(previo?.datos ?? {}), ...marcas, numero: b ? `${b.companiaCodigo}${b.vuelo}`.toUpperCase() : (previo?.datos?.numero ?? null) },
  })
  if (personaId === yoId && !suelta) {
    const local = useBilleteStore.getState().datos[kind] ?? null
    useBilleteStore.getState().poner(tripId, kind, {
      horaRoma: local?.horaRoma ?? null, localizador: local?.localizador ?? b?.localizador ?? null, terminal: local?.terminal ?? null, asiento: marcas.asiento, coche: marcas.coche,
      embarque: local?.embarque ?? null, puerta: local?.puerta ?? null, equipaje: marcas.equipaje, altura: local?.altura ?? null, codigo, codigoFuera: local?.codigoFuera ?? null, dueno: yoId,
    }, { sinEspejo: true })
  }
}

/**
 * (V123e §4) LA TARJETA DE EMBARQUE, ¿ES DE ESTE VUELO Y DE ESTA PERSONA? `comprobar` llama a `aceptar` solo si lo es (o si no se puede saber); si no, sale su hoja y no se guarda nada.
 * Todo en el móvil: sin IA y sin consultas.
 */
export function useComprobarTarjeta(contexto: ContextoDeTarjeta | null | undefined, /** (V123f) «Es de otra persona del viaje»: la hoja del vuelo lo deja en su borrador (sin decirlo, se guarda al momento). */ alElegirPersona?: (personaId: string, codigo: CodigoDelBillete) => void): { comprobar: (codigo: CodigoDelBillete, aceptar: () => void, subirOtra: () => void, personaId?: string | null) => Promise<void>; nodos: ReactNode } {
  const gente = useViajeCompartido((s) => s.gente)
  const [fallo, setFallo] = useState<{ que: 'vuelo'; lineas: LineaDeNoCuadra[]; subirOtra: () => void } | { que: 'numero'; numero: string; lineas: LineaDeNoCuadra[]; aceptar: () => void; subirOtra: () => void } | { que: 'persona'; nombre: string; codigo: CodigoDelBillete; personaId: string; subirOtra: () => void; aceptar: () => void } | null>(null)
  const [eligiendo, setEligiendo] = useState(false)
  const [elegida, setElegida] = useState<string | null>(null)
  // Las fotos de las caras: solo se piden con la hoja «¿Quién es?» abierta (una firma por persona con foto, ≈ 1 KB).
  const fotos = useFotosDePerfil(eligiendo ? gente.map((p) => p.foto) : [])

  const comprobar = async (codigo: CodigoDelBillete, aceptar: () => void, subirOtra: () => void, personaId: string | null | undefined = contexto?.personaId) => {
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
    if (vuelo && !vuelo.soloNumero) return setFallo({ que: 'vuelo', lineas: vuelo.lineas, subirOtra })
    const seguir = () => {
      const todos = useViajeCompartido.getState().gente
      const p = todos.find((x) => (personaId ? x.id === personaId : x.esYo)) ?? null
      const ajeno = nombreAjenoEnTarjeta(codigo.texto, p, useSyncStore.getState().activeTripId)
      if (ajeno && p) return setFallo({ que: 'persona', nombre: ajeno, codigo, personaId: p.id, subirOtra, aceptar })
      setFallo(null)
      aceptar()
    }
    // (V127a §6) Solo cambia el número: se pregunta.
    if (vuelo?.soloNumero) return setFallo({ que: 'numero', numero: vuelo.soloNumero, lineas: vuelo.lineas, aceptar: seguir, subirOtra })
    seguir()
  }

  const cerrar = () => {
    setFallo(null)
    setEligiendo(false)
    setElegida(null)
  }
  // (V125b) «¿Quién es?»: TODAS las personas del viaje, también la del recuadro desde donde se sube; las que no van en este vuelo, al final.
  const marcados = contexto?.van ?? useRouteStore.getState().route?.cuentasEntre?.[contexto?.kind === 'departure' ? 'vuelta' : 'llegada']
  const noVa = (id: string) => (Array.isArray(marcados) && !marcados.includes(id) ? 1 : 0)
  const todas = [...gente].sort((a, b) => noVa(a.id) - noVa(b.id))
  const nombreDe = (id: string | null) => {
    const p = gente.find((x) => x.id === id)
    return p ? nombreVisible(p.nombre) || nombreDePila(p) || 'Alguien' : 'Alguien'
  }
  const nodos = (
    <>
      {fallo?.que === 'vuelo' && <HojaPapelNoCuadra datos="otro-vuelo" titulo={TITULO_TARJETA_NO_ES_DE_TU_VIAJE} lineas={fallo.lineas} onClose={cerrar} />}
      {fallo?.que === 'numero' && contexto && (
        <HojaPapelNoCuadra
          datos="numero"
          titulo="¿Es este vuelo?"
          lineas={fallo.lineas}
          onClose={cerrar}
          principal={{ texto: `Sí, poner ${fallo.numero}`, onClick: () => { const { aceptar: seguir, numero } = fallo; (contexto.ponerNumero ?? ((n: string) => ponerNumeroDelVuelo(contexto.kind, n)))(numero); seguir() } }}
          secundario={{ texto: 'No, subir otra', onClick: () => { const f = fallo.subirOtra; cerrar(); f() } }}
        />
      )}
      {fallo?.que === 'persona' && !eligiendo && (
        <HojaPapelNoCuadra
          datos="otra-persona"
          titulo={`Esta tarjeta es de ${fallo.nombre}, no de ${nombreDe(fallo.personaId)}`}
          onClose={cerrar}
          principal={{ texto: 'Subir otra', onClick: () => { const f = fallo.subirOtra; cerrar(); f() } }}
          secundario={todas.length > 1 ? { texto: 'Elegir a alguien del viaje', onClick: () => setEligiendo(true) } : { texto: 'Cancelar', onClick: cerrar }}
        />
      )}
      {fallo?.que === 'persona' && eligiendo && (
        <HojaOpciones onCerrar={cerrar} etiqueta={fallo.nombre} titulo="¿Quién es?" datos="tarjeta-de-quien" z={130}>
          {todas.map((p) => (
            <OpcionTarjeta key={p.id} sinCirculo icono={<CaraDePersona persona={p} tam={40} tono={gente.indexOf(p)} foto={p.foto ? (fotos[p.foto] ?? null) : null} />} titulo={nombreDe(p.id)} elegida={elegida === p.id} onClick={() => setElegida(p.id)} atributos={{ 'data-tarjeta-de-quien': p.id }} />
          ))}
          <BotonHoja tipo="principal" disabled={!elegida} datos="tarjeta-de-quien-confirmar" onClick={() => { if (!elegida || !contexto) return; if (elegida === fallo.personaId) fallo.aceptar(); else if (alElegirPersona) alElegirPersona(elegida, fallo.codigo); else { const asiento = leerBCBP(fallo.codigo.texto ?? null)?.asiento; guardarLoDePersona(contexto.kind, elegida, { codigo: fallo.codigo, ...(asiento ? { asiento } : {}) }) } aprenderNombre(useSyncStore.getState().activeTripId, nombreDeBCBP(fallo.codigo.texto ?? null) ?? fallo.nombre, gente.find((p) => p.id === elegida)!); cerrar() }}>
            {elegida ? `Es de ${nombreDe(elegida)}` : 'Elige quién es'}
          </BotonHoja>
        </HojaOpciones>
      )}
    </>
  )
  return { comprobar, nodos }
}
