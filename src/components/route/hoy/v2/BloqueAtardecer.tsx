import { useEffect, useState } from 'react'
import type { Coordinates, Route } from '../../../../lib/types'
import { contraer, elSitio, lugarCon } from '../../../../lib/articulos'
import { hasRealCoordinates } from '../../../../lib/distanceMock'
import { urlComoLlegar } from '../../../../lib/hoyParada'
import type { FraseDeAtardecer } from '../../../../lib/puestaDeSolYManana'
import { alCambiarSugerencias, sugerenciasDelCompanero } from '../../../../lib/sugerenciasCompanero'
import { apuntarGanchos, ATARDECER, ganchoLibre, nombrar } from '../../../../lib/textosCompanero'
import { useVoz } from '../../../../lib/useVoz'
import { BOTON_CLARO } from '../../../ui/botonesOro'
import { Icono } from '../../../ui/Icono'
import { AvisoDelCompanero, CruzDeAviso, useAvisoCerrado } from './AvisosHoy'

/**
 * (V66 §2, Design «Atardecer Bloque»; V94a, guía §3.5 y §5.7) EL BLOQUE DEL ATARDECER, ya en la zona de avisos de arriba (cuenta para el tope del compañero) y con su cruz.
 * Arriba, pequeño, «ATARDECER · 18:05»; debajo el título, la frase de la guía (que no lo repite) y, a lo ancho, el botón claro con la flecha «Ir a {sitio}». Sin ningún sitio cerca: solo la hora.
 * Se apaga con «Sugerencias del compañero». Cero consultas.
 */
const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
/** Se sale con tiempo: el trayecto y un cuarto de hora antes de la puesta, a los 5 minutos de abajo. */
export function horaDeSalirAlAtardecer(horaDelSol: string, minutos: number, ahoraMin: number): string | null {
  const [h, m] = horaDelSol.split(':').map(Number)
  const t = Math.floor((h * 60 + m - 15 - minutos) / 5) * 5
  return t > ahoraMin ? `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : null
}

export function BloqueAtardecer({ route, dateIso, frase, ganchos, ubicacion, enCoche, ahoraMin }: { route: Route; dateIso: string; frase: FraseDeAtardecer; ganchos: Record<string, string>; ubicacion: Coordinates | null; enCoche: boolean; ahoraMin: number }) {
  const [sugerencias, setSugerencias] = useState(sugerenciasDelCompanero())
  useEffect(() => alCambiarSugerencias(() => setSugerencias(sugerenciasDelCompanero())), [])
  const [cerrado, cerrar] = useAvisoCerrado(`${route.id}:${dateIso}`, 'atardecer')
  if (cerrado || !sugerencias) return null
  return (
    <AvisoDelCompanero id="atardecer" tipo="atardecer" viaje={route.id} dateIso={dateIso}>
      <Bloque route={route} dateIso={dateIso} frase={frase} ganchos={ganchos} ubicacion={ubicacion} enCoche={enCoche} ahoraMin={ahoraMin} onCerrar={cerrar} />
    </AvisoDelCompanero>
  )
}

function Bloque({ route, dateIso, frase, ganchos, ubicacion, enCoche, ahoraMin, onCerrar }: { route: Route; dateIso: string; frase: FraseDeAtardecer; ganchos: Record<string, string>; ubicacion: Coordinates | null; enCoche: boolean; ahoraMin: number; onCerrar: () => void }) {
  const voz = useVoz()
  const cerca = frase.tipo === 'cerca' ? frase.cerca[0] : null
  const destinoDelBoton = frase.tipo === 'parada' && frase.parada && hasRealCoordinates(frase.parada.coordinates)
    ? { nombre: frase.parada.name, coordinates: frase.parada.coordinates, coche: enCoche }
    : cerca
      ? { nombre: cerca.nombre, coordinates: cerca.coordinates, coche: cerca.modo === 'coche' }
      : null
  const titulo = frase.tipo === 'parada' ? contraer(ATARDECER.tituloEnRuta(voz, `en ${frase.botonCorto ?? elSitio(frase.sitio)}`)) : ATARDECER.titulo(frase.hora)
  // El gancho del sitio, solo si aún no se ha dicho en este viaje.
  const momento = `atardecer:${dateIso}`
  const clave = cerca ? (Object.keys(ganchos).find((k) => sinTildes(k) === sinTildes(cerca.nombre)) ?? null) : null
  const gancho = clave ? ganchoLibre(route.id, momento, clave, ganchos[clave]) : null
  useEffect(() => {
    if (clave && gancho) apuntarGanchos(route.id, momento, [clave])
  }, [route.id, momento, clave, gancho])
  const texto = frase.tipo === 'parada'
    ? ATARDECER.enRuta(voz)
    : cerca
      ? contraer(ATARDECER.frase(nombrar(cerca.corto, gancho), { pareja: route.answers.companion === 'couple' && voz.grupo, min: cerca.minutos, salir: horaDeSalirAlAtardecer(frase.hora, cerca.minutos, ahoraMin), enCoche: cerca.modo === 'coche' }))
      : null
  return (
    <div data-hoy-atardecer={frase.tipo} className="relative flex flex-none flex-col gap-3.5 overflow-hidden rounded-[26px] px-[18px] pb-4 pt-[18px] text-white" style={{ background: 'linear-gradient(160deg,#FBD59A 0%,#EC9468 48%,#8A4A82 100%)', boxShadow: '0 18px 30px -20px rgba(122,62,120,.8)' }}>
      <span aria-hidden="true" className="pointer-events-none absolute" style={{ right: -30, top: -34, width: 150, height: 150, borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,244,214,.55),rgba(255,244,214,0) 68%)' }} />
      <span className="absolute right-3 top-1.5 z-10 flex"><CruzDeAviso oscuro onClick={onCerrar} /></span>
      <span data-hoy-atardecer-etiqueta className="relative flex items-center gap-2" style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.16em', opacity: 0.95 }}>
        <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full" style={{ background: 'rgba(255,255,255,.24)' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M17 18a5 5 0 0 0-10 0M12 9V4M4.2 11.2l1.4 1.4M19.8 11.2l-1.4 1.4M2 18h20M7 22h10M9 6l3-3 3 3" />
          </svg>
        </span>
        {`ATARDECER · ${frase.hora}`}
      </span>
      <b data-hoy-atardecer-titulo className="relative pr-5" style={{ font: "400 27px/1.12 'Instrument Serif',serif", textWrap: 'balance' as never }}>{titulo}</b>
      {texto && <span data-hoy-atardecer-texto className="relative" style={{ font: "500 14px/1.45 'Geist'", opacity: 0.95 }}>{texto}</span>}
      {destinoDelBoton && (
        <a href={urlComoLlegar(destinoDelBoton.coordinates, ubicacion, destinoDelBoton.coche)} target="_blank" rel="noopener noreferrer" data-hoy-atardecer-como-llegar className="relative flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl no-underline" style={{ ...BOTON_CLARO, font: "700 15px 'Geist'" }}>
          <Icono nombre="comoIr" size={18} grosor={2} />
          {/* (V70, V66-3) Botón corto: «Ir a El Golfo», «Ir al Pincio». */}
          {contraer(ATARDECER.boton(frase.botonCorto ? `a ${frase.botonCorto}` : lugarCon('a', destinoDelBoton.nombre)))}
        </a>
      )}
    </div>
  )
}
