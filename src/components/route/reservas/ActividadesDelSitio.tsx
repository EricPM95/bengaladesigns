import { useState } from 'react'
import { useMonedaViajero } from '../../../lib/moneda'
import type { ActividadCerca } from '../../../lib/actividadesDeLaApi'
import type { StopEntrada } from '../../../lib/types'
import { openTicketShop } from './EntradaCard'
import { EntradaDeLaFicha } from './EntradaDeLaFicha'
import { enlaceDeCompraDeEntrada } from '../../../lib/entradaEnlace'

/** Una actividad de cerca, con la forma de una entrada: lo que la actividad no da, vacío (no sale). */
function comoEntrada(a: ActividadCerca): StopEntrada {
  return {
    nombre: a.nombre,
    incluye: null,
    desde: a.desde,
    url: a.url,
    civitatis: {
      id: a.id,
      nombre: a.nombre,
      gratis: a.gratis,
      desde: a.desde,
      original: a.original ?? null,
      moneda: a.moneda ?? null,
      esGrupo: a.esGrupo,
      precioDinamico: a.precioDinamico,
      minPasajeros: a.minPasajeros ?? null,
      valoracion: a.valoracion,
      opiniones: a.opiniones,
      fotos: { principal: a.foto ? { url: a.foto, grande: null, pie: null } : null, galeria: [] },
      incluye: a.incluye ?? [],
      noIncluye: [],
      cancelacion: a.cancelacion ?? null,
      reservarHasta: a.reservarHasta ?? null,
      duracion: a.duracion ?? null,
      puntoDeEncuentro: a.puntoDeEncuentro,
      idiomas: a.idiomas ?? [],
      url: a.url,
    },
  }
}

/**
 * LAS ACTIVIDADES DE UN SITIO (API de consulta, parte 1; solo con el interruptor encendido), en la pestaña «Entradas» de la ficha de un sitio que no tiene entradas escritas a mano: las que
 * hay cerca de sus coordenadas (radio pequeño). Nuestros sitios no traen el número de lugar de Google, así que se busca por coordenadas. (V103g) Con la MISMA tarjeta que las entradas (`EntradaDeLaFicha`).
 * Sin nombrar a la empresa; el botón abre el enlace con nuestro código de afiliado y la campaña del viaje (openTicketShop).
 */
export function ActividadesDelSitio({ lista, sitio, destino, fotoDelSitio = null, fotoGrandeDelSitio = null }: { lista: ActividadCerca[]; sitio: string; destino: string; fotoDelSitio?: string | null; fotoGrandeDelSitio?: string | null }) {
  useMonedaViajero() // (10N7)
  const [abierta, setAbierta] = useState<number | null>(null)
  if (lista.length === 0) return null
  return (
    <div className="space-y-3" data-actividades-del-sitio>
      {lista.map((actividad) => (
        <EntradaDeLaFicha
          key={actividad.id}
          entrada={comoEntrada(actividad)}
          reservarTexto="Ver horas y reservar"
          recomendada={null}
          // (V124c) El mismo bloque siempre: sin foto de la actividad, la del sitio; sin enlace, la búsqueda del sitio.
          fotoDelSitio={fotoDelSitio}
          fotoGrandeDelSitio={fotoGrandeDelSitio}
          onReservar={() => openTicketShop(enlaceDeCompraDeEntrada(comoEntrada(actividad), destino, sitio).url)}
          abierta={abierta === actividad.id}
          onAlternar={() => setAbierta((actual) => (actual === actividad.id ? null : actividad.id))}
        />
      ))}
    </div>
  )
}
