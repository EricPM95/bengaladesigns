/**
 * (V130a) LOS TEXTOS DE LA APP, EN UN SOLO SITIO. Propio y ligero (sin librería): lo usan la app y el servidor, y vale igual en la web y en las apps nativas.
 * El español (`idiomas/es/`, un archivo por apartado) es el original. Cada texto tiene un nombre por zona (`perfil.ajustes.mi_cuenta`), huecos entre llaves (`{destino}`) y, si cuenta cosas,
 * formas de plural (`{ one: '1 noche', other: '{n} noches' }`, con `n`). Otro idioma = `idiomas/<código>.json` (lo mira `scripts/idiomas/comparar.mjs`) y su línea en IDIOMAS.
 * Sin React ni red.
 */
/** Los idiomas publicados: hoy solo el español. */
export const IDIOMAS = { es: { textos: {}, locale: 'es-ES' } }

/** Cada apartado de textos se apunta al cargarse (`idiomas/es/<apartado>.js`): así solo viaja con la pantalla que lo usa. */
export function registrar(codigo, textos) {
  Object.assign(IDIOMAS[codigo].textos, textos)
  return textos
}

/** El idioma del móvil si lo tenemos; si no, español. */
export function idiomaDelMovil(preferidos) {
  for (const p of preferidos ?? []) {
    const codigo = String(p).toLowerCase()
    const hay = IDIOMAS[codigo] ? codigo : IDIOMAS[codigo.split('-')[0]] ? codigo.split('-')[0] : null
    if (hay) return hay
  }
  return 'es'
}

// (El servidor no sigue el idioma de su máquina: sin ventana, español.)
let actual = typeof window === 'undefined' ? 'es' : idiomaDelMovil(window.navigator?.languages)

export const idiomaActual = () => actual
export const ponerIdioma = (codigo) => {
  actual = IDIOMAS[codigo] ? codigo : 'es'
}
/** El código de formato de `Intl` del idioma actual. */
export const locale = () => IDIOMAS[actual].locale

/** El texto de `clave` con sus huecos puestos. Sin traducción, el español; sin la clave, la propia clave (la prueba no deja que pase). */
export function t(clave, datos) {
  let valor = IDIOMAS[actual].textos[clave] ?? IDIOMAS.es.textos[clave]
  if (valor === undefined) return clave
  if (typeof valor === 'object') valor = valor[new Intl.PluralRules(locale()).select(Number(datos?.n))] ?? valor.other
  return datos ? valor.replace(/\{(\w+)\}/g, (hueco, k) => (k in datos ? String(datos[k]) : hueco)) : valor
}

export const numero = (n, opciones) => new Intl.NumberFormat(locale(), opciones).format(n)
export const moneda = (n, divisa, opciones) => new Intl.NumberFormat(locale(), { style: 'currency', currency: divisa, ...opciones }).format(n)
export const fecha = (cuando, opciones) => new Intl.DateTimeFormat(locale(), opciones).format(cuando)
/** «lunes»… (0 = domingo), sin escribirlo a mano. */
export const diaDeLaSemana = (d, estilo = 'long') => fecha(new Date(Date.UTC(2023, 0, 1 + d, 12)), { weekday: estilo, timeZone: 'UTC' })
