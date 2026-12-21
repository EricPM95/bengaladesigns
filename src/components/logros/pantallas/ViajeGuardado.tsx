import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useSyncStore } from '../../../store/useSyncStore'
import { useRouteStore } from '../../../store/useRouteStore'
import { usePerfilUi } from '../../../store/usePerfilUi'
import { usePortadaDeViaje } from '../../../hooks/usePortadaDeViaje'
import { urlParaMostrar, type FotoViaje } from '../../../lib/fotosViaje'
import { useFotosViaje } from '../../../lib/useFotosViaje'
import { viajePorId, viajesDelPerfil } from '../../../lib/viajesPerfil'
import { diasDelViaje, textoDeDias } from '../../../lib/duracionViaje'
import { abrirDiaDelViaje, abrirViajeEnRuta } from '../../../lib/abrirViaje'
import { tituloSinHorasSiYaNoEsVerdad } from '../../../lib/tituloDelDia'
import { FotoEnGrande } from '../../route/fotos/FotoEnGrande'
import { Icono } from '../../ui/Icono'
import { Capa } from './Capa'
import { BarraDelPerfil } from '../../layout/BarraDelPerfil'
import { pedirGanadoDelViaje } from './perfil/piezasDelViaje'
import { Sello, type GradoDeSello } from '../dibujos'
import { pedirEstado, type EstadoLogros } from '../momentos/api'
import { useMomentosUI } from '../momentos/useMomentosUI'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { useLogrosPantallas, type PantallaDe } from './useLogrosPantallas'

/**
 * LOS RECUERDOS DE UN VIAJE (`Perfil Viajes` P2 de Design, V12; antes «Mis viajes → un viaje», TR de «Mi Vitrina»): arriba su portada con el destino y «8 - 13 nov 2026 · 6 días», debajo [Abrir el viaje ›] (oscuro, a todo el ancho),
 * «Tus días» (tocar uno abre ESE día del viaje), «Tus fotos» y «Lo que ganaste en este viaje» con [Ver todo Roma].
 * Los días y las fechas salen del viaje guardado en este dispositivo; las fotos, de las del viaje (las mismas del álbum); lo ganado, de `GET /api/logros/resumen?trip_id=` (lo ganado en las fechas del viaje).
 * Un emblema oculto solo sale si ya se encontró (el servidor no manda los demás). La portada es la foto GRANDE (la pequeña, de 400 px, solo vale para las miniaturas de la cuadrícula).
 */
const TITULO = { font: "400 28px/1 'Instrument Serif',serif" } as const

