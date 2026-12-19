import type { AnimacionDeEric, EstudioJson } from './estudioDeEric'
import { estadoDesdeJson, guardarEnElNavegador, ID_DE_LA_COPIA_DEL_COLISEO, type AnimacionDelJson, type EstadoDeAnimacion, type Guardado } from './estudioGuardado'

/**
 * (V108f) EL ESTUDIO NUNCA SALE VACÍO. Lo que suena en la app sale SIEMPRE de lo último importado (`data/sonidos/estudio.json` y `public/sonidos/estudio/`, que viven en el servidor y no dependen del móvil).
 * Al abrir `/admin/sonidos`, lo que el estudio guarda en ESTE navegador (IndexedDB) puede faltar (móvil nuevo, otro navegador, se borró): entonces se carga lo importado para que Eric vea y siga editando lo que está puesto.
 *   · Una animación SIN nada guardado en este navegador → se carga lo importado.
 *   · Una animación guardada ANTES de la fecha del import (`generado`) → está superada: se carga lo importado y lo de antes se guarda aparte (`copia_antes_de_importar:<id>`, que la página no enseña ni borra).
 *   · Una animación guardada DESPUÉS del import (trabajo más nuevo, a medias o no) → NO se pisa.
 * Lo importado ya está hecho (los retoques cocidos en el .m4a): la capa se carga con ese archivo tal cual y SIN retoques (si no, se retocaría dos veces). Los retoques de los sonidos de Code sí se conservan (se rehacen sobre su original).
 * Sin consultas a la base de datos: son archivos de la propia app (≈ 5 MB, una vez, solo si falta algo).
 */
export const PREFIJO_DE_LA_COPIA_ANTES_DE_IMPORTAR = 'copia_antes_de_importar:'

export type MotivoDeCarga = 'vacio' | 'superado'
export interface PorCargar {
  id: string
  motivo: MotivoDeCarga
}

/** PURA: qué animaciones del import hay que cargar en el estudio de este navegador. `conocida` dice si la tarjeta existe en el estudio. */
export function animacionesPorCargar(importado: Pick<EstudioJson, 'animaciones'> & { generado?: string }, guardados: { animacion: string; guardado_en: string }[], conocida: (id: string) => boolean): PorCargar[] {
  const fechaImport = importado.generado ? Date.parse(importado.generado) : Number.NaN
  const salida: PorCargar[] = []
  for (const id of Object.keys(importado.animaciones).sort()) {
    if (!conocida(id)) continue
    const g = guardados.find((x) => x.animacion === id)
    if (!g) salida.push({ id, motivo: 'vacio' })
    else if (Number.isFinite(fechaImport) && Date.parse(g.guardado_en) < fechaImport) salida.push({ id, motivo: 'superado' })
  }
  return salida
}

const comoM4a = (nombre: string): string => nombre.replace(/\.wav$/i, '.m4a')
const mimeDe = (n: string): string => (/\.m4a$/i.test(n) ? 'audio/mp4' : /\.ogg$/i.test(n) ? 'audio/ogg' : /\.wav$/i.test(n) ? 'audio/wav' : 'audio/mpeg')

/** PURA: lo importado de una animación, tal como lo lee el estudio (los archivos ya son .m4a y ya llevan sus retoques: la capa va sin retoques ni original). */
export function jsonDeLoImportado(a: AnimacionDeEric): { json: AnimacionDelJson; archivos: string[] } {
  const archivos: string[] = []
  const crudo = a as unknown as { sonidos_de_code: AnimacionDelJson['sonidos_de_code']; capas: Record<string, unknown>[]; tramos?: AnimacionDelJson['tramos'] }
  const capas = crudo.capas.map((c) => {
    if (c.origen === 'archivo' && typeof c.archivo === 'string') {
      const f = comoM4a(c.archivo)
      archivos.push(f)
      const { retoques: _r, original: _o, muestras: _m, tasa: _t, pico: _p, ...resto } = c
      void _r, _o, _m, _t, _p
      return { ...resto, archivo: f }
    }
    // Una capa de Code ya hecha trae su wav final: se ignora, el estudio la rehace sobre su original con sus retoques.
    const { archivo: _a, muestras: _m, tasa: _t, pico: _p, ...resto } = c
    void _a, _m, _t, _p
    return resto
  })
  const codigo = crudo.sonidos_de_code.map((s) => {
    const { archivo: _a, muestras: _m, tasa: _t, pico: _p, ...resto } = s as unknown as Record<string, unknown>
    void _a, _m, _t, _p
    return resto
  })
  return { json: { ...(crudo.tramos ? { tramos: crudo.tramos } : {}), sonidos_de_code: codigo as unknown as AnimacionDelJson['sonidos_de_code'], capas: capas as unknown as AnimacionDelJson['capas'] }, archivos }
}

