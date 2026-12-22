/**
 * (V113e) EL ID CON EL QUE SE GUARDAN LAS FOTOS DE UN VIAJE. Un viaje tiene dos ids (V99b): `route.id` (lo crea el móvil) y el de su fila guardada (`trips.id`, el que conoce el servidor).
 * El álbum, «Tus recuerdos», el Perfil y «Mis viajes» leen las fotos por `route.id`; la cámara de HOY las guardaba con el de la fila (`activeTripId`), así que la foto subía bien («va a tu Perfil») y luego no salía en
 * ningún sitio. Una sola regla: las fotos se GUARDAN siempre con `route.id` y se LEEN con los dos (así salen también las que ya se habían guardado con el otro). 0 consultas.
 *
 * Esta pieza es pura (sin tiendas): quien conoce el viaje abierto y los guardados (`idDeViajeEnLaNube.ts`, cargado en `main.tsx`) le pone el resolutor; sin él, un id vale por sí solo (así las pruebas de Node no arrastran la app).
 */
export type IdsDeFotos = { propio: string; todos: string[] }
let resolutor: ((id: string) => IdsDeFotos) | null = null
export function ponerResolutorDeIdsDeFotos(f: (id: string) => IdsDeFotos): void {
  resolutor = f
}
export function idsDeFotosDelViaje(id: string): IdsDeFotos {
  return resolutor ? resolutor(id) : { propio: id, todos: [id] }
}
