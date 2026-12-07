import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { FilaMeGusta } from '../../route/hoy/v2/TarjetaMeGusta'
import { D_AVISO, FilaDeAviso } from '../../route/hoy/v2/AvisosHoy'
import { ME_GUSTA } from '../../../lib/textosCompanero'
import { BotonCartera } from '../../presupuesto/BotonCartera'
import { BotonVisual } from '../momentos/BotonFlotanteLogros'
import { latir, volar } from '../momentos/vuelo'
import { ESTILO_FLOTANTE } from '../../flotantes/flotantes'
import { lanzarEfectos } from '../../../lib/precioVuela'
import { vueltaDeLosViajes } from '../../../lib/vueltaAlMundo'
import { expDeEjemplo, expEnNivel } from '../../../lib/logrosDemo_perfil'
import { HojaLlegadaOculta } from '../../route/hoy/JuegoCerca'
import { Chapa } from '../dibujos'
import { TarjetaDorado } from '../../route/hoy/dorados/TarjetaDorado'
import { BilleteDelSorteo } from '../pantallas/sorteo/Billete'
import { TarjetaDelTiempo, type TipoDeTiempo } from '../../route/hoy/v2/TarjetaDelTiempo'
import { TIEMPO } from '../../../lib/textosCompanero'

/**
 * (V86b) LAS ANIMACIONES DE VERDAD de las tarjetas del estudio de sonidos que hasta ahora eran «solo el sonido»: la vuelta al mundo (sube el número de km), el emblema oculto (al llegar al sitio), la barra de
 * experiencia, el dinero que vuela al presupuesto y lo ganado que vuela al botón. Cada una monta la MISMA pieza que la app (nada se dibuja aparte) con datos de EJEMPLO; el sonido lo pone el visor
 * (`VisorDeAnimacion`), igual que en las demás tarjetas, y aquí las piezas no lo hacen sonar por su cuenta. Solo administradores, dentro del visor.
 */
const VueltaAlMundo = lazy(() => import('../pantallas/VueltaAlMundo'))
const SubeDeNivel = lazy(() => import('../pantallas/perfil').then((m) => ({ default: m.SubeDeNivel })))
const CambioDeRango = lazy(() => import('../pantallas/perfil').then((m) => ({ default: m.CambioDeRango })))
const VueltaDelViaje = lazy(() => import('../momentos/VueltaDelViaje'))
const ExpGanada = lazy(() => import('../pantallas/perfil').then((m) => ({ default: m.ExpGanada })))

const CIUDAD = { Barcelona: { lat: 41.39, lng: 2.17 }, Roma: { lat: 41.9, lng: 12.5 }, Tokio: { lat: 35.68, lng: 139.69 }, 'Nueva York': { lat: 40.71, lng: -74.0 } } as const
const rutaDeEjemplo = (origen: keyof typeof CIUDAD, destino: keyof typeof CIUDAD, inicio: string, fin: string) => ({
  id: `${origen}-${destino}`,
  destination: destino,
  answers: { dateRange: { start: inicio, end: fin }, originPlace: { name: origen, fullName: `${origen}, ejemplo`, coordinates: CIUDAD[origen] } },
  days: [{ id: 'd1', dayNumber: 1, city: destino, stops: [{ id: 's1', name: destino, coordinates: CIUDAD[destino] }] }],
})

/** «La vuelta al mundo» de verdad, con tres viajes de ejemplo ya acabados (Barcelona → Roma, → Tokio, → Nueva York). */
export function VueltaDeEjemplo(): ReactNode {
  const ejemplo = useMemo(
    () =>
      vueltaDeLosViajes([
        { id: 'a', route: rutaDeEjemplo('Barcelona', 'Roma', '2025-03-01', '2025-03-05') as never, paises: ['es', 'it'] },
        { id: 'b', route: rutaDeEjemplo('Barcelona', 'Tokio', '2025-06-01', '2025-06-12') as never, paises: ['es', 'jp'] },
        { id: 'c', route: rutaDeEjemplo('Barcelona', 'Nueva York', '2025-09-01', '2025-09-07') as never, paises: ['es', 'us'] },
      ]),
    [],
  )
  return (
    <Suspense fallback={null}>
      <div data-visor-vuelta style={{ position: 'fixed', inset: 0, overflow: 'hidden' }}>
        <VueltaAlMundo ejemplo={ejemplo} />
      </div>
    </Suspense>
  )
}

