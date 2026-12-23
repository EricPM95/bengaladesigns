import { useEffect, useRef, useState } from 'react'
import { doradoCercano, ganaSolo, metrosEntre, puedeBoton, reglasDe, textoDeDistancia, zonaDeBusqueda } from '../../../../../shared/logros/dorados.js'
import { useCompaneroStore } from '../../../../lib/hoyCompanero'
import { mandarHecho } from '../../../../lib/logros'
import { usePagoActivoEnHoy } from '../../../../lib/pago'
import { sonar } from '../../../../lib/sonidos'
import { alCambiarSugerencias, sugerenciasDelCompanero } from '../../../../lib/sugerenciasCompanero'
import { avisarAbajo } from '../../../../store/useAvisoDeAbajo'
import { doradosDePrueba, marcarHalladoDePrueba, momentoDeDoradoDePrueba, useDoradoDePrueba } from '../../../../lib/doradoDePrueba'
import { useLogrosStore } from '../../../../store/useLogrosStore'
import { useSyncStore } from '../../../../store/useSyncStore'
import type { Route } from '../../../../lib/types'
import { HojaZonaDorado } from './HojaZonaDorado'
import { CuerpoDeDorado } from './TarjetaDorado'
import { TarjetaDeAbajo, useTurnoDeTarjeta } from '../../../ui/TarjetaDeAbajo'
import { usePosicionDorados } from './usePosicionDorados'
import { doradosHallados, escondidosHoy, esconderDorado, recuperarDorado, apuntarHallado, apuntarAvisado, sonarUnaVez } from './marcasDeDorados'

/**
 * (V95a §3 y §4) EL JUEGO DE LOS DORADOS EN HOY. Va solo, en su sitio (debajo de la zona de avisos, fuera de su cola: nunca «+1» y no cuenta para el tope del compañero). Solo el Dorado MÁS CERCANO.
 *   - A unos 300 m (en coche, 2 km) sale la tarjeta, con su sonido; los metros bajan solos, sin sonido; a 40 m o menos (en coche, menos de 100) sale el botón (a pie, con su sonido; en coche, un solo sonido).
 *   - Se gana solo a unos 25 m (30 en coche) con buena precisión, o al tocar el botón. La cruz lo esconde SOLO por hoy, sin preguntar, con [Deshacer] abajo (si se pasa al lado, se gana igual).
 *   - Se apaga con «Sugerencias del compañero», como todo lo del compañero (y sale con el pase o en el día de prueba).
 * Los Dorados llegan en la respuesta de «cerca de aquí» (la que HOY ya pide): ninguna consulta nueva. Solo al encontrar uno se manda al servidor (`POST /api/logros/dorado`, como mucho 5 por destino).
 */
