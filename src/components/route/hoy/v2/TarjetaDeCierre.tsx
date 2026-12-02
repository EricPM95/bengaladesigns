import { useState, type ReactNode } from 'react'
import type { DayPlan, Route, Stop } from '../../../../lib/types'
import { elSitio, lugarCon } from '../../../../lib/articulos'
import { displayStopName } from '../../../../lib/format'
import { urlParaMostrar } from '../../../../lib/fotosViaje'
import { useCompaneroStore } from '../../../../lib/hoyCompanero'
import { pesoDe, type DatosDeImportancia } from '../../../../lib/masVisitas'
import { useNombreDelDestino } from '../../../../lib/nombreDelDestino'
import { useCompaneroDelDestino } from '../../../../lib/useCompaneroDelDestino'
import { BOTON_VER_RESUMEN, FIN_CON_ATARDECER, elegirVariante, frasesDeFinDelDia, segundaDeFinDelDia } from '../../../../lib/textosCompanero'
import { useFotosViaje } from '../../../../lib/useFotosViaje'
import { useVoz } from '../../../../lib/useVoz'
import { fotosSinRepetir } from '../../../logros/momentos/datosDelResumenViaje'
import { BOTON_CLARO } from '../../../ui/botonesOro'
import { Icono } from '../../../ui/Icono'
import { ImagenConFundido } from '../../../ui/ImagenConFundido'
import { AlbumDeColeccion, ListaDeColecciones } from './RetoDelDia'
import { useFotoDeParada } from './useFotoDeParada'

/**
 * (V93b §1; Design «Hoy Al Acabar», AC1-AC3) LA TARJETA DE CIERRE del día acabado. Cálida y con las fotos del viajero; ya no se parece a «Mañana». NUNCA vacía:
 *  · con el atardecer visto: naranja, con su sol («Hoy has visto el atardecer · Qué manera de acabar el día. Un cierre perfecto en El Golfo.»);
 *  · sin atardecer: de fondo un MOSAICO con 3 de sus fotos de hoy («Tu foto»); con 1 o 2, se completa con la foto de la app de lo mejor del día; sin fotos, las de la app de los 3 sitios más
 *    importantes vistos hoy; sin nada visto, un fondo cálido liso;
 *  · encima, la frase de la guía §2.4 (`textosCompanero.ts`), con el número SIEMPRE real y los imprescindibles contados con la colección del destino y lo visto HOY;
 *  · las pastillas («5 paradas», «Todo visto», «Atardecer en El Golfo», «2 colecciones avanzan», tocable) y, abajo, [Ver resumen del día] (claro: el dorado de esta pantalla es [Volver al alojamiento]),
 *    que abre el MISMO `ResumenDia` de siempre (solo con logros y cuenta: sin ellos no sale).
 * Se mantienen [Deshacer] (la última parada) y [Más visitas] (los días recortados).
 * Consultas: las fotos del viaje (la misma lista que ya piden «Tus fotos de hoy» y la cámara: al montar HOY, ~0,5 KB por foto; nunca en bucle) y el catálogo del destino (a nuestro servidor, una vez por destino). Nada nuevo en Supabase.
 */
const SOL = 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5'
const FONDO_ATARDECER = 'linear-gradient(160deg,#F9C98A,#E58A5E 55%,#7A3E78)'
/** El fondo cálido liso de un día sin nada visto (y el hueco de las fotos mientras llegan). */
const FONDO_CALIDO = '#6E4028'
const VELO = 'linear-gradient(180deg,rgba(46,24,12,.12) 0%,rgba(40,20,10,.5) 45%,rgba(30,15,8,.86) 100%)'

const sencillo = (t: string): string => t.replace(/\s*\([^)]*\)/g, '').normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase().trim()
const noEsVisita = (s: Stop): boolean => Boolean(s.isBreak || s.isZoneWalk || s.isFreeWalk || s.isFreeTime || s.passThrough || s.isArrival || s.descanso)