/** «¡Aquí se esconde un Emblema Oculto!» de verdad (la hoja que sale al llegar al sitio), sobre un fondo de HOY. */
export function OcultoDeEjemplo({ alFinal }: { alFinal: () => void }): ReactNode {
  return (
    <div data-visor-oculto style={{ position: 'fixed', inset: 0, background: 'linear-gradient(180deg,#EDE6D6,#D9CFB8)' }}>
      <HojaLlegadaOculta sitio={{ sitio: 'coliseo', nombre: 'Coliseo' }} onCerrar={alFinal} />
    </div>
  )
}

/** La barra de experiencia de verdad: «+405 EXP» con su barra llenándose y la subida de nivel. */
export function ExpDeEjemplo({ alFinal }: { alFinal: () => void }): ReactNode {
  const base = expEnNivel(6, 120)
  return (
    <div data-visor-exp style={{ position: 'fixed', inset: 0, background: 'linear-gradient(180deg,#EDE6D6,#D9CFB8)' }}>
      <Suspense fallback={null}>
        <ExpGanada ganada={405} antes={expDeEjemplo(base)} despues={expDeEjemplo(base + 405)} onFin={alFinal} />
      </Suspense>
    </div>
  )
}

/** El dinero que vuela al presupuesto: la cartera de verdad arriba y la pastilla «+45 €» que sale de donde se guarda y vuela a ella (`lanzarEfectos`, el mismo cálculo y dibujo que la app). */
export function DineroDeEjemplo(): ReactNode {
  const guardar = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const h = window.setTimeout(() => {
      const caja = guardar.current?.getBoundingClientRect()
      lanzarEfectos([{ clave: 'ejemplo', importe: { amount: 45, currency: 'EUR' } }], {
        document,
        ancho: window.innerWidth,
        alto: window.innerHeight,
        reducirMovimiento: Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
        ultimoClic: caja ? { caja: { left: caja.left, top: caja.top, width: caja.width, height: caja.height }, momento: Date.now() } : null,
        ahora: Date.now,
        esperar: (fn, ms) => window.setTimeout(fn, ms),
      })
    }, 60)
    return () => window.clearTimeout(h)
  }, [])
  return (
    <div data-visor-dinero style={{ position: 'fixed', inset: 0, background: '#FBF6EC', color: '#1C2230' }}>
      <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '0 12px', paddingTop: 'env(safe-area-inset-top,0px)' }}>
        <BotonCartera />
      </div>
      <div style={{ padding: '30px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <span style={{ font: "400 30px/1.1 'Instrument Serif',serif" }}>Tu entrada al Coliseo</span>
        <span style={{ font: "500 14px 'Geist'", opacity: 0.7 }}>Al guardar el precio, vuela a la cartera del presupuesto.</span>
        <button ref={guardar} type="button" style={{ height: 52, borderRadius: 999, border: 'none', background: '#1C2230', color: '#FFFDF8', font: "700 15px 'Geist'" }}>
          Guardar · 45 €
        </button>
      </div>
    </div>
  )
}

