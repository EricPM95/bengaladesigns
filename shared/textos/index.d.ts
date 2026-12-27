export const IDIOMAS: Record<string, { textos: Record<string, string | Record<string, string>>; locale: string }>
export function idiomaDelMovil(preferidos?: readonly string[]): string
export function idiomaActual(): string
export function ponerIdioma(codigo: string): void
export function locale(): string
export function t(clave: string, datos?: Record<string, string | number | null | undefined>): string
export function numero(n: number, opciones?: Intl.NumberFormatOptions): string
export function moneda(n: number, divisa: string, opciones?: Intl.NumberFormatOptions): string
export function fecha(cuando: Date | number, opciones?: Intl.DateTimeFormatOptions): string
export function diaDeLaSemana(d: number, estilo?: 'long' | 'short' | 'narrow'): string
export function registrar<T extends Record<string, string | Record<string, string>>>(codigo: string, textos: T): T
