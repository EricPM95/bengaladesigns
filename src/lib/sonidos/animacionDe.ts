/**
 * (V40) DE QUÉ ANIMACIÓN DEL ESTUDIO ES UN SONIDO DE LA APP. El estudio de sonidos guarda lo de Eric por ANIMACIÓN (`data/sonidos/estudio.json`); la app pide sonidos por partitura (`sonar('emblema')`).
 * Esta función pura los une: la partitura por defecto, y para las que sirven a varias tarjetas (el emblema de Roma, el del Coliseo y el de Lanzarote; una, dos o tres colecciones a la vez; la maravilla nueva 1 y 4)
 * mira los momentos que se están enseñando, igual que las tarjetas del estudio.
 */
interface MomentoMinimo {
  tipo?: string
  id?: unknown
  destino?: unknown
  n?: unknown
  coleccion?: unknown
}
const POR_DEFECTO: Record<string, string> = {
  medalla_bronce: 'medalla_bronce',
  medalla_plata: 'medalla_plata',
  medalla_oro: 'medalla_oro',
  medalla_diamante: 'medalla_diamante',
  coleccion: 'coleccion',
  emblema: 'emblema',
  maravilla: 'maravilla',
  maravilla_nueva: 'maravilla_nueva',
  pais: 'pais',
  patrimonio: 'patrimonio',
  viajero: 'viajero',
  pedazo: 'pedazo',
  resumen_sitio: 'resumen_sitio',
  sello_pasaporte: 'sello',
  dia_completo: 'resumen_dia',
  primer_dia: 'primer_dia',
  vuelo: 'vuelo',
  oculto: 'oculto',
  exp: 'exp',
  dinero: 'dinero',
  ventana_pase: 'ventana_pase',
  tiempo_lluvia: 'tiempo_lluvia',
  tiempo_nubes: 'tiempo_nubes',
  tiempo_viento: 'tiempo_viento',
  mensaje_suave: 'mensaje_suave',
  mensaje_urgente: 'mensaje_urgente',
  notificacion: 'notificacion',
  vuelta_mundo: 'vuelta_mundo',
  vuelta_completa: 'vuelta_completa',
  tu_mundo: 'tu_mundo',
  llega_destino: 'llega_destino',
  antes_viaje: 'antes_viaje',
  pasaporte_abre: 'pasaporte_abre',
  mapa_pins: 'mapa_pins',
  nivel: 'nivel',
  rango: 'rango',
  oculto_brilla: 'oculto_brilla',
  oculto_mas_cerca: 'oculto_mas_cerca',
  dorado: 'dorado',
  coleccion_dorados: 'coleccion_dorados',
  vuelta_viaje: 'vuelta_viaje',
  aviso_abajo: 'aviso_abajo',
  aviso_arriba: 'aviso_arriba',
  hoja_visto: 'hoja_visto',
  sorteo: 'sorteo',
  exclusivo_fundador: 'exclusivo_fundador',
  exclusivo_cero: 'exclusivo_cero',
  exclusivo_huellas: 'exclusivo_huellas',
  exclusivo_anio: 'exclusivo_anio',
  visto: 'visto',
  aviso: 'aviso',
  fuegos: 'fuegos',
}
/** La escena (la película de un emblema) sigue con la animación que ya suena: no tiene tarjeta propia. */
export function animacionDe(sonido: string, momentos: MomentoMinimo[] = []): string | null {
  if (sonido === 'escena') return null
  if (sonido === 'emblema') {
    const e = momentos.find((m) => m.tipo === 'emblema')
    if (e?.id === 'coliseo') return 'emblema_maravilla'
    if (e?.destino === 'lanzarote') return 'emblema_lanzarote'
    return 'emblema'
  }
  if (sonido === 'coleccion') return momentos.some((m) => m.tipo === 'coleccion' && m.id === 'imprescindibles') ? 'coleccion_imprescindibles' : 'coleccion'
  // (V86f) Las tarjetas «dos / tres colecciones a la vez» del estudio se quitaron; queda UNA, «Gemas nuevas (varias a la vez)» (V91).
  // (V98) Varias gemas a la vez (la pantalla de gemas con más de una colección que suma) suenan con SU sonido, el de «Gemas nuevas (varias a la vez)»; la gema sola sigue con «Gema que entra en su círculo».
  if (sonido === 'pedazo') return momentos.filter((m) => m.tipo === 'suma').length > 1 ? 'pedazo_varias' : 'pedazo'
  if (sonido === 'maravilla_nueva') return momentos.some((m) => m.tipo === 'maravilla' && Number(m.n ?? 0) === 4) ? 'maravilla_nueva_cuatro' : 'maravilla_nueva'
  return POR_DEFECTO[sonido] ?? null
}
/** Los que suenan sueltos, sin quedarse con la animación (el estudio vuelve a lo de antes): no cambian lo que se está enseñando. */
export const SONIDOS_EFIMEROS = ['vuelo', 'visto', 'aviso', 'dinero', 'aviso_abajo', 'aviso_arriba', 'hoja_visto', 'sorteo', 'exclusivo_fundador', 'exclusivo_cero', 'exclusivo_huellas', 'exclusivo_anio', 'tiempo_lluvia', 'tiempo_nubes', 'tiempo_viento', 'mensaje_suave', 'mensaje_urgente', 'notificacion', 'tu_mundo', 'llega_destino', 'antes_viaje', 'pasaporte_abre', 'mapa_pins', 'ventana_pase']
