/**
 * (V104f) El encuadre de EXPLORAR: el mapa se abre sobre el destino (Roma, la isla de Lanzarote), no sobre media Italia.
 * Se miran los sitios del catálogo del destino y se quitan los que caen lejos del grueso (una excursión a otra ciudad, un aeropuerto): lo que queda es lo que se encuadra.
 * Es cálculo puro: no hace ninguna petición.
 */
interface Punto {
  id: string
  lat: number
  lng: number
}

const KM_POR_GRADO = 111.2
const distanciaKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => Math.hypot((a.lat - b.lat) * KM_POR_GRADO, (a.lng - b.lng) * KM_POR_GRADO * Math.cos((a.lat * Math.PI) / 180))
const mediana = (valores: number[]) => {
  const orden = [...valores].sort((x, y) => x - y)
  const medio = Math.floor(orden.length / 2)
  return orden.length % 2 ? orden[medio] : (orden[medio - 1] + orden[medio]) / 2
}

/** Los ids de los puntos que forman el «grueso» del destino: los que están a menos de 2,5 veces la distancia mediana (y como mínimo 3 km) del centro. */
export function nucleoDelDestino(puntos: Punto[]): string[] {
  if (puntos.length <= 2) return puntos.map((punto) => punto.id)
  const centro = { lat: mediana(puntos.map((punto) => punto.lat)), lng: mediana(puntos.map((punto) => punto.lng)) }
  const distancias = puntos.map((punto) => distanciaKm(punto, centro))
  const limite = Math.max(3, mediana(distancias) * 2.5)
  return puntos.filter((_, indice) => distancias[indice] <= limite).map((punto) => punto.id)
}
