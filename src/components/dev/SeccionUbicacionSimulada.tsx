import { useState } from 'react'
import { hasRealCoordinates } from '../../lib/distanceMock'
import { quitarDoradoDePrueba, useDoradoDePrueba } from '../../lib/doradoDePrueba'
import { useCompaneroStore } from '../../lib/hoyCompanero'
import { diaCorto } from '../../lib/nombreDeDia'
import { numberedStopsOf } from '../../lib/stopKind'
import { displayStopName } from '../../lib/format'
import type { Route } from '../../lib/types'
import { siguientePaso, PASOS_DEL_DORADO, useUbicacionSimulada } from '../../lib/ubicacionSimulada'
import { ojoStyle } from '../route/reservas/HojaAbajo'
import { Opciones } from './PanelDePruebas'

/**
 * (V101) «UBICACIÓN SIMULADA» en el panel «Pruebas» (solo con el «Modo viajes de prueba»): Real · Estoy en la parada de ahora · Llevarme a… (las paradas del viaje y los Dorados del destino).
 * Los Dorados son los que HOY ya ha recibido (`cerca.dorados`): ninguna petición nueva.
 */
export function SeccionUbicacionSimulada({ route }: { route: Route }) {
  const eleccion = useUbicacionSimulada((s) => s.eleccion)
  const elegir = useUbicacionSimulada((s) => s.elegir)
  const dorados = useCompaneroStore((s) => s.cerca?.dorados ?? null)
  const doradoDePrueba = useDoradoDePrueba()
  const [lista, setLista] = useState(eleccion.modo === 'lugar')
  const [nota, setNota] = useState<string | null>(null)

  const dorado = eleccion.modo === 'lugar' && eleccion.tipo === 'dorado' ? eleccion : null
  const paso = dorado ? siguientePaso(dorado.metros, dorado.enCoche) : null

  const irAlDorado = (d: { id: string; nombre: string; lat: number; lng: number }, enCoche: boolean) => {
    // El «Dorado de prueba» tapa a los de verdad mientras existe: se quita.
    if (doradoDePrueba) {
      quitarDoradoDePrueba()
      setNota('He quitado el Dorado de prueba.')
    }
    elegir({ modo: 'lugar', tipo: 'dorado', id: d.id, nombre: d.nombre, lat: d.lat, lng: d.lng, enCoche, metros: (enCoche ? PASOS_DEL_DORADO.coche : PASOS_DEL_DORADO.pie)[0] })
  }

  return (
    <div data-ubicacion-simulada-panel className="mt-5 flex flex-col gap-2">
      <span className="text-text/50" style={ojoStyle}>
        Ubicación simulada
      </span>
      <Opciones
        opciones={[
          { clave: 'ubi-real', texto: 'Real', activa: eleccion.modo === 'real' && !lista, onElegir: () => { elegir({ modo: 'real' }); setLista(false); setNota(null) } },
          { clave: 'ubi-parada', texto: 'Estoy en la parada de ahora', activa: eleccion.modo === 'parada' && !lista, onElegir: () => { elegir({ modo: 'parada' }); setLista(false); setNota(null) } },
          { clave: 'ubi-lugar', texto: 'Llevarme a…', activa: lista || eleccion.modo === 'lugar', onElegir: () => setLista((v) => !v) },
        ]}
      />
      {eleccion.modo === 'lugar' && (
        <p data-ubicacion-simulada-donde className="text-[13px] text-text/60">
          {dorado ? `${dorado.nombre} · a ${dorado.metros} m` : eleccion.nombre}
        </p>
      )}
      {dorado && paso != null && (
        <Opciones opciones={[{ clave: 'acercarme', texto: `Acercarme ${dorado.enCoche ? dorado.metros - paso : 50} m`, activa: false, onElegir: () => elegir({ ...dorado, metros: paso }) }]} />
      )}
      {lista && (
        <div data-ubicacion-simulada-lista className="flex max-h-[34vh] flex-col gap-2 overflow-y-auto">
          {dorados && dorados.lista.length > 0 ? (
            <>
              <span className="text-[13px] font-semibold text-text/70">{dorados.nombre}</span>
              <Opciones opciones={dorados.lista.map((d) => ({ clave: `dorado:${d.id}`, texto: d.hallado ? `${d.nombre} (encontrado)` : d.nombre, activa: dorado?.id === d.id, onElegir: () => irAlDorado(d, dorados.en_coche) }))} />
            </>
          ) : (
            <p className="text-[13px] text-text/60">Los Dorados salen aquí cuando HOY ha cargado.</p>
          )}
          {route.days.map((day) => {
            const paradas = numberedStopsOf(day).filter((s) => hasRealCoordinates(s.coordinates))
            if (paradas.length === 0) return null
            return (
              <div key={day.id} className="flex flex-col gap-1.5">
                <span className="text-[13px] font-semibold text-text/70">{diaCorto(route, day.dayNumber)}</span>
                <Opciones
                  opciones={paradas.map((s) => ({
                    clave: `parada:${s.id}`,
                    texto: displayStopName(s.name),
                    activa: eleccion.modo === 'lugar' && eleccion.tipo === 'parada' && eleccion.id === s.id,
                    onElegir: () => elegir({ modo: 'lugar', tipo: 'parada', id: s.id, nombre: displayStopName(s.name), lat: s.coordinates!.lat, lng: s.coordinates!.lng, enCoche: false, metros: 0 }),
                  }))}
                />
              </div>
            )
          })}
        </div>
      )}
      <p className="text-[13px] text-text/60">{nota ?? 'Solo en este móvil. Lo que ganes así se borra con «Reiniciar mis pruebas».'}</p>
    </div>
  )
}
