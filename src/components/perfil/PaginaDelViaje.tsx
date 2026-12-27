import '../../../shared/textos/idiomas/es/comun.js'
import '../../../shared/textos/idiomas/es/perfil.pagina_del_viaje.js'
import { fecha, t } from '../../../shared/textos/index.js'
import type { CSSProperties, ReactNode } from 'react'
import { usePortadaDeViaje } from '../../hooks/usePortadaDeViaje'
import { abrirDiaDelViaje, abrirViajeEnRuta } from '../../lib/abrirViaje'
import { diasDelViaje, textoDeDias } from '../../lib/duracionViaje'
import { fotosConocidas, urlParaMostrar, type FotoViaje } from '../../lib/fotosViaje'
import { diasDelMapa, totalesDelMapa } from '../../lib/mapaDelViaje'
import { usePagoActivo } from '../../lib/pago'
import { tituloSinHorasSiYaNoEsVerdad } from '../../lib/tituloDelDia'
import { momentoDelViajeDe, type MomentoDelViaje } from '../../lib/momentoDelViaje'
import { useFotosViaje } from '../../lib/useFotosViaje'
import { diaParaFotoSuelta, puedeAnadirFotos, type ResumenViaje } from '../../lib/viajesPerfil'
import { todayIso } from '../../lib/dateRange'
import { useRouteStore } from '../../store/useRouteStore'
import { usePerfilUi } from '../../store/usePerfilUi'
import { useMomentosUI } from '../logros/momentos/useMomentosUI'
import { useLogrosPantallas } from '../logros/pantallas/useLogrosPantallas'
import { EtiquetaDelMomento } from './EtiquetaDelMomento'
import { BotonFoto } from '../route/fotos/BotonFoto'
import { BOTON_CLARO, BOTON_ORO } from '../ui/botonesOro'
import { Icono } from '../ui/Icono'
import { ESTILO_TARJETA } from '../ui/marmol'
import { BloqueMapa } from '../viaje/BloqueMapa'

/**
 * (V118a §1; Design «La página de un viaje · antes, durante y después») LA PÁGINA DE UN VIAJE DE «MIS VIAJES», una sola para con y sin logros (`ViajeGuardado` y `FichaDeViaje`):
 * la foto del destino con la etiqueta, el nombre y las fechas; pegado a la foto, el botón principal ([Abrir el viaje] azul noche antes y durante; [Ver el resumen del viaje] dorado después, con [Abrir el viaje] de borde debajo del
 * álbum y el mapa); «Álbum» y «En el mapa», cada uno SOLO si tiene algo; y «Tus días» en dos columnas. Todo sale del viaje y de sus fotos: vale para cualquier destino y para «la hago yo».
 * Supabase: solo las fotos del viaje (UNA consulta al abrir la página y al cambiar fotos; una fila y una firma por foto).
 */
