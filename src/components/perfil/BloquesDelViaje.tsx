import { BotonFoto } from '../route/fotos/BotonFoto'
import { BOTON_ORO } from '../ui/botonesOro'
import { useFotosViaje } from '../../lib/useFotosViaje'
import { urlParaMostrar } from '../../lib/fotosViaje'
import { diaParaFotoSuelta, puedeAnadirFotos } from '../../lib/viajesPerfil'
import { todayIso } from '../../lib/dateRange'
import { useRouteStore } from '../../store/useRouteStore'
import type { ResumenViaje } from '../../lib/viajesPerfil'
import { BloqueMapa } from '../viaje/BloqueMapa'
import { ESTILO_TARJETA } from '../ui/marmol'

/**
 * (V116a §2; Design «Tu viaje en el mapa», D1) LOS DOS BLOQUES DE UN VIAJE DEL PERFIL, uno al lado del otro: «Álbum» (sus 4 primeras fotos y cuántas hay; lleva al álbum) y «Tu viaje en el mapa».
 * Los usan la página del viaje sin logros (`FichaDeViaje`) y la de siempre (`ViajeGuardado`). Desde el primer día, un álbum sin fotos invita con «+ Añadir fotos».
 */
export function BloquesDelViaje({ viaje, onAlbum }: { viaje: ResumenViaje; onAlbum: () => void }) {
  // Las fotos del viaje: la misma consulta del álbum (una al abrir la página; una fila y una firma por foto).
  const { fotos } = useFotosViaje(viaje.id)
  const hoy = useRouteStore((s) => s.dev_simulated_today_iso) ?? todayIso()
  const dia = diaParaFotoSuelta(viaje.route, fotos, true)
  return (
    <div className="grid grid-cols-2 items-start gap-3" data-bloques-del-viaje>
      <div className="relative min-w-0">
      <button type="button" data-bloque-album onClick={onAlbum} className="flex w-full min-w-0 flex-col gap-2 rounded-[22px] p-2.5 text-left" style={ESTILO_TARJETA}>
        <span className="grid w-full grid-cols-2 gap-1">
          {[0, 1, 2, 3].map((i) =>
            fotos[i] ? (
              <img key={fotos[i].id} src={urlParaMostrar(fotos[i])} alt="" loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
            ) : (
              <span key={i} aria-hidden="true" className="aspect-square w-full rounded-xl" style={{ background: '#EFE6D2' }} />
            ),
          )}
        </span>
        <span className="flex w-full items-center gap-1 px-1">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-serif text-[20px] leading-tight text-text">Álbum</span>
            <span data-cuantas-fotos className="text-[12px] font-semibold" style={{ color: '#9A7228' }}>
              {fotos.length === 0 && puedeAnadirFotos(viaje.inicioIso, hoy) ? '+ Añadir fotos' : `${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'}`}
            </span>
          </span>
          <span aria-hidden="true" className="text-[20px] text-text-soft">›</span>
        </span>
      </button>
      {/* (V117b §4b) Con fotos ya puestas, el «+» dorado de la esquina (como en la tarjeta del viaje) abre directo «Añadir fotos». */}
      {fotos.length > 0 && dia && puedeAnadirFotos(viaje.inicioIso, hoy) && (
        <span className="absolute right-1 top-1">
          <BotonFoto tripId={viaje.id} ruta={viaje.route} dayId={dia.id} dayNumber={dia.dayNumber} stopName={null} etiqueta="Añadir fotos" multiple claseContenedor="flex flex-col items-end" className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-[22px] font-semibold leading-none" style={BOTON_ORO}>
            +
          </BotonFoto>
        </span>
      )}
      </div>
      <div className="min-w-0 rounded-[22px] p-2.5" style={ESTILO_TARJETA}>
        <BloqueMapa route={viaje.route} siempre enTarjeta />
      </div>
    </div>
  )
}
