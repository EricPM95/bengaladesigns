import { create } from 'zustand'
import { llamar, type Momento } from '../../../../lib/logros'
import { guardarEnCache, leerEnCache, mismaRespuesta } from '../../../../lib/logrosEnCache'

/**
 * Lo que devuelve `GET /api/logros/ganados` (server/logros/pantallas/ganados.js): todo lo que se ve en «Mi vitrina» y «Todos mis logros». Los números y los textos los pone el servidor.
 */
export type Balda = 'viajero' | 'sellos' | 'colecciones' | 'emblemas'
/** (V86b) Las otras dos cosas que también se eligen: las maravillas (el pedestal, hasta 7) y los exclusivos (su balda, hasta 12). */
export type BaldaCompleta = Balda | 'maravillas' | 'exclusivos'
export const CABEN_EN_BALDA: Record<BaldaCompleta, number> = { viajero: 4, sellos: 4, colecciones: 4, emblemas: 4, maravillas: 7, exclusivos: 12 }
export type TipoDeItem = 'viajero' | 'sello' | 'coleccion' | 'emblema' | 'maravilla' | 'exclusivo' | 'sitio_unico' | 'dorado'

/** (V95a) El bloque dorado de un destino (DR10): sale siempre; de lo que aún no se ha encontrado no llega ni el nombre ni el dibujo. La colección es secreta hasta completarla. */
export interface BloqueDeDorados {
  destino: string
  ciudad: string
  nombre: string
  subtitulo: string
  linea_coleccion: string
  simbolo: string
  total: number
  encontrados: number
  completa: boolean
  clave_coleccion: string | null
  fecha_coleccion: string | null
  pais?: string | null
  lista: { id: string; hallado: boolean; clave?: string; dibujo: string | null; nombre: string | null; linea?: string; texto?: string; fecha?: string }[]
}

export interface ItemGanado {
  clave: string
  tipo: TipoDeItem
  destino: string | null
  logro: string
  escalon: string
  nombre: string
  linea: string | null
  en: string
  /** AAAA-MM-DD, en la hora del destino. */
  fecha: string
  lugar: string
  balda: BaldaCompleta | null
  titulable: boolean
  momento: Momento | null
  /** Ya tiene otro más alto de lo mismo: no se enseña. */
  superado?: boolean
  def?: string
  grupo?: string
  sello?: string
  grado?: string
  nombre_grado?: string
  coleccion?: string
  emblema?: string
  maravilla?: string
  /** (V90) Un sitio único (Pompeya): su id, su país y su historia. */
  sitio_unico?: string
  pais_unico?: string
  historia?: string
  /** (V96) El número de orden de Primeras huellas («37 / 100») y de Edición Cero («Nº 07 / 50»); `de` es el total. Los demás no lo llevan. */
  numero?: number | null
  de?: number | null
  /** (V95a) Un Dorado: su id, su dibujo y su texto; su colección oculta (tipo `coleccion`) lleva `dorados` y su símbolo. */
  dorado?: string
  dibujo?: string
  texto?: string
  /** (V95c) La foto real de un Dorado encontrado (null: no tiene foto libre). */
  foto_dorado?: import('../../dorados/FotoDorado').FotoDeUnDorado | null
  dorados?: boolean
  simbolo?: string
  destino_grupo?: string
}

export interface FilaDeViajero {
  id: string
  grupo: string
  familia: string
  con_escalones: boolean
  ganado: boolean
  clave: string | null
  escalon: number | null
  nombre: string
  linea: string | null
  como: string | null
  fecha: string | null
  lugar: string | null
  cuenta: { n: number; unidad_uno: string; unidad_varios: string } | null
  actual: number
  objetivo: number
  completo: boolean
  siguiente: { n: number; nombre: string; faltan: number } | null
  progreso: number | string | null
  nuevo: boolean
}