type Celda = { clave: string; tipo: 'tuya'; url: string } | { clave: string; tipo: 'app'; parada: Stop; etiqueta: string }

function EtiquetaDeFoto({ texto }: { texto: string }) {
  return (
    <span className="absolute left-2 top-2 max-w-[calc(100%-16px)] truncate rounded-full px-2 py-[3px]" style={{ background: 'rgba(255,253,248,.78)', color: '#4A2E1C', font: "600 10px 'Geist Mono',monospace", letterSpacing: '.04em' }}>
      {texto}
    </span>
  )
}

function FotoDeLaApp({ parada, ciudad, dateIso, etiqueta }: { parada: Stop; ciudad: string; dateIso: string; etiqueta: string }) {
  const url = useFotoDeParada(parada, ciudad, dateIso)
  return (
    <>
      {url && <ImagenConFundido src={url} fondo={FONDO_CALIDO} loading="eager" />}
      <EtiquetaDeFoto texto={etiqueta} />
    </>
  )
}

/** Hasta 3 fotos: la primera, a la izquierda a toda la altura; las otras dos, a la derecha. */
function Mosaico({ celdas, ciudad, dateIso }: { celdas: Celda[]; ciudad: string; dateIso: string }) {
  return (
    <div data-hoy-cierre-mosaico aria-hidden="true" className="absolute inset-0 grid gap-[2px]" style={{ gridTemplateColumns: celdas.length > 1 ? '1.25fr 1fr' : '1fr', gridTemplateRows: celdas.length > 2 ? '1fr 1fr' : '1fr' }}>
      {celdas.map((c, i) => (
        <span key={c.clave} data-hoy-cierre-foto={c.tipo} className="relative min-h-0 overflow-hidden" style={{ background: FONDO_CALIDO, gridRow: i === 0 && celdas.length > 2 ? 'span 2' : undefined }}>
          {c.tipo === 'tuya' ? (
            <>
              <ImagenConFundido src={c.url} fondo={FONDO_CALIDO} loading="eager" />
              <EtiquetaDeFoto texto="Tu foto" />
            </>
          ) : (
            <FotoDeLaApp parada={c.parada} ciudad={ciudad} dateIso={dateIso} etiqueta={c.etiqueta} />
          )}
        </span>
      ))}
    </div>
  )
}

