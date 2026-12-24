// (V120b §1) Los nombres de las personas se ENSEÑAN SIEMPRE EN MAYÚSCULAS, en toda la app («eric» → «ERIC»). Solo al enseñarlos: el nombre se guarda tal como lo escribió la persona.
export function nombreVisible(nombre) {
  if (typeof nombre !== 'string') return ''
  return nombre.trim().replace(/\s+/g, ' ').toLocaleUpperCase('es')
}
