import { create } from 'zustand'
import { supabase, usuarioLocal } from '../lib/supabaseClient'
import { seVe, unaSolaVez } from '../lib/sondeo'

/**
 * EL BILLETE DE CADA PERSONA (Tanda 10S5 §4). El código de la tarjeta de embarque, el asiento, el localizador, la terminal y el coche son PRIVADOS: viven solo en el móvil de quien los pone
 * (`localStorage`, por viaje), nunca en la ruta compartida ni en el servidor. Así:
 *   - cada uno ve solo el suyo en un viaje compartido (nadie más recibe su código ni su PDF: ni siquiera se sube);
 *   - se ve SIN INTERNET (en el aeropuerto no hace falta cobertura: se lee del móvil, no de la nube).
 * La ruta guarda solo lo que ya guardaba (horas, aeropuertos, nº de vuelo, compañía): lo que ve todo el grupo.
 * VARIOS MÓVILES DE LA MISMA PERSONA (migración 0070, `billetes_personales`): además del móvil, se guarda una copia en una fila PRIVADA de esa persona (RLS: solo ella la lee; ni el administrador ni otro viajero). El móvil manda
 * mientras no haya conexión y se sincroniza al volver (gana lo último que se cambió, sobre el documento entero). Si la 0070 no está aplicada, el error de la nube se ignora y todo sigue solo en el móvil.
 */
export type LegDelBillete = 'arrival' | 'departure'

export interface CodigoDelBillete {
  /** (V129u §5) El nombre del archivo subido (se enseña junto a la miniatura). */
  archivo?: string
  /** El texto que lleva el código (si la app lo ha podido leer), para volver a dibujarlo grande y nítido. */
  texto: string | null
  /** 'qr' | 'aztec' | 'pdf417' | 'datamatrix' | 'code128'... */
  formato: string | null
  /** La imagen del código recortada («data:image/...»), por si no se pudo leer; o la del propio código redibujado. */
  imagen: string | null
  /** El código redibujado por la app (SVG, nítido a cualquier tamaño y sin internet): es lo que se pinta si está; si no, el recorte. */
  dibujo?: string | null
  /** (V120b §4) La tarjeta entera, en pequeño («data:image/jpeg»), para «Ver la tarjeta». */
  tarjeta?: string | null
  /** (V133e §2) Varios archivos del billete de una persona, juntos (`data:jutrip/varias`): los enseña el ojo. */
  paginas?: string
}

export interface BilleteGuardado {
  /** La hora de Roma de esa mitad cuando se guardó: si el viajero quita el vuelo y pone otro, el billete viejo no sale. */
  horaRoma: string | null
  localizador: string | null
  terminal: string | null
  asiento: string | null
  /** Solo tren y autobús. */
  coche: string | null
  codigo: CodigoDelBillete | null
  /** El código IATA del aeropuerto de fuera (BCN), si el billete lo traía: sirve para la hora de ese país al calcular la duración. */
  codigoFuera?: string | null
  /** (V113p) La hora de embarque y la puerta, si el documento las trae (las cajas grandes del billete). */
  embarque?: string | null
  puerta?: string | null
  /** (V113q) El equipaje («1 maleta · 23 kg»), solo avión; en tren, autobús y ferry `puerta` es el andén. */
  equipaje?: string | null
  /** (V133e §1) Solo en tren: «Altura / Piso». */
  altura?: string | null
  /** Quién lo guardó (su id en el viaje), si se sabía: en el mismo móvil con otra persona no se enseña. */
  dueno: string | null
  actualizado: string
}

/**
 * (10S7 §3) LA ENTRADA CON SU BILLETE: lo mismo que el billete del vuelo, para las entradas y el Free Tour, en el MISMO documento privado (`entradas`, por el `refId` de la reserva: el nombre de la entrada o «Free Tour»).
 * El día y la hora son de la reserva (los ve el grupo, como siempre); aquí solo lo privado: cuántas personas, el localizador y el código. Sin tabla nueva: es el JSON `datos` de `billetes_personales` (0070).
 */
export interface BilleteDeEntrada {
  personas: number | null
  localizador: string | null
  codigo: CodigoDelBillete | null
  dueno: string | null
  actualizado: string
}