export interface DestinoGanado {
  destino: string
  ciudad: string
  pais: string | null
  codigo_pais: string | null
  /** (V90) Un destino visitado solo en una excursión de un día no tiene medalla (null). */
  sello: { id: string; nombre: string; grado: string | null; nombre_grado: string | null; linea: string | null } | null
  sellos: { id: string; nombre: string; grado: string | null }[]
  /** (V10) `empezadas`: colecciones con algún pedazo; `pedazos`: los ganados de los que hay; `avance`: pedazos y emblemas ganados entre el total del destino. */
  colecciones: { completas: number; total: number; empezadas?: number }
  pedazos?: { ganados: number; total: number }
  secretos: { encontrados: number; total?: number }
  avance: number
  desde: string | null
  /** (V90 N4) Visitado en una excursión de un día: desde dónde y cuándo; `sin_destino_aun`: el destino aún no existe en la app (medalla vacía, «Llegará pronto a Jutrip») y `foto` es la del lugar. */
  excursion?: { desde: string; fecha: string; sin_destino_aun?: boolean; foto?: string | null }
}

/** (V90) «Sitios únicos»: un bloque propio, agrupado por país. No son de ningún destino. */
export interface SitiosUnicos {
  total: number
  ganados: number
  por_pais: { pais: string; codigo: string | null; total: number; ganados: number; sitios: { id: string; nombre: string; pais: string; codigo_pais: string | null; ganado: boolean; clave: string | null; fecha: string | null; emblema: string; linea: string }[] }[]
}

export interface PaisGanado {
  pais: string
  codigo: string | null
  destinos: { destino: string; ciudad: string; dentro_de_otro: boolean; sellos: { id: string; nombre: string; grado: string | null }[] }[]
}

export interface VitrinaGanada {
  pedestal: string[]
  exclusivos: string[]
  baldas: Record<BaldaCompleta, { huecos: string[]; elegida: boolean; hay_mas: boolean }>
  titulo: string | null
  /** (V96e) Los emblemas que la persona eligió para «Presumir de mi colección» (claves, en orden); null = aún no ha elegido. */
  presumir?: string[] | null
}

/** (V82) Un exclusivo que aún se puede ganar (P2b): cómo se consigue y hasta cuándo (AAAA-MM-DD). Los que ya no se pueden ganar no llegan nunca. */
export interface ExclusivoAbierto {
  clave: string
  def: string
  destino: string
  anio: string
  nombre: string
  ciudad: string
  como: string
  hasta: string
}

export interface Ganados {
  ok: boolean
  total: number
  titulo: { clave: string; nombre: string } | null
  items: ItemGanado[]
  viajero: { id: string; nombre: string; filas: FilaDeViajero[] }[]
  maravillas: { id: string; nombre: string; ganada: boolean; clave: string | null; fecha: string | null }[]
  exclusivos: ItemGanado[]
  /** (V82) Los exclusivos que aún se pueden ganar (en silueta). Falta en lo guardado en el móvil antes de la V82: se trata como vacío. */
  exclusivos_abiertos?: ExclusivoAbierto[]
  por_destino: DestinoGanado[]
  /** (V90) Falta en lo guardado en el móvil antes de la V90: se trata como vacío. */
  sitios_unicos?: SitiosUnicos
  paises: PaisGanado[]
  vitrina: VitrinaGanada
  /** (V96e) El día en que se creó la cuenta (AAAA-MM-DD): para «7 meses en JUTRIP». */
  alta?: string | null
  /** (V95a) Los bloques dorados. Falta en lo guardado en el móvil antes de la V95a: se trata como vacío. */
  dorados?: BloqueDeDorados[]
}

interface Almacen {
  datos: Ganados | null
  estado: 'sin_pedir' | 'cargando' | 'listo' | 'error'
  cargar: (forzar?: boolean) => Promise<void>
  poner: (g: Ganados) => void
}