export function DoradoDeHoy({ route, dateIso }: { route: Route; dateIso: string }) {
  const tripId = useSyncStore((s) => s.activeTripId) ?? route.id
  const doradosReales = useCompaneroStore((s) => s.cerca?.dorados ?? null)
  // (V95d) El Dorado de prueba (solo administrador con el modo de pruebas): mientras existe, es el único que se mira, con el mismo juego de siempre.
  const prueba = useDoradoDePrueba()
  const dorados = prueba ? doradosDePrueba(prueba) : doradosReales
  const [sugerencias, setSugerencias] = useState(sugerenciasDelCompanero())
  useEffect(() => alCambiarSugerencias(() => setSugerencias(sugerenciasDelCompanero())), [])
  const [vuelta, setVuelta] = useState(0)
  const repintar = () => setVuelta((n) => n + 1)
  const enCoche = Boolean(dorados?.en_coche)
  const hallados = doradosHallados(tripId)
  const lista = (dorados?.lista ?? []).map((d) => ({ ...d, hallado: d.hallado || hallados.includes(d.id) }))
  const pendientes = lista.filter((d) => !d.hallado)
  const conPaseHoy = usePagoActivoEnHoy()
  const activo = (conPaseHoy || Boolean(prueba)) && sugerencias && pendientes.length > 0
  const [fina, setFina] = useState(false)
  const posicion = usePosicionDorados(activo, fina)
  useEffect(() => {
    const margen = reglasDe(enCoche).aviso_m * 2
    setFina(Boolean(posicion) && pendientes.some((d) => metrosEntre(posicion!, d) <= margen))
  }, [posicion, enCoche, pendientes.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const visibleId = useRef<string | null>(null)
  const cerca = activo && posicion ? doradoCercano({ lista, posicion, enCoche, escondidos: escondidosHoy(tripId, dateIso), visibleId: visibleId.current }) : null
  visibleId.current = cerca?.dorado.id ?? null

  const [enviando, setEnviando] = useState<string | null>(null)
  const intentos = useRef(new Map<string, number>())
  const encontrar = async (id: string, modo: 'auto' | 'boton') => {
    if (!posicion || (modo === 'auto' && Date.now() - (intentos.current.get(id) ?? 0) < 30_000)) return
    if (intentos.current.get(id) === Number.MAX_SAFE_INTEGER) return
    intentos.current.set(id, Number.MAX_SAFE_INTEGER) // en vuelo: no se manda dos veces
    if (prueba) {
      // (V95d) De prueba: solo la pantalla de encontrado. Ni servidor, ni EXP, ni totales: nada se manda ni se suma.
      marcarHalladoDePrueba()
      useLogrosStore.setState((s) => ({ momentos: [...s.momentos, momentoDeDoradoDePrueba(prueba)] }))
      setHoja(null)
      repintar()
      return
    }
    setEnviando(id)
    const r = await mandarHecho({ tipo: 'dorado', cuerpo: { trip_id: tripId, id, modo, instante: new Date().toISOString(), ubicacion: posicion } })
    setEnviando(null)
    // Sin cobertura (null) queda guardado en el móvil y se manda solo al volver la señal: aquí ya está encontrado.
    if (!r || r.cuenta) {
      intentos.current.delete(id)
      apuntarHallado(tripId, id)
      setHoja(null)
      useLogrosStore.getState().recibir(r)
      repintar()
    } else {
      intentos.current.set(id, Date.now())
      useLogrosStore.getState().recibir(r)
    }
  }

  // Se gana solo: cualquiera que falte (también el escondido hoy) al pasar al lado con buena precisión.
  useEffect(() => {
    if (!activo || !posicion) return
    const aqui = pendientes.find((d) => ganaSolo(metrosEntre(posicion, d), posicion.precision ?? Number.NaN, enCoche))
    if (aqui) void encontrar(aqui.id, 'auto')
  }, [activo, posicion?.lat, posicion?.lng, posicion?.precision, pendientes.length, vuelta]) // eslint-disable-line react-hooks/exhaustive-deps

  // El sonido: una vez al aparecer y, a pie, otra vez al estar al lado. En coche, uno solo. Los metros que bajan no suenan.
  const alLado = cerca ? puedeBoton(cerca.metros, enCoche) : false
  useEffect(() => {
    if (!cerca) return
    const base = `${tripId}:${dateIso}:${cerca.dorado.id}`
    if (alLado && !enCoche) {
      sonarUnaVez(`${base}:cerca`, null)
      sonarUnaVez(`${base}:al-lado`, () => void sonar('oculto_mas_cerca'))
    } else sonarUnaVez(`${base}:cerca`, () => void sonar('oculto_brilla'))
  }, [cerca?.dorado.id, alLado, enCoche, tripId, dateIso]) // eslint-disable-line react-hooks/exhaustive-deps

  // (V95b) El que ya ha avisado queda apuntado para el mapa de logros (los metros redondeados: no se escribe a cada paso).
  const metrosApuntados = cerca ? Math.max(25, Math.round(cerca.metros / 25) * 25) : null
  useEffect(() => {
    if (!prueba && cerca && dorados && metrosApuntados != null) apuntarAvisado(dorados.destino, { id: cerca.dorado.id, lat: cerca.dorado.lat, lng: cerca.dorado.lng, metros: metrosApuntados })
  }, [dorados?.destino, cerca?.dorado.id, metrosApuntados]) // eslint-disable-line react-hooks/exhaustive-deps

  const [hoja, setHoja] = useState<string | null>(null)
  // (V112c §4) La tarjeta sale ABAJO, como las demás tarjetas pequeñas; no entra en su cola (dura mientras haya un Dorado cerca) y se aparta mientras haya otra a la vista.
  const toca = useTurnoDeTarjeta(true)
  if (!cerca || !dorados || !posicion) return null
  const { dorado, metros } = cerca
  const esconder = () => {
    esconderDorado(tripId, dateIso, dorado.id)
    repintar()
    avisarAbajo({ id: `dorado:${dorado.id}:${Date.now()}`, texto: 'Dorado escondido por hoy', accion: { etiqueta: 'Deshacer', alTocar: () => { recuperarDorado(tripId, dateIso, dorado.id); repintar() } } })
  }
  return (
    <>
      <TarjetaDeAbajo toca={toca} etiqueta={`Hay un Dorado cerca. ${textoDeDistancia(metros, enCoche)}`} datos={{ 'data-dorado': '1' }}>
        <CuerpoDeDorado conjunto={dorados.nombre} metros={metros} enCoche={enCoche} enviando={enviando === dorado.id} encontrados={lista.filter((d) => d.hallado).length} total={lista.length} simbolo={(dorados as { simbolo?: string }).simbolo ?? 'laurel'} onAbrir={() => setHoja(dorado.id)} onCerrar={esconder} onDelante={() => void encontrar(dorado.id, 'boton')} />
      </TarjetaDeAbajo>
      {hoja === dorado.id && <HojaZonaDorado titulo={textoDeDistancia(metros, enCoche)} zona={zonaDeBusqueda(dorado, metros, enCoche, dorado.id)} tu={posicion} onCerrar={() => setHoja(null)} />}
    </>
  )
}
