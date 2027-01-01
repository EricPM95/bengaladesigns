/**
 * (V113t) BILLETES EN GRUPO: un billete por persona y tramo, y TODO el viaje lo ve. Funciones PURAS (sin React ni red) sobre las filas de `documentos_de_entrada`
 * (`tipo` = vuelo | tren | bus | ferry, `refId` = 'arrival' | 'departure', `clave` = el id de la persona dueña).
 *   · La regla: cada billete es DE UNA PERSONA; cualquiera puede subir el de cualquiera; lo personal (asiento, QR, localizador…) lo manda su dueña.
 *   · Quien va en OTRO vuelo (`datos.otroVuelo`) no cuenta en el «de N» de ese tramo y sale como su propio bloque («VUELO DE ANA»).
 *   · Los nombres que no cuadran (motes) se aprenden: «Alicia García» del PDF → «Tita» del viaje (apodos guardados en el móvil, por viaje).
 */
import { conCodigo, nombreCasa, normalizarNombre, type DocumentoGuardado, type TipoDeDocumento, type TipoDeTransporteCompartido } from './entradasPorPersona'
import type { Persona } from '../store/useViajeCompartido'
import { casaConCompleto } from './nombresCompletos'

export type TramoDeBillete = 'arrival' | 'departure'

export const tipoDeTransporte = (mode: string | null | undefined): TipoDeTransporteCompartido => (mode === 'tren' ? 'tren' : mode === 'bus' ? 'bus' : mode === 'ferry' ? 'ferry' : 'vuelo')

/** El nombre de pila de una persona del viaje («Alicia»); sin nombre, «» (quien pinta pone su propia palabra). */
// (V120b) Un nombre genérico («Adulto 3», «Persona 2») va entero.
export const nombreDePila = (p: Pick<Persona, 'nombre'> | null | undefined): string => { const n = (p?.nombre ?? '').trim(); return /^(adulto|niño|persona)\s+\d+$/i.test(n) ? n : (n.split(/\s+/)[0] ?? '') }

/** (V130j) «Va en brazos»: lo que se haya marcado; sin tocar, SÍ para menos de 2 años, salvo que ya tenga asiento o tarjeta. */
export const vaEnBrazos = (doc: Pick<DocumentoGuardado, 'codigo' | 'datos'> | null | undefined, edad: number | null | undefined): boolean => doc?.datos?.enBrazos ?? (edad != null && edad < 2 && !doc?.datos?.asiento)

/** ¿Es un billete de transporte con algo que enseñar (QR, asiento…)? */
export const billeteConAlgoDelGrupo = (d: Pick<DocumentoGuardado, 'codigo' | 'localizador' | 'datos'> | null | undefined): boolean => {
  if (!d) return false
  const x = d.datos ?? {}
  return Boolean(conCodigo(d) || d.localizador || x.asiento || x.terminal || x.coche || x.embarque || x.puerta || x.equipaje || x.enBrazos)
}

export interface FilaDeLosDeCadaUno {
  persona: Pick<Persona, 'id' | 'nombre' | 'foto'> & Partial<Persona>
  doc: DocumentoGuardado | null
  /** Tiene su billete (con algo que enseñar). */
  tiene: boolean
  asiento: string | null
}

export interface BloqueDeOtroVuelo {
  /** «VY503». */
  numero: string | null
  hora: string | null
  filas: FilaDeLosDeCadaUno[]
  /** Quien abre el bloque (para el título «VUELO DE ANA»). */
  titular: string
}

/** (V127a §2) Para el botón de abajo: quiénes no tienen aún su tarjeta (el «TÚ» aparte). Puro. */
export const faltanDelTramo = (g: { yo: FilaDeLosDeCadaUno | null; losDemas: FilaDeLosDeCadaUno[] }, yoId: string | null): { nombre: string; yo: boolean }[] =>
  [...(g.yo && g.losDemas.every((x) => x.persona.id !== g.yo!.persona.id) ? [g.yo] : []), ...g.losDemas]
    .filter((f) => !f.tiene && !vaEnBrazos(f.doc, f.persona.edad))
    .map((f) => ({ nombre: (nombreDePila(f.persona) || 'esa persona').toLocaleUpperCase('es-ES'), yo: f.persona.id === yoId }))

