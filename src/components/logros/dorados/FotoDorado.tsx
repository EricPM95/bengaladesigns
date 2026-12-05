/**
 * (V95c) LA FOTO REAL DE UN DORADO ENCONTRADO, ENTERA: las estatuas y las veletas son altas y recortarlas les quita la cabeza (o lo que gira). La usan su ficha en grande y su ficha del mapa.
 * Debajo, el autor y la licencia, como en la pantalla «¡Has encontrado un Dorado!».
 */
export interface FotoDeUnDorado {
  src: string
  autor: string
  licencia: string
  encuadre?: string
}

export function FotoDorado({ foto, nombre, alto, oscura = false }: { foto: FotoDeUnDorado; nombre: string; /** Lo más alta que puede salir. */ alto: number; /** Sobre fondo noche (la ficha en grande). */ oscura?: boolean }) {
  return (
    <figure style={{ margin: 0, flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
      <img data-dorado-foto-entera src={foto.src} alt={nombre} draggable={false} style={{ display: 'block', maxWidth: '100%', height: alto, width: 'auto', objectFit: 'contain', borderRadius: 18 }} />
      <figcaption data-dorado-foto-credito style={{ font: "400 10px/1.3 'Geist'", color: oscura ? 'rgba(255,253,248,.55)' : 'rgba(28,34,48,.55)' }}>{`Foto: ${foto.autor} · ${foto.licencia}`}</figcaption>
    </figure>
  )
}
