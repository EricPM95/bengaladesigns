/**
 * (V86c §5) SOLO UN TOQUE DE LA PERSONA EN [VISTO] PUEDE SACAR EL AVISO «Has visto X · Deshacer», SONAR Y MANDAR EL VISTO AL SERVIDOR.
 * Los Vistos que llegan al abrir o sincronizar un viaje (la copia del servidor sobre la del móvil, los de `stop_visits` pintados al abrir: otro móvil, las fotos de ayer, «Los vi»)
 * cambian el `checkedInAt` de la ruta igual que un toque, y `LogrosPorVisto` los tomaba por uno («Has visto Mirador del Río» sin haber tocado nada).
 * Las dos acciones del almacén que ponen o quitan un Visto por un toque (`checkInStop`, `setStopVisto`) se hacen dentro de `conToqueDeVisto`; quien mira los cambios solo cuenta los hechos dentro.
 * Sin dependencias: el almacén y los avisos lo importan sin ciclos. Zustand avisa a los que escuchan en el mismo instante del `set`, por eso basta una marca mientras dura.
 */
let enToque = 0

export function conToqueDeVisto<T>(hacer: () => T): T {
  enToque++
  try {
    return hacer()
  } finally {
    enToque--
  }
}

export const hayToqueDeVisto = (): boolean => enToque > 0