/**
 * (10S7b §6) LO PRIVADO DE LA RESERVA DEL HOTEL: el localizador (clave = la del alojamiento, `segmentDayId`). El nombre, la dirección, las fechas y el teléfono van en el alojamiento y los ve todo el viaje (todos tienen que llegar al hotel);
 * el localizador, solo quien lo añadió. Mismo documento privado y misma fila (0070): sin tabla nueva.
 */
export interface BilleteDeAlojamiento {
  localizador: string | null
  dueno: string | null
  actualizado: string
}

/**
 * (10R §4) EL BILLETE DE UNA EXCURSIÓN: igual que el de la entrada (privado de cada persona, mismo documento `datos` de `billetes_personales`, sin migración), clave = `refId` de la reserva (el id de la excursión).
 * El día, la hora y el punto de encuentro van en la reserva (los ve el grupo); aquí solo lo privado: cuántas personas, el localizador y el código.
 */
export interface BilleteDeExcursion {
  personas: number | null
  localizador: string | null
  codigo: CodigoDelBillete | null
  dueno: string | null
  actualizado: string
}

/**
 * (V113t) EL ESPEJO COMPARTIDO: cada vez que ESTA persona guarda o quita su billete de vuelo, tren, autobús o barco, `src/lib/espejoDeBilletes.ts` lo copia a su fila del viaje (`documentos_de_entrada`),
 * para que todo el viaje lo vea. Aquí solo está el enganche (así no hay imports circulares).
 */
export const espejoDelBillete: { alCambiar: ((tripId: string | null, kind: LegDelBillete, billete: BilleteGuardado | null) => void) | null } = { alCambiar: null }

const PREFIJO = 'trazo:billete:v1'
const MAX_IMAGEN = 900_000

const claveDe = (tripId: string | null) => `${PREFIJO}:${tripId ?? 'local'}`
/** Cuándo se cambió por última vez el billete de este viaje en este móvil (ms), y si falta subirlo a la nube. */
const claveT = (tripId: string | null) => `${claveDe(tripId)}:t`
const clavePend = (tripId: string | null) => `${claveDe(tripId)}:pend`
const leerNum = (k: string): number => {
  try {
    return Number(window.localStorage.getItem(k)) || 0
  } catch {
    return 0
  }
}
const poner1 = (k: string, v: string | null) => {
  try {
    if (v === null) window.localStorage.removeItem(k)
    else window.localStorage.setItem(k, v)
  } catch {
    // sin almacenamiento
  }
}

type Datos = Partial<Record<LegDelBillete, BilleteGuardado>> & { entradas?: Record<string, BilleteDeEntrada>; excursiones?: Record<string, BilleteDeExcursion>; alojamientos?: Record<string, BilleteDeAlojamiento> }

function leer(clave: string): Datos {
  try {
    const crudo = window.localStorage.getItem(clave)
    const datos = crudo ? JSON.parse(crudo) : {}
    return datos && typeof datos === 'object' ? (datos as Datos) : {}
  } catch {
    return {}
  }
}

function escribir(clave: string, datos: Datos): boolean {
  try {
    window.localStorage.setItem(clave, JSON.stringify(datos))
    return true
  } catch {
    return false
  }
}

interface BilleteState {
  tripId: string | null
  datos: Datos
  cargar: (tripId: string | null) => void
  /** `sinEspejo`: el billete viene del grupo (otra persona subió el mío): no se vuelve a copiar a la fila compartida. */
  poner: (tripId: string | null, kind: LegDelBillete, billete: Omit<BilleteGuardado, 'actualizado'>, opciones?: { sinEspejo?: boolean }) => void
  quitar: (tripId: string | null, kind: LegDelBillete) => void
  /** (10S7) El billete de una entrada o del Free Tour (clave = `refId` de la reserva). */
  ponerEntrada: (tripId: string | null, clave: string, billete: Omit<BilleteDeEntrada, 'actualizado'>) => void
  quitarEntrada: (tripId: string | null, clave: string) => void
  /** (10R §4) El billete de una excursión (clave = `refId` de la reserva: el id de la excursión). */
  ponerExcursion: (tripId: string | null, clave: string, billete: Omit<BilleteDeExcursion, 'actualizado'>) => void
  quitarExcursion: (tripId: string | null, clave: string) => void
  /** (10S7b) El localizador privado de la reserva del hotel (clave = `segmentDayId`). Sin localizador, se quita. */
  ponerAlojamiento: (tripId: string | null, clave: string, localizador: string | null) => void
  /** Lleva la copia de la nube (0070) a este móvil y sube lo que falte. Nunca lanza; sin la 0070 o sin conexión, no hace nada. */
  sincronizar: (tripId: string | null) => Promise<void>
}

