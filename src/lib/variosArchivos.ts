/**
 * (V131b §1) VARIOS ARCHIVOS, UNA SOLA RESERVA. Las capturas de un correo se guardan juntas como un único documento: una miniatura (la primera página), una papelera y, al abrirlo, todo seguido hacia abajo.
 * Se guarda como `data:jutrip/varias,["data:image/jpeg…", …]`. Sin consultas. Puro salvo el lienzo del navegador.
 */
export const MARCA_VARIAS = 'data:jutrip/varias,'

export const esVarias = (url: string): boolean => url.startsWith(MARCA_VARIAS)

export function paginasDeVarias(url: string): string[] {
  try {
    const lista = JSON.parse(url.slice(MARCA_VARIAS.length))
    return Array.isArray(lista) ? lista.filter((x): x is string => typeof x === 'string' && x.startsWith('data:image/')) : []
  } catch {
    return []
  }
}

/** Junta los lienzos (una página cada uno) en un documento que no pase de `tope` caracteres: si no cabe, se hacen más pequeños. null si ni así. */
export function juntarPaginas(paginas: HTMLCanvasElement[], tope: number): string | null {
  for (const [lado, calidad] of [[1600, 0.78], [1300, 0.72], [1050, 0.66], [850, 0.6], [700, 0.5]] as const) {
    const urls = paginas.map((c) => {
      const e = Math.min(1, lado / Math.max(c.width, c.height))
      const sal = document.createElement('canvas')
      sal.width = Math.max(1, Math.round(c.width * e))
      sal.height = Math.max(1, Math.round(c.height * e))
      sal.getContext('2d')?.drawImage(c, 0, 0, sal.width, sal.height)
      return sal.toDataURL('image/jpeg', calidad)
    })
    const url = MARCA_VARIAS + JSON.stringify(urls)
    if (url.length <= tope) return url
  }
  return null
}