export function TarjetaDeCierre({
  route,
  day,
  dateIso,
  paradas,
  datosDeImportancia,
  nombreCorto,
  onResumen,
  onDeshacer,
  onMasVisitas,
  hayMasVisitas,
}: {
  route: Route
  day: DayPlan
  dateIso: string
  /** Las paradas con número del día. */
  paradas: Stop[]
  /** El peso de cada sitio (0 = imprescindible): para «lo mejor» y para las fotos. */
  datosDeImportancia: DatosDeImportancia
  /** (V77 §2) El nombre corto del sitio, ya con su artículo (dato `nombre_corto`), o null. */
  nombreCorto: (nombre: string) => string | null
  onResumen: (() => void) | null
  onDeshacer: (() => void) | null
  onMasVisitas: () => void
  hayMasVisitas: boolean
}): ReactNode {
  const voz = useVoz()
  const destino = useNombreDelDestino()
  const { fotos } = useFotosViaje()
  const companero = useCompaneroDelDestino(route.destination)
  // «2 colecciones avanzan» (una sola vez en todo HOY: aquí): las colecciones que avanzan hoy, con el número real; al tocarla, la lista y, al elegir una, su álbum.
  const retos = useCompaneroStore((s) => s.cerca?.retos) ?? []
  const [lista, setLista] = useState(false)
  const [abierto, setAbierto] = useState<string | null>(null)
  const reto = retos.find((r) => r.coleccion === abierto) ?? null

  const hechas = paradas.filter((s) => s.checkedInAt && !s.saltada)
  const sol = hechas.find((s) => s.isSunset) ?? null
  const comoSeDice = (s: Stop): string => nombreCorto(s.name) ?? elSitio(displayStopName(s.name).replace(/\s*\([^)]*\)/g, '').trim())
  // Lo visto, los imprescindibles primero (los datos de importancia del destino); a igual peso, en el orden del día.
  const visitas = hechas.filter((s) => !noEsVisita(s)).sort((a, b) => pesoDe(a.name, datosDeImportancia) - pesoDe(b.name, datosDeImportancia))
  // Los imprescindibles vistos HOY: la colección «Los imprescindibles de {destino}» contra lo visto hoy, cada uno una vez.
  const suyos = new Set((companero?.imprescindibles ?? []).map(sencillo))
  const imprescindibles = [...new Map(hechas.filter((s) => suyos.has(sencillo(s.name))).map((s) => [sencillo(s.name), comoSeDice(s)])).values()]
  const indice = route.days.findIndex((d) => d.id === day.id)
  const primeraLinea = elegirVariante(
    route.id,
    `fin:${day.id}`,
    frasesDeFinDelDia(voz, {
      paradas: hechas.length,
      todoVisto: hechas.length > 0 && paradas.every((s) => s.checkedInAt && !s.saltada),
      coleccionCompleta: retos.some((r) => r.faltan === 0 && r.sitios.some((s) => s.hoy || s.fecha?.slice(0, 10) === dateIso)),
      lluviaConCambio: Boolean(day.rainBackup && (!day.rainBackup.motivo || day.rainBackup.motivo === 'lluvia')),
      primerDia: indice === 0,
      penultimoDia: route.days.length > 2 && indice === route.days.length - 2,
    }),
  ).texto
  const titulo = sol ? FIN_CON_ATARDECER.titulo : primeraLinea
  const frase = sol ? FIN_CON_ATARDECER.frase : segundaDeFinDelDia({ paradas: hechas.length, imprescindibles, loMejor: visitas[0] ? comoSeDice(visitas[0]) : null, destino })
  const dejadas = paradas.some((s) => s.saltada) ? 'Lo que dejaste para luego está abajo, en «Lugares pendientes».' : null
  const cierre = sol ? FIN_CON_ATARDECER.cierre(lugarCon('en', displayStopName(sol.name))) : null

  // El mosaico: las fotos del viajero de hoy (hasta 3) y, lo que falte, la foto de la app de lo mejor visto hoy (de otro sitio).
  const propias = sol ? [] : fotosSinRepetir(fotos.filter((f) => f.dayNumber === day.dayNumber && Boolean(urlParaMostrar(f)))).slice(0, 3)
  const conFotoPropia = new Set(propias.map((f) => sencillo(f.stopName ?? '')))
  const deLaApp = sol ? [] : visitas.filter((s) => !conFotoPropia.has(sencillo(s.name))).slice(0, 3 - propias.length)
  const celdas: Celda[] = [
    ...propias.map((f, i): Celda => ({ clave: `tuya-${i}-${f.storagePath ?? i}`, tipo: 'tuya', url: urlParaMostrar(f) })),
    ...deLaApp.map((s): Celda => ({ clave: `app-${s.id}`, tipo: 'app', parada: s, etiqueta: displayStopName(s.name).replace(/\s*\([^)]*\)/g, '').trim() })),
  ]

  const etiquetas = [
    ...(hechas.length > 0 ? [hechas.length === 1 ? '1 parada' : `${hechas.length} paradas`] : []),
    ...(sol ? [`Atardecer ${lugarCon('en', displayStopName(sol.name))}`] : []),
  ]
  const etiquetaColecciones = retos.length > 0 ? `${retos.length} ${retos.length === 1 ? 'colección avanza' : 'colecciones avanzan'}` : null
  const todoVisto = !sol && !etiquetaColecciones && hechas.length > 0 && !dejadas
  const etiqueta = { height: 28, padding: '0 12px', borderRadius: 999, background: 'rgba(255,255,255,.18)', border: '1px solid rgba(255,255,255,.35)', font: "600 12px 'Geist'" } as const

  return (
    <>
      <div data-hoy-todo-visto data-hoy-cierre={sol ? 'atardecer' : 'dia'} className="relative flex-none overflow-hidden rounded-[28px] text-white" style={{ background: sol ? FONDO_ATARDECER : FONDO_CALIDO, boxShadow: '0 22px 32px -22px rgba(60,30,14,.8)' }}>
        <div className="relative flex min-h-[226px] flex-col justify-end">
          {sol ? (
            <span aria-hidden="true" className="pointer-events-none absolute right-8 top-12 flex h-[72px] w-[72px] items-center justify-center rounded-full" style={{ background: 'radial-gradient(circle at 40% 35%,#FFF1CF,#FBC774 70%)', boxShadow: '0 0 46px 18px rgba(255,214,140,.45)' }}>
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#B5622E" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d={SOL} />
              </svg>
            </span>
          ) : (
            celdas.length > 0 && <Mosaico celdas={celdas} ciudad={route.destination} dateIso={dateIso} />
          )}
          {!sol && celdas.length > 0 && <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: VELO }} />}
          {onDeshacer && (
            <button type="button" onClick={onDeshacer} className="absolute right-3 top-3 z-[1] flex h-11 items-center gap-1.5 rounded-full border-[1.5px] border-white/40 px-3.5 text-[13px] font-semibold" style={{ background: 'rgba(40,20,10,.55)' }}>
              <Icono nombre="recuperar" size={15} grosor={1.8} />
              Deshacer
            </button>
          )}
          <div className="relative flex flex-col gap-3 px-5 pb-4 pt-[64px]">
            <span className="flex flex-col gap-[6px]" style={{ textShadow: '0 1px 10px rgba(30,15,8,.55)' }}>
              <b data-hoy-cierre-titulo style={{ font: "400 30px/1.08 'Instrument Serif',serif", textWrap: 'balance' as never }}>{titulo}</b>
              {frase && <span data-hoy-cierre-sub style={{ font: "600 14px/1.42 'Geist'", textWrap: 'pretty' as never }}>{frase}</span>}
              {cierre && <span data-hoy-cierre-atardecer style={{ font: "500 14px/1.42 'Geist'", textWrap: 'pretty' as never }}>{cierre}</span>}
              {dejadas && <span data-hoy-cierre-dejadas style={{ font: "500 12.5px/1.4 'Geist'", opacity: 0.92 }}>{dejadas}</span>}
            </span>
            {(etiquetas.length > 0 || etiquetaColecciones) && (
              <div className="flex flex-wrap gap-2">
                {etiquetas.map((e) => (
                  <span key={e} data-hoy-cierre-etiqueta className="flex items-center" style={etiqueta}>{e}</span>
                ))}
                {todoVisto && <span data-hoy-cierre-etiqueta className="flex items-center" style={etiqueta}>Todo visto</span>}
                {etiquetaColecciones && (
                  <button type="button" onClick={() => setLista(true)} data-hoy-cierre-colecciones className="flex items-center gap-1" style={etiqueta}>
                    {etiquetaColecciones}
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </button>
                )}
              </div>
            )}
            {hayMasVisitas && (
              <button type="button" onClick={onMasVisitas} data-mas-visitas className="flex h-11 items-center justify-center gap-1.5 rounded-full border-[1.5px] border-white/30 text-[14px] font-semibold">
                <Icono nombre="anadir" size={15} grosor={1.8} />
                Más visitas
              </button>
            )}
          </div>
        </div>
        {onResumen && (
          <button type="button" onClick={onResumen} data-hoy-cierre-resumen className="relative flex h-14 w-full items-center justify-center gap-2" style={{ ...BOTON_CLARO, borderRadius: '0 0 28px 28px', font: "700 15px 'Geist'" }}>
            {BOTON_VER_RESUMEN}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
        )}
      </div>
      {lista && <ListaDeColecciones retos={retos} onElegir={(c) => { setLista(false); setAbierto(c) }} onCerrar={() => setLista(false)} />}
      {reto && <AlbumDeColeccion reto={reto} ciudad={route.destination} onCerrar={() => setAbierto(null)} />}
    </>
  )
}