/** Lo ganado que vuela al botón de los logros: una medalla de ejemplo se hace pequeña y vuela al botón flotante, que da su latido (`volar`, el mismo vuelo de la app). */
export function VueloDeEjemplo(): ReactNode {
  const origen = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const h = window.setTimeout(() => {
      if (!volar(origen.current, 'logros')) {
        const b = document.querySelector<HTMLElement>('[data-boton-logros]')
        if (b) latir(b)
      }
    }, 1200)
    return () => window.clearTimeout(h)
  }, [])
  return (
    <div data-visor-vuelo style={{ position: 'fixed', inset: 0, background: 'radial-gradient(120% 100% at 50% 20%,#2A3050,#12172A)', color: '#FFFDF8', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
      <span ref={origen} style={{ display: 'flex' }}>
        <Chapa logro="paises" escalon="3" tam={180} />
      </span>
      <span style={{ font: "400 30px/1.05 'Instrument Serif',serif" }}>Trotamundos</span>
      <span style={{ font: "500 13px 'Geist'", opacity: 0.7 }}>Se guarda en tus logros</span>
      <button type="button" data-boton-logros="1" aria-label="Tus logros" className="mo" style={{ right: 21, bottom: 88, ...ESTILO_FLOTANTE, position: 'fixed' }}>
        <BotonVisual puntito={false} />
      </button>
    </div>
  )
}

/** (V86i) «¡Subes de nivel!» de verdad (SubeDeNivel), con un nivel de ejemplo (el 8: le faltan 200 de EXP y gana 405). */
export function NivelDeEjemplo({ alFinal }: { alFinal: () => void }): ReactNode {
  const antes = expDeEjemplo(expEnNivel(9) - 200)
  return (
    <Suspense fallback={null}>
      <SubeDeNivel antes={antes} despues={expDeEjemplo(antes.exp + 405)} onFin={alFinal} />
    </Suspense>
  )
}

/** (V86i) «Ahora eres Explorador» de verdad (CambioDeRango): del nivel 5 al 6 (Soñador a Explorador). */
export function RangoDeEjemplo({ alFinal }: { alFinal: () => void }): ReactNode {
  const antes = expDeEjemplo(expEnNivel(6) - 200)
  return (
    <Suspense fallback={null}>
      <CambioDeRango antes={antes} despues={expDeEjemplo(antes.exp + 405)} onFin={alFinal} />
    </Suspense>
  )
}

/** (V95a) La tarjeta dorada de HOY de verdad (TarjetaDorado), sobre un fondo de HOY: a 300 m (DR1) o «¡Está aquí al lado!» (DR3); el sonido lo pone el visor. */
export function CercaDeEjemplo({ nivel }: { nivel: 'brilla' | 'mas_cerca' }): ReactNode {
  return (
    <div data-visor-cerca={nivel} style={{ position: 'fixed', inset: 0, background: '#F5EFE4', padding: '110px 16px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <TarjetaDorado conjunto="Dorados de Roma" metros={nivel === 'mas_cerca' ? 30 : 300} enCoche={false} onAbrir={() => undefined} onCerrar={() => undefined} onDelante={() => undefined} />
      <div style={{ height: 230, borderRadius: 26, background: 'linear-gradient(170deg,#C9B88A,#7A6A3A 55%,#3E3A2A)' }} />
    </div>
  )
}

/** (V86i) «La vuelta al mundo» al cerrar el viaje (LV1): el viaje de ejemplo suma 2.450 km y con él se llega a «Un cuarto de vuelta al mundo». */
export function VueltaDelViajeDeEjemplo({ alFinal }: { alFinal: () => void }): ReactNode {
  return (
    <Suspense fallback={null}>
      <VueltaDelViaje antes={9850} suma={2450} alSeguir={alFinal} />
    </Suspense>
  )
}

/** (V92) El sorteo: el billete dorado del Perfil de verdad (BilleteDelSorteo, estado «Estás dentro»), con datos de ejemplo; el sonido lo pone el visor. */
export function SorteoDeEjemplo(): ReactNode {
  return (
    <div data-visor-sorteo style={{ position: 'fixed', inset: 0, background: '#F2ECDC', padding: '120px 16px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <BilleteDelSorteo
        onAbrir={() => undefined}
        sorteo={{
          ok: true, estado: 'dentro', cerrado: false, para_el_siguiente: false, nivel: 5, nivel_minimo: 3, exp: 1200, exp_nivel_minimo: 600, falta_exp: 0, barra: 1, viajes_con_hoy: 1,
          condiciones: [{ id: 'nivel', ok: true }, { id: 'viaje_con_hoy', ok: true }],
          edicion: { anio: 2027, destino: 'Roma', premio: 'Un viaje a Roma para dos', fechas: 'del 8 al 10 de octubre de 2027', cierre: '2027-08-31', bases_url: '', generica: false },
        }}
      />
    </div>
  )
}

/**
 * (V96, Design «Emblemas Exclusivos») Cada exclusivo con su animación «Se forman por partes» en el móvil, con [Repetir animación] (como el dibujo); el sonido lo pone el visor.
 * Primeras huellas se ve con la silueta de Roma y, debajo, la de Lanzarote (la misma animación, solo cambia la silueta).
 */
export function ExclusivoDeEjemplo({ cual }: { cual: 'exclusivo_fundador' | 'exclusivo_cero' | 'exclusivo_huellas' | 'exclusivo_anio' }): ReactNode {
  const [vez, setVez] = useState(0)
  const dibujo = (tam: number, destino?: string) =>
    cual === 'exclusivo_fundador' ? <Chapa key={vez} logro="fundador" tam={tam} formar igual />
      : cual === 'exclusivo_cero' ? <Chapa key={vez} logro="probador" tam={tam} formar igual />
        : cual === 'exclusivo_huellas' ? <Chapa key={`${vez}${destino}`} logro="pionero" destino={destino} numero={37} de={100} tam={tam} formar igual />
          : <Chapa key={vez} logro="edicion_anio" escalon="2027" ciudad="Roma" tam={tam} formar igual />
  return (
    <div data-visor-exclusivo={cual} style={{ position: 'fixed', inset: 0, background: 'radial-gradient(120% 70% at 50% 0%,#232B52 0%,#10142B 60%,#0A0D1A 100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, color: '#FFFDF8' }}>
      <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#F3D59A' }}>SE FORMAN POR PARTES</span>
      {cual === 'exclusivo_huellas' ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          {dibujo(190, 'roma')}
          {dibujo(150, 'lanzarote')}
        </div>
      ) : dibujo(240)}
      <button type="button" data-repetir-animacion onClick={() => setVez((v) => v + 1)} style={{ height: 40, padding: '0 20px', borderRadius: 999, border: '1px solid rgba(243,213,154,.6)', background: 'transparent', color: '#F3D59A', font: "700 13px 'Geist'", cursor: 'pointer' }}>
        Repetir animación
      </button>
    </div>
  )
}

const VOZ_DE_EJEMPLO = { nombre: 'Eric', grupo: false }
/** (V93b) Los avisos del tiempo, con su ambiente: la misma tarjeta de HOY, con un texto de ejemplo. */
export function TiempoDeEjemplo({ tipo }: { tipo: TipoDeTiempo }): ReactNode {
  const texto = tipo === 'lluvia' ? TIEMPO.puedeLlover(VOZ_DE_EJEMPLO, 'esta tarde')[0].texto : tipo === 'nubes' ? TIEMPO.nubes(VOZ_DE_EJEMPLO, 'La Graciosa', 'desde el Mirador del Río', 'el de Guinate') : TIEMPO.viento(VOZ_DE_EJEMPLO, 'en Famara', 'la Caleta de Famara')
  return (
    <div data-visor-tiempo={tipo} style={{ position: 'fixed', inset: 0, background: '#F5EFE4', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 18 }}>
      <TarjetaDelTiempo tipo={tipo} titulo={tipo === 'lluvia' ? TIEMPO.titulo.posible : tipo === 'nubes' ? TIEMPO.titulo.nubes : TIEMPO.titulo.viento} texto={texto} boton={{ texto: tipo === 'lluvia' ? TIEMPO.boton.lluvia : TIEMPO.boton.cambio, onClick: () => undefined }} />
    </div>
  )
}

/** (V94b §5) Los dos sonidos de los mensajes que salen solos y el de la notificación, con la pieza de verdad al lado (la notificación del móvil, de ejemplo). */
export function MensajeDeEjemplo({ cual }: { cual: 'mensaje_suave' | 'mensaje_urgente' | 'notificacion' }): ReactNode {
  return (
    <div data-visor-mensaje={cual} style={{ position: 'fixed', inset: 0, background: '#F5EFE4', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 12, padding: 18 }}>
      {cual === 'mensaje_suave' && <FilaMeGusta frase={ME_GUSTA.sitio(VOZ_DE_EJEMPLO, 'el Panteón')[0].texto} gracias={null} onCorazon={() => undefined} onCerrar={() => undefined} />}
      {cual === 'mensaje_urgente' && <FilaDeAviso tono="rojo" icono={D_AVISO.reloj} titulo="Si no sales ya, no llegas a tu entrada de las 11:00 en el Coliseo" boton={{ texto: 'Ver solución', onClick: () => undefined }} />}
      {cual === 'notificacion' && (
        <div style={{ borderRadius: 18, padding: '14px 16px', background: '#FFFDF8', boxShadow: '0 14px 26px -18px rgba(28,34,48,.6)', color: '#1C2230', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#6F4E37' }}>JUTRIP · ahora</span>
          <b style={{ fontSize: 14.5 }}>Mañana empieza tu viaje a Roma</b>
          <span style={{ fontSize: 13.5, lineHeight: 1.35 }}>Tu ruta, tus reservas y tu compañero ya están listos.</span>
        </div>
      )}
    </div>
  )
}
