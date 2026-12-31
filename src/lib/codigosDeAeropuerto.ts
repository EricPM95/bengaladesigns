/** (V132h §2) Códigos y nombres oficiales de aeropuerto, siempre de los datos (`aeropuertosCiudad.ts`, se cargan bajo demanda). Ninguna consulta a Supabase. */
import { useEffect, useState } from 'react'
import { aeropuertosDeCiudad, type AeropuertoInfo } from './aeropuertosCiudad'

const llano = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** «Barcelona (El Prat)», «Fiumicino» o «Lanzarote» → su código; `null` si la ciudad tiene varios aeropuertos y no se dice cuál. */
export async function codigoDeLado(lado: string, otraCiudad?: string): Promise<string | null> {
  const t = lado.replace(/\s+/g, ' ').trim()
  if (/^[A-Z]{3}$/.test(t)) return t
  const m = /^(.*?)\s*\(([^)]+)\)$/.exec(t)
  const ciudad = m ? m[1]! : t
  const punto = m ? llano(m[2]!) : null
  const lista = await aeropuertosDeCiudad(ciudad)
  if (punto) return lista.find((a) => llano(a.corto) === punto)?.iata ?? (lista.length === 1 ? lista[0]!.iata : null)
  if (lista.length === 1) return lista[0]!.iata
  if (lista.length === 0 && otraCiudad) return (await aeropuertosDeCiudad(otraCiudad)).find((a) => llano(a.corto) === llano(t))?.iata ?? null
  return null
}

/** «Barcelona → Lanzarote» → «BCN → ACE»; si falta algún código, se deja como está. */
export function useRutaEnCodigos(titulo: string, destino: string, activo: boolean, /** El aeropuerto del destino ya elegido («Fiumicino»). */ punto: string | null = null): string {
  const [codigos, setCodigos] = useState<{ de: string; a: string } | null>(null)
  useEffect(() => {
    let vivo = true
    const lados = titulo.split('→')
    if (!activo || lados.length !== 2) return
    void Promise.all(lados.map((l) => codigoDeLado(punto && llano(l) === llano(destino.split(',')[0]!) ? punto : l, destino))).then(([x, y]) => {
      if (vivo && x && y) setCodigos({ de: titulo, a: `${x} → ${y}` })
    }).catch(() => {})
    return () => { vivo = false }
  }, [titulo, destino, activo, punto])
  return activo && codigos?.de === titulo ? codigos.a : titulo
}

/** El nombre oficial en pequeño: con varios aeropuertos, «Aeropuerto de Fiumicino»; con uno, el oficial entero. */
export const nombreDeAeropuerto = (a: AeropuertoInfo, varios: boolean): string =>
  `Aeropuerto ${varios ? `de ${a.corto}` : a.nombre.replace(/\s*(International\s+)?Airport$/i, '')}`

/** Para los botones de «Aeropuerto de llegada»: cada punto con su código y su nombre. */
export function useAeropuertosDePuntos(destino: string, puntos: readonly string[], activo: boolean): Record<string, { iata: string; nombre: string }> {
  const [de, setDe] = useState<Record<string, { iata: string; nombre: string }>>({})
  const clave = `${destino}|${puntos.join('|')}`
  useEffect(() => {
    let vivo = true
    if (!activo || puntos.length === 0) return
    void aeropuertosDeCiudad(destino).then((lista) => {
      if (!vivo) return
      setDe(Object.fromEntries(puntos.flatMap((p) => {
        const a = lista.find((x) => llano(x.corto) === llano(p))
        return a ? [[p, { iata: a.iata, nombre: nombreDeAeropuerto(a, lista.length > 1) }]] : []
      })))
    }).catch(() => {})
    return () => { vivo = false }
  }, [clave, activo])
  return de
}