export const useBilleteStore = create<BilleteState>((set, get) => ({
  tripId: null,
  datos: leer(claveDe(null)),
  cargar: (tripId) => {
    if (get().tripId === tripId && Object.keys(get().datos).length > 0) return
    set({ tripId, datos: leer(claveDe(tripId)) })
  },
  poner: (tripId, kind, billete, opciones) => {
    const previo = get().tripId === tripId ? get().datos : leer(claveDe(tripId))
    const codigo = billete.codigo && billete.codigo.imagen && billete.codigo.imagen.length > MAX_IMAGEN ? { ...billete.codigo, imagen: null } : billete.codigo
    const datos: Datos = { ...previo, [kind]: { ...billete, codigo, actualizado: new Date().toISOString() } }
    set({ tripId, datos })
    escribir(claveDe(tripId), datos)
    void tocado(tripId, datos)
    if (!opciones?.sinEspejo) espejoDelBillete.alCambiar?.(tripId, kind, datos[kind] ?? null)
  },
  quitar: (tripId, kind) => {
    const previo = get().tripId === tripId ? get().datos : leer(claveDe(tripId))
    const datos: Datos = { ...previo }
    delete datos[kind]
    set({ tripId, datos })
    escribir(claveDe(tripId), datos)
    void tocado(tripId, datos)
    espejoDelBillete.alCambiar?.(tripId, kind, null)
  },
  ponerEntrada: (tripId, clave, billete) => {
    const previo = get().tripId === tripId ? get().datos : leer(claveDe(tripId))
    const codigo = billete.codigo && billete.codigo.imagen && billete.codigo.imagen.length > MAX_IMAGEN ? { ...billete.codigo, imagen: null } : billete.codigo
    const datos: Datos = { ...previo, entradas: { ...(previo.entradas ?? {}), [clave]: { ...billete, codigo, actualizado: new Date().toISOString() } } }
    set({ tripId, datos })
    escribir(claveDe(tripId), datos)
    void tocado(tripId, datos)
  },
  quitarEntrada: (tripId, clave) => {
    const previo = get().tripId === tripId ? get().datos : leer(claveDe(tripId))
    if (!previo.entradas?.[clave]) return
    const entradas = { ...previo.entradas }
    delete entradas[clave]
    const datos: Datos = { ...previo, entradas }
    set({ tripId, datos })
    escribir(claveDe(tripId), datos)
    void tocado(tripId, datos)
  },
  ponerExcursion: (tripId, clave, billete) => {
    const previo = get().tripId === tripId ? get().datos : leer(claveDe(tripId))
    const codigo = billete.codigo && billete.codigo.imagen && billete.codigo.imagen.length > MAX_IMAGEN ? { ...billete.codigo, imagen: null } : billete.codigo
    const datos: Datos = { ...previo, excursiones: { ...(previo.excursiones ?? {}), [clave]: { ...billete, codigo, actualizado: new Date().toISOString() } } }
    set({ tripId, datos })
    escribir(claveDe(tripId), datos)
    void tocado(tripId, datos)
  },
  quitarExcursion: (tripId, clave) => {
    const previo = get().tripId === tripId ? get().datos : leer(claveDe(tripId))
    if (!previo.excursiones?.[clave]) return
    const excursiones = { ...previo.excursiones }
    delete excursiones[clave]
    const datos: Datos = { ...previo, excursiones }
    if (Object.keys(excursiones).length === 0) delete datos.excursiones
    set({ tripId, datos })
    escribir(claveDe(tripId), datos)
    void tocado(tripId, datos)
  },
  ponerAlojamiento: (tripId, clave, localizador) => {
    const previo = get().tripId === tripId ? get().datos : leer(claveDe(tripId))
    const alojamientos = { ...(previo.alojamientos ?? {}) }
    if (localizador) alojamientos[clave] = { localizador, dueno: null, actualizado: new Date().toISOString() }
    else if (alojamientos[clave]) delete alojamientos[clave]
    else return
    const datos: Datos = { ...previo, alojamientos }
    if (Object.keys(alojamientos).length === 0) delete datos.alojamientos
    set({ tripId, datos })
    escribir(claveDe(tripId), datos)
    void tocado(tripId, datos)
  },
  sincronizar: async (tripId) => {
    try {
      if (!supabase || !tripId) return
      const { data: u } = await usuarioLocal()
      const uid = u.user?.id
      if (!uid) return
      // (V36 / finde paso 5) PRIMERO solo el sello (`actualizado_en`, ≈ 60 bytes, 1 fila): el `datos` pesa lo que pesen los códigos QR guardados (decenas o cientos de KB, con la imagen) y antes se bajaba entero
      // CADA vez que se abría una pantalla con un billete. Ahora `datos` se baja SOLO si la nube es más nueva que el móvil (otro móvil de esta persona cambió algo): casi nunca.
      const { data: sello, error } = await supabase.from('billetes_personales').select('actualizado_en').eq('trip_id', tripId).eq('user_id', uid).maybeSingle()
      if (error) return // sin la 0070 (o sin conexión): se sigue solo con el móvil
      const data = sello as { actualizado_en?: string | null } | null
      if (useBilleteStore.getState().tripId !== tripId) useBilleteStore.setState({ tripId, datos: leer(claveDe(tripId)) })
      // Solo lo de esta persona: lo que otra persona dejó en este móvil nunca sube a su cuenta.
      const local = delDueno(useBilleteStore.getState().datos, uid)
      const tLocal = leerNum(claveT(tripId))
      const pendiente = (() => {
        try {
          return window.localStorage.getItem(clavePend(tripId)) === '1'
        } catch {
          return false
        }
      })()
      const tNube = data?.actualizado_en ? Date.parse(data.actualizado_en) : 0
      if (data && tNube > tLocal && !pendiente) {
        // La nube es más nueva: se queda lo de la nube (también si ya no hay billete: se quitó en otro móvil). Solo aquí se baja el `datos` entero (1 fila, el peso de los QR guardados).
        const { data: entera, error: errorDatos } = await supabase.from('billetes_personales').select('datos').eq('trip_id', tripId).eq('user_id', uid).maybeSingle()
        if (errorDatos) return
        const crudo = (entera as { datos?: unknown } | null)?.datos
        const datos = (crudo && typeof crudo === 'object' ? crudo : {}) as Datos
        useBilleteStore.setState({ tripId, datos })
        escribir(claveDe(tripId), datos)
        poner1(claveT(tripId), String(tNube))
      } else if ((!data && Object.keys(local).length > 0) || pendiente || tLocal > tNube) {
        await subir(tripId, local)
      }
    } catch {
      // La nube es un extra: nunca tumba nada.
    }
  },
}))

