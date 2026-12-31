/**
 * (V132b §0) ¿De quién es cada página de un PDF? Se busca en su texto el nombre (con su apellido) de cada persona del viaje, en cualquier orden y sin acentos.
 * Solo se asigna si en la página sale UNA sola persona. En el móvil, sin IA ni consultas.
 */
const limpio = (t: string) => ` ${t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `

export function duenoDePagina<T extends { id: string; nombre: string | null }>(texto: string, personas: readonly T[]): T | null {
  const t = limpio(texto)
  const salen = personas.filter((p) => {
    const trozos = limpio(p.nombre ?? '').trim().split(' ').filter((x) => x.length > 1)
    return trozos.length > 0 && trozos.every((x) => t.includes(` ${x} `))
  })
  // «Ana» y «Ana López»: gana el nombre más largo si los demás están dentro de él.
  const largo = [...salen].sort((a, b) => (b.nombre ?? '').length - (a.nombre ?? '').length)[0]
  return largo && salen.every((p) => limpio(largo.nombre ?? '').includes(limpio(p.nombre ?? ''))) ? largo : null
}
