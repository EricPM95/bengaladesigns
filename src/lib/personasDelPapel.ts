/**
 * (V133c §2) CUÁNTAS PERSONAS dice el TEXTO de un papel con un solo QR. Gratis, en el móvil. Si el papel no lo dice claro, null (y no se pregunta nada).
 */
const CADA_TIPO = 'adult[oa]s?|adults?|adulti|niñ[oa]s?|ninos?|child(?:ren)?|bambin[io]|bambine|menor(?:es)?|reducid[oa]s?|ridott[oi]|beb[eé]s?|infants?|senior(?:s)?|estudiantes?'
const GENTE = 'personas?|persone|people|persons?|pax|participantes?|participants?|partecipanti|viajeros?|passengers?|pasajeros?|plazas?|visitantes?|visitors?'

const valido = (n: number): number | null => (n >= 1 && n <= 30 ? n : null)

export function personasDelPapel(texto: string | null | undefined): number | null {
  if (!texto) return null
  const t = ` ${texto.replace(/\s+/g, ' ')} `.toLowerCase()
  // «Para 4 personas», «4 personas», «Personas: 4».
  const total =
    t.match(new RegExp(`(?<![\\d.,/:])(\\d{1,2}) ?(?:x )?(?:${GENTE})(?![a-zñ])`)) ??
    t.match(new RegExp(`(?:${GENTE}|n[ºo°.]{1,2} de (?:${GENTE})) ?[:=] ?(\\d{1,2})(?![\\d.,/:€])`))
  if (total) return valido(Number(total[1]))
  // «2 x Adulto», «2 adultos», «Niños: 1»: se suman.
  let suma = 0
  // «Adultos: 2 Niños: 2» (rótulo y número) va antes que «2 adultos», para no leer el número del de al lado.
  for (const m of t.matchAll(new RegExp(`(?:${CADA_TIPO}) ?[:=] ?(\\d{1,2})(?![\\d.,/:€])`, 'g'))) suma += Number(m[1])
  if (!suma) for (const m of t.matchAll(new RegExp(`(?<![\\d.,/:€])(\\d{1,2}) ?(?:x |× )?(?:entradas? |billetes? )?(?:${CADA_TIPO})(?![a-zñ])`, 'g'))) suma += Number(m[1])
  if (!suma) for (const m of t.matchAll(new RegExp(`(?:${CADA_TIPO}) ?(?:x|×) ?(\\d{1,2})(?![\\d.,/:€])`, 'g'))) suma += Number(m[1])
  return suma ? valido(suma) : null
}
