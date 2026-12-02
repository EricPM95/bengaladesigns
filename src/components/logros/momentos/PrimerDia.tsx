import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { sonar } from '../../../lib/sonidos'
import { ICONOS } from '../../../lib/iconos'
import { datosDePrueba, pedirEstado } from './api'
import { demoActivo } from '../../../lib/logros'
import { hoyDelViaje } from '../../../lib/diasPasados'
import { FONDO_NOCHE, ORO } from './base'
import { Insignia, Sello, type GradoDeSello } from '../dibujos'
import { llamar } from '../../../lib/logros'
import { useSyncStore } from '../../../store/useSyncStore'
import { textoDeKm } from '../../../../shared/logros/kilometros.js'
import './momentos.css'
import { useMomentosUI } from './useMomentosUI'
import { useRouteStore } from '../../../store/useRouteStore'
import { CLAVE_PRIMER_DIA_DE_ANTES, CLAVE_PRIMER_DIA_MIGRADO, decidirPrimerDia } from '../../../lib/primerDia'
import { BOTON_ORO } from '../../ui/botonesOro'

/**
 * «HOY EMPIEZAS A GANAR LOGROS» (Tanda 8B, pantalla L0 de «Ayudas»). Sale una sola vez, al empezar el primer día del viaje con logros; se recuerda en el móvil.
 * Los textos son los del diseño.
 */
export const CLAVE_PRIMER_DIA = 'trazo:logros:primerdia'

const leer = (k: string): boolean => {
  try {
    return window.localStorage.getItem(k) === 'si'
  } catch {
    return false
  }
}
/** (V86i) ¿Ya salió en el viaje abierto? Va dentro del viaje (`route.primerDiaVisto`). */
export function yaVisto(): boolean {
  return Boolean(useRouteStore.getState().route?.primerDiaVisto)
}

/**
 * Mira si hoy es un día del viaje y aún no se ha enseñado EN ESTE VIAJE; si toca, lo abre. (V86i) Una vez por viaje, apuntado dentro del viaje: el segundo viaje lo vuelve a enseñar.
 * Consulta: la de siempre (`pedirEstado`, una vez al abrir el viaje mientras no se haya enseñado); en cuanto sale, ninguna más.
 */
/** (P2b, 4) Las fechas del viaje ABIERTO y el «hoy» de su destino (o el simulado del modo de pruebas), en el formato del estado del servidor. Sin fechas, null. */
export function fechasDelViajeAbierto(): { viaje: { inicio: string; fin: string; hoy: string } } | null {
  const ruta = useRouteStore.getState().route
  const rango = ruta?.answers?.dateRange
  return ruta && rango?.start && rango?.end ? { viaje: { inicio: rango.start, fin: rango.end, hoy: hoyDelViaje(ruta, useRouteStore.getState().dev_simulated_today_iso) } } : null
}

export async function comprobarPrimerDia(tripId: string, estadoDado?: { viaje: { inicio: string; fin: string; hoy: string } }): Promise<void> {
  if (yaVisto()) return
  // (P2b, 4) Las fechas son las del viaje ABIERTO y el «hoy» el de su destino (los mismos que usa DÍAS): ya no se espera a que el servidor pueda leer el viaje. Antes, al CREAR un viaje que empezaba hoy, la primera
  // pregunta llegaba antes de que el viaje estuviera guardado, no contestaba y nadie volvía a preguntar: «Tu primer día» no salía. (`estadoDado` solo lo usan las pruebas.)
  // (En el modo demo de desarrollo, que no tiene Supabase, se sigue usando el estado de mentira de la demo.)
  const e = estadoDado ?? (demoActivo() ? await pedirEstado(tripId) : fechasDelViajeAbierto())
  if (!e) return
  const { inicio, fin, hoy } = e.viaje
  const d = decidirPrimerDia({ visto: yaVisto(), antiguoMarcado: leer(CLAVE_PRIMER_DIA_DE_ANTES), migrado: leer(CLAVE_PRIMER_DIA_MIGRADO), hoy, inicio, fin })
  if (d === 'migrar') {
    try {
      window.localStorage.setItem(CLAVE_PRIMER_DIA_MIGRADO, 'si')
    } catch {
      /* sin almacenamiento */
    }
    useRouteStore.getState().anotarPrimerDiaVisto()
    return
  }
  if (d === 'enseñar') useMomentosUI.getState().ponerPrimerDia(true)
}


