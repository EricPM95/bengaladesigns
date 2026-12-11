import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { EsperaCompleta } from '../../ui/EsperaCompleta'
import { metrosEntre, reglasDe, textoDeDistancia, zonaDeBusqueda } from '../../../../shared/logros/dorados.js'
import { useRouteStore } from '../../../store/useRouteStore'
import { esDestinoDeCoche } from '../../../lib/experienceCategoryBank'
import { getTodayTripContext } from '../../../lib/todayMode'
import { useCompaneroStore } from '../../../lib/hoyCompanero'
import { bloquearScroll } from '../../../lib/capasSeguras'
import { viajaEnGrupo } from '../../../lib/viajaEnGrupo'
import { llevarALaParada } from '../../../lib/cambiarParada'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { usePosicionDorados } from '../../route/hoy/dorados/usePosicionDorados'
import { doradosAvisados, doradosHallados } from '../../route/hoy/dorados/marcasDeDorados'
import { useMomentosUI } from '../momentos/useMomentosUI'
import { useLogrosPantallas } from '../pantallas/useLogrosPantallas'
import { SimboloDorado, simboloDeColeccionDorada } from '../dorados/Escudo'
import { pedirMapa, type DatosDelMapa } from './api'
import { chipsDelMapa, claveDeGema, conCirculos, pinesDelMapa, retoEnElMapa, sitioEnLaRuta, type Filtro, type PinDelMapa } from './logica'
import { MapaConPines, type Circulo, type Marca } from './MapaConPines'
import { DibujoDeTrofeo, FichaDeCirculo, FichaDeGema, FichaDeTrofeo } from './Fichas'
import { GemaDeHoy } from './GemaDeHoy'
import { ICONO_ESTRELLA, ICONO_MAPA, ICONO_ROMBO, ICONO_TROFEO, PinDeGema } from './iconos'
import { AvisoDelMapa } from './AvisoDelMapa'
import { useMapaDeLogros, type MapaAbierto } from './useMapaDeLogros'

/**
 * (V95b; Design «Mapa de logros v2») EL MAPA DE LOGROS: a pantalla completa, sin menú, se cierra con la cruz de arriba a la derecha. Arriba, los filtros con su cuenta; abajo, nada hasta que se toca algo.
 * Se pintan todas las gemas, los emblemas ocultos y los Dorados YA ENCONTRADOS y el círculo de un Dorado que ya ha avisado. Lo no encontrado no sale (el servidor ni lo manda). Nada se anima.
 * Una sola consulta al abrirlo (`pedirMapa`).
 */
const GEIST = "'Geist',system-ui,sans-serif"
const MONO = "'Geist Mono',monospace"

type Eleccion = { t: 'pin'; key: string } | { t: 'circulo'; id: string } | null

const sinTildes = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