export interface GrupoDelTramo {
  /** Mi fila (null si no sé quién soy). */
  yo: FilaDeLosDeCadaUno | null
  /** Los demás del MISMO vuelo, sin mí. */
  losDemas: FilaDeLosDeCadaUno[]
  /** Los que van en otro vuelo, agrupados por vuelo (cada uno es su propio bloque). */
  otrosVuelos: BloqueDeOtroVuelo[]
  /** Las personas del tramo (con yo; sin los de otro vuelo): el «M» de «N de M». */
  total: number
  /** Las que ya tienen su billete: el «N». */
  conBillete: number
  /** Hay más de una persona en ESE tramo: solo entonces sale la chapita «N de M». */
  hayGrupo: boolean
  /** Las personas que faltan por subir su billete, por su nombre de pila. */
  faltan: string[]
}

const asientoDe = (d: DocumentoGuardado | null): string | null => {
  const a = (d?.datos?.asiento ?? '').trim().replace(/^asiento\s*/i, '')
  return a || null
}

/**
 * La lista del tramo. `personasDelTramo`: las personas a las que cubre el vuelo del grupo (`null` = todas las del viaje).
 * Yo primero; los demás, en el orden del viaje. Las personas de otro vuelo salen del recuento y se agrupan por vuelo.
 */
export function grupoDelTramo(docs: readonly DocumentoGuardado[], gente: readonly Persona[], yoId: string | null, personasDelTramo: readonly string[] | null): GrupoDelTramo {
  const quienes = gente.filter((p) => !personasDelTramo || personasDelTramo.includes(p.id))
  const filaDe = (p: Persona): FilaDeLosDeCadaUno => {
    const doc = docs.find((d) => d.clave === p.id) ?? null
    return { persona: p, doc, // (V125e §1) En un vuelo, el ✓ de cada persona es SU TARJETA DE EMBARQUE (la reserva es un papel para todos y no marca a nadie). Quien va en brazos no lleva.
      tiene: doc?.tipo === 'vuelo' ? conCodigo(doc) || vaEnBrazos(doc, p.edad) : billeteConAlgoDelGrupo(doc) || vaEnBrazos(doc, p.edad), asiento: asientoDe(doc) }
  }
  const todas = quienes.map(filaDe)
  const enOtro = todas.filter((f) => f.doc?.datos?.otroVuelo)
  const delGrupo = todas.filter((f) => !f.doc?.datos?.otroVuelo)
  const yo = delGrupo.find((f) => f.persona.id === yoId) ?? null
  const yoEnOtro = enOtro.find((f) => f.persona.id === yoId) ?? null
  const losDemas = delGrupo.filter((f) => f.persona.id !== yoId)
  // Cada vuelo distinto (número + hora) es su propio bloque.
  const bloques: BloqueDeOtroVuelo[] = []
  for (const f of enOtro) {
    const numero = f.doc?.datos?.numero?.trim().toUpperCase() || null
    const hora = f.doc?.datos?.hora ?? null
    const claveVuelo = `${numero ?? ''}|${hora ?? ''}`
    const existente = bloques.find((b) => `${b.numero ?? ''}|${b.hora ?? ''}` === claveVuelo && (numero || hora))
    if (existente) existente.filas.push(f)
    else bloques.push({ numero, hora, filas: [f], titular: nombreDePila(f.persona) })
  }
  // (V127b §4) Quien va en brazos no cuenta: va con su adulto.
  const cuentan = delGrupo.filter((f) => !vaEnBrazos(f.doc, f.persona.edad))
  const total = cuentan.length
  const conBillete = cuentan.filter((f) => f.tiene).length
  return {
    yo: yo ?? yoEnOtro,
    losDemas,
    otrosVuelos: bloques.filter((b) => !(b.filas.length === 1 && b.filas[0].persona.id === yoId)),
    total,
    conBillete,
    hayGrupo: total > 1,
    faltan: delGrupo.filter((f) => !f.tiene).map((f) => nombreDePila(f.persona)),
  }
}

/** «3 de 4» (solo con más de una persona en el tramo). */
export const chapitaDelGrupo = (g: Pick<GrupoDelTramo, 'hayGrupo' | 'conBillete' | 'total'>): string | null => (g.hayGrupo ? `${g.conBillete} de ${g.total}` : null)

