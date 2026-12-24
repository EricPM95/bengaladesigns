import type { CSSProperties, ReactNode } from 'react'
import { usePortadaDeViaje } from '../../hooks/usePortadaDeViaje'
import { abrirDiaDelViaje, abrirViajeEnRuta } from '../../lib/abrirViaje'
import { diasDelViaje, textoDeDias } from '../../lib/duracionViaje'
import { urlParaMostrar, type FotoViaje } from '../../lib/fotosViaje'
import { diasDelMapa, totalesDelMapa } from '../../lib/mapaDelViaje'
import { usePagoActivo } from '../../lib/pago'
import { tituloSinHorasSiYaNoEsVerdad } from '../../lib/tituloDelDia'
import { getTodayTripStatus } from '../../lib/todayMode'
import { useFotosViaje } from '../../lib/useFotosViaje'
import { diaParaFotoSuelta, puedeAnadirFotos, type ResumenViaje } from '../../lib/viajesPerfil'
import { todayIso } from '../../lib/dateRange'
import { useRouteStore } from '../../store/useRouteStore'
import { usePerfilUi } from '../../store/usePerfilUi'
import { useMomentosUI } from '../logros/momentos/useMomentosUI'
import { useLogrosPantallas } from '../logros/pantallas/useLogrosPantallas'
import { BotonFoto } from '../route/fotos/BotonFoto'
import { BOTON_ORO } from '../ui/botonesOro'
import { Icono } from '../ui/Icono'
import { ESTILO_TARJETA } from '../ui/marmol'
import { BloqueMapa } from '../viaje/BloqueMapa'

/**
 * (V118a §1; Design «La página de un viaje · antes, durante y después») LA PÁGINA DE UN VIAJE DE «MIS VIAJES», una sola para con y sin logros (`ViajeGuardado` y `FichaDeViaje`):
 * la foto del destino con la etiqueta, el nombre y las fechas; pegado a la foto, el botón principal ([Abrir el viaje] azul noche antes y durante; [Ver el resumen del viaje] dorado después, con [Abrir el viaje] de borde debajo del
 * álbum y el mapa); «Álbum» y «En el mapa», cada uno SOLO si tiene algo; y «Tus días» en dos columnas. Todo sale del viaje y de sus fotos: vale para cualquier destino y para «la hago yo».
 * Supabase: solo las fotos del viaje (UNA consulta al abrir la página y al cambiar fotos; una fila y una firma por foto).
 */
export type MomentoDelViaje = 'antes' | 'durante' | 'despues'

/** El momento del viaje (la regla de V117b: acaba a la hora de llegada de la vuelta, `getTodayTripStatus`) y la etiqueta de la cabecera. */
function momentoDe(viaje: ResumenViaje, simulada: string | null | undefined): { momento: MomentoDelViaje; dia: number | null; faltan: number | null } {
  const estado = getTodayTripStatus(viaje.route, simulada ?? undefined)
  if (estado?.phase === 'after') return { momento: 'despues', dia: null, faltan: null }
  if (estado?.phase === 'during') return { momento: 'durante', dia: estado.context.day.dayNumber, faltan: null }
  const faltan = estado ? Math.round((Date.parse(`${estado.startIso}T12:00:00Z`) - Date.parse(`${simulada ?? todayIso()}T12:00:00Z`)) / 86_400_000) : null
  return { momento: 'antes', dia: null, faltan }
}

const PASTILLA: CSSProperties = { background: 'rgba(255,253,248,.93)', color: '#1C2230' }

