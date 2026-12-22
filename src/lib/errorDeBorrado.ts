/**
 * Lo que se guarda en la consola cuando falla el borrado de un viaje (Eric, 22-dic): código, restricción y tabla del error de Supabase, SIN datos de personas
 * (ni correos, ni nombres, ni ids: el «details» de Postgres trae el valor de la clave y se quita). Sin imports de la app para poder probarlo suelto.
 */
export interface ErrorDeNube {
  code?: string | null
  message?: string | null
  constraint?: string | null
  table?: string | null
  details?: string | null
}

/** Quita de un texto lo que pueda ser de una persona: correos, ids (uuid) y lo que va entre comillas simples o dobles tras «Key». */
export function sinDatosPersonales(texto: string): string {
  return texto
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[correo]')
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '[id]')
    .replace(/Key \([^)]*\)=\([^)]*\)/g, 'Key [..]')
}

export function mensajeDeFalloAlBorrar(error: ErrorDeNube): string {
  const trozos = [`código ${error.code ?? '?'}`]
  if (error.constraint) trozos.push(`restricción ${error.constraint}`)
  if (error.table) trozos.push(`tabla ${error.table}`)
  // Solo la primera frase del mensaje (suele decir «insert or update on table "x" violates…»), limpia.
  if (error.message) trozos.push(sinDatosPersonales(error.message).slice(0, 200))
  return `No se pudo borrar el viaje: ${trozos.join(' · ')}`
}
