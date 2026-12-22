import { displayStopName } from './format'

/**
 * (V88, DECISIONES_V77 §2) Los NOMBRES CORTOS de los sitios con nombre largo (dato `nombre_corto` de cada destino: «Foro Romano y Palatino» → «el Foro Romano»), para toda frase que nombra VARIOS sitios
 * (avisos, resúmenes, hojas de HOY, la hoja de la mañana H6, «Por hoy ya está», «Lo mejor:»…). Las tarjetas y las fichas siguen con el nombre entero. El nombre corto lleva su artículo («el Foro Romano»,
 * «los Jameos»): al empezar una frase se escribe con mayúscula y tras «a» / «de» se contrae («al Foro Romano»; `contraer`, src/lib/articulos.ts).
 * Se rellena UNA vez por destino con lo que ya baja `/api/destination-excursions` (`nombres_cortos_lista`, sin consultas nuevas a Supabase). Un sitio sin nombre corto, o sin datos cargados, va con el nombre de siempre.
 */
const CORTOS = new Map<string, string>()

const sinParentesis = (n: string): string => n.replace(/\s*\([^)]*\)/g, '').trim()

/** Apunta los nombres cortos de un destino (por nombre de lugar). Vale también el nombre que se ve (`displayStopName`) y el nombre sin paréntesis. */
export function registrarNombresCortos(lista: Record<string, string> | null | undefined): void {
  for (const [nombre, corto] of Object.entries(lista ?? {})) {
    if (!corto) continue
    for (const clave of new Set([nombre, displayStopName(nombre), sinParentesis(nombre), sinParentesis(displayStopName(nombre))])) CORTOS.set(clave, corto)
  }
}

/** El nombre corto de un sitio (por el nombre de la parada o el que se ve); null si no tiene. */
export const nombreCortoDe = (nombre: string): string | null => CORTOS.get(nombre) ?? CORTOS.get(displayStopName(nombre)) ?? CORTOS.get(sinParentesis(nombre)) ?? null

const conMayuscula = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1)

/** El nombre para una frase con varios sitios: el corto si lo hay; si no, el que llega. `inicio`: la frase empieza por él (mayúscula). */
export const enLista = (nombre: string, inicio = false): string => {
  const corto = nombreCortoDe(nombre)
  return corto ? (inicio ? conMayuscula(corto) : corto) : nombre
}

/** (V113d) El nombre corto como TÍTULO (el del billete): sin el artículo de delante y con mayúscula («el Coliseo» → «Coliseo», «Timanfaya» se queda). */
export const comoTitulo = (corto: string): string => conMayuscula(corto.replace(/^(el|la|los|las)\s+/i, ''))