/**
 * (V91 §6, Design «Ayudas» L0a y L0b) «TU PRIMER DÍA»: lo que se puede ganar en ESTE viaje. Sale al empezar CADA viaje (V86i). Con [Empezar mi día] fijo abajo. Las filas de «Lo que puedes ganar aquí» salen SOLO si tocan y en este orden:
 * colecciones y secretos (siempre) · maravilla del mundo · patrimonio de la UNESCO · país nuevo · destino nuevo · los km para la vuelta al mundo de ESTE viaje y «Llegarás al N %» · «Logros de viajero» la última.
 * Los números salen del servidor (`GET /api/logros/primer-dia`, una vez por viaje, justo al enseñar la pantalla; baja ~1 KB), no están escritos aquí. «Cómo funciona» sale siempre.
 */
export interface DatosDelPrimerDia {
  ciudad: string
  medalla: { id: string; grado: GradoDeSello | null }
  colecciones: number
  secretos: number
  maravilla: string | null
  patrimonios: string[]
  pais: { nombre: string; n: number } | null
  destino: { nombre: string; n: number } | null
  km: { este: number; pct: number } | null
  viajero: { da: string[]; mas: number }
}
export interface FilaDeGanar {
  clave: string
  icono: string
  titulo: string
  sub: string
}

const plural = (n: number, uno: string, varios: string): string => `${n} ${n === 1 ? uno : varios}`
const ICONOS_GANAR = {
  colecciones: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  maravilla: ICONOS.estrella,
  patrimonio: 'M3 9.5L12 4l9 5.5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18M3 9.5h18',
  pais: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9S14.5 18.4 12 21c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z',
  destino: 'M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM12 12.2a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z',
  km: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 8.5l2 5 5-2-2-5zM12 12h.01',
  viajero: 'M4 8h16v11H4zM9 8V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v2M4 13h16',
}

/** Las filas de «Lo que puedes ganar aquí», solo las que tocan y en su orden (pura: la prueba la comprueba). */
export function filasDelPrimerDia(d: DatosDelPrimerDia): FilaDeGanar[] {
  const filas: FilaDeGanar[] = [{ clave: 'colecciones', icono: ICONOS_GANAR.colecciones, titulo: plural(d.colecciones, 'colección', 'colecciones'), sub: plural(d.secretos, 'secreto escondido', 'secretos escondidos') }]
  if (d.maravilla) filas.push({ clave: 'maravilla', icono: ICONOS_GANAR.maravilla, titulo: 'Una maravilla del mundo', sub: d.maravilla })
  if (d.patrimonios.length > 0) filas.push({ clave: 'patrimonio', icono: ICONOS_GANAR.patrimonio, titulo: 'Patrimonio de la UNESCO', sub: d.patrimonios.length > 2 ? `${d.patrimonios.slice(0, 2).join(', ')} y ${d.patrimonios.length - 2} más` : d.patrimonios.join(' y ') })
  if (d.pais) filas.push({ clave: 'pais', icono: ICONOS_GANAR.pais, titulo: `País nuevo: ${d.pais.nombre}`, sub: d.pais.n <= 1 ? 'Tu primer país con Jutrip' : `Tu país número ${d.pais.n}` })
  if (d.destino) filas.push({ clave: 'destino', icono: ICONOS_GANAR.destino, titulo: `Destino nuevo: ${d.destino.nombre}`, sub: d.destino.n <= 1 ? 'Tu primer destino' : `Tu destino número ${d.destino.n}` })
  if (d.km) filas.push({ clave: 'km', icono: ICONOS_GANAR.km, titulo: `+${textoDeKm(d.km.este)} km para tu vuelta al mundo`, sub: `Llegarás al ${d.km.pct} %` })
  const { da, mas } = d.viajero
  if (da.length > 0 || mas > 0) filas.push({ clave: 'viajero', icono: ICONOS_GANAR.viajero, titulo: 'Logros de viajero', sub: da.length > 0 ? `Este viaje te da: ${da.join(', ')}${mas > 0 ? ` · y puedes ganar ${mas} más` : ''}` : `Puedes ganar ${mas} logros de viajero` })
  return filas
}

