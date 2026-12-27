/** (V130a) Para las pruebas que buscan una frase en el código: devuelve el código con cada t('clave') cambiado por su texto en español (como estaba escrito antes de pasarlo a es.js). */
import es from '../../shared/textos/idiomas/es.js'

export const conTextos = (codigo) =>
  codigo.replace(/\{?\b(?:t|tx)\('([a-z0-9_.]+)'(?:, \{[^}]*\})?\)\}?/g, (m, clave, donde, todo) => {
    const v = es[clave]
    if (typeof v !== 'string') return m
    const atributo = m.startsWith('{') && m.endsWith('}')
    if (!atributo) return JSON.stringify(v)
    return todo[donde - 1] === '=' ? JSON.stringify(v) : v
  })