export function PaginaDelViaje({ viaje, onVolver, onAlbum }: { viaje: ResumenViaje; onVolver: () => void; onAlbum: () => void }): ReactNode {
  const simulada = useRouteStore((s) => s.dev_simulated_today_iso)
  const estado = momentoDelViajeDe(viaje.route, simulada)
  const { momento } = estado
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
        <button type="button" onClick={onVolver} aria-label={t('perfil.pagina_del_viaje.volver')} className="absolute left-4 top-[calc(env(safe-area-inset-top)+12px)] flex h-10 w-10 items-center justify-center rounded-full bg-[#FFFDF8]/95 text-[#1C2230]">
          <Icono nombre="atras" size={18} />
        </button>
        <span className="absolute bottom-[46px] left-5 right-5 flex flex-col items-start gap-2">
          <EtiquetaDelMomento momento={estado} />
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
            {t('perfil.pagina_del_viaje.ver_el_resumen_del_viaje')}
          </button>
        ) : (
          <button type="button" data-abrir-el-viaje onClick={abrirElViaje} className="flex h-14 w-full items-center justify-center rounded-2xl text-[15px] font-bold" style={{ background: 'var(--azul-noche)', color: '#F3D59A', border: BOTON_CLARO.border, boxShadow: '0 12px 22px -12px rgba(28,34,48,.7)' }}>
            {t('perfil.pagina_del_viaje.abrir_el_viaje')}
          </button>
        )}
      </div>

      <div className="mt-[18px] flex flex-col gap-4 px-4">
        <AlbumYMapa viaje={viaje} momento={momento} onAlbum={onAlbum} />

        {momento === 'despues' && (
          <button type="button" data-abrir-el-viaje onClick={abrirElViaje} className="flex h-[52px] w-full items-center justify-center rounded-2xl bg-transparent text-[14.5px] font-semibold" style={{ border: '1.5px solid rgba(28,34,48,.24)', color: '#5A5344' }}>
            {t('perfil.pagina_del_viaje.abrir_el_viaje')}
          </button>
        )}

        {dias.length > 0 && (
          <section className="flex flex-col gap-3">
            <h3 data-titulo-tus-dias className="m-0 px-1 font-serif text-[27px] font-normal leading-none">
              {t('perfil.pagina_del_viaje.tus_dias')}
            </h3>
            <div data-tus-dias className="grid grid-cols-2 gap-2.5">
              {dias.map((d) => (
                <button key={d.id} type="button" onClick={() => salir(() => abrirDiaDelViaje(viaje, d.id))} data-dia-del-viaje={d.dayNumber} className="flex min-h-[76px] min-w-0 flex-col items-start gap-1.5 rounded-[18px] px-3 py-3 text-left" style={ESTILO_TARJETA}>
                  <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.1em', color: '#8A6A2C' }}>{t('perfil.pagina_del_viaje.dia_numero', { dia: d.dayNumber })}</span>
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
  // (V124f §2) Lo que ya está en el móvil sale con la página: cuántas fotos se le conocen al viaje; antes de empezar, sin ninguna conocida, no hay nada que esperar.
  const conocidas = fotosConocidas(viaje.id) ?? (momento === 'antes' ? 0 : undefined)
  const conPase = usePagoActivo()
  const simulada = useRouteStore((s) => s.dev_simulated_today_iso)
  // Hasta saber qué fotos hay no se pinta un bloque que luego cambie por otro: con fotos conocidas, el álbum con sus huecos; si no se sabe nada, se espera.
  if (!cargadas && conocidas === undefined) return null
  const cuantas = cargadas ? fotos.length : (conocidas ?? 0)
  const hayFotos = cuantas > 0
  const hayMapa = totalesDelMapa(diasDelMapa(viaje.route, fotos, conPase, simulada ?? undefined)).paradas > 0
  const juntos = hayFotos && hayMapa
  return (
    <>
      {/* (V121a §1) También después del viaje, sin fotos: «Añade las fotos de tu viaje». */}
      {!hayFotos && <AquiIranLasFotos inicioIso={viaje.inicioIso} hoy={simulada ?? todayIso()} hayMapa={hayMapa} acabado={momento === 'despues'} onAnadir={onAlbum} />}
      {(hayFotos || hayMapa) && (
        <div data-bloques-del-viaje className={juntos ? 'grid grid-cols-2 items-stretch gap-3' : 'grid grid-cols-1'}>
          {hayFotos && <BloqueAlbum viaje={viaje} fotos={fotos} total={cuantas} medio={juntos} onAlbum={onAlbum} />}
          {hayMapa && (
            <div className="flex min-w-0 flex-col">
              <BloqueMapa route={viaje.route} fotos={fotos} enPagina={juntos ? 'media' : 'entera'} encima />
            </div>
          )}
        </div>
      )}
    </>
  )
}

/** «25 de diciembre». */
const diaYMes = (iso: string) => fecha(new Date(`${iso}T12:00:00Z`), { day: 'numeric', month: 'long', timeZone: 'UTC' })

/**
 * (V120a §3; dibujos 1, 2A y 2D) Antes del viaje: lo que vendrá y desde cuándo, sin botón. Desde el primer día y sin fotos: con [Añadir fotos] (abre lo mismo que el «+» de la tarjeta: el álbum);
 * si ya está el mapa, el texto habla solo de las fotos.
 */
function AquiIranLasFotos({ inicioIso, hoy, hayMapa, acabado, onAnadir }: { inicioIso: string | null; hoy: string; hayMapa: boolean; acabado: boolean; onAnadir: () => void }): ReactNode {
  const yaSePuede = acabado || puedeAnadirFotos(inicioIso, hoy)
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
      <div className="flex min-w-0 flex-col items-start gap-2">
        <p data-texto-de-lo-que-vendra className="m-0 text-[13.5px] font-medium leading-snug" style={{ color: '#6B6355' }}>
          {acabado ? t('perfil.pagina_del_viaje.anade_las_fotos_de_tu') : hayMapa ? t('perfil.pagina_del_viaje.aqui_iran_las_fotos_de') : t('perfil.pagina_del_viaje.aqui_iran_las_fotos_de_2')}
        </p>
        {!yaSePuede && inicioIso && (
          <p data-desde-cuando className="m-0 text-[12px] font-bold leading-snug" style={{ color: '#9A7228' }}>
            {t('perfil.pagina_del_viaje.podras_anadirlas', { fecha: diaYMes(inicioIso) })}
          </p>
        )}
        {yaSePuede && (
          <button type="button" data-anadir-fotos-de-la-pagina onClick={onAnadir} className="zona-toque flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-bold" style={BOTON_CLARO}>
            <span aria-hidden="true">+</span>{' '}{t('perfil.pagina_del_viaje.anadir_fotos')}
          </button>
        )}
      </div>
    </div>
  )
}

/** El álbum: 1 foto grande; 2 iguales; 3 o más, tres en fila a todo el ancho, o cuatro cuadritos junto al mapa (las que haya). */
function BloqueAlbum({ viaje, fotos, total, medio, onAlbum }: { viaje: ResumenViaje; fotos: FotoViaje[]; /** Las fotos que tiene (mientras llegan, sus huecos). */ total: number; medio: boolean; onAlbum: () => void }): ReactNode {
  const hoy = useRouteStore((s) => s.dev_simulated_today_iso) ?? todayIso()
  const dia = diaParaFotoSuelta(viaje.route, fotos, true)
  const cuantas = t('comun.fotos', { n: total })
  const n = Math.min(total, medio ? 4 : 3)
  const vistas = Array.from({ length: n }, (_, i) => fotos[i] as FotoViaje | undefined)
  // La caja de las fotos: junto al mapa, cuadrada (como la miniatura del mapa, así los dos miden lo mismo); sola, apaisada.
  const forma = medio ? '1 / 1' : n === 1 ? '2 / 1.05' : n === 2 ? '2 / 0.8' : '3 / 0.9'
  // (V124f §4) `minmax(0,1fr)` y la foto puesta por encima de su casilla: así una foto alta nunca estira la casilla ni se sale del bloque.
  const UNA = 'minmax(0,1fr)'
  const rejilla: CSSProperties = medio
    ? { gridTemplateColumns: n === 1 ? UNA : `${UNA} ${UNA}`, gridTemplateRows: n > 2 ? `${UNA} ${UNA}` : UNA }
    : { gridTemplateColumns: `repeat(${n}, ${UNA})`, gridTemplateRows: UNA }
  return (
    <div className="relative flex min-w-0 flex-col">
      <button type="button" data-bloque-album onClick={onAlbum} className="flex w-full flex-1 min-w-0 flex-col gap-2 rounded-[22px] p-2 text-left" style={ESTILO_TARJETA}>
        <span data-fotos-del-bloque={n} className="grid w-full flex-none gap-1 overflow-hidden" style={{ ...rejilla, aspectRatio: forma }}>
          {vistas.map((f, i) => (
            <span key={f?.id ?? i} data-casilla-del-album className="relative min-h-0 min-w-0 overflow-hidden rounded-xl" style={{ background: '#EADFC8', ...(medio && n === 3 && i === 0 ? { gridRow: 'span 2' } : null) }}>
              {f && <img src={urlParaMostrar(f)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
            </span>
          ))}
        </span>
        <span className="flex w-full items-center gap-1 px-1">
          <span className={medio ? 'flex min-w-0 flex-1 flex-col' : 'flex min-w-0 flex-1 items-baseline gap-2'}>
            <span className="font-serif text-[20px] leading-tight text-text">{t('perfil.pagina_del_viaje.album')}</span>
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
          <BotonFoto tripId={viaje.id} ruta={viaje.route} dayId={dia.id} dayNumber={dia.dayNumber} stopName={null} etiqueta={t('perfil.pagina_del_viaje.anadir_fotos')} multiple claseContenedor="flex flex-col items-end" className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-[22px] font-semibold leading-none" style={BOTON_ORO}>
            +
          </BotonFoto>
        </span>
      )}
    </div>
  )
}