/** Lo que dice la medalla de arriba: «MEDALLA DE ROMA · POR GANAR» o «… · PLATA». */
export const textoDeLaMedalla = (ciudad: string, grado: string | null): string => `MEDALLA DE ${ciudad.toUpperCase()} · ${grado ? grado.toUpperCase() : 'POR GANAR'}`

/** Los datos de ejemplo (Roma, primer viaje de su vida: L0a) para el estudio de sonidos. */
const DATOS_DE_EJEMPLO: DatosDelPrimerDia = { ciudad: 'Roma', medalla: { id: 'roma', grado: null }, colecciones: 11, secretos: 14, maravilla: 'El Coliseo', patrimonios: ['Centro histórico de Roma'], pais: { nombre: 'Italia', n: 1 }, destino: { nombre: 'Roma', n: 1 }, km: { este: 2450, pct: 6 }, viajero: { da: ['Capital nueva', 'En familia', 'Escapada'], mas: 13 } }

const SITIOS_DEL_DIBUJO = ['montanas_del_fuego', 'cueva_de_los_verdes', 'los_hervideros', 'volcan_del_cuervo', 'caldera_blanca']
const PASOS = [
  { n: 1, titulo: 'Toca «He terminado» o haz una foto', sub: 'Cada sitio te da una gema.' },
  { n: 2, titulo: 'Las gemas llenan colecciones', sub: 'Al completarlas, tu medalla sube: bronce, plata, oro, diamante.' },
  { n: 3, titulo: 'Hay emblemas ocultos', sub: 'Algunos sitios esconden uno: haz la foto y descúbrelo.' },
  { n: 4, titulo: '¿Se te olvidó algo?', sub: 'Tienes 30 días para reclamarlo con tus fotos.' },
]

