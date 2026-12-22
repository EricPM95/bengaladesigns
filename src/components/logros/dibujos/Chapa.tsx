/**
 * Las chapas de los logros de viajero (data/logros/viajero.json › logros), con los dibujos del DASHBOARD de Design (pestaña «De viajero», Tanda 8C1):
 *  · las familias con escalones (países, destinos, capitales, patrimonios, viajes, con quién viajas, cazador, coleccionista, conocedor) → «Medalla Destino»: la misma
 *    medalla que sube de grado (bronce, plata, oro… hasta el multicolor) con el icono de su familia;
 *  · los de un solo paso → «Medalla Destino» en su último grado, con su icono; «Tres ciudades de oro/diamante» → «Medalla Grado»;
 *  · las cuatro estaciones → «Cuatro Estaciones»; los 12 meses → «Doce Meses» (cada mes, un pedazo); las 7 maravillas → la medalla de las 7;
 *  · los exclusivos → «Exclusivo Holo»; «Dos países en un día» → su medalla de un paso.
 * Los logros de la versión 2 (continentes, pequeños gigantes, vuelta al mundo…) conservan sus piezas por si se encienden más adelante.
 * Cada pieza se carga solo cuando se usa.
 */
import { lazy, Suspense, useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { IC_ESCALONES, IC_UNICOS } from './iconosDashboard'
import { cuerpoDeChapa } from './cuerpos'
import { gradoDeLaMedalla, PASOS_DE_LOGRO } from '../../../lib/nivelDelLogro'
import { METAS_VUELTA } from '../../../../shared/logros/kilometros.js'
import { etapaDeLaMetaN, metalDeLaMetaN } from '../../../lib/etapaDeMeta'
import './dibujos.css'

const MedallaDestino = lazy(() => import('./piezas/MedallaDestino'))
const MedallaGrado = lazy(() => import('./piezas/MedallaGrado'))
const DoceMeses = lazy(() => import('./piezas/DoceMeses'))
const CuatroEstaciones = lazy(() => import('./piezas/CuatroEstaciones'))
const Continentes = lazy(() => import('./piezas/Continentes'))
const Microestados = lazy(() => import('./piezas/Microestados'))
// (V96) Los exclusivos son las piezas de Design «Emblemas Exclusivos»; ExclusivoHolo solo queda para la edición del año de un destino sin dibujo propio (todos menos Roma).
const ExclusivoHolo = lazy(() => import('./piezas/ExclusivoHolo'))
const ExclusivoFundador = lazy(() => import('./piezas/ExclusivoFundador'))
const ExclusivoCero = lazy(() => import('./piezas/ExclusivoCero'))
const ExclusivoRomaGira = lazy(() => import('./piezas/ExclusivoRomaGira'))
const ExclusivoRomaSiluetas = lazy(() => import('./piezas/ExclusivoRomaSiluetas'))
const ExclusivoLanzaSiluetas = lazy(() => import('./piezas/ExclusivoLanzaSiluetas'))
const MedallaSiete = lazy(() => import('./MedallaSiete').then((m) => ({ default: m.MedallaSiete })))

/** Familias con escalones: icono ('globo' y 'pin' los dibuja la propia medalla; el resto, un trazo), los números de sus escalones (los de `escalones[].n` de viajero.json) y, si no es 1, 2, 3…, el grado de cada uno. */
/**
 * (V99) Los niveles que se dibujan distinto de lo que da su número. «El mundo es tu casa» (30 países, nivel 9): en «Medalla Destino» las etapas 8 y 9 son idénticas, así que lleva el dibujo de la medalla
 * tornasolada de los 384.400 km, con el globo. COPIADO aquí a propósito (no enlazado a `etapaDeMeta`): las medallas de «La vuelta al mundo» no son definitivas y esta no debe cambiar con ellas.
 */
// (V113l) Países: sus escalones son las etapas 1 a 9 del Dashboard. (V113r, Eric) La de 30 países («El mundo es tu casa») es IGUAL que la de «384.400 km · De la Tierra a la Luna» (la misma forma y estilo: etapa 9 con el metal lila),
// cambiando solo el dibujo de dentro por la bandera. Sale de la MISMA cuenta que la de la Luna (`etapaDeLaMetaN(9)`, `metalDeLaMetaN(9)`), no de una copia.
const MEDALLA_PROPIA: Record<string, Record<number, { stage: number; metal: 'lila' }>> = { paises: { 9: { stage: etapaDeLaMetaN(9), metal: 'lila' } } }

const ESCALONADOS: Record<string, { icono: string }> = {
  // (V113l) Países lleva la BANDERA del Dashboard de Design; el globo es solo de «La vuelta al mundo».
  paises: { icono: 'bandera' },
  destinos: { icono: 'pin' },
  capitales: { icono: 'capital' },
  patrimonios: { icono: 'templo' },
  viajes: { icono: 'maleta' },
  con_quien_solo: { icono: 'brujula' },
  con_quien_pareja: { icono: 'pareja' },
  con_quien_amigos: { icono: 'amigos' },
  con_quien_familia: { icono: 'familia' },
  cazador_emblemas: { icono: 'lupa' },
  coleccionista: { icono: 'grid' },
  conocedor: { icono: 'ciudad' },
}

/**
 * (V39) «Tu país» (viajero_nacional): el dibujo del Dashboard de Design («Viajero nacional», 1 · 3 destinos de tu país): el MISMO icono (el pin con la casita) en «Medalla Destino» grado 10;
 * «Turista en tu país» (escalón 1) SIN las gemas del borde (`gems="0"`) y «Viajero nacional» (escalón 3) con ellas. El escalón 5 (apagado) se dibuja como el 3.
 */
const ICONO_TU_PAIS = 'M12 21s-6-5-6-10a6 6 0 0 1 12 0c0 5-6 10-6 10zM9.5 11.5l2.5-2.2 2.5 2.2v3h-5z'

/** Los de un solo paso: el nombre que les da el Dashboard (para su icono). Se dibujan con «Medalla Destino» en su último grado. */
const DE_UN_PASO: Record<string, string> = {
  destino_cuatro_estaciones: 'Un destino, cuatro estaciones',
  navidad_fuera: 'Navidad fuera de casa',
  nochevieja_fuera: 'Nochevieja fuera de casa',
  tres_viajes_ano: 'Tres viajes en un año',
  de_sol_a_sol: 'De sol a sol',
  alondra: 'Alondra',
  buho: 'Búho',
  dia_perfecto: 'Día perfecto',
  viaje_perfecto: 'Viaje perfecto',
  imparable: 'Imparable',
  escapada: 'Escapada',
  gran_viaje: 'Gran viaje',
  el_fotografo: 'El fotógrafo',
  diamante_primera: 'Diamante a la primera',
  ciudad_completa: 'Ciudad al completo',
  nunca_ultima_vez: 'Nunca es la última vez',
  otro_lado_ecuador: 'Al otro lado del ecuador',
  todos_secretos: 'Todos los secretos',
}
const ICONO_DOS_PAISES = 'M8 21s-4.5-3.8-4.5-8a4.5 4.5 0 0 1 9 0c0 4.2-4.5 8-4.5 8zM16 21s-4.5-3.8-4.5-8a4.5 4.5 0 0 1 9 0c0 4.2-4.5 8-4.5 8zM8 12.6h.01M16 12.6h.01'
const ICONO_TRES_CIUDADES = 'M3 20.5h18M4.5 20.5v-6l2.3-1.6 2.3 1.6v6M9.5 20.5V9.5l2.5-1.8 2.5 1.8v11M14.9 20.5v-6l2.3-1.6 2.3 1.6v6M12 4l.8 1.7 1.7.8-1.7.8L12 9l-.8-1.7-1.7-.8 1.7-.8z'
const EXCLUSIVOS: Record<string, string> = { fundador: 'fundador', pionero: 'pionero', edicion_anio: 'roma', probador: 'probador' }
const TODOS_LOS_MESES = '1,2,3,4,5,6,7,8,9,10,11,12'

/** Ids de todos los logros que sabe dibujar (para la página de prueba). */
export const LOGROS_CON_CHAPA: string[] = [
  ...Object.keys(ESCALONADOS), 'viajero_nacional', 'maravillas', ...Object.keys(DE_UN_PASO), ...Object.keys(EXCLUSIVOS), 'tres_oro', 'tres_diamante', 'doce_meses', 'cuatro_estaciones',
  'dos_paises_en_un_dia', 'continentes', 'pequenos_gigantes', 'vuelta_al_mundo',
]
/** Escalones de cada familia con escalones (para la página de prueba). */
export const ESCALONES_DE: Record<string, (string | number)[]> = { ...Object.fromEntries(Object.keys(ESCALONADOS).map((k) => [k, PASOS_DE_LOGRO[k]!.pasos])), viajero_nacional: [1, 3, 5], maravillas: [1, 2, 3, 4, 5, 6, 7] }

/** (V9) «lanzarote» → «Lanzarote»; «roma» → «Roma» (el nombre de la ciudad para la moneda `{ciudad} {anio}`); sin destino, Roma como siempre. */
export function nombreDeCiudadDeDestino(destino?: string | null): string {
  if (!destino || destino === '*') return 'Roma'
  return destino.split(/[_s]+/).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')
}

/** (V12) Cuánto de su caja llena el DIBUJO de cada logro de viajero cuando se pintan todos «del mismo tamaño» (el bronce llenaba el 74 %, los exclusivos más del 100 %). */
export const LLENADO_IGUAL = 0.9

/**
 * (V97d §5, V98b) EL CÍRCULO DE LA PIEZA mide lo mismo en todas las listas: `CIRCULO_IGUAL` × la caja (en las listas, 126 px → 87 px). El círculo es el cuerpo con su borde de metal, SIN laureles, puntas, alas, avión ni halos.
 * Cuánto ocupa el cuerpo de cada dibujo está apuntado PIEZA A PIEZA en `cuerpos.ts` (antes se adivinaba buscando «el primer aro visible», y en unas piezas era el halo y en otras el borde). Los adornos pueden sobresalir de la caja.
 */
export const CIRCULO_IGUAL = 0.69
/** (V18, V96e) Lo que llena su caja el aro de «Las cuatro estaciones» al pintarlo `igual` SIN `circulo` (como antes de la V97d); en las listas (`circulo`) se mide como las demás. `pruebaV18` lo busca. */
export const LLENADO_CUATRO_ESTACIONES = 1.054

/**
 * (V12) Los logros de viajero, todos del MISMO tamaño: una caja cuadrada de `tam` y, dentro, el dibujo, medido (la unión de sus trazos visibles, sin los brillos ni los textos) y escalado y centrado para que llene
 * `LLENADO_IGUAL` de la caja, sea una medalla de bronce, un exclusivo con su marco o «Día perfecto». Cada uno conserva su dibujo y su marco. Si la medida no vale (un dibujo hecho con otras cosas), se deja como está.
 * Las piezas se cargan a demanda, así que se vuelve a medir cuando llegan (el escalado es relativo a la caja: no le afecta ninguna animación de quien la contiene).
 */
function CajaIgual({ tam, fijo, circulo, children }: { tam: number; fijo?: number; /** (V98b) Solo en las listas: el cuerpo de esa pieza (`cuerpos.ts`). */ circulo?: { cuerpo: number; baja: number }; children: ReactNode }): ReactNode {
  const caja = useRef<HTMLSpanElement>(null)
  const dentro = useRef<HTMLSpanElement>(null)
  const cuerpo = circulo?.cuerpo
  const baja = circulo?.baja ?? 0
  useLayoutEffect(() => {
    const c = caja.current
    const d = dentro.current
    if (!c || !d) return undefined
    // (V98b) En las listas no se mide nada: se sabe cuánto ocupa el cuerpo de cada pieza y se escala para que valga `CIRCULO_IGUAL` de la caja.
    if (cuerpo) {
      const s = CIRCULO_IGUAL / cuerpo
      d.style.transform = `translate(0px,${(baja * tam * s).toFixed(2)}px) scale(${s.toFixed(4)})`
      c.dataset.circulo = CIRCULO_IGUAL.toFixed(3)
      return undefined
    }
    const medir = () => {
      // Los exclusivos se dibujan con capas de CSS y giran en 3D: no se pueden medir por sus trazos; su marco llena toda la caja (`fijo`).
      if (fijo) {
        d.style.transform = `scale(${(LLENADO_IGUAL / fijo).toFixed(3)})`
        c.dataset.llenadoFijo = String(fijo)
        return
      }
      d.style.transform = 'none'
      const b = c.getBoundingClientRect()
      if (b.width < 1) return
      // La unión de los trazos llena `LLENADO_IGUAL` (vitrina del Perfil, fichas, resúmenes, pantallas de logro…).
      let l = 1e9
      let t = 1e9
      let r = -1e9
      let bo = -1e9
      d.querySelectorAll('path,circle,rect,ellipse,polygon,line,polyline,image').forEach((e) => {
        const cs = getComputedStyle(e)
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return
        const fill = e.getAttribute('fill') ?? cs.fill
        const stroke = e.getAttribute('stroke') ?? cs.stroke
        if ((fill === 'none' || fill === 'rgba(0, 0, 0, 0)') && (!stroke || stroke === 'none')) return
        const q = e.getBoundingClientRect()
        if (q.width < 0.5 || q.height < 0.5) return
        l = Math.min(l, q.left)
        t = Math.min(t, q.top)
        r = Math.max(r, q.right)
        bo = Math.max(bo, q.bottom)
      })
      if (r <= l || bo <= t) return
      const ratio = Math.max(r - l, bo - t) / b.width
      if (ratio < 0.45) return
      const s = Math.min(1.45, Math.max(0.6, LLENADO_IGUAL / ratio))
      const k = b.width / tam // por si quien la contiene la está agrandando (animación de entrada)
      const dx = ((l + r) / 2 - (b.left + b.width / 2)) / k
      const dy = ((t + bo) / 2 - (b.top + b.height / 2)) / k
      d.style.transform = `translate(${(-dx * s).toFixed(2)}px,${(-dy * s).toFixed(2)}px) scale(${s.toFixed(3)})`
      c.dataset.llenado = ratio.toFixed(2)
    }
    medir()
    const mo = new MutationObserver(medir)
    mo.observe(d, { childList: true, subtree: true })
    // (V97d) Algunas piezas se «revelan» con una animación (sus aros empiezan transparentes): se vuelve a medir cuando ya se ven.
    const tardes = [600, 1600, 3200].map((ms) => window.setTimeout(medir, ms))
    return () => {
      mo.disconnect()
      tardes.forEach((t) => window.clearTimeout(t))
    }
  }, [tam, fijo, cuerpo, baja])
  return (
    <span ref={caja} data-chapa-igual style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: tam, height: tam }}>
      <span ref={dentro} style={{ display: 'block', flex: 'none', transformOrigin: 'center' }}>
        {children}
      </span>
    </span>
  )
}