export default function MapaDeLogros({ abierto }: { abierto: MapaAbierto }): ReactNode {
  const durante = abierto.modo === 'durante'
  const [datos, setDatos] = useState<DatosDelMapa | null>(null)
  const [fallo, setFallo] = useState(false)
  const [intento, setIntento] = useState(0)
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [eleccion, setEleccion] = useState<Eleccion>(null)
  useEffect(() => bloquearScroll(), [])
  useEffect(() => {
    let vivo = true
    setFallo(false)
    void pedirMapa(abierto.destino, durante ? abierto.tripId : null).then((d) => {
      if (!vivo) return
      if (d) setDatos(d)
      else setFallo(true)
    })
    return () => {
      vivo = false
    }
  }, [abierto.destino, abierto.tripId, durante, intento])

  // La ruta abierta, solo si es la de este destino y solo durante el viaje.
  const ruta = useRouteStore((s) => s.route)
  const simulado = useRouteStore((s) => s.dev_simulated_today_iso)
  const esteViaje = durante && ruta && sinTildes(ruta.destination ?? '') === sinTildes(abierto.ciudad) ? ruta : null
  const hoyCtx = useMemo(() => (esteViaje ? getTodayTripContext(esteViaje, simulado ?? undefined) : null), [esteViaje, simulado])
  const hoy = durante ? (hoyCtx?.dateIso ?? datos?.viaje?.hoy ?? null) : null
  const posicion = usePosicionDorados(durante, true)

  const cerca = useCompaneroStore((s) => s.cerca)
  const reto = useMemo(() => {
    if (!durante || !datos) return null
    const delMovil = cerca?.retos?.find((r) => datos.colecciones.some((c) => c.id === r.coleccion))
    return retoEnElMapa(delMovil ?? datos.reto, datos, viajaEnGrupo())
  }, [durante, datos, cerca])

  // Los Dorados que ya han avisado (se apunta en el móvil al salir su tarjeta) y siguen sin encontrar: su círculo, nunca su punto.
  const enCoche = esDestinoDeCoche(abierto.ciudad)
  const circulos = useMemo(() => {
    if (!datos) return []
    const hallados = new Set([...datos.dorados_hallados, ...(abierto.tripId ? doradosHallados(abierto.tripId) : [])])
    return doradosAvisados(datos.destino)
      .filter((a) => !hallados.has(a.id))
      .map((a) => ({ aviso: a, zona: { key: a.id, ...zonaDeBusqueda(a, a.metros, enCoche, a.id) } }))
  }, [datos, abierto.tripId, enCoche])
  const circulosVistos: Circulo[] = useMemo(() => (conCirculos(filtro) ? circulos.map((c) => c.zona) : []), [circulos, filtro])

  const pines = useMemo(() => (datos ? pinesDelMapa(datos, filtro) : []), [datos, filtro])
  const encuadre = useMemo(() => (datos ? datos.gemas.map((g) => ({ lat: g.lat, lng: g.lng })) : []), [datos])
  const elegir = (e: Eleccion) => setEleccion(e)
  const marcas: Marca[] = useMemo(() => {
    if (!datos) return []
    const m: Marca[] = pines.map((p) => {
      const elegido = eleccion?.t === 'pin' && eleccion.key === p.key
      const conReto = Boolean(reto && p.que.tipo === 'gema' && !p.que.tuya && p.que.gema.sitio === reto.sitio)
      // Un trofeo que cae justo encima de una gema (o de otro) se aparta un poco para que se vean los dos.
      const encima = p.que.tipo === 'trofeo' && pines.some((o) => o.key !== p.key && o.key < p.key !== (o.que.tipo === 'trofeo') && Math.abs(o.lat - p.lat) < 0.00035 && Math.abs(o.lng - p.lng) < 0.00045)
      return { key: p.key, lat: p.lat, lng: p.lng, z: elegido ? 6 : conReto ? 5 : p.que.tipo === 'trofeo' ? 4 : p.que.tuya ? 3 : 2, apartar: encima ? [24, -22] : undefined, contenido: <Pin pin={p} destino={datos.destino} elegido={elegido} conReto={conReto} onClick={() => elegir({ t: 'pin', key: p.key })} /> }
    })
    for (const c of circulosVistos) {
      const elegido = eleccion?.t === 'circulo' && eleccion.id === c.key
      m.push({ key: `circulo:${c.key}`, lat: c.lat, lng: c.lng, z: elegido ? 6 : 1, contenido: <button type="button" data-pin="circulo" aria-label="La zona de un Dorado" onClick={() => elegir({ t: 'circulo', id: c.key })} style={{ width: 44, height: 44, borderRadius: '50%', border: elegido ? '3px solid #1C2230' : 0, background: 'transparent', cursor: 'pointer', padding: 0 }} /> })
    }
    if (durante && posicion) m.push({ key: 'yo', lat: posicion.lat, lng: posicion.lng, z: 7, contenido: <span data-pin="yo" aria-label="Tu posición" style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}><span style={{ width: 18, height: 18, borderRadius: '50%', boxSizing: 'border-box', background: '#2F6FE0', border: '3px solid #fff', boxShadow: '0 0 0 12px rgba(47,111,224,.16),0 2px 6px rgba(0,0,0,.3)' }} /></span> })
    return m
  }, [datos, pines, circulosVistos, eleccion, reto, durante, posicion])

  const elegida = eleccion?.t === 'pin' ? pines.find((p) => p.key === eleccion.key) : undefined
  const circulo = eleccion?.t === 'circulo' ? circulos.find((c) => c.aviso.id === eleccion.id) : undefined
  const cerrarFicha = () => setEleccion(null)
  /** Irse a otra parte de la app: se cierra el mapa y todo lo de logros que hubiera debajo. */
  const salir = () => {
    useMapaDeLogros.getState().cerrar(false)
    useMomentosUI.getState().cerrarHojaLogros()
    useLogrosPantallas.getState().cerrarTodo()
  }
  const titulo = durante ? `${datos?.ciudad ?? abierto.ciudad} · Mapa de logros` : `Lo que te falta en ${datos?.ciudad ?? abierto.ciudad}`

  let distancia: string | null = null
  if (circulo && durante && posicion) {
    const m = metrosEntre(posicion, circulo.aviso)
    if (m <= reglasDe(enCoche).aviso_m * 1.5) {
      const t = textoDeDistancia(m, enCoche)
      distancia = t.startsWith('A ') ? `a ${t.slice(2)}` : t
    }
  }

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Mapa de logros" data-pantalla-mapa-logros={abierto.modo} data-filtro={filtro} className="mo" style={{ position: 'fixed', inset: 0, zIndex: 88, display: 'flex', flexDirection: 'column', background: '#F4EFE4', color: '#1C2230', fontFamily: GEIST, paddingTop: 'env(safe-area-inset-top,0px)' }}>
      <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 10, minHeight: 64, padding: '4px 10px 0 20px' }}>
        <span data-mapa-titulo style={{ flex: 1, minWidth: 0, font: "400 26px/1.1 'Instrument Serif',serif", letterSpacing: '-.01em', textWrap: 'balance' as never }}>{titulo}</span>
        <CruzDeHoja enLinea onCerrar={() => useMapaDeLogros.getState().cerrar()} />
      </div>
      <div style={{ flex: 1, minHeight: 0, position: 'relative', isolation: datos ? 'isolate' : undefined }}>
        {datos && <MapaConPines marcas={marcas} circulos={circulosVistos} encuadre={encuadre} onCirculo={(id) => elegir({ t: 'circulo', id })} onFondo={cerrarFicha} />}
        {datos && (
          <div data-mapa-filtros style={{ position: 'absolute', left: 0, right: 0, top: 0, zIndex: 20, display: 'flex', gap: 8, overflowX: 'auto', overflowY: 'hidden', touchAction: 'pan-x', scrollbarWidth: 'none', padding: '10px 14px 12px' }}>
            {chipsDelMapa(datos).map((c) => {
              const activo = filtro === c.id
              return (
                <button key={c.id} type="button" aria-pressed={activo} data-filtro-del-mapa={c.id} onClick={() => { setFiltro(c.id); setEleccion(null) }} style={{ flex: 'none', height: 38, padding: '0 14px 0 5px', borderRadius: 999, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', whiteSpace: 'nowrap', background: activo ? '#1C2230' : '#FFFDF8', color: activo ? '#FFFDF8' : '#1C2230', border: activo ? '1px solid #1C2230' : '1px solid rgba(28,34,48,.12)', boxShadow: '0 6px 14px -10px rgba(28,34,48,.55)', font: `500 14px ${GEIST}` }}>
                  <span aria-hidden="true" style={{ width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: activo ? 'oklch(0.74 0.16 65)' : '#F1EADC', color: '#1C2230', overflow: 'hidden' }}>
                    <IconoDelFiltro id={c.id} destino={datos.destino} />
                  </span>
                  <span data-filtro-texto>{c.texto}</span>
                  <span data-filtro-cuenta style={{ font: `500 11px ${MONO}`, opacity: 0.6 }}>{c.cuenta}</span>
                </button>
              )
            })}
          </div>
        )}
        {!datos && fallo && (
          <div role="alert" data-mapa-cargando="fallo" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 30, textAlign: 'center' }}>
            <p style={{ margin: 0, font: `400 15px/1.35 ${GEIST}`, color: 'rgba(28,34,48,.7)' }}>No se ha podido cargar, vuelve a probar.</p>
            <button type="button" data-reintentar-mapa onClick={() => setIntento((n) => n + 1)} style={{ height: 48, padding: '0 24px', borderRadius: 999, cursor: 'pointer', border: '1px solid rgba(181,138,46,.6)', background: '#FFFDF8', color: '#1C2230', font: `700 15px ${GEIST}` }}>Reintentar</button>
          </div>
        )}
        {!datos && !fallo && (
          <span data-mapa-cargando="1">
            <EsperaCompleta onCerrar={() => useMapaDeLogros.getState().cerrar()} />
          </span>
        )}
        {datos && elegida?.que.tipo === 'trofeo' && <FichaDeTrofeo trofeo={elegida.que.trofeo} destino={datos.destino} onCerrar={cerrarFicha} />}
        {datos && elegida?.que.tipo === 'gema' && (() => {
          const gema = elegida.que.gema
          const comun = {
            datos,
            gema,
            durante,
            tripId: abierto.tripId,
            reto: reto && elegida.key === claveDeGema(reto.sitio) && !elegida.que.tuya ? reto.texto : null,
            onCerrar: cerrarFicha,
            onVerEnHoy: () => { salir(); useRouteStore.getState().setMode('today') },
            onVerEnDias: (e: { dayId: string; stop: { id: string } }) => { salir(); llevarALaParada(e.dayId, e.stop.id) },
          }
          const enRuta = durante ? sitioEnLaRuta(esteViaje, gema, hoy) : null
          return esteViaje ? (
            <GemaDeHoy key={gema.sitio} {...comun} route={esteViaje} hoyCtx={hoyCtx} enRuta={enRuta} posicion={posicion} onSalir={salir} />
          ) : (
            <FichaDeGema {...comun} enRuta={enRuta} minutos={null} acciones={{ aHoy: null, aMiViaje: null }} />
          )
        })()}
        {datos && circulo && <FichaDeCirculo ciudad={datos.ciudad} distancia={distancia} onCerrar={cerrarFicha} />}
        {durante && <AvisoDelMapa />}
      </div>
    </div>,
    document.body,
  )
}

