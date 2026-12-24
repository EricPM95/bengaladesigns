/** Tipos del módulo de Motion «Sello pasaporte» (V117c). Los tiempos de la animación no se tocan. */
export interface OpcionesDelSello {
  ciudad: string
  pais?: string
  fechaInicio?: string
  fecha?: string
  forma?: string
  color?: string
  exp?: number
  expAntes?: number
  expMeta?: number
  numeroPais?: number
  sonido?: boolean
  ancho?: number
  alGolpe?: () => void
  alTerminar?: () => void
  alSaltar?: () => void
}
export declare function montarSelloPasaporte(contenedor: HTMLElement, o: OpcionesDelSello): { estampar: () => Promise<void>; destruir: () => void }
export declare function crearSelloSVG(o: OpcionesDelSello): string
export declare function buscarCiudad(ciudad: string, pais?: string): string | undefined
export declare function formatearFecha(fechaInicio: string): string