export default function ViajeGuardado({ pantalla }: { pantalla: PantallaDe<'viaje'> }): ReactNode {
  const savedTrips = useSyncStore((s) => s.savedTrips)
  const rutaAbierta = useRouteStore((s) => s.route)
  const viaje = useMemo(() => viajePorId(viajesDelPerfil(savedTrips ?? [], rutaAbierta), pantalla.tripId), [savedTrips, rutaAbierta, pantalla.tripId])
  const { fotos: fotosReales } = useFotosViaje(viaje?.id ?? pantalla.tripId)
  // Solo en desarrollo: el escaparate puede poner fotos de mentira (`window.__fotosDePrueba[tripId]`) para la captura; en producción esta línea no existe.
  const fotos = (import.meta.env.DEV ? (window as unknown as { __fotosDePrueba?: Record<string, FotoViaje[]> }).__fotosDePrueba?.[pantalla.tripId] : undefined) ?? fotosReales
  const [ganado, setGanado] = useState<{ clave: string; logro: string; escalon: string; destino: string }[]>([])
  const [destinoClave, setDestinoClave] = useState<string | null>(null)
  const [estado, setEstado] = useState<EstadoLogros | null>(null)
  const [grande, setGrande] = useState<FotoViaje | null>(null)

  useEffect(() => {
    let vivo = true
    void pedirGanadoDelViaje(viaje?.guardado?.id ?? viaje?.id ?? pantalla.tripId).then((g) => {
      if (!vivo || !g) return
      setGanado(g)
      setDestinoClave(g.find((x) => x.logro === 'sello')?.destino ?? g[0]?.destino ?? null)
      // (V86 §6) Solo si ganó algo: el nombre de su medalla («Primeros pasos en Lanzarote»). GET /api/logros/estado?trip_id= (la misma que abre el Resumen del viaje; se guarda en el móvil): UNA vez al abrir esta pantalla, ~10 KB, y nada si no ganó nada.
      if (g.length > 0) void pedirEstado(viaje?.guardado?.id ?? viaje?.id ?? pantalla.tripId).then((e) => vivo && setEstado(e))
    })
    return () => {
      vivo = false
    }
  }, [viaje?.id, viaje?.guardado?.id, pantalla.tripId])

  const dias = (viaje?.route.days ?? []).filter((d) => !d.isReturnLeg)
  // (V15) La misma regla de portada que el Perfil y el resumen: lo que eligió el viajero; si no, una foto hecha en el destino (mejor de un sitio con logro); si no, la del destino. La foto, en grande.
  const reglaDePortada = usePortadaDeViaje(viaje?.id ?? pantalla.tripId, viaje?.destino ?? '', true, viaje?.route)
  const portada = reglaDePortada.url ?? ''
  const totalDias = viaje ? diasDelViaje(viaje.route) : 0
  // [Abrir el viaje] y tocar un día: las pantallas de logros y el Perfil se cierran y se ve el viaje.
  const salirAlViaje = (abrir: () => boolean) => {
    if (!viaje) return
    if (!abrir()) return
    useLogrosPantallas.getState().cerrarTodo()
    usePerfilUi.getState().cerrar()
  }
  return (
    <Capa etiqueta="ViajeGuardado">
      <main className="relative flex min-h-0 flex-1 flex-col gap-[22px] overflow-y-auto pb-[calc(var(--alto-menu)+1.5rem)]" style={{ scrollbarWidth: 'none' }} data-viaje-guardado={pantalla.tripId}>
        <div className="relative flex-none text-[#FFFDF8]" style={{ height: 280, background: 'linear-gradient(160deg,#E7B98A,#B9764A 55%,#5E3A2A)' }}>
          {portada && <img src={portada} alt="" data-portada-grande className="absolute inset-0 h-full w-full object-cover" />}
          <span aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(180deg,rgba(10,12,20,.25),transparent 30%,transparent 40%,rgba(10,12,20,.7))' }} />
          <button type="button" onClick={() => useLogrosPantallas.getState().volver()} aria-label="Volver" className="absolute left-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#FFFDF8]/90 text-[#1C2230]">
            <Icono nombre="atras" size={18} />
          </button>
          <span className="absolute bottom-[18px] left-5 flex flex-col gap-1.5">
            <span style={{ font: "400 46px/1 'Instrument Serif',serif" }}>{viaje?.destino ?? ''}</span>
            {viaje && (
              <span data-fechas-y-dias style={{ font: "500 13px 'Geist Mono',monospace" }}>
                {[viaje.cuando, totalDias > 0 ? textoDeDias(totalDias) : ''].filter(Boolean).join(' · ')}
              </span>
            )}
          </span>
        </div>

        {viaje && (
          <div className="flex-none px-4">
            <button type="button" onClick={() => salirAlViaje(() => abrirViajeEnRuta(viaje))} data-abrir-el-viaje className="flex h-[54px] w-full items-center justify-center gap-2.5 rounded-full text-[15px] font-semibold text-[#FFFDF8]" style={{ background: '#1C2230', boxShadow: 'inset 0 0 0 1.5px rgba(243,213,154,.5)' }}>
              Abrir el viaje
              <Icono nombre="adelante" size={16} grosor={2.2} />
            </button>
            {/* (V86 §6, Design P2 y P2b) SIEMPRE, haya ganado algo o no: abre el Resumen del viaje de ESTE viaje (V84: lo ganado en ese viaje). Botón claro con borde, del mismo ancho. */}
            <button type="button" onClick={() => useMomentosUI.getState().abrirResumenViaje({ tripId: viaje.guardado?.id ?? viaje.id, route: viaje.route })} data-ver-resumen-del-viaje className="mt-2.5 flex h-[54px] w-full items-center justify-center rounded-full text-[15px] font-semibold" style={BOTON_CLARO}>
              Ver el resumen del viaje
            </button>
          </div>
        )}

        {ganado.length > 0 && <TarjetaDeLaMedalla ganado={ganado} estado={estado} destinoClave={destinoClave} ciudad={viaje?.destino ?? ''} />}

        {dias.length > 0 && (
          <div className="flex flex-none flex-col gap-3">
            <span className="px-5" style={TITULO} data-titulo-tus-dias>
              Tus días
            </span>
            <div className="flex gap-2.5 overflow-x-auto px-4" style={{ scrollbarWidth: 'none' }} data-tus-dias>
              {dias.map((d) => (
                <button key={d.id} type="button" onClick={() => viaje && salirAlViaje(() => abrirDiaDelViaje(viaje, d.id))} data-dia-del-viaje={d.dayNumber} className="flex h-[92px] w-[150px] flex-none flex-col items-start gap-1.5 rounded-[20px] bg-[#FFFDF8] px-3.5 py-3 text-left" style={{ boxShadow: '0 8px 18px -14px rgba(28,34,48,.45)' }}>
                  <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.1em', color: '#8A6A2C' }}>DÍA {d.dayNumber}</span>
                  <span className="overflow-hidden" style={{ font: "400 17px/1.1 'Instrument Serif',serif", display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                    {viaje?.route.nombresDeDias?.[d.id] ?? tituloSinHorasSiYaNoEsVerdad(d.curatedTitle ?? d.title, d, null)}
                  </span>
                </button>
              ))}
              <span className="w-2 flex-none" />
            </div>
          </div>
        )}

        {fotos.length > 0 && (
          <div className="flex flex-none flex-col gap-3">
            <span className="px-5" style={TITULO} data-titulo-tus-fotos>
              Tus fotos
            </span>
            <div className="grid grid-cols-3 gap-2 px-4" data-tus-fotos>
              {fotos.map((f) => (
                <button key={f.id} type="button" onClick={() => setGrande(f)} aria-label={f.stopName ?? 'Foto del viaje'} className="aspect-square overflow-hidden rounded-2xl bg-[#1C2230]/10 p-0">
                  {urlParaMostrar(f) && <img src={urlParaMostrar(f)} alt="" loading="lazy" className="h-full w-full object-cover" />}
                </button>
              ))}
            </div>
          </div>
        )}

      </main>
      <BarraDelPerfil />
      <FotoEnGrande foto={grande} onCerrar={() => setGrande(null)} />
    </Capa>
  )
}

/**
 * (V86 §6, Design P2) LA TARJETA DE LA MEDALLA de «Lo que ganaste en este viaje»: SOLO si ganó algo. La medalla del destino que toque (en Lanzarote, la de Lanzarote; en Roma, la de Roma o la del Vaticano si esa es la que ganó), con su nombre
 * («Primeros pasos en Lanzarote») y «BRONCE · 13 pedazos · 4 secretos» (lo ganado en este viaje). Al tocarla, la página del destino (todo lo ganado allí, en todos los viajes).
 */
const GRADOS_DE_MEDALLA = ['bronce', 'plata', 'oro', 'diamante']
function TarjetaDeLaMedalla({ ganado, estado, destinoClave, ciudad }: { ganado: { clave: string; logro: string; escalon: string; destino: string }[]; estado: EstadoLogros | null; destinoClave: string | null; ciudad: string }): ReactNode {
  // El grado más alto de medalla ganado en este viaje (escalón «id:grado»); sin medalla ganada en el viaje, la del destino tal como está en la cuenta.
  let mejor: { id: string; grado: string } | null = null
  for (const g of ganado) {
    if (g.logro !== 'sello') continue
    const [id, grado] = g.escalon.split(':')
    if (id && grado && (!mejor || GRADOS_DE_MEDALLA.indexOf(grado) > GRADOS_DE_MEDALLA.indexOf(mejor.grado))) mejor = { id, grado }
  }
  const delEstado = estado?.sellos?.[0] ?? null
  const id = mejor?.id ?? delEstado?.id ?? destinoClave ?? ''
  const grado = mejor?.grado ?? delEstado?.grado ?? null
  const nombre = estado?.sellos?.find((x) => x.id === id)?.nombre_grado ?? delEstado?.nombre_grado ?? `Medalla de ${ciudad}`
  const pedazos = ganado.filter((g) => g.logro === 'pedazo').length
  const secretos = ganado.filter((g) => g.logro === 'emblema').length
  const linea = [grado ? grado.toUpperCase() : '', pedazos > 0 ? `${pedazos} ${pedazos === 1 ? 'gema' : 'gemas'}` : '', secretos > 0 ? `${secretos} ${secretos === 1 ? 'secreto' : 'secretos'}` : ''].filter(Boolean).join(' · ')
  if (!id) return null
  return (
    <div className="flex flex-none flex-col gap-3" data-lo-ganado-del-viaje>
      <span className="px-5" style={TITULO}>
        Lo que ganaste en este viaje
      </span>
      <button type="button" onClick={() => destinoClave && useLogrosPantallas.getState().abrir({ t: 'destino', destino: destinoClave })} data-tarjeta-de-la-medalla className="mx-4 flex items-center gap-3.5 rounded-[20px] bg-[#FFFDF8] p-3 text-left" style={{ boxShadow: '0 8px 18px -14px rgba(28,34,48,.45)' }}>
        <span className="flex flex-none items-center justify-center" style={{ width: 64, height: 64 }}>
          <Sello id={id} grado={(grado ?? 'bronce') as GradoDeSello} apagado={!grado} tam={64} animado={false} etiqueta={false} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span style={{ font: "400 19px/1.1 'Instrument Serif',serif" }}>{nombre}</span>
          {linea && <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.08em', color: '#8A6A2C' }}>{linea}</span>}
        </span>
        <Icono nombre="adelante" size={16} grosor={2.2} />
      </button>
    </div>
  )
}