/** Una petición por archivo de la animación (de 5 a 200 KB, la caché larga de la app). Lanza si falta alguno. */
async function bajarArchivos(nombres: string[]): Promise<Map<string, Uint8Array>> {
  const m = new Map<string, Uint8Array>()
  await Promise.all(
    [...new Set(nombres)].map(async (n) => {
      const r = await fetch(`/sonidos/estudio/${n}`)
      if (!r.ok) throw new Error(`No se ha podido bajar ${n}`)
      m.set(n, new Uint8Array(await r.arrayBuffer()))
    }),
  )
  return m
}

/** El estado que guarda el estudio para una animación importada (lo mismo que el estudio guardaría al cargar el zip de Eric). */
export async function estadoDeLoImportado(a: AnimacionDeEric): Promise<EstadoDeAnimacion> {
  const { json, archivos } = jsonDeLoImportado(a)
  return estadoDesdeJson(json, await bajarArchivos(archivos), mimeDe)
}

/**
 * Rellena lo que falta del estudio de este navegador con lo último importado. Devuelve la lista de guardados ya completa y qué se cargó.
 * Nunca lanza: si algo falla (sin red, sin IndexedDB…), deja la lista como estaba.
 */
export async function completarConLoImportado(lista: Guardado[], conocida: (id: string) => boolean): Promise<{ lista: Guardado[]; cargadas: PorCargar[] }> {
  let importado: EstudioJson & { generado?: string }
  try {
    importado = (await import('../../../data/sonidos/estudio.json').then((m) => m.default ?? m)) as unknown as EstudioJson & { generado?: string }
  } catch {
    return { lista, cargadas: [] }
  }
  const faltan = animacionesPorCargar(importado, lista, conocida)
  if (faltan.length === 0) return { lista, cargadas: [] }
  let nueva = [...lista]
  const hechas: PorCargar[] = []
  for (const f of faltan) {
    try {
      const estado = await estadoDeLoImportado(importado.animaciones[f.id])
      const g: Guardado = { animacion: f.id, guardado_en: importado.generado ?? new Date().toISOString(), version_linea: 2, ...estado }
      const antes = nueva.find((x) => x.animacion === f.id)
      if (antes && f.id !== ID_DE_LA_COPIA_DEL_COLISEO) await guardarEnElNavegador({ ...antes, animacion: `${PREFIJO_DE_LA_COPIA_ANTES_DE_IMPORTAR}${f.id}` })
      await guardarEnElNavegador(g)
      nueva = [...nueva.filter((x) => x.animacion !== f.id), g]
      hechas.push(f)
    } catch {
      /* esta animación se queda como estaba; el estudio sigue con las demás */
    }
  }
  return { lista: nueva, cargadas: hechas }
}

/* ───────── [Cargar un zip]: qué cambia ───────── */
const r2 = (n: number): number => Math.round(n * 100) / 100
const ordenado = <T,>(o: Record<string, T>): Record<string, T> => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]))
/**
 * PURA: lo que SUENA de un estado, sin los bytes ni los nombres de archivo (dos estados que suenan igual dan la misma). Sirve para decir «Esto cambia: …» antes de cargar un zip.
 */
export function huellaDeLoQueSuena(e: EstadoDeAnimacion): string {
  return JSON.stringify({
    s: [...e.silenciados].sort(),
    a: ordenado(Object.fromEntries(Object.entries(e.ajustes).map(([k, v]) => [k, { ms: Math.round(v.ms), empieza: v.empieza }]))),
    l: ordenado(e.letras),
    v: ordenado(Object.fromEntries(Object.entries(e.volumenes).map(([k, v]) => [k, r2(v)]))),
    d: ordenado(e.ediciones ?? {}),
    c: e.capas
      .map((c) => [c.origen, c.origen === 'code' ? `${c.sonido}·${c.letra}` : c.nombre, Math.round(c.ms), r2(c.vol), c.empieza, c.retoques ?? null])
      .map((x) => JSON.stringify(x))
      .sort(),
  })
}

/** PURA: las animaciones del zip cuyo sonido es distinto del que hay en el estudio (por id). */
export function animacionesQueCambian(zip: Record<string, EstadoDeAnimacion>, actual: (id: string) => EstadoDeAnimacion): string[] {
  return Object.keys(zip)
    .filter((id) => huellaDeLoQueSuena(zip[id]) !== huellaDeLoQueSuena(actual(id)))
    .sort()
}

/** PURA: «Esto cambia: Emblema de Roma · Coliseo y 3 más». */
export function textoDeLoQueCambia(nombres: string[], tope = 6): string {
  if (nombres.length <= tope) return nombres.join(', ')
  return `${nombres.slice(0, tope).join(', ')} y ${nombres.length - tope} más`
}
