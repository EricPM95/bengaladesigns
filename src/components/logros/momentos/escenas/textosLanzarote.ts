/**
 * (V112f) Los textos del final de las 11 películas de Lanzarote (los pone la app, debajo del emblema): nombre y frase como en `data/logros/lanzarote.json › emblemas`
 * (si el momento trae los del servidor, mandan esos) y el lugar, como el de Roma («Coliseo · Roma»). `pruebaV112f` vigila que nombre y frase coincidan con los datos.
 */
export const TEXTOS_DE_LANZAROTE: Record<string, { nombre: string; linea: string; lugar: string }> = {
  timanfaya: { nombre: 'El calor de la tierra', linea: 'A trece metros bajo tus pies, la tierra pasa de 600 grados.', lugar: 'Montañas del Fuego · Lanzarote' },
  jameos: { nombre: 'El lago bajo el volcán', linea: 'Aquí vive un cangrejo diminuto y ciego que solo existe en los tubos volcánicos de Lanzarote.', lugar: 'Jameos del Agua · Lanzarote' },
  cueva_de_los_verdes: { nombre: 'El secreto de la cueva', linea: 'Lo que has visto dentro, no se cuenta.', lugar: 'Cueva de los Verdes · Lanzarote' },
  mirador_del_rio: { nombre: 'Las islas de enfrente', linea: 'Desde 475 metros, La Graciosa y el archipiélago Chinijo.', lugar: 'Mirador del Río · Lanzarote' },
  fundacion_manrique: { nombre: 'Una casa en cinco burbujas', linea: 'Manrique hizo su casa en cinco burbujas de lava.', lugar: 'Fundación César Manrique · Lanzarote' },
  el_golfo: { nombre: 'El charco verde', linea: 'Una laguna verde dentro de un cráter, a un paso del mar.', lugar: 'El Golfo · Lanzarote' },
  la_geria: { nombre: 'Viñas en la ceniza', linea: 'Cada cepa en su hoyo, protegida del viento por un muro de piedra.', lugar: 'La Geria · Lanzarote' },
  la_graciosa: { nombre: 'La octava isla', linea: 'La octava isla de Canarias, reconocida en 2018.', lugar: 'La Graciosa · Lanzarote' },
  papagayo: { nombre: 'Las calas de Papagayo', linea: 'Arena dorada entre acantilados.', lugar: 'Playas de Papagayo · Lanzarote' },
  lz_madrugador: { nombre: 'Madrugador', linea: 'Lanzarote antes que nadie.', lugar: 'Lanzarote' },
  atardecer_atlantico: { nombre: 'Atardecer atlántico', linea: 'El sol se ha ido al mar.', lugar: 'Lanzarote' },
}
