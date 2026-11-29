/**
 * (V87, puntos 3 y 4; Eric 29-nov) QUÉ ES CADA SALIDA Y SI INCLUYE LA COMIDA O LA CENA. Funciones puras (sin React ni red), iguales para todos los destinos.
 *
 *  · `tipoDeSalida`: «dia_entero» (sale de la ciudad o de la isla, o dura más de unas 6 h: La Graciosa, Pompeya, Florencia…: el día es suyo, ninguna parada, regla V57), «media_jornada» (sale de la ciudad
 *    pero son pocas horas: Ostia Antica, Tívoli: lo de siempre, la mañana o la tarde es suya) o «actividad» (unas horas EN el destino: un Free Tour, un paseo en barco, una cata, un tour por el Vaticano: una parada más, a su hora).
 *  · `comidaIncluida`: la comida o la cena que ya lleva la salida, sin preguntar al viajero. Se mira, en este orden, en (1) lo que «Incluye» la ficha del operador (Civitatis, el mismo `GET` de la V70),
 *    (2) el archivo de la reserva que sube el viajero (su texto), (3) el nombre («… con cena», «Cena con espectáculo», «Almuerzo incluido», «Tour gastronómico»). Si no lo sabe: nada incluido (la comida o la cena sale como siempre).
 *    Una comida incluida quita la comida de la app de ese día; una cena incluida, la cena; la otra sigue saliendo.
 */

/** Sin tildes ni mayúsculas: lo que se compara siempre. */
const limpio = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const HORAS_DIA_ENTERO = 6

/**
 * @param {{ horas?: number|null, saleDeLaCiudad?: boolean|null }} datos `horas` = lo que dura de puerta a puerta (si se sabe); `saleDeLaCiudad` = va a otra ciudad o isla.
 * @returns {'dia_entero'|'media_jornada'|'actividad'}
 */
export function tipoDeSalida({ horas = null, saleDeLaCiudad = null } = {}) {
  const h = Number.isFinite(Number(horas)) && horas !== null ? Number(horas) : null
  if (h != null && h > HORAS_DIA_ENTERO) return 'dia_entero'
  if (saleDeLaCiudad === true) return h == null ? 'dia_entero' : 'media_jornada'
  return 'actividad'
}

const NIEGA = /\b(sin|no incluye|no incluida|no incluido|no incluyen|aparte)\b[^.;,]{0,20}\b(cena|almuerzo|comida)\b|\b(cena|almuerzo|comida)\b[^.;,]{0,14}\b(no incluid[ao]|aparte)\b/
const CENA = /\b(cena|cenas|dinner)\b/
const COMIDA = /\b(almuerzo|comida|lunch|picnic|paella|barbacoa)\b/
const GASTRO = /\b(tour gastronomico|food tour|tapas tour|ruta gastronomica|ruta de tapas|degustacion)\b/

/** Una sola frase (o varias) → qué comida lleva. `hora` («HH:MM») solo decide un «tour gastronómico» (antes de las 16:00, la comida; después, la cena). */
function dePalabras(texto, hora) {
  const t = limpio(texto)
  if (!t) return { comida: false, cena: false }
  const sin = t.replace(new RegExp(NIEGA.source, 'g'), ' ')
  let comida = COMIDA.test(sin)
  let cena = CENA.test(sin)
  if (GASTRO.test(sin) && !comida && !cena) {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(hora ?? ''))
    if (m) { if (Number(m[1]) * 60 + Number(m[2]) < 16 * 60) comida = true; else cena = true }
  }
  return { comida, cena }
}

/**
 * @param {{ incluye?: string|string[]|null, texto?: string|null, nombre?: string|null, hora?: string|null }} fuentes
 *   `incluye` = el apartado «Incluido» de la ficha del operador; `texto` = el texto leído del archivo de la reserva; `nombre` = el nombre de la salida.
 * @returns {{ comida: boolean, cena: boolean, origen: 'ficha'|'archivo'|'nombre'|null }}
 */
export function comidaIncluida({ incluye = null, texto = null, nombre = null, hora = null } = {}) {
  const lista = Array.isArray(incluye) ? incluye.join('; ') : incluye
  for (const [origen, fuente] of [['ficha', lista], ['archivo', texto], ['nombre', nombre]]) {
    const r = dePalabras(fuente, hora)
    if (r.comida || r.cena) return { ...r, origen }
  }
  return { comida: false, cena: false, origen: null }
}
