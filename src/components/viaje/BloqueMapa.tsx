import { lazy, Suspense, useEffect, useState } from 'react'
import { diasDelMapa, totalesDelMapa } from '../../lib/mapaDelViaje'
import { usePagoActivo } from '../../lib/pago'
import { portadaDelMapa, portadaGuardada } from '../../lib/portadaDelMapa'
import { useFotosViaje } from '../../lib/useFotosViaje'
import { useRouteStore } from '../../store/useRouteStore'
import type { Route } from '../../lib/types'
import type { FotoViaje } from '../../lib/fotosViaje'
import { ESTILO_TARJETA } from '../ui/marmol'

const MapaDelViaje = lazy(() => import('./MapaDelViaje').then((m) => ({ default: m.MapaDelViaje })))

/**
 * (V115b §4 y §5; V124e §1, Design «"Tu viaje en el mapa" · bloque nuevo») El bloque del mapa: la portada fija del destino a toda la tarjeta, fundida en blanco abajo, y encima el título,
 * un puntito por día con «N días · N paradas» y [Ver mapa]. Lo personal está dentro. Sin nada hecho todavía, solo sale con `siempre`.
 */
export function BloqueMapa({ route, siempre = false, enPagina, fotos: fotosDadas, encima = false }: { route: Route; siempre?: boolean; /** (V117b) Se abre por encima del resumen del viaje. */ encima?: boolean; /** (V118a, Design «La página de un viaje») La tarjeta «En el mapa»: junto al «Álbum» ('media', más pequeña) o a todo el ancho ('entera'). */ enPagina?: 'media' | 'entera'; /** (V118a) Las fotos ya pedidas por la página: así no se piden dos veces. */ fotos?: FotoViaje[] }) {
  const pedidas = useFotosViaje(fotosDadas ? null : route.id)
  const fotos = fotosDadas ?? pedidas.fotos
  const conPase = usePagoActivo()
  const hoy = useRouteStore((s) => s.dev_simulated_today_iso)
  const [abierto, setAbierto] = useState(false)
  const dias = diasDelMapa(route, fotos, conPase, hoy ?? undefined)
  const t = totalesDelMapa(dias)
  const seVe = t.paradas > 0 || siempre
  const [portada, setPortada] = useState(() => portadaGuardada(route.destination))
  useEffect(() => {
    if (!seVe) return undefined
    let vivo = true
    setPortada(portadaGuardada(route.destination))
    void portadaDelMapa(route.destination).then((url) => {
      if (vivo) setPortada(url)
    })
    return () => {
      vivo = false
    }
  }, [route.destination, seVe])
  if (!seVe) return null
  const cifras = `${t.dias} ${t.dias === 1 ? 'día' : 'días'} · ${t.paradas} ${t.paradas === 1 ? 'parada' : 'paradas'}`
  const media = enPagina === 'media'
  return (
    <>
      <button
        type="button"
        data-bloque-mapa
        onClick={() => setAbierto(true)}
        className={`relative flex w-full min-w-0 flex-col justify-end overflow-hidden border-0 p-0 text-left ${media ? 'h-full' : ''}`}
        style={{ ...ESTILO_TARJETA, borderRadius: media ? 22 : 18, aspectRatio: media ? undefined : '660 / 450', minHeight: media ? 184 : undefined, background: '#F3EEE1' }}
      >
        {portada && <img data-portada-del-mapa src={portada} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: 'center top' }} />}
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0" style={{ height: media ? '72%' : '56%', background: 'linear-gradient(to bottom, rgba(255,253,248,0), rgba(255,253,248,.94) 52%, #FFFDF8)' }} />
        <span className={`relative flex w-full ${media ? 'flex-col items-start gap-1.5 px-2.5 pb-2.5' : 'items-end gap-2 px-3.5 pb-3'}`}>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-serif leading-tight text-text" style={{ fontSize: media ? 19 : 22 }}>
              Tu viaje en el mapa
            </span>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span aria-hidden="true" data-puntos-de-dias={dias.length} className="flex flex-wrap items-center gap-1">
                {dias.map((d) => (
                  <span key={d.dayId} className="h-2 w-2 rounded-full" style={{ background: d.color }} />
                ))}
              </span>
              <span data-cifras-del-bloque className="text-[12px] font-semibold" style={{ color: '#9A7228' }}>
                {t.paradas > 0 ? cifras : 'Cada día se suma al acabar'}
              </span>
            </span>
          </span>
          <span data-ver-mapa className={`flex flex-none items-center gap-1 rounded-full font-semibold ${media ? 'h-8 px-3 text-[12.5px]' : 'h-9 px-3.5 text-[13px]'}`} style={{ background: 'var(--azul-noche)', color: '#F3D59A' }}>
            Ver mapa <span aria-hidden="true">›</span>
          </span>
        </span>
      </button>
      {abierto && (
        <Suspense fallback={null}>
          <MapaDelViaje route={route} encima={encima} onCerrar={() => setAbierto(false)} />
        </Suspense>
      )}
    </>
  )
}
