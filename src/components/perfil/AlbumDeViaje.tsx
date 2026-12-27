import '../../../shared/textos/idiomas/es/perfil.album_de_viaje.js'
import { diaDeLaSemana, t } from '../../../shared/textos/index.js'
import { useRef, useState } from 'react'
import { useFotosSinUbicacion } from '../../lib/fotosSinUbicacion'
import { reclamarConFotos, useReclamarStore } from '../../lib/reclamar'
import { avisarFallo } from '../../lib/avisoDeFallo'
import { ImagenConFundido } from '../ui/ImagenConFundido'
import { borrarFoto, cambiarSitioDeFoto, limiteDeFotos, urlParaMostrar, type FotoViaje } from '../../lib/fotosViaje'
import { useFotosViaje } from '../../lib/useFotosViaje'
import { diaParaFotoSuelta, paradasDelDia, puedeAnadirFotos, type ResumenViaje } from '../../lib/viajesPerfil'
import { todayIso } from '../../lib/dateRange'
import { useRouteStore } from '../../store/useRouteStore'
import { BotonFoto } from '../route/fotos/BotonFoto'
import { FotoEnGrande } from '../route/fotos/FotoEnGrande'
import { HojaOpciones, ICONOS_OPCION, OpcionTarjeta } from '../ui/HojaOpciones'
import { BOTON_CLARO, BOTON_ORO } from '../ui/botonesOro'
import { ESTILO_TARJETA } from '../ui/marmol'
import { displayStopName } from '../../lib/format'
import { fechaDelDia } from '../../lib/mapaDelViaje'
import type { Route } from '../../lib/types'

const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** El texto del botón de subir: «Cambiar foto» si ese sitio ya tiene la suya (gratis), «Añadir foto» en la gratis y «Añadir fotos» en la de pago (varias a la vez). En el álbum solo lo lleva la de pago. */
export function etiquetaAnadirFoto(modo: 'anadir' | 'cambiar'): string {
  if (modo === 'cambiar') return t('perfil.album_de_viaje.cambiar_foto')
  return limiteDeFotos().porParada === null ? t('perfil.album_de_viaje.anadir_fotos') : t('perfil.album_de_viaje.anadir_foto')
}

/** Las fotos del álbum, todas juntas y en orden: por día y, dentro del día, por hora de subida. (Por dentro cada foto sigue guardando su día y su parada; aquí no se enseñan así.) */
export function ordenDelAlbum(fotos: FotoViaje[]): FotoViaje[] {
  return [...fotos].sort((a, b) => a.dayNumber - b.dayNumber || a.createdAt.localeCompare(b.createdAt))
}

/** (V113w) El iconito de «hecha sin ubicación»: el pin tachado, en un círculo azul noche con el trazo dorado. */
function IconoSinUbicacion() {
  return (
    <span aria-hidden="true" className="flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full" style={{ background: 'var(--azul-noche)', boxShadow: '0 0 0 1.5px rgba(255,253,248,.9)' }}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#F3D88F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 21s-7-6.2-7-11.2A7 7 0 0 1 19 9.8C19 14.8 12 21 12 21zM12 7.5a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6zM4 4l16 16" />
      </svg>
    </span>
  )
}

/** El día de una foto, en palabras («Jueves 24»). */
function nombreDelDia(route: Route, dia: number): string {
  const fecha = fechaDelDia(route, dia)
  if (!fecha) return t('perfil.album_de_viaje.dia', { dia })
  const d = new Date(`${fecha}T12:00:00Z`)
  return t('perfil.album_de_viaje.dia_de_la_semana', { semana: mayuscula(diaDeLaSemana(d.getUTCDay())), numero: d.getUTCDate() })
}