function ComoFunciona({ medalla }: { medalla: string }): ReactNode {
  const borde = '1px solid rgba(28,34,48,.09)'
  const caja = { flex: 'none', width: 64, height: 64, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' } as const
  return (
    <div data-como-funciona style={{ display: 'flex', flexDirection: 'column', padding: '16px 18px 6px', marginTop: 12, borderRadius: 24, background: '#FFFDF8', color: '#1C2230', textAlign: 'left', boxShadow: '0 14px 28px -14px rgba(0,0,0,.6)' }}>
      <span style={{ font: "600 11.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#8A6A2C', paddingBottom: 4 }}>CÓMO FUNCIONA</span>
      {PASOS.map((p, i) => (
        <div key={p.n} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '11px 0', borderBottom: i < PASOS.length - 1 ? borde : 'none' }}>
          <span style={{ ...caja, background: p.n === 1 ? '#2B7F45' : p.n === 2 ? 'radial-gradient(circle at 50% 35%,#34406A,#171B30)' : p.n === 3 ? 'linear-gradient(140deg,#2A3146,#0E1120)' : '#EFE6D2' }}>
            {p.n === 1 && <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
            {/* El dibujo fijo de colección de Lanzarote (Design): 5 gemas de «Tierra de fuego», siempre igual. */}
            {p.n === 2 && <Insignia coleccion="tierra_de_fuego" ganados={SITIOS_DEL_DIBUJO} tam={58} />}
            {p.n === 3 && <svg width="38" height="38" viewBox="0 0 24 24"><text x="12" y="18" textAnchor="middle" fontSize="19" fontWeight="700" fontFamily="Georgia,serif" fill="#F3D59A">?</text></svg>}
            {p.n === 4 && <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#6F4E37" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" /></svg>}
          </span>
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
            <b style={{ font: "700 15.5px/1.2 'Geist'", textWrap: 'balance' }}>{p.n}. {p.titulo}</b>
            <span style={{ font: "500 13.5px/1.3 'Geist'", color: 'rgba(28,34,48,.66)', textWrap: 'pretty' }}>{p.sub}</span>
          </span>
        </div>
      ))}
      <div data-copa-y-medallas style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '14px 0 12px', borderTop: borde }}>
        <span style={{ font: "500 12.5px 'Geist'", color: 'rgba(28,34,48,.7)', textAlign: 'center', textWrap: 'balance' }}>Todo lo que ganas está en la copa, que va cambiando con tus recompensas</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ flex: 'none', width: 34, height: 34, borderRadius: '50%', background: 'radial-gradient(circle at 35% 28%,#3A4468,#1C2230 70%)', boxShadow: '0 0 0 2px #F3D59A', color: '#F3D59A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8.5 20h7" /></svg>
          </span>
          {(['bronce', 'plata', 'oro', 'diamante'] as GradoDeSello[]).map((g) => (
            <span key={g} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(28,34,48,.4)" strokeWidth="2.2" strokeLinecap="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              <Sello id={medalla} grado={g} tam={34} animado={false} etiqueta={false} />
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function PrimerDia({ alCerrar, datos: datosDados }: { alCerrar?: () => void; datos?: DatosDelPrimerDia } = {}): ReactNode {
  const tripId = useSyncStore((s) => s.activeTripId)
  // Los datos: los del estudio (ejemplo), los puestos a mano (pruebas y capturas) o los del servidor (una sola petición al abrir la pantalla).
  const [datos, setDatos] = useState<DatosDelPrimerDia | null>(datosDados ?? (alCerrar ? DATOS_DE_EJEMPLO : (datosDePrueba.primerDia ?? null)))
  // (P2b, 4) La pantalla NO se pinta hasta tener sus datos (o saber que no van a llegar): antes salía ya con «Cómo funciona» arriba y, al llegar las filas, todo se corría hacia abajo y saltaba al principio.
  const [sinDatos, setSinDatos] = useState(false)
  useEffect(() => {
    if (datos || !tripId) {
      if (!datos) setSinDatos(true)
      return undefined
    }
    let vivo = true
    // Consulta: al enseñar «Tu primer día» (una vez por viaje); baja ~1 KB. Si el viaje aún no se puede leer (acaba de crearse), una segunda vez a los 2,5 s y se acabó (nunca un bucle).
    const pedir = async (): Promise<boolean> => {
      const r = await llamar<{ ok: boolean } & DatosDelPrimerDia>(`/api/logros/primer-dia?trip_id=${encodeURIComponent(tripId)}`)
      if (vivo && r?.ok) setDatos(r)
      return Boolean(r?.ok)
    }
    const espera = window.setTimeout(() => {
      if (vivo) setSinDatos(true)
    }, 6000)
    void pedir().then((ok) => {
      if (ok || !vivo) return
      window.setTimeout(() => {
        if (vivo) void pedir().then((ok2) => vivo && !ok2 && setSinDatos(true))
      }, 2500)
    })
    return () => {
      vivo = false
      window.clearTimeout(espera)
    }
  }, [datos, tripId])
  const visible = Boolean(datos) || sinDatos || !tripId
  // Abierta, siempre empieza ARRIBA (nunca a mitad de «Cómo funciona»).
  const cuerpo = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (visible && cuerpo.current) cuerpo.current.scrollTop = 0
  }, [visible])
  // (V86i) «Tu primer día en Lanzarote»: el destino del viaje abierto (en el estudio de sonidos, el de ejemplo).
  const destino = useRouteStore((s) => s.route?.destination)
  const ciudad = datos?.ciudad ?? (alCerrar ? 'Roma' : destino ? destino.split(',')[0]!.trim() : '')
  // (V35B) Suena al abrirse (un brillo, un clic por fila y un brillo al acabar), salvo dentro del visor de /admin/sonidos, que ya lo hace sonar él.
  // (P2b, 2) Suena cuando la pantalla YA se ve (no mientras espera sus datos).
  useEffect(() => {
    if (!visible) return
    if (!(window as unknown as { __estudioVisor?: unknown }).__estudioVisor) void sonar('primer_dia')
  }, [visible])
  const cerrar = () => {
    // (V35B) Dentro del estudio de sonidos no se apunta que «ya se vio»: solo se cierra.
    if (alCerrar) return alCerrar()
    // (V86i) Se apunta DENTRO del viaje: este viaje no vuelve a enseñarlo, el siguiente sí.
    useRouteStore.getState().anotarPrimerDiaVisto()
    useMomentosUI.getState().ponerPrimerDia(false)
  }
  const filas = datos ? filasDelPrimerDia(datos) : []
  const medalla = datos?.medalla ?? { id: 'roma', grado: null }
  if (!visible) return null
  return (
    <div className="mo" role="dialog" aria-modal="true" aria-label="Hoy empiezas a ganar logros" data-primer-dia style={{ position: 'fixed', inset: 0, zIndex: 9000, background: FONDO_NOCHE, color: '#FFFDF8', fontFamily: "'Geist',system-ui,sans-serif", display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div ref={cuerpo} data-primer-dia-cuerpo style={{ flex: 1, width: '100%', maxWidth: 440, overflowY: 'auto', padding: 'calc(env(safe-area-inset-top,0px) + 56px) 22px 130px', display: 'flex', flexDirection: 'column', gap: 11, textAlign: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, animation: 'moUp .6s .1s ease both' }}>
          <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.2em', textTransform: 'uppercase', color: ORO }}>Tu primer día</span>
          <span style={{ font: "400 32px/1.05 'Instrument Serif',serif", textWrap: 'balance' }}>{ciudad ? `Tu primer día en ${ciudad}` : 'Tu primer día'}</span>
        </div>
        {datos && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, animation: 'moUp .6s .3s ease both' }}>
            <span style={{ filter: 'drop-shadow(0 12px 20px rgba(0,0,0,.55))' }}>
              <Sello id={medalla.id} grado={medalla.grado ?? 'bronce'} tam={92} apagado={!medalla.grado} animado={false} etiqueta={Boolean(medalla.grado)} />
            </span>
            <span data-medalla-del-destino style={{ font: "600 11px 'Geist Mono',monospace", letterSpacing: '.12em', color: ORO }}>{textoDeLaMedalla(ciudad, medalla.grado)}</span>
          </div>
        )}
        {filas.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, animation: 'moUp .6s .5s ease both' }}>
            <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.16em', color: 'rgba(255,253,248,.55)' }}>LO QUE PUEDES GANAR AQUÍ</span>
            {filas.map((f) => (
              <div key={f.clave} data-gana-fila={f.clave} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '10px 14px', borderRadius: 18, background: 'rgba(255,253,248,.07)', border: '1px solid rgba(243,213,154,.22)', textAlign: 'left' }}>
                <span style={{ width: 56, height: 56, flex: 'none', borderRadius: 16, background: 'linear-gradient(135deg,#F3E3B8,#D8BD7C)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 12px -8px rgba(0,0,0,.5)', color: '#4A3612' }}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={f.icono} /></svg>
                </span>
                <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <b style={{ font: "700 16px/1.2 'Geist'" }}>{f.titulo}</b>
                  <span style={{ font: "500 13px/1.3 'Geist'", color: 'rgba(255,253,248,.7)' }}>{f.sub}</span>
                </span>
              </div>
            ))}
          </div>
        )}
        <ComoFunciona medalla={medalla.id} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '34px 22px calc(env(safe-area-inset-bottom,0px) + 26px)', background: 'linear-gradient(180deg,rgba(20,24,38,0),rgba(20,24,38,.88) 38%,#141826 72%)', display: 'flex', justifyContent: 'center' }}>
        <button type="button" onClick={cerrar} style={{ width: '100%', maxWidth: 396, height: 54, border: 'none', borderRadius: 999, ...BOTON_ORO, font: "700 15px 'Geist'", cursor: 'pointer' }}>Empezar mi día</button>
      </div>
    </div>
  )
}
