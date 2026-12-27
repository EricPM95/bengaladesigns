import '../../../../../shared/textos/idiomas/es/perfil.api.js'
import { t } from '../../../../../shared/textos/index.js'
import { llamar } from '../../../../lib/logros'
import type { ResumenDeExp } from '../../momentos/api'
import type { EstadoDelSorteo } from '../sorteo/api'

export type { ResumenDeExp }

/** La EXP tal como la manda el Perfil: lo de siempre y, además, si ya está en el último nivel (solo estrellas de Leyenda). */
export type ExpDelPerfil = ResumenDeExp & { maximo?: boolean }

/** Un título que el viajero puede elegir (sale de sus logros de viajero ganados). `clave` es la que guarda el servidor (`*|viajero:paises|10`). */
export interface TituloDeViajero {
  clave: string
  id: string
  grupo: string
  nombre: string
  escalon: number | null
  linea: string | null
}

/** Lo ganado más reciente que se dibuja en el resumen de la vitrina del Perfil. */
export interface PiezaReciente {
  clave: string
  logro: string
  escalon: string
  destino: string
}

/** Lo que devuelve `GET /api/logros/perfil` (server/logros/pantallas/perfil.js). */
export interface PerfilLogros {
  ok: boolean
  exp: ExpDelPerfil
  titulo: TituloDeViajero | null
  titulos: TituloDeViajero[]
  vitrina: { logros: number; recientes: PiezaReciente[] }
  /**
   * Lo VISITADO, del mismo sitio que el pasaporte por dentro (server/logros/pantallas/previos.js › resumenDePasaporte): los mismos países y ciudades dentro y fuera. `paises_iso` pinta y centra el
   * mapa de la tarjeta; `sellos_recientes` son los dos últimos sellos de viaje, que asoman a la derecha. `dias_viajando` solo se enseña dentro del pasaporte.
   */
  pasaporte: { paises: number; ciudades: number; sellos: number; dias_viajando?: number; paises_iso?: string[]; sellos_recientes?: { ciudad: string; fecha: string; destino: string }[] }
  /** (V39) Lo que lleva en cada destino donde ya ha estado (para la bola «¿A dónde te apetece ir?»). Sin él (un servidor viejo) la bola solo sabe de los viajes de este móvil. */
  destinos?: import('../../../../lib/bolaDelMundo').DestinoDelPerfil[]
  /** El billete del sorteo (Tanda 10P, 1.6). Si el servidor no lo manda, el billete no sale. */
  sorteo?: EstadoDelSorteo
  /** Los países que marcó en «¿Dónde has estado ya?»: los viajes de antes de la app. */
  previos: { paises: number }
}

export async function pedirPerfil(): Promise<PerfilLogros | null> {
  const r = await llamar<PerfilLogros>('/api/logros/perfil')
  return r?.ok ? r : null
}

/** El nombre de cada grupo de logros de viajero (los textos de Design en «Mi Vitrina» y en el Perfil: «El mundo · …», «Cómo viajas · …»). */
export const NOMBRE_DE_GRUPO: Record<string, string> = {
  mundo: 'El mundo',
  tiempo: 'El tiempo',
  como_viajas: t('perfil.api.como_viajas'),
  coleccionista: t('perfil.api.coleccionista'),
  exclusivos: t('perfil.api.exclusivos'),
}

/** Lo que manda el servidor en `exp` de la respuesta de un Visto o una foto (server/logros/momentos.js, 8C1): la EXP ganada y el estado antes y después. */
export interface ExpDeRespuesta {
  ganada: number
  antes: ResumenDeExp
  despues: ResumenDeExp
  sube_de_nivel?: boolean
}

/** Las líneas de cada rango (los textos de Design en el Dashboard, pestaña «Marcos»), en el orden de los rangos. Los NOMBRES de los rangos salen del servidor (`data/logros/exp.json`). */
export const LINEA_DE_RANGO: string[] = [
  t('perfil.api.todo_viaje_empieza_con_una'),
  t('perfil.api.ya_tienes_brujula_y_ganas'),
  'Sellos, billetes y una ruta que ya es tuya.',
  t('perfil.api.el_planeta_se_te_ha'),
  t('perfil.api.montanas_riesgo_y_ninguna_prisa'),
  'Tu casa es donde plantas la tienda esta noche.',
  t('perfil.api.ya_no_sigues_mapas_los'),
  t('perfil.api.los_destinos_te_reciben_con'),
  t('perfil.api.llevas_el_timon_de_todos'),
  'Tu nombre ya se cuenta en las rutas.',
]