/** Las fotos en cuadrícula de tres; las hechas sin ubicación llevan su chincheta tachada. */
export function CuadriculaDeFotos({ fotos, onAbrir, sinUbicacion, marcadas, etiquetaDe, conMargen = false }: { fotos: FotoViaje[]; onAbrir?: (f: FotoViaje) => void; sinUbicacion?: ReadonlySet<string>; marcadas?: ReadonlySet<string>; etiquetaDe?: (f: FotoViaje) => string | null; conMargen?: boolean }) {
  if (fotos.length === 0) return null
  return (
    <ul className={`m-0 grid list-none grid-cols-3 gap-1.5 p-0 ${conMargen ? "mt-4" : ""}`} data-cuadricula-album>
      {ordenDelAlbum(fotos).map((foto) => {
        const etiqueta = etiquetaDe?.(foto) ?? null
        return (
          <li key={foto.id} className="relative overflow-hidden rounded-xl bg-bg-hover">
            <button type="button" data-foto-del-album={foto.id} aria-label={foto.stopName ?? t('perfil.album_de_viaje.foto_del_viaje')} aria-pressed={marcadas ? marcadas.has(foto.id) : undefined} onClick={() => onAbrir?.(foto)} className="relative block aspect-square w-full border-0 bg-transparent p-0">
              {urlParaMostrar(foto) && <ImagenConFundido src={urlParaMostrar(foto)} loading="lazy" fondo="transparent" />}
              {sinUbicacion?.has(foto.id) && (
                <span data-foto-sin-ubicacion className="absolute bottom-1 right-1">
                  <IconoSinUbicacion />
                </span>
              )}
              {etiqueta && <span className="absolute inset-x-1 bottom-1 truncate rounded-full bg-[#FFFDF8]/90 px-2 py-0.5 text-[10.5px] font-semibold text-[#1C2230]">{etiqueta}</span>}
              {marcadas && (
                <span aria-hidden="true" className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[13px] font-bold" style={marcadas.has(foto.id) ? { background: "var(--azul-noche)", color: "#F3D59A" } : { background: "rgba(20,16,10,.25)" }}>
                  {marcadas.has(foto.id) ? "✓" : ""}
                </span>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

interface Lugar {
  dayId: string
  dayNumber: number
  stopName: string | null
}

/** Todas las paradas del viaje, en orden (un nombre repetido el mismo día, una vez). */
function paradasDelViaje(route: Route): Lugar[] {
  return route.days.flatMap((d) => paradasDelDia(d).map((nombre) => ({ dayId: d.id, dayNumber: d.dayNumber, stopName: nombre })))
}

/**
 * (V115b §2; Design «Álbum: Ver todas y Ver por lugar») EL ÁLBUM DE UN VIAJE: [Ver todas] (por días) o [Ver por lugar] (un bloque por parada con sus fotos y «Sin lugar» al final).
 * Dentro de un lugar, [+ Añadir fotos]. Cada foto se abre en grande con su papelera y [Cambiar lugar]. Una foto con lugar sale en los dos sitios: es la misma foto.
 */
export function AlbumDeViaje({ viaje }: { viaje: ResumenViaje }) {
  const route = viaje.route
  const { fotos: todas, cargando } = useFotosViaje(viaje.id)
  const [porLugar, setPorLugar] = useState(false)
  /** El lugar abierto («Ver por lugar»); `stopName: null` = «Sin lugar». */
  const [lugar, setLugar] = useState<{ dayId: string | null; dayNumber: number | null; stopName: string | null } | null>(null)
  const [anadiendo, setAnadiendo] = useState(false)
  const [elegidas, setElegidas] = useState<string[]>([])
  const [grande, setGrande] = useState<FotoViaje | null>(null)
  const [cambiando, setCambiando] = useState<FotoViaje | null>(null)
  // (V99) La foto desaparece en el toque; se borra por detrás y, si no se puede, vuelve.
  const [quitadas, setQuitadas] = useState<string[]>([])
  const fotos = todas.filter((f) => !quitadas.includes(f.id))
  const sinUbicacion = useFotosSinUbicacion(todas)
  const entrada = useRef<HTMLInputElement>(null)
  const laQueSeCambia = useRef<FotoViaje | null>(null)
  const dia = diaParaFotoSuelta(route, todas, true)
  // (V116a §2) Se añaden fotos desde el primer día del viaje; antes, el álbum solo se mira.
  const puedeAnadir = puedeAnadirFotos(viaje.inicioIso, useRouteStore((s) => s.dev_simulated_today_iso) ?? todayIso())
  const [eligiendoParada, setEligiendoParada] = useState(false)

  const deLugar = (l: { dayNumber: number | null; stopName: string | null }) => fotos.filter((f) => (l.stopName === null ? !f.stopName : f.dayNumber === l.dayNumber && f.stopName === l.stopName))
  const lugares = paradasDelViaje(route).filter((l) => deLugar(l).length > 0)
  const sinLugar = fotos.filter((f) => !f.stopName)
  const dias = [...new Set(ordenDelAlbum(fotos).map((f) => f.dayNumber))]

  async function eliminar(foto: FotoViaje) {
    setGrande(null)
    setQuitadas((q) => [...q, foto.id])
    const motivo = await borrarFoto(foto)
    if (!motivo) return
    setQuitadas((q) => q.filter((id) => id !== foto.id))
    avisarFallo(motivo)
  }

  async function mover(foto: FotoViaje, a: Lugar | null) {
    const { error } = await cambiarSitioDeFoto(foto, a?.stopName ?? null, a ? { dayId: a.dayId, dayNumber: a.dayNumber } : undefined)
    if (error) avisarFallo(error)
  }

  // La foto que se sube se comprueba (por si gana algo) y, si vale, ocupa el sitio de la que no tenía ubicación (mismo día y parada).
  async function cambiarPorLaDeLaGaleria(archivo: File) {
    const vieja = laQueSeCambia.current
    laQueSeCambia.current = null
    if (!vieja) return
    const antes = useReclamarStore.getState().noValen.length
    await reclamarConFotos(route.id, [archivo], { dayId: vieja.dayId, dayNumber: vieja.dayNumber, stopName: vieja.stopName })
    if (useReclamarStore.getState().noValen.length > antes) return
    const motivo = await borrarFoto(vieja)
    if (motivo) avisarFallo(motivo)
  }

  const lugarAbierto = lugar ? deLugar(lugar) : []
  const nombreDeLugar = lugar?.stopName ? displayStopName(lugar.stopName) : t('perfil.album_de_viaje.sin_lugar')

  return (
    <section aria-label={t('perfil.album_de_viaje.album_del_viaje')} data-album-del-viaje>
      {!lugar && (
        <div role="tablist" className="mb-4 grid grid-cols-2 gap-1 rounded-full p-1" style={ESTILO_TARJETA}>
          {[false, true].map((v) => (
            <button key={String(v)} type="button" role="tab" aria-selected={porLugar === v} data-ver={v ? "lugar" : "todas"} onClick={() => setPorLugar(v)} className="h-9 rounded-full border-0 text-[14px] font-semibold" style={porLugar === v ? { background: "var(--azul-noche)", color: "#F3D59A" } : { background: "transparent" }}>
              {v ? t('perfil.album_de_viaje.ver_por_lugar') : t('perfil.album_de_viaje.ver_todas')}
            </button>
          ))}
        </div>
      )}
      {!cargando && fotos.length === 0 && !lugar && <p className="mt-1 text-[14.5px] leading-snug text-text-soft">{t('perfil.album_de_viaje.tus_fotos_del_viaje_saldran')}</p>}
      {!lugar && !porLugar && (
        <>
          {dias.map((n) => {
            const suyas = fotos.filter((f) => f.dayNumber === n)
            return (
              <div key={n} data-dia-del-album={n} className="mb-5">
                <h3 className="m-0 mb-2 font-serif text-[21px] font-normal">
                  {nombreDelDia(route, n)} <span className="font-sans text-[13px] text-text-soft">· {suyas.length} {suyas.length === 1 ? "foto" : "fotos"}</span>
                </h3>
                <CuadriculaDeFotos fotos={suyas} onAbrir={setGrande} sinUbicacion={sinUbicacion} />
              </div>
            )
          })}
          {dia && puedeAnadir && (
            <BotonFoto tripId={viaje.id} ruta={route} dayId={dia.id} dayNumber={dia.dayNumber} stopName={null} etiqueta={t('perfil.album_de_viaje.anadir_fotos')} multiple claseContenedor="flex w-full flex-col" className="flex h-[50px] w-full items-center justify-center gap-2 rounded-2xl text-[14.5px] font-bold" style={BOTON_CLARO}>
              {t('perfil.album_de_viaje.anadir_fotos_2')}
            </BotonFoto>
          )}
        </>
      )}
      {!lugar && porLugar && (
        <div className="flex flex-col gap-3">
          {[...lugares, ...(sinLugar.length > 0 || fotos.length > 0 ? [null] : [])].map((l) => {
            const suyas = l ? deLugar(l) : sinLugar
            return (
              <button key={l ? `${l.dayNumber}-${l.stopName}` : "sin"} type="button" data-lugar={l?.stopName ?? "sin-lugar"} onClick={() => setLugar(l ?? { dayId: null, dayNumber: null, stopName: null })} className="flex w-full flex-col gap-2.5 rounded-[22px] p-3.5 text-left" style={l ? ESTILO_TARJETA : { ...ESTILO_TARJETA, border: "1.5px dashed rgba(181,138,46,.55)" }}>
                <span className="flex w-full items-center gap-2">
                  <span className="min-w-0 flex-1 font-serif text-[20px] leading-tight">{l?.stopName ? displayStopName(l.stopName) : t('perfil.album_de_viaje.sin_lugar')}</span>
                  <span className="text-[12.5px] text-text-soft">{suyas.length} {suyas.length === 1 ? "foto" : "fotos"}</span>
                  <span aria-hidden="true" className="text-[20px] text-text-soft">›</span>
                </span>
                {suyas.length > 0 && (
                  <span className="grid w-full grid-cols-4 gap-1.5">
                    {suyas.slice(0, 4).map((f) => (
                      <img key={f.id} src={urlParaMostrar(f)} alt="" loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
                    ))}
                  </span>
                )}
              </button>
            )
          })}
          {/* (V116a §2) En cualquier parada, también las que aún no tienen fotos: se elige y se abre como las demás, con su [+ Añadir fotos]. */}
          {puedeAnadir && paradasDelViaje(route).some((l) => deLugar(l).length === 0) && (
            <button type="button" data-anadir-en-otra-parada onClick={() => setEligiendoParada(true)} className="flex h-[50px] w-full items-center justify-center rounded-2xl text-[14.5px] font-bold" style={BOTON_CLARO}>
              {t('perfil.album_de_viaje.anadir_fotos_en_otra_parada')}
            </button>
          )}
          {puedeAnadir && sinLugar.length === 0 && fotos.length === 0 && dia && (
            <BotonFoto tripId={viaje.id} ruta={route} dayId={dia.id} dayNumber={dia.dayNumber} stopName={null} etiqueta={t('perfil.album_de_viaje.anadir_fotos_sin_lugar')} multiple claseContenedor="flex w-full flex-col" className="flex h-[50px] w-full items-center justify-center rounded-2xl text-[14.5px] font-bold" style={BOTON_CLARO}>
              {t('perfil.album_de_viaje.anadir_fotos_sin_lugar_2')}
            </BotonFoto>
          )}
        </div>
      )}
      {eligiendoParada && (
        <HojaOpciones titulo={t('perfil.album_de_viaje.elige_la_parada')} onCerrar={() => setEligiendoParada(false)} datos="elegir-parada-para-fotos" z={96}>
          {paradasDelViaje(route)
            .filter((l) => deLugar(l).length === 0)
            .map((l) => (
              <OpcionTarjeta key={`${l.dayNumber}-${l.stopName}`} icono={ICONOS_OPCION.camara} titulo={displayStopName(l.stopName as string)} linea={nombreDelDia(route, l.dayNumber)} flecha onClick={() => { setEligiendoParada(false); setLugar(l) }} />
            ))}
        </HojaOpciones>
      )}
      {lugar && (
        <div data-lugar-abierto={lugar.stopName ?? "sin-lugar"}>
          <button type="button" onClick={() => setLugar(null)} className="mb-3 border-0 bg-transparent p-0 text-[14px] font-semibold text-text-soft">
            {t('perfil.album_de_viaje.ver_por_lugar_2')}
          </button>
          <h3 className="m-0 mb-3 font-serif text-[24px] font-normal">{nombreDeLugar}</h3>
          <CuadriculaDeFotos fotos={lugarAbierto} onAbrir={setGrande} sinUbicacion={sinUbicacion} />
          <div className="mt-4 empty:hidden">
            {!puedeAnadir ? null : lugar.stopName ? (
              <button type="button" data-anadir-al-lugar onClick={() => { setElegidas([]); setAnadiendo(true) }} className="flex h-[52px] w-full items-center justify-center rounded-2xl text-[15px] font-bold" style={BOTON_ORO}>
                {t('perfil.album_de_viaje.anadir_fotos_2')}
              </button>
            ) : (
              dia && (
                <BotonFoto tripId={viaje.id} dayId={dia.id} dayNumber={dia.dayNumber} stopName={null} etiqueta={t('perfil.album_de_viaje.anadir_fotos')} multiple claseContenedor="flex w-full flex-col" className="flex h-[52px] w-full items-center justify-center rounded-2xl text-[15px] font-bold" style={BOTON_ORO}>
                  {t('perfil.album_de_viaje.anadir_fotos_2')}
                </BotonFoto>
              )
            )}
          </div>
        </div>
      )}
      {fotos.some((f) => sinUbicacion.has(f.id)) && !porLugar && (
        <p data-leyenda-sin-ubicacion className="mt-3 flex items-center gap-2 text-[12.5px] text-text-soft">
          <IconoSinUbicacion />
          {t('perfil.album_de_viaje.hecha_sin_ubicacion')}
        </p>
      )}

      {anadiendo && lugar?.stopName && lugar.dayId && lugar.dayNumber !== null && (
        <HojaOpciones titulo={t('perfil.album_de_viaje.anadir_a', { stopName: displayStopName(lugar.stopName) })} onCerrar={() => setAnadiendo(false)} datos="anadir-al-lugar" z={96}>
          {[
            { titulo: t('perfil.album_de_viaje.sin_lugar'), lista: sinLugar, etiqueta: undefined },
            { titulo: t('perfil.album_de_viaje.del_viaje'), lista: fotos.filter((f) => f.stopName && !(f.dayNumber === lugar.dayNumber && f.stopName === lugar.stopName)), etiqueta: (f: FotoViaje) => (f.stopName ? displayStopName(f.stopName) : null) },
          ].map((g) =>
            g.lista.length === 0 ? null : (
              <div key={g.titulo} data-grupo-de-fotos={g.titulo}>
                <p className="m-0 mb-2 text-[13px] font-semibold text-text-soft">{g.titulo} · {g.lista.length} {g.lista.length === 1 ? "foto" : "fotos"}</p>
                <CuadriculaDeFotos fotos={g.lista} marcadas={new Set(elegidas)} etiquetaDe={g.etiqueta} onAbrir={(f) => setElegidas((v) => (v.includes(f.id) ? v.filter((x) => x !== f.id) : [...v, f.id]))} />
              </div>
            ),
          )}
          <BotonFoto tripId={viaje.id} dayId={lugar.dayId} dayNumber={lugar.dayNumber} stopName={lugar.stopName} etiqueta={t('perfil.album_de_viaje.desde_la_galeria_del_movil')} multiple claseContenedor="flex w-full flex-col" className="flex h-[52px] w-full items-center justify-between rounded-[16px] px-4 text-[14.5px] font-semibold" style={BOTON_CLARO} onSubida={() => setAnadiendo(false)}>
            <span>{t('perfil.album_de_viaje.desde_la_galeria_del_movil')}</span>
            <span aria-hidden="true">›</span>
          </BotonFoto>
          {elegidas.length > 0 && (
            <button
              type="button"
              data-anadir-elegidas
              onClick={() => {
                const a = { dayId: lugar.dayId as string, dayNumber: lugar.dayNumber as number, stopName: lugar.stopName }
                setAnadiendo(false)
                void (async () => {
                  for (const f of fotos.filter((x) => elegidas.includes(x.id))) await mover(f, a)
                })()
              }}
              className="flex h-[52px] w-full items-center justify-center rounded-2xl text-[15px] font-bold"
              style={BOTON_ORO}
            >
              {t('perfil.album_de_viaje.anadir_elegidas', { n: elegidas.length })}
            </button>
          )}
        </HojaOpciones>
      )}
      {cambiando && (
        <HojaOpciones titulo={t('perfil.album_de_viaje.cambiar_lugar')} onCerrar={() => setCambiando(null)} datos="cambiar-lugar" z={130}>
          {[...paradasDelViaje(route), null].map((l) => (
            <OpcionTarjeta
              key={l ? `${l.dayNumber}-${l.stopName}` : "sin"}
              icono={ICONOS_OPCION.camara}
              titulo={l?.stopName ? displayStopName(l.stopName) : t('perfil.album_de_viaje.sin_lugar')}
              linea={l ? nombreDelDia(route, l.dayNumber) : undefined}
              elegida={l ? cambiando.dayNumber === l.dayNumber && cambiando.stopName === l.stopName : !cambiando.stopName}
              onClick={() => {
                const foto = cambiando
                setCambiando(null)
                if ((l?.stopName ?? null) !== foto.stopName || (l && l.dayNumber !== foto.dayNumber)) void mover(foto, l)
              }}
            />
          ))}
        </HojaOpciones>
      )}
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        hidden
        data-subir-sin-ubicacion
        onChange={(e) => {
          const a = e.target.files?.[0]
          e.target.value = ""
          if (a) void cambiarPorLaDeLaGaleria(a)
        }}
      />
      <FotoEnGrande
        foto={grande}
        onCerrar={() => setGrande(null)}
        titulo={grande ? [grande.stopName ? displayStopName(grande.stopName) : t('perfil.album_de_viaje.sin_lugar'), nombreDelDia(route, grande.dayNumber)].join(" · ") : undefined}
        onBorrar={(f) => void eliminar(f)}
        onCambiarLugar={(f) => { setGrande(null); setCambiando(f) }}
        sinUbicacion={grande ? sinUbicacion.has(grande.id) : false}
        onSubirDesdeLaGaleria={() => {
          laQueSeCambia.current = grande
          setGrande(null)
          entrada.current?.click()
        }}
      />
    </section>
  )
}
