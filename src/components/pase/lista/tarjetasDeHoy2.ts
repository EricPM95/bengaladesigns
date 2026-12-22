import { esDestinoDeCoche } from '../../../lib/experienceCategoryBank'
import { SECCIONES_DE_LA_LISTA, TARJETAS_DE_HOY, type PuntoDeLista } from './disenoLista'

/**
 * (HOY2, apartado 1; Eric 5-nov) LA LISTA DE LO QUE TRAE HOY, la de «HOY sin pase» (`HoySinPase`): lo que HOY hace ahora, no lo de la 10N11.
 * Los dibujos son los de la lista de Design (`TARJETAS_DE_HOY` y, para la cámara y el pasaporte, la lista general `SECCIONES_DE_LA_LISTA`); los textos son nuestros.
 * (V113s, Eric 22-dic) DIEZ tarjetas, en este orden, con títulos que dicen lo que la gente gana o siente, no la herramienta:
 *   tu día sin pensar en nada · «Cambiar plan» · que el tiempo no te pare · «Cerca de ti» · guarda tus recuerdos · gana recompensas · rellena tu pasaporte · cada sitio te cuenta su historia · tus entradas a mano · llega a tiempo.
 * En Lanzarote (coche): minutos en coche y dónde aparcar, gasolineras y aparcamientos, lluvia, nubes y viento.
 */
const buscar = (lista: PuntoDeLista[], titulo: string): string | undefined => lista.find((t) => t.titulo === titulo)?.icono
const dibujo = (titulo: string): string => buscar(TARJETAS_DE_HOY, titulo) ?? buscar(SECCIONES_DE_LA_LISTA.flatMap((s) => s.filas), titulo) ?? TARJETAS_DE_HOY[0].icono

/** La campana (los avisos en el móvil bloqueado), con el trazo de los demás dibujos de la lista. */
const CAMPANA =
  '<svg width="42" height="42" viewBox="0 0 64 64"><path fill="#FFFDF8" stroke="#1C2230" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M32 8a14 14 0 0 0-14 14v11l-6 10h40l-6-10V22A14 14 0 0 0 32 8z" transform="translate(0 2)"/><path fill="#E9C77A" stroke="#B58A2E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M26 52a6 6 0 0 0 12 0z" transform="translate(0 2)"/></svg>'

export function tarjetasDeHoy2(destino: string | null | undefined): PuntoDeLista[] {
  const coche = esDestinoDeCoche(destino)
  return [
    { icono: dibujo('Tu siguiente parada, en grande'), titulo: 'Tu día, sin pensar en nada', linea: coche ? 'Cuándo salir, cómo llegar en coche y qué toca después.' : 'Cuándo salir, cómo llegar y qué toca después.' },
    { icono: dibujo('Más visitas, si te sobra tiempo'), titulo: 'Cambiar plan', linea: 'Sin mover nada sin tu permiso.' },
    { icono: dibujo('Los avisos del día'), titulo: 'Que el tiempo no te pare', linea: coche ? 'Lluvia, nubes y viento, con su alternativa.' : 'Si llueve, te damos un plan B.' },
    { icono: dibujo('Cerca de ti'), titulo: 'Cerca de ti', linea: coche ? 'Gasolineras, aparcamientos y dónde comer, los más cercanos.' : 'Baños, fuentes de agua y dónde comer, los más cercanos.' },
    { icono: dibujo('Todas las fotos que quieras'), titulo: 'Guarda tus recuerdos', linea: 'Cada foto, en el álbum de tu viaje.' },
    { icono: dibujo('Tus logros, mientras viajas'), titulo: 'Gana recompensas en cada sitio', linea: 'Medallas, colecciones y emblemas secretos.' },
    { icono: dibujo('Tu pasaporte de viajero'), titulo: 'Rellena tu pasaporte', linea: 'Un sello por cada sitio que visitas.' },
    { icono: dibujo('Escucha la historia de cada sitio'), titulo: 'Cada sitio te cuenta su historia', linea: 'Como una audioguía, en tu móvil.' },
    { icono: dibujo('Tu billete, el día que toca'), titulo: 'Tus entradas, siempre a mano', linea: 'Aunque no tengas internet.' },
    { icono: CAMPANA, titulo: 'Llega a tiempo sin mirar el móvil', linea: 'Te avisamos cuando toca salir.' },
  ]
}