export function PaginaDelViaje({ viaje, onVolver, onAlbum }: { viaje: ResumenViaje; onVolver: () => void; onAlbum: () => void }): ReactNode {
  const simulada = useRouteStore((s) => s.dev_simulated_today_iso)
  const { momento, dia, faltan } = momentoDe(viaje, simulada)
  // La portada: la que eligió; si no, una foto suya; si no, la del destino (V15).
  const portada = usePortadaDeViaje(viaje.id, viaje.destino, true, viaje.route).url ?? ''
  const totalDias = diasDelViaje(viaje.route)
  const dias = viaje.route.days.filter((d) => !d.isReturnLeg)
  const salir = (abrir: () => boolean) => {
    if (!abrir()) return
    useLogrosPantallas.getState().cerrarTodo()
    usePerfilUi.getState().cerrar()
  }
  const abrirElViaje = () => salir(() => abrirViajeEnRuta(viaje))

  return (
    <div data-pagina-del-viaje={momento}>
      <div className="relative text-[#FFFDF8]" style={{ height: 'min(370px,44vh)', minHeight: 280, background: 'linear-gradient(160deg,#E7B98A,#B9764A 55%,#5E3A2A)' }}>
        {portada && <img src={portada} alt="" data-portada-grande className="absolute inset-0 h-full w-full object-cover" />}
        <span aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(180deg,rgba(10,12,20,.22),transparent 28%,transparent 45%,rgba(10,12,20,.75))' }} />
        <button type="button" onClick={onVolver} aria-label="Volver" className="absolute left-4 top-[calc(env(safe-area-inset-top)+12px)] flex h-10 w-10 items-center justify-center rounded-full bg-[#FFFDF8]/95 text-[#1C2230]">
          <Icono nombre="atras" size={18} />
        </button>
        <span className="absolute bottom-[46px] left-5 right-5 flex flex-col items-start gap-2">
          <span data-etiqueta-del-momento className="flex h-[30px] items-center gap-1.5 rounded-full px-3 text-[12px] font-bold" style={PASTILLA}>
            {momento === 'antes' && (
              <>
                <Icono nombre="reloj" size={13} />
                {faltan == null || faltan <= 0 ? 'Próximo' : faltan === 1 ? 'Falta 1 día' : `Faltan ${faltan} días`}
              </>
            )}
            {momento === 'durante' && (
              <>
                <span style={{ color: '#B23A55' }}>HOY</span>
                <span>· Día {dia} de {totalDias || dias.length}</span>
              </>
            )}
            {momento === 'despues' && (
              <>
                <span aria-hidden="true" style={{ color: '#2B7F45' }}>✓</span>
                Viaje hecho
              </>
            )}
          </span>
          <span className="font-serif leading-none" style={{ fontSize: viaje.destino.length > 14 ? 38 : 54 }}>{viaje.destino}</span>
          <span data-fechas-y-dias style={{ font: "500 13px 'Geist Mono',monospace" }}>
            {[viaje.cuando, totalDias > 0 ? textoDeDias(totalDias) : ''].filter(Boolean).join(' · ')}
          </span>
        </span>
      </div>

      {/* El botón principal, pegado a la foto (montado sobre su borde de abajo). */}
      <div className="relative -mt-7 px-4">
        {momento === 'despues' ? (
          <button type="button" data-ver-resumen-del-viaje onClick={() => useMomentosUI.getState().abrirResumenViaje({ tripId: viaje.guardado?.id ?? viaje.id, route: viaje.route })} className="flex h-14 w-full items-center justify-center rounded-2xl text-[15px] font-bold" style={BOTON_ORO}>
            Ver el resumen del viaje
          </button>
        ) : (
          <button type="button" data-abrir-el-viaje onClick={abrirElViaje} className="flex h-14 w-full items-center justify-center rounded-2xl text-[15px] font-bold" style={{ background: 'var(--azul-noche)', color: '#F3D59A', boxShadow: '0 12px 22px -12px rgba(28,34,48,.7)' }}>
            Abrir el viaje
          </button>
        )}
      </div>

      <div className="mt-[18px] flex flex-col gap-4 px-4">
        <AlbumYMapa viaje={viaje} momento={momento} onAlbum={onAlbum} />

        {momento === 'despues' && (
          <button type="button" data-abrir-el-viaje onClick={abrirElViaje} className="flex h-[52px] w-full items-center justify-center rounded-2xl bg-transparent text-[14.5px] font-semibold" style={{ border: '1.5px solid rgba(28,34,48,.24)', color: '#5A5344' }}>
            Abrir el viaje
          </button>
        )}

        {dias.length > 0 && (
          <section className="flex flex-col gap-3">
            <h3 data-titulo-tus-dias className="m-0 px-1 font-serif text-[27px] font-normal leading-none">
              Tus días
            </h3>
            <div data-tus-dias className="grid grid-cols-2 gap-2.5">
              {dias.map((d) => (
                <button key={d.id} type="button" onClick={() => salir(() => abrirDiaDelViaje(viaje, d.id))} data-dia-del-viaje={d.dayNumber} className="flex min-h-[76px] min-w-0 flex-col items-start gap-1.5 rounded-[18px] px-3 py-3 text-left" style={ESTILO_TARJETA}>
                  <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.1em', color: '#8A6A2C' }}>DÍA {d.dayNumber}</span>
                  <span className="overflow-hidden text-[17px] font-normal leading-[1.1]" style={{ fontFamily: "'Instrument Serif',serif", display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                    {viaje.route.nombresDeDias?.[d.id] ?? tituloSinHorasSiYaNoEsVerdad(d.curatedTitle ?? d.title, d, null)}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

/** «Álbum» y «En el mapa»: cada uno SOLO si tiene algo (una foto del viaje; una parada hecha de un día acabado). Con los dos, uno al lado del otro y del mismo alto; con uno, a todo el ancho. */
function AlbumYMapa({ viaje, momento, onAlbum }: { viaje: ResumenViaje; momento: MomentoDelViaje; onAlbum: () => void }): ReactNode {
  const { fotos, cargadas } = useFotosViaje(viaje.id)
  const conPase = usePagoActivo()
  const simulada = useRouteStore((s) => s.dev_simulated_today_iso)
  // Hasta saber qué fotos hay no se pinta nada: así no aparece y desaparece la tarjeta de «Aquí irán…».
  if (!cargadas) return null
  const hayFotos = fotos.length > 0
  const hayMapa = totalesDelMapa(diasDelMapa(viaje.route, fotos, conPase, simulada ?? undefined)).paradas > 0
  const juntos = hayFotos && hayMapa
  return (
    <>
      {!hayFotos && momento !== 'despues' && <AquiIranLasFotos />}
      {(hayFotos || hayMapa) && (
        <div data-bloques-del-viaje className={juntos ? 'grid grid-cols-2 items-stretch gap-3' : 'grid grid-cols-1'}>
          {hayFotos && <BloqueAlbum viaje={viaje} fotos={fotos} medio={juntos} onAlbum={onAlbum} />}
          {hayMapa && (
            <div className="flex min-w-0 flex-col rounded-[22px] p-2" style={ESTILO_TARJETA}>
              <BloqueMapa route={viaje.route} fotos={fotos} enPagina={juntos ? 'media' : 'entera'} encima />
            </div>
          )}
        </div>
      )}
    </>
  )
}

/** Antes, y durante sin fotos: lo que vendrá. Sin botón. */
function AquiIranLasFotos(): ReactNode {
  return (
    <div data-aqui-iran-las-fotos className="flex items-center gap-4 rounded-[22px] px-4 py-4" style={{ ...ESTILO_TARJETA, boxShadow: 'none' }}>
      <svg aria-hidden="true" width="92" height="62" viewBox="0 0 92 62" fill="none" className="flex-none">
        <rect x="34" y="2" width="56" height="44" rx="6" fill="#F5EEDC" stroke="#D9C79B" />
        <path d="M44 34c8 2 9-10 18-9s9-11 18-15" stroke="#C39A45" strokeWidth="1.5" strokeDasharray="3 3" strokeLinecap="round" />
        <circle cx="81" cy="10" r="3" fill="#C39A45" />
        <g transform="rotate(-9 17 36)">
          <rect x="4" y="20" width="27" height="32" rx="3" fill="#FFFDF8" stroke="#D9C79B" />
          <rect x="7" y="23" width="21" height="20" rx="1.5" fill="#EFE3C4" />
          <path d="m9 41 6-7 4 4 4-6 4 9z" fill="#C39A45" opacity=".55" />
        </g>
        <g transform="rotate(8 34 42)">
          <rect x="20" y="28" width="27" height="32" rx="3" fill="#FFFDF8" stroke="#D9C79B" />
          <rect x="23" y="31" width="21" height="20" rx="1.5" fill="#EFE3C4" />
          <circle cx="33.5" cy="41" r="4" fill="#C39A45" opacity=".55" />
        </g>
      </svg>
      <p className="m-0 text-[13.5px] font-medium leading-snug" style={{ color: '#6B6355' }}>
        Aquí irán las fotos de tu viaje y tu ruta en el mapa.
      </p>
    </div>
  )
}

/** El álbum: 1 foto grande; 2 iguales; 3 o más, tres en fila a todo el ancho, o cuatro cuadritos junto al mapa (las que haya). */
function BloqueAlbum({ viaje, fotos, medio, onAlbum }: { viaje: ResumenViaje; fotos: FotoViaje[]; medio: boolean; onAlbum: () => void }): ReactNode {
  const hoy = useRouteStore((s) => s.dev_simulated_today_iso) ?? todayIso()
  const dia = diaParaFotoSuelta(viaje.route, fotos, true)
  const cuantas = `${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'}`
  const n = Math.min(fotos.length, medio ? 4 : 3)
  const vistas = fotos.slice(0, n)
  // La caja de las fotos: junto al mapa, cuadrada (como la miniatura del mapa, así los dos miden lo mismo); sola, apaisada.
  const forma = medio ? '1 / 1' : n === 1 ? '2 / 1.05' : n === 2 ? '2 / 0.8' : '3 / 0.9'
  const rejilla: CSSProperties = medio
    ? { gridTemplateColumns: n === 1 ? '1fr' : '1fr 1fr', gridTemplateRows: n > 2 ? '1fr 1fr' : '1fr' }
    : { gridTemplateColumns: `repeat(${n}, 1fr)`, gridTemplateRows: '1fr' }
  return (
    <div className="relative min-w-0">
      <button type="button" data-bloque-album onClick={onAlbum} className="flex h-full w-full min-w-0 flex-col gap-2 rounded-[22px] p-2 text-left" style={ESTILO_TARJETA}>
        <span data-fotos-del-bloque={n} className="grid w-full gap-1" style={{ ...rejilla, aspectRatio: forma }}>
          {vistas.map((f, i) => (
            <img key={f.id} src={urlParaMostrar(f)} alt="" loading="lazy" className="h-full min-h-0 w-full min-w-0 rounded-xl object-cover" style={medio && n === 3 && i === 0 ? { gridRow: 'span 2' } : undefined} />
          ))}
        </span>
        <span className="flex w-full items-center gap-1 px-1">
          <span className={medio ? 'flex min-w-0 flex-1 flex-col' : 'flex min-w-0 flex-1 items-baseline gap-2'}>
            <span className="font-serif text-[20px] leading-tight text-text">Álbum</span>
            <span data-cuantas-fotos className="text-[12px] font-semibold" style={{ color: '#9A7228' }}>
              {cuantas}
            </span>
          </span>
          <span aria-hidden="true" className="text-[20px] text-text-soft">›</span>
        </span>
      </button>
      {/* (V117b §4b) El «+» dorado de la esquina abre directo «Añadir fotos». */}
      {dia && puedeAnadirFotos(viaje.inicioIso, hoy) && (
        <span className="absolute right-1 top-1">
          <BotonFoto tripId={viaje.id} ruta={viaje.route} dayId={dia.id} dayNumber={dia.dayNumber} stopName={null} etiqueta="Añadir fotos" multiple claseContenedor="flex flex-col items-end" className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-[22px] font-semibold leading-none" style={BOTON_ORO}>
            +
          </BotonFoto>
        </span>
      )}
    </div>
  )
}