/**
 * (V96, Design «Emblemas Exclusivos») El dibujo de cada exclusivo. Viajero fundador, Edición Cero y la edición del año de Roma son piezas propias; «Primeras huellas» lleva la silueta de SU destino
 * (Roma: los imprescindibles; Lanzarote: Timanfaya, la Cueva de los Verdes y el Jardín de Cactus): un destino nuevo añade la suya en `SILUETA_DE_PRIMERAS_HUELLAS`.
 * `formar`: la animación «Se forman por partes» (la pieza se construye parte a parte; solo al ganarlo y en [Volver a ver]).
 */
export const SILUETA_DE_PRIMERAS_HUELLAS: Record<string, ReturnType<typeof lazy>> = { roma: ExclusivoRomaSiluetas, lanzarote: ExclusivoLanzaSiluetas }
function dibujoDeExclusivo({ logro, tam, escalon, ciudad, destino, numero, de, formar }: { logro: string; tam: number; escalon?: string | number | null; ciudad: string; destino?: string; numero?: number | string | null; de?: number | null; formar: boolean }): ReactNode {
  const build = formar ? 1 : 0
  if (logro === 'fundador') return <ExclusivoFundador size={tam} build={build} />
  if (logro === 'probador') return <ExclusivoCero size={tam} build={build} />
  if (logro === 'pionero') {
    const Silueta = SILUETA_DE_PRIMERAS_HUELLAS[destino ?? ''] ?? ExclusivoRomaSiluetas
    return <Silueta size={tam} build={build} n={numero ?? ''} de={de ?? 100} />
  }
  const anio = String(escalon ?? new Date().getFullYear())
  // La edición del año: Roma tiene su dibujo en Design; los demás destinos usan, hasta que Design dibuje el suyo, la pieza anterior con su paisaje (DECISIONES_V96).
  if (/^roma$/i.test(ciudad)) return <ExclusivoRomaGira size={tam} build={build} rotulo={`${ciudad.toUpperCase()} ${anio}`} />
  return <ExclusivoHolo kind="roma" size={tam} anio={anio} ciudad={ciudad} />
}

