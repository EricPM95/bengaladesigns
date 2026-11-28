import { distanciaKm } from '../../../../../shared/logros/kilometros.js'
import type { Recorrido } from '../../../../lib/vueltaAlMundo'
import { arcoEntre, type Arco, type Punto } from './geometria'
import { centroDeVarios } from '../mundo/proyeccion'

/**
 * (V83) De los recorridos de la persona salen los ARCOS que se dibujan (uno por tramo: origen → destino, y entre destinos si el viaje tiene varios) y las bolitas (el origen de cada viaje y sus destinos).
 * Pura: se prueba sin pantalla.
 */
export interface Tramo {
  i: number
  a: Punto
  b: Punto
  arco: Arco
  /** Cada recorrido a su ritmo: lo que tarda la luz en volver a salir, en segundos. */
  periodo: number
  /** En qué punto de su ciclo empieza (0 a 1), para que no salgan todas a la vez. */
  fase: number
}
export interface Marca {
  nombre: string
  punto: Punto
  tipo: 'origen' | 'destino'
}

const cerca = (a: Punto, b: Punto) => distanciaKm(a, b) < 40

export function tramosYMarcas(recorridos: Recorrido[]): { tramos: Tramo[]; marcas: Marca[]; centro: Punto } {
  const tramos: Tramo[] = []
  const visto = new Set<string>()
  const marcas: Marca[] = []
  const poner = (m: Marca) => {
    const previa = marcas.find((x) => cerca(x.punto, m.punto))
    if (!previa) marcas.push(m)
    // Si un origen es también destino de otro viaje, sale como destino.
    else if (m.tipo === 'destino') previa.tipo = 'destino'
  }
  for (const r of recorridos) {
    const o: Punto = { lat: r.origen.lat, lng: r.origen.lng }
    const paradas: Punto[] = r.destinos.map((d) => ({ lat: d.lat, lng: d.lng }))
    const puntos = [o, ...paradas]
    // Ida de cada tramo; con varios destinos, también la vuelta al origen (con uno solo, es el mismo arco).
    const pares: [Punto, Punto][] = puntos.slice(1).map((p, k) => [puntos[k], p])
    if (paradas.length > 1) pares.push([paradas[paradas.length - 1], o])
    for (const [a, b] of pares) {
      const k = `${a.lat.toFixed(1)},${a.lng.toFixed(1)}>${b.lat.toFixed(1)},${b.lng.toFixed(1)}`
      if (visto.has(k)) continue
      visto.add(k)
      const i = tramos.length
      tramos.push({ i, a, b, arco: arcoEntre(a, b), periodo: 5.4 + ((i * 1.37) % 2.9), fase: (i * 0.37) % 1 })
    }
    poner({ nombre: r.origen.nombre, punto: o, tipo: 'origen' })
    r.destinos.forEach((d) => poner({ nombre: d.ciudad, punto: { lat: d.lat, lng: d.lng }, tipo: 'destino' }))
  }
  return { tramos, marcas, centro: centroDeVarios(marcas.map((m) => m.punto)) }
}
