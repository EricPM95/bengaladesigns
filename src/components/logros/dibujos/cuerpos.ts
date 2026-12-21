/**
 * (V98b, Eric) EL CÍRCULO DE CADA PIEZA, UNA A UNA. «El círculo» es el cuerpo de la pieza con su borde de metal, SIN laureles, diamantes, puntas, alas, avión, órbita, halo ni brillos
 * (en lo que no es redondo —colecciones, emblemas, escudos—, su lado más largo). Cada número es la parte que ese cuerpo ocupa del `tam` con el que se pide el dibujo, medido en la captura.
 * Antes se buscaba «el primer aro visible» en el dibujo, y en unas piezas era el halo (las moradas quedaban pequeñísimas) y en otras el borde: por eso nunca salían iguales.
 * UNA PIEZA NUEVA añade su número aquí; `pruebaV98b` mide todas en pantalla y falla si una se aparta más de un 3 %.
 */

/** Lo que mide el cuerpo de TODA pieza en las listas de «Todos mis logros» (y sus páginas de destino) y «Mi colección», a 390 px. Es `CIRCULO_IGUAL` (Chapa.tsx) × la caja de 126. */
export const CUERPO_PX = 87

/* ── Logros de viajero y exclusivos (`Chapa`) ── */
/** «Medalla Destino» (todas las familias con escalones, los de un paso y la vuelta al mundo): el aro de fuera, r 146 en un lienzo de 460. */
export const CUERPO_MEDALLA = 292 / 460
const CUERPO_DE_CHAPA: Record<string, number> = {
  doce_meses: 196 / 220,
  cuatro_estaciones: 1,
  maravillas: 336 / 340,
  tres_oro: 0.788,
  tres_diamante: 0.788,
  continentes: 0.98,
  pequenos_gigantes: 0.98,
  fundador: 0.945,
  probador: 1,
  pionero: 0.955,
}

/** El cuerpo de una chapa y cuánto hay que bajarla (en partes de `tam`) para que su cuerpo quede centrado: las 7 maravillas llevan la cinta debajo del disco. */
export function cuerpoDeChapa(logro: string, { progreso, ciudad }: { progreso?: number | string; ciudad?: string } = {}): { cuerpo: number; baja: number } {
  const baja = logro === 'maravillas' ? 30 / 340 : logro === 'continentes' || logro === 'pequenos_gigantes' ? 10 / 200 : 0
  // Las cuatro estaciones sin completar tienen el aro un poco más pequeño; la edición del año de Roma es una pieza distinta a la de los demás destinos.
  if (logro === 'cuatro_estaciones' && progreso != null && Number(progreso) < 4) return { cuerpo: 0.98, baja }
  if (logro === 'edicion_anio') return { cuerpo: /^roma$/i.test(ciudad ?? '') ? 0.93 : 0.99, baja }
  return { cuerpo: CUERPO_DE_CHAPA[logro] ?? CUERPO_MEDALLA, baja }
}

/* ── Colecciones de destino (`Insignia`) ── */
const CUERPO_DE_INSIGNIA: Record<string, number> = {
  imprescindibles: 0.9,
  pais_mas_pequeno: 0.98,
  cuatro_joyas: 0.99,
  alma_trastevere: 0.96,
  miguel_angel: 0.97,
  bernini: 0.99,
  caravaggio: 0.99,
  roma_antigua: 0.94,
  miradores: 0.97,
  plazas_y_fuentes: 0.95,
  roma_secreta: 0.99,
  lz_imprescindibles: 0.915,
  cesar_manrique: 0.81,
  tierra_de_fuego: 0.83,
  isla_a_tus_pies: 0.97,
  playas_y_charcos: 0.99,
  pueblos_con_alma: 0.94,
  entre_vinas_de_ceniza: 0.96,
}

/* ── Emblemas secretos y sitios únicos (`Emblema`) ── */
const CUERPO_DE_EMBLEMA: Record<string, number> = {
  coliseo: 0.86,
  foro_romano: 0.8,
  museos_vaticanos: 0.86,
  plaza_san_pedro: 0.8,
  basilica_san_pedro: 0.75,
  panteon: 0.75,
  fontana_de_trevi: 0.8,
  boca_de_la_verdad: 0.81,
  ojo_cerradura: 0.75,
  catacumbas: 0.75,
  plaza_de_espana: 0.79,
  castillo_de_santangelo: 0.75,
  madrugador: 0.79, // (V111h) el cristal de Madrugador ocupa más que el dibujo de antes
  nocturno: 0.72,
  // Lanzarote (el id de los datos y el del dibujo, que lleva «lz_»)
  lz_madrugador: 0.753, // (V112f) el de Lanzarote ahora también es de cristal (antes 0,72): su cuerpo mide 87 px en las listas
  timanfaya: 0.8,
  jameos: 0.8,
  cueva_de_los_verdes: 0.8,
  mirador_del_rio: 0.86,
  fundacion_manrique: 0.75,
  el_golfo: 0.8,
  la_geria: 0.75,
  la_graciosa: 0.81,
  papagayo: 0.88,
  atardecer_atlantico: 0.72,
  jameos_del_agua: 0.8,
  fundacion_cesar_manrique: 0.75,
  // Sitios únicos
  pompeya: 1,
}

/** «Escudo dorado»: el escudo mide de alto 1,02 veces su `tam`. */
const CUERPO_DE_ESCUDO = 1.02

/** El `tam` con el que pedir cada dibujo para que su cuerpo mida `CUERPO_PX`. */
export const tamDeSelloEnLista = (): number => CUERPO_PX
export const tamDeInsigniaEnLista = (coleccion: string): number => Math.round(CUERPO_PX / (CUERPO_DE_INSIGNIA[coleccion] ?? 0.95))
export const tamDeEmblemaEnLista = (id: string): number => Math.round(CUERPO_PX / (CUERPO_DE_EMBLEMA[id] ?? CUERPO_DE_EMBLEMA[id.replace(/^lz_/, '')] ?? 0.8))
export const TAM_DE_ESCUDO_EN_LISTA = Math.round(CUERPO_PX / CUERPO_DE_ESCUDO)