/** Las entradas de esta persona (las sin dueño se le apuntan); las de otra persona no. */
function delDueno(datos: Datos, uid: string): Datos {
  const salida: Datos = {}
  for (const k of ['arrival', 'departure'] as const) {
    const b = datos[k]
    if (b && (!b.dueno || b.dueno === uid)) salida[k] = { ...b, dueno: uid }
  }
  const entradas: Record<string, BilleteDeEntrada> = {}
  for (const [clave, b] of Object.entries(datos.entradas ?? {})) if (b && (!b.dueno || b.dueno === uid)) entradas[clave] = { ...b, dueno: uid }
  if (Object.keys(entradas).length > 0) salida.entradas = entradas
  const excursiones: Record<string, BilleteDeExcursion> = {}
  for (const [clave, b] of Object.entries(datos.excursiones ?? {})) if (b && (!b.dueno || b.dueno === uid)) excursiones[clave] = { ...b, dueno: uid }
  if (Object.keys(excursiones).length > 0) salida.excursiones = excursiones
  const alojamientos: Record<string, BilleteDeAlojamiento> = {}
  for (const [clave, b] of Object.entries(datos.alojamientos ?? {})) if (b && (!b.dueno || b.dueno === uid)) alojamientos[clave] = { ...b, dueno: uid }
  if (Object.keys(alojamientos).length > 0) salida.alojamientos = alojamientos
  return salida
}