function IconoDelFiltro({ id, destino }: { id: Filtro; destino: string }) {
  if (id === 'dorados') return <SimboloDorado simbolo={simboloDeColeccionDorada(`dorados_${destino}`)} tam={26} />
  const d = id === 'todas' ? ICONO_MAPA : id === 'trofeos' ? ICONO_TROFEO : /imprescindibles/.test(id) ? ICONO_ESTRELLA : ICONO_ROMBO
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

/** Un icono del mapa: todos miden lo mismo (40 px). El elegido lleva su aro; el del reto, un aro verde y su etiqueta. */
function Pin({ pin, destino, elegido, conReto, onClick }: { pin: PinDelMapa; destino: string; elegido: boolean; conReto: boolean; onClick: () => void }) {
  const q = pin.que
  const estado = q.tipo === 'gema' ? (q.tuya ? 'tuya' : 'falta') : 'conseguido'
  const nombre = q.tipo === 'gema' ? q.gema.nombre : q.trofeo.titulo
  return (
    <button type="button" data-pin={q.tipo === 'gema' ? 'gema' : q.trofeo.tipo} data-pin-id={q.tipo === 'gema' ? q.gema.sitio : q.trofeo.id} data-estado={estado} aria-label={nombre} onClick={(e) => { e.stopPropagation(); onClick() }} style={{ position: 'relative', width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 0, background: 'transparent', padding: 0, cursor: 'pointer' }}>
      {conReto && <span aria-hidden="true" style={{ position: 'absolute', left: -5, top: -5, width: 54, height: 54, borderRadius: '50%', border: '2px solid #3FAE6A', boxSizing: 'border-box' }} />}
      {elegido && <span data-pin-elegido aria-hidden="true" style={{ position: 'absolute', left: -7, top: -7, width: 58, height: 58, borderRadius: '50%', border: '3px solid #1C2230', boxSizing: 'border-box', boxShadow: '0 0 0 4px rgba(255,253,248,.92)' }} />}
      <span data-pin-dibujo style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', filter: q.tipo === 'trofeo' ? 'drop-shadow(0 4px 5px rgba(28,34,48,.45))' : undefined }}>
        {q.tipo === 'gema' ? <PinDeGema tuya={q.tuya} /> : <DibujoDeTrofeo trofeo={q.trofeo} destino={destino} tam={40} />}
      </span>
      {conReto && (
        <span data-etiqueta-reto style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', top: 46, height: 22, padding: '0 10px', borderRadius: 999, background: '#1C2230', color: '#FFFDF8', display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap', font: `700 10.5px ${GEIST}`, boxShadow: '0 6px 12px -6px rgba(28,34,48,.6)' }}>
          <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: '#6FCF8A' }} />
          Reto de hoy
        </span>
      )}
    </button>
  )
}
