/**
 * (V127a §2) UNA SOLA REGLA para subir tarjetas de embarque, venga de una fila, del botón de abajo o de la tarjeta en grande: cada tarjeta va a su persona por el nombre (solo personas de este viaje).
 * Pura (sin React ni almacenes). Sin consultas.
 */
import type { Persona } from '../store/useViajeCompartido'
import { nombreDeBCBP, nombreDePila } from './billetesDelGrupo'
import { duenoDeLaTarjeta, nombreAjenoEnTarjeta } from './papelDelViaje'

/** «Persona 2», «Adulto 1», «Niño 1» o sin nombre: no hay con qué comparar. */
export const sinNombreDeVerdad = (nombre: string | null | undefined) => !(nombre ?? '').trim() || /^(adulto|niño|persona)\s+\d+$/i.test((nombre ?? '').trim())

export interface ReparteTarjetas<C> {
  puestas: { id: string; codigo: C }[]
  /** La que iba a la fila `de` y es de otra persona: se ha puesto en `a` (lleva [Deshacer]). */
  movidas: { de: string; a: string; codigo: C }[]
  /** Del viaje, pero no va en este vuelo. */
  noVan: { id: string; codigo: C }[]
  /** El nombre no es de nadie del viaje: no se guarda. */
  ajenas: string[]
  /** (V129y §3) Las que no son de nadie del viaje, con su código: se pregunta por cada una. */
  sueltas: { codigo: C; nombre: string | null }[]
}

export function asignarTarjetas<C extends { texto: string | null }>(
  codigos: readonly C[],
  a: { gente: readonly Persona[]; van: readonly string[]; pedido: string | null; apodos: Record<string, string>; conTarjeta: (id: string) => boolean; tripId: string | null },
): ReparteTarjetas<C> {
  const r: ReparteTarjetas<C> = { puestas: [], movidas: [], noVan: [], ajenas: [], sueltas: [] }
  const usados = new Set<string>()
  const persona = (id: string | null) => a.gente.find((p) => p.id === id) ?? null
  const libre = (id: string) => !usados.has(id)
  const poner = (id: string, codigo: C) => {
    usados.add(id)
    r.puestas.push({ id, codigo })
  }
  const sinDueno: { codigo: C; nombre: string | null }[] = []
  for (const codigo of codigos) {
    const nombre = nombreDeBCBP(codigo.texto)
    const dueno = nombre ? duenoDeLaTarjeta(nombre, a.gente, a.apodos) : null
    if (!dueno) {
      sinDueno.push({ codigo, nombre })
      continue
    }
    if (!a.van.includes(dueno.id)) r.noVan.push({ id: dueno.id, codigo })
    else {
      if (a.pedido && codigos.length === 1 && dueno.id !== a.pedido) r.movidas.push({ de: a.pedido, a: dueno.id, codigo })
      poner(dueno.id, codigo)
    }
  }
  for (const { codigo, nombre } of sinDueno) {
    const pedido = persona(a.pedido)
    // En una fila: se queda ahí salvo que el nombre sea claramente de otra persona de fuera del viaje.
    if (pedido && libre(pedido.id) && (!nombre || sinNombreDeVerdad(pedido.nombre) || !nombreAjenoEnTarjeta(codigo.texto, pedido, a.tripId))) {
      poner(pedido.id, codigo)
      continue
    }
    // Sin fila, o el nombre no dice nada: la primera persona sin tarjeta y sin nombre de verdad (o, sin nombre en el código, la primera sin tarjeta).
    const hueco = a.van.find((id) => libre(id) && !a.conTarjeta(id) && (!nombre || sinNombreDeVerdad(persona(id)?.nombre)))
    if (hueco) poner(hueco, codigo)
    else {
      r.ajenas.push((nombre ?? nombreDePila(pedido) ?? '').toLocaleUpperCase('es-ES'))
      r.sueltas.push({ codigo, nombre })
    }
  }
  return r
}

export type PapelDelBoton = 'tarjeta' | 'billete' | 'entrada'

/** (V129a §1) Debajo del botón, cuando van 2 personas o más. */
export const LINEA_DE_GOLPE = 'Desde aquí puedes subirlas todas de golpe.'
export const LINEA_DE_GOLPE_BILLETES = 'Desde aquí puedes subirlos todos de golpe.'

/** (V129a §1) El texto del botón de abajo: dice lo que falta. `null`: no falta ninguna y no sale. */
export function textoBotonTarjetas(total: number, faltan: readonly { nombre: string; yo: boolean }[], papel: PapelDelBoton): { texto: string; nota?: string } | null {
  const una = { tarjeta: 'tarjeta de embarque', billete: 'billete', entrada: 'entrada' }[papel]
  const varias = { tarjeta: 'tarjetas de embarque', billete: 'billetes', entrada: 'entradas' }[papel]
  const masculino = papel === 'billete'
  if (faltan.length === 0) return null
  if (total <= 1) return { texto: `Sube tu ${una}` }
  const nota = masculino ? LINEA_DE_GOLPE_BILLETES : LINEA_DE_GOLPE
  if (faltan.length === total) return { texto: `Sube ${masculino ? 'todos los' : 'todas las'} ${varias}`, nota }
  if (faltan.length > 1) return { texto: `Faltan ${faltan.length} ${varias}`, nota }
  return { texto: faltan[0].yo ? `Falta tu ${una}` : `Falta ${masculino ? 'el' : 'la'} ${una} de ${faltan[0].nombre}`, nota }
}