/** Se apunta el cambio (para saber qué móvil lo tiene más nuevo) y se sube a la nube sin esperar. */
async function tocado(tripId: string | null, datos: Datos) {
  poner1(claveT(tripId), String(Date.now()))
  poner1(clavePend(tripId), '1')
  await subir(tripId, datos)
}

/** Sube el billete a la fila privada de esta persona (0070). Con error (sin la 0070, sin conexión, viaje sin nube) queda pendiente y se reintenta al volver la conexión. */
async function subir(tripId: string | null, datos: Datos) {
  try {
    if (!supabase || !tripId) return
    const { data: u } = await usuarioLocal()
    const uid = u.user?.id
    if (!uid) return
    // Lo guardado sin saber quién era (la lista de gente aún no había cargado) se apunta ahora a esta persona.
    const propios = delDueno(datos, uid)
    if (JSON.stringify(propios) !== JSON.stringify(useBilleteStore.getState().datos) && useBilleteStore.getState().tripId === tripId) {
      useBilleteStore.setState({ datos: propios })
      escribir(claveDe(tripId), propios)
    }
    const t = leerNum(claveT(tripId)) || Date.now()
    const { error } = await supabase.from('billetes_personales').upsert({ trip_id: tripId, user_id: uid, datos: propios, actualizado_en: new Date(t).toISOString() })
    if (error) return
    poner1(clavePend(tripId), null)
  } catch {
    // Pendiente: se sube cuando vuelva la conexión.
  }
}

/**
 * (V36 / finde paso 5) La sincronización de los hooks (`useBillete`, `useBilletesDeEntradas`): UNA sola vez aunque la pidan varias piezas a la vez y, como mucho, cada 5 minutos por viaje, solo con la pantalla a la vista.
 * CADA CUÁNTO: al abrir el viaje y después, como mucho, cada 5 min (antes: cada 20 s al cambiar de pestaña, con dos relojes separados). CUÁNTO BAJA: 1 fila de ≈ 60 bytes (el sello); el `datos` entero solo si cambió en otro móvil.
 */
export function sincronizarBilletes(tripId: string | null): void {
  if (!tripId || !seVe()) return
  void unaSolaVez(`billetes:${tripId}`, () => useBilleteStore.getState().sincronizar(tripId), 5 * 60_000).catch(() => undefined)
}

// Al volver la conexión, lo pendiente sube y se trae lo que haya cambiado en otro móvil.
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    const t = useBilleteStore.getState().tripId
    if (t) void useBilleteStore.getState().sincronizar(t)
  })
}

/** ¿Hay algo que enseñar en este billete? (alguno de los datos privados o el código). */
/** ¿Hay un código que enseñar en el billete de esta entrada? */
export const entradaConCodigo = (b: BilleteDeEntrada | null | undefined): b is BilleteDeEntrada & { codigo: CodigoDelBillete } => Boolean(b?.codigo && (b.codigo.dibujo || b.codigo.imagen))

/** ¿Hay un código que enseñar en el billete de esta excursión? */
export const excursionConCodigo = (b: BilleteDeExcursion | null | undefined): b is BilleteDeExcursion & { codigo: CodigoDelBillete } => Boolean(b?.codigo && (b.codigo.dibujo || b.codigo.imagen))

export const billeteConAlgo = (b: BilleteGuardado | null | undefined): boolean => Boolean(b && (b.localizador || b.terminal || b.asiento || b.coche || b.codigo))

// Solo desarrollo y pruebas: window.__billete.getState().poner(...) para probar sin PDF.
if (typeof window !== 'undefined' && (import.meta.env.DEV || import.meta.env.MODE === 'test')) (window as unknown as { __billete: typeof useBilleteStore }).__billete = useBilleteStore