// ── Apodos: «Alicia García» (en el PDF) → «Tita» (en el viaje) ─────────────────────────────────────────────────────────────────────────

const claveApodos = (tripId: string | null) => `trazo:apodos-de-billete:v1:${tripId ?? 'local'}`
export function leerApodos(tripId: string | null): Record<string, string> {
  try {
    const crudo = window.localStorage.getItem(claveApodos(tripId))
    const o = crudo ? JSON.parse(crudo) : {}
    return o && typeof o === 'object' ? (o as Record<string, string>) : {}
  } catch {
    return {}
  }
}
/** Recuerda «este nombre del documento es esta persona» (para la próxima vez). */
export function recordarApodo(tripId: string | null, nombreDelDocumento: string, personaId: string): void {
  const n = normalizarNombre(nombreDelDocumento)
  if (!n) return
  try {
    window.localStorage.setItem(claveApodos(tripId), JSON.stringify({ ...leerApodos(tripId), [n]: personaId }))
  } catch {
    // sin almacenamiento
  }
}

export interface Acierto {
  persona: Persona | null
  /** Cómo se acertó: el nombre cuadra, lo recordado, el apellido o las iniciales (si no, `null`: «elige»). */
  como: 'nombre' | 'recordado' | 'apellido' | 'iniciales' | null
}

/** A quién pone la app un nombre de documento: nombre que cuadra → lo ya recordado → apellido único → iniciales únicas. Sin acierto seguro, «elige». */
export function acertarPersona(nombreDelDocumento: string | null | undefined, personas: readonly Persona[], recordados: Record<string, string> = {}): Acierto {
  const nombre = (nombreDelDocumento ?? '').trim()
  if (!nombre) return { persona: null, como: null }
  // (V128b §4) Primero el nombre completo; si no decide, el de siempre.
  const porCompleto = personas.filter((p) => casaConCompleto(nombre, p.completo))
  if (porCompleto.length === 1) return { persona: porCompleto[0], como: 'nombre' }
  const casan = personas.filter((p) => nombreCasa(nombre, p.nombre))
  if (casan.length === 1) return { persona: casan[0], como: 'nombre' }
  const recordada = recordados[normalizarNombre(nombre)]
  const r = recordada ? personas.find((p) => p.id === recordada) : null
  if (r) return { persona: r, como: 'recordado' }
  const palabras = normalizarNombre(nombre).split(' ').filter(Boolean)
  const apellido = palabras.length > 1 ? palabras.slice(1).join(' ') : ''
  if (apellido) {
    const porApellido = personas.filter((p) => normalizarNombre(p.nombre).split(' ').slice(1).join(' ') === apellido)
    if (porApellido.length === 1) return { persona: porApellido[0], como: 'apellido' }
  }
  const iniciales = palabras.map((w) => w[0]).join('')
  if (iniciales.length > 1) {
    const porIniciales = personas.filter((p) => normalizarNombre(p.nombre).split(' ').map((w) => w[0]).join('') === iniciales)
    if (porIniciales.length === 1) return { persona: porIniciales[0], como: 'iniciales' }
  }
  return { persona: null, como: null }
}

/** ¿El billete lleva otro nombre que el de la persona? (la línea naranja I / Y). */
export const nombreNoCuadra = (nombreDelDocumento: string | null | undefined, persona: Pick<Persona, 'nombre' | 'completo'> | null | undefined): boolean => {
  const n = (nombreDelDocumento ?? '').trim()
  if (!n || !persona?.nombre) return false
  return !nombreCasa(n, persona.nombre) && !casaConCompleto(n, persona.completo)
}

/** (Z) ¿El billete es de OTRO vuelo que el del grupo? Otro número de vuelo, u otra hora (con el mismo número no hay duda). */
export function esOtroVuelo(doc: { numero?: string | null; hora?: string | null }, grupo: { numero?: string | null; hora?: string | null }): boolean {
  const n1 = (doc.numero ?? '').replace(/\s+/g, '').toUpperCase()
  const n2 = (grupo.numero ?? '').replace(/\s+/g, '').toUpperCase()
  if (n1 && n2) return n1 !== n2
  if (doc.hora && grupo.hora) return doc.hora !== grupo.hora
  return false
}