export function ChapaDibujo({
  logro, escalon, tam = 88, bloqueado = false, animada = false, progreso, ciudad: ciudadDada, destino, igual = false, circulo = false, numero, de, formar = false,
}: { circulo?: boolean; numero?: number | string | null; de?: number | null; formar?: boolean; ciudad?: string; destino?: string; logro: string; escalon?: string | number | null; tam?: number; bloqueado?: boolean; animada?: boolean; progreso?: number | string; igual?: boolean }) {
  const n = escalon == null ? null : Number(escalon)
  // (V96e) Los exclusivos SIEMPRE están vivos, como en Design (se balancean, el brillo los barre y las luces se mueven; con «reducir movimiento», quietos: `dib-mov` lo respeta). Con `dib-quieto` también se quedaba sin hacerse «por partes».
  const viva = animada || Boolean(EXCLUSIVOS[logro])
  let dibujo: ReactNode = null
  let alto = tam
  let gradoDibujado: number | undefined

  const esc = ESCALONADOS[logro]
  if (esc) {
    // El escalón de ese número, o el más alto que ya se haya pasado (el país 2 se dibuja como el escalón del país 1).
    // (V79) Una sola cuenta: `gradoDeLaMedalla` (src/lib/nivelDelLogro.ts).
    const propio = MEDALLA_PROPIA[logro]?.[gradoDeLaMedalla(logro, n ?? 0)]
    const grado = propio?.stage ?? gradoDeLaMedalla(logro, n ?? 0)
    gradoDibujado = grado
    dibujo = esc.icono === 'globo' || esc.icono === 'pin'
      ? <MedallaDestino stage={grado} icon={esc.icono} metal={propio?.metal ?? ''} size={tam} />
      : <MedallaDestino stage={grado} icon="path" icd={IC_ESCALONES[esc.icono]} size={tam} metal={propio?.metal ?? ''} />
  } else if (logro === 'viajero_nacional') {
    dibujo = <MedallaDestino stage={10} icon="path" icd={ICONO_TU_PAIS} size={tam} gems={n != null && n < 3 ? '0' : '1'} />
  } else if (logro === 'maravillas') {
    const ORD = ['coliseo', 'gran_muralla', 'petra', 'cristo_redentor', 'machu_picchu', 'chichen_itza', 'taj_mahal']
    alto = (tam * 400) / 340
    dibujo = <MedallaSiete encendidas={ORD.slice(0, n ?? 1)} tam={tam} />
  } else if (DE_UN_PASO[logro]) {
    dibujo = <MedallaDestino stage={10} icon="path" icd={IC_UNICOS[DE_UN_PASO[logro]]} size={tam} metal={logro === 'todos_secretos' ? 'rosa' : ''} />
  } else if (logro === 'dos_paises_en_un_dia') {
    dibujo = <MedallaDestino stage={10} icon="path" icd={ICONO_DOS_PAISES} size={tam} />
  } else if (logro === 'tres_oro' || logro === 'tres_diamante') {
    dibujo = <MedallaGrado grade={logro === 'tres_oro' ? 'oro' : 'diamante'} shape="hex" icon={ICONO_TRES_CIUDADES} fx={logro === 'tres_oro' ? '2' : '6'} lau="1" size={tam} />
  } else if (logro === 'doce_meses') {
    dibujo = <DoceMeses got={progreso != null ? String(progreso) : TODOS_LOS_MESES} size={tam} />
  } else if (logro === 'cuatro_estaciones') {
    dibujo = <CuatroEstaciones got={progreso != null ? Number(progreso) : 4} size={tam} />
  } else if (EXCLUSIVOS[logro]) {
    dibujo = dibujoDeExclusivo({ logro, tam, escalon, ciudad: ciudadDada ?? nombreDeCiudadDeDestino(destino), destino, numero, de, formar })
  } else if (logro === 'continentes') {
    alto = (tam * 154) / 140
    dibujo = <Continentes got={progreso != null ? String(progreso) : 'eu,na,sa'} size={tam} anim={animada} />
  } else if (logro === 'vuelta_al_mundo') {
    // (V90) Las 9 medallas de «La vuelta al mundo»: la pieza de Design «Medalla Destino» con el globo, una etapa por meta (1.000 = etapa 1 … 40.075 = la 5; y, con el metal lila, 60.113 · 80.150 · 120.225 · 384.400 = etapas 6 a 9). Sustituye a la bola con gemas de la V83. El escalón es el km de la meta; sin escalón, la primera.
    const nMeta = Math.max(1, (METAS_VUELTA as { km: number }[]).filter((m) => (n ?? 1000) >= m.km).length)
    dibujo = <MedallaDestino stage={etapaDeLaMetaN(nMeta)} metal={metalDeLaMetaN(nMeta)} icon="globo" size={tam} />
  } else if (logro === 'pequenos_gigantes') {
    alto = (tam * 154) / 140
    dibujo = <Microestados got={progreso != null ? Number(progreso) : 2} size={tam} anim={animada} />
  }

  if (igual || circulo) {
    return (
      <span data-chapa-logro={logro} data-chapa-grado={gradoDibujado} className={viva ? 'dib-mov' : 'dib-quieto'} style={{ display: 'inline-block', width: tam, height: tam, flex: 'none', filter: bloqueado ? 'grayscale(1)' : undefined, opacity: bloqueado ? 0.5 : undefined }}>
        <CajaIgual tam={tam} circulo={circulo ? cuerpoDeChapa(logro, { progreso, ciudad: ciudadDada ?? nombreDeCiudadDeDestino(destino) }) : undefined} fijo={EXCLUSIVOS[logro] ? 1 : logro === 'cuatro_estaciones' ? LLENADO_CUATRO_ESTACIONES : undefined}>
          <span style={{ display: 'inline-block', width: tam, height: alto }}>
            <Suspense fallback={null}>{dibujo}</Suspense>
          </span>
        </CajaIgual>
      </span>
    )
  }
  return (
    <span
      data-chapa-logro={logro}
      data-chapa-grado={gradoDibujado}
      className={viva ? 'dib-mov' : 'dib-quieto'}
      style={{ display: 'inline-block', width: tam, height: alto, flex: 'none', filter: bloqueado ? 'grayscale(1)' : undefined, opacity: bloqueado ? 0.5 : undefined }}
    >
      <Suspense fallback={null}>{dibujo}</Suspense>
    </span>
  )
}