/** Lo ganado, compartido por «Mi vitrina», «Todos mis logros» y la ficha: se pide una vez al abrir y se vuelve a pedir tras cada cambio. */
export const useGanados = create<Almacen>((set, get) => ({
  // (V9) Lo último que se vio (guardado en el móvil), para abrir AL INSTANTE; lo nuevo llega por detrás y solo cambia lo que cambie.
  datos: ((): Ganados | null => {
    const g = leerEnCache<Ganados>('ganados')
    return g?.ok ? g : null
  })(),
  estado: 'sin_pedir',
  cargar: async (forzar = false) => {
    if (get().estado === 'cargando' || (!forzar && get().estado === 'listo')) return
    set({ estado: 'cargando' })
    const r = await llamar<Ganados>('/api/logros/ganados')
    if (r?.ok) {
      guardarEnCache('ganados', r)
      set((s) => ({ datos: mismaRespuesta(s.datos, r) ? s.datos : r, estado: 'listo' }))
    } else set({ estado: get().datos ? 'listo' : 'error' })
  },
  poner: (g) => {
    guardarEnCache('ganados', g)
    set({ datos: g, estado: 'listo' })
  },
}))

export const ORDEN_BALDAS: Balda[] = ['viajero', 'sellos', 'colecciones', 'emblemas']
export const TITULO_DE_BALDA: Record<BaldaCompleta, string> = { viajero: 'Logros de viajero', sellos: 'Medallas de ciudad', colecciones: 'Colecciones completadas', emblemas: 'Emblemas secretos', maravillas: 'Las 7 maravillas', exclusivos: 'Exclusivos' }
export const VACIA_DE_BALDA: Record<Balda, string> = { viajero: 'Tu primer logro de viajero irá aquí', sellos: 'Tu primera medalla de ciudad irá aquí', colecciones: 'Tu primera colección completada irá aquí', emblemas: 'Tu primer emblema secreto irá aquí' }

/** Guarda una balda entera (hasta 4 claves). Devuelve la vitrina nueva o null si no se ha podido. */
export async function guardarBalda(balda: BaldaCompleta, huecos: string[]): Promise<VitrinaGanada | null> {
  const r = await llamar<{ ok: boolean; vitrina?: VitrinaGanada }>('/api/logros/ganados/vitrina', { metodo: 'PUT', cuerpo: { balda, huecos } })
  return r?.ok && r.vitrina ? r.vitrina : null
}

/**
 * (V96e) Guarda los emblemas de «Presumir de mi colección» (hasta 4 cosas ganadas, en su orden), en el mismo JSON de la vitrina. Solo lo llama la persona al quitar o añadir uno (una petición PUT de ~200 bytes; devuelve la vitrina, ~1 KB).
 */
export async function guardarPresumir(claves: string[]): Promise<VitrinaGanada | null> {
  const r = await llamar<{ ok: boolean; vitrina?: VitrinaGanada }>('/api/logros/ganados/vitrina', { metodo: 'PUT', cuerpo: { balda: 'presumir', huecos: claves } })
  return r?.ok && r.vitrina ? r.vitrina : null
}

/** Pone (o quita, con null) el título del Perfil: una cosa ganada de viajero. */
export async function guardarTitulo(clave: string | null): Promise<boolean> {
  const r = await llamar<{ ok: boolean }>('/api/logros/vitrina', { metodo: 'PUT', cuerpo: { titulo: clave } })
  return Boolean(r?.ok)
}

/** El estado de las hojas de encima (ficha y «elige un hueco») y el aviso de abajo. Lo comparten «Todos mis logros» y la ficha suelta. */
interface Hojas {
  ficha: string | null
  hueco: { clave: string; inicial?: number } | null
  aviso: string | null
  abrirFicha: (clave: string) => void
  cerrarFicha: () => void
  abrirHueco: (clave: string, inicial?: number) => void
  cerrarHueco: () => void
  avisar: (t: string) => void
  limpiar: () => void
}
let temporizador: number | undefined
export const useHojasDeLogros = create<Hojas>((set) => ({
  ficha: null,
  hueco: null,
  aviso: null,
  abrirFicha: (clave) => set({ ficha: clave }),
  cerrarFicha: () => set({ ficha: null, hueco: null }),
  abrirHueco: (clave, inicial) => set({ hueco: { clave, inicial } }),
  cerrarHueco: () => set({ hueco: null }),
  avisar: (t) => {
    set({ aviso: t })
    window.clearTimeout(temporizador)
    temporizador = window.setTimeout(() => set({ aviso: null }), 2400)
  },
  limpiar: () => set({ ficha: null, hueco: null, aviso: null }),
}))