/** (JUNTAR SOLO) Los billetes sueltos con el MISMO vuelo (mismo número y mismo día) se juntan en un billete del grupo; el resto, aparte. Pura: devuelve los ids que van juntos y los de otro vuelo. */
export function juntarPorVuelo(billetes: readonly { personaId: string; numero?: string | null; dia?: string | null }[], delGrupo: { numero?: string | null; dia?: string | null }): { juntos: string[]; aparte: { personaId: string; numero: string | null }[] } {
  const juntos: string[] = []
  const aparte: { personaId: string; numero: string | null }[] = []
  for (const b of billetes) {
    const mismoNumero = !b.numero || !delGrupo.numero || b.numero.replace(/\s+/g, '').toUpperCase() === delGrupo.numero.replace(/\s+/g, '').toUpperCase()
    const mismoDia = !b.dia || !delGrupo.dia || b.dia === delGrupo.dia
    if (mismoNumero && mismoDia) juntos.push(b.personaId)
    else aparte.push({ personaId: b.personaId, numero: b.numero ?? null })
  }
  return { juntos, aparte }
}

/** Quién falta en un tramo, para el aviso de la víspera («Falta el billete de Marta» / «Faltan los billetes de Marta y Luis»). */
export function textoDeQuienFalta(faltan: readonly string[]): string | null {
  const l = faltan.filter(Boolean)
  if (l.length === 0) return null
  if (l.length === 1) return `Falta el billete de ${l[0]}`
  return `Faltan los billetes de ${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`
}

export type { TipoDeDocumento }

/** El nombre del pasajero de una tarjeta de embarque (código BCBP: «M1GARCIA/ALICIA EABC123…» → «ALICIA GARCIA»). `null` si no es un BCBP. */
export function nombreDeBCBP(texto: string | null | undefined): string | null {
  const t = (texto ?? '').replace(/\r?\n/g, '')
  if (t.length < 22 || t[0] !== 'M' || !/^[1-9]$/.test(t[1])) return null
  const crudo = t.slice(2, 22).trim()
  if (!crudo || !crudo.includes('/')) return null
  const [apellido, nombre] = crudo.split('/')
  const limpio = (x: string) => x.replace(/\b(MR|MRS|MS|MISS|MSTR)\b/g, '').replace(/\s+/g, ' ').trim()
  const n = [limpio(nombre ?? ''), limpio(apellido)].filter(Boolean).join(' ')
  return n ? n.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase()) : null
}

/** (F) «4 de 4» de una entrada o excursión de más de una persona (cuántas ya tienen la suya). Con una sola persona, nada. */
export function chapitaDeEntradas(lista: readonly { doc: Pick<DocumentoGuardado, 'codigo'> | null }[], paraVarios: boolean): string | null {
  if (!paraVarios || lista.length < 2) return null
  return `${lista.filter((x) => conCodigo(x.doc)).length} de ${lista.length}`
}

/**
 * (V129u §2) La terminal, la hora de embarque y la puerta son del VUELO, no de una persona: de las filas de quienes van en él, la más reciente que traiga cada dato. Lo de cada persona (asiento, equipaje) no entra.
 * Quien va en otro vuelo no cuenta. Pura, sin consultas.
 */
export function loDelVueloEnLasFilas(docs: readonly DocumentoGuardado[]): { terminal: string | null; embarque: string | null; puerta: string | null; altura: string | null; localizador: string | null; codigoFuera: string | null; actualizado: string | null } {
  const salida = { terminal: null as string | null, embarque: null as string | null, puerta: null as string | null, altura: null as string | null, localizador: null as string | null, codigoFuera: null as string | null, actualizado: null as string | null }
  const filas = docs.filter((d) => !d.datos?.otroVuelo && !d.datos?.vuelo).sort((a, b) => Date.parse(b.actualizado) - Date.parse(a.actualizado))
  for (const d of filas) {
    for (const campo of ['terminal', 'embarque', 'puerta', 'altura', 'localizador', 'codigoFuera'] as const) {
      const v = ((campo === 'localizador' ? d.localizador : d.datos?.[campo]) ?? '').trim()
      if (v && !salida[campo]) {
        salida[campo] = v
        if (!salida.actualizado) salida.actualizado = d.actualizado
      }
    }
  }
  return salida
}
