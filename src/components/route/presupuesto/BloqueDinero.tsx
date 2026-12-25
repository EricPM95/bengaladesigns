import type { ReactNode } from 'react'
import { CampoPrecio } from '../../ui/CampoPrecio'
import { ESTILO_PREGUNTA, PersonasCuadradas, type PersonaElegible } from '../../ui/PersonasCuadradas'
import { formatoImporte, type Importe } from '../../../lib/dinero'
import { ayudaQuienVa, PREGUNTA_QUIEN_VA, type CosaReservada } from '../../../lib/quienVa'
import { nombreVisible } from '../../../lib/nombrePersona'

/**
 * EL BLOQUE DEL DINERO DE TODAS LAS HOJAS (Tanda 10N10 §6). El mismo orden en todas: 2) «¿Para quién…?» → 3) «¿Cuánto ha costado en total?» (con su moneda) → 4) «¿Quién lo ha pagado?» → 5) la línea pequeña de a dónde va el dinero.
 * (1, qué es, y 6, el botón, los pone cada hoja alrededor.) Es presentacional: la hoja guarda el estado (`paraQuien`, `pagadoPor` y el precio de `usePrecioEditable`) y lo pasa por props.
 *
 *   <BloqueDinero tipo="vuelo" personas={…} yoId={…} paraQuien={…} onParaQuien={…} precio={usePrecioEditable(…)} pagadoPor={…} onPagadoPor={…} cuenta="conjunta" permiso="admin" nombreAdmin="Eric" />
 *
 * Reglas (apartado 6 del prompt):
 *   · `solo` (viajando solo): ninguna pregunta de personas, solo el precio.
 *   · `tipo="gasto"`: sin «¿Para quién…?» (va a la pestaña desde la que se abre); en `cuenta="grupo"` la opción pequeña «Solo para algunos» abre los nombres.
 *   · «¿Quién lo ha pagado?» solo si es para más de uno y hay precio; cuadrados más grandes.
 *   · Línea pequeña: «90 € cada uno · Va a la cuenta conjunta» · «Va a Mi cuenta» + «Solo lo ves tú» · «Se lo enviamos a Eric» (quien solo recomienda). (V116b) Quien edita no lleva segunda línea.
 */
export type TipoDeHoja = 'vuelo' | 'alojamiento' | 'entradas' | 'freetour' | 'excursion' | 'coche' | 'gasto'
export type CuentaComun = 'conjunta' | 'grupo'

/** (V120b §3) «¿Quién va en este vuelo?», «¿Quién se aloja aquí?», «¿Quién va?»… (los textos, en `lib/quienVa.ts`). */
export function preguntaParaQuien(tipo: TipoDeHoja): string | null {
  return tipo === 'gasto' ? null : PREGUNTA_QUIEN_VA[tipo]
}

/** El título de la hoja de un gasto suelto según la pestaña desde la que se abre. */
export function tituloAnadirGasto(pestana: 'mia' | CuentaComun | 'total'): string {
  if (pestana === 'mia') return 'Añadir a Mi cuenta'
  if (pestana === 'grupo') return 'Añadir a la cuenta del grupo'
  if (pestana === 'conjunta') return 'Añadir a la cuenta conjunta'
  return 'Añadir gasto'
}

export const nombreDeCuenta = (cuenta: CuentaComun): string => (cuenta === 'grupo' ? 'la cuenta del grupo' : 'la cuenta conjunta')

/** Las dos líneas pequeñas de debajo: la de a dónde va el dinero y, si hace falta, la segunda («Solo lo ves tú», «Se lo enviamos a Eric»…). Pura, para las pruebas. */
export function lineasDeDestino(a: { solo: boolean; marcados: readonly string[]; yoId: string | null; precio: Importe | null; cuenta: CuentaComun; permiso: 'admin' | 'editar' | 'recomendar'; nombreAdmin: string; /** (V120b §3) Los niños marcados no pagan. */ ninos?: ReadonlySet<string>; /** Nombre de quien lo ha pagado. */ pagador?: string | null }): string[] {
  if (a.solo) return []
  const soloYo = Boolean(a.yoId) && a.marcados.length === 1 && a.marcados[0] === a.yoId
  // (V120b §3) Para una sola persona: «Pagado por ALI · 120 €».
  if (a.marcados.length === 1 && a.precio && a.pagador) return soloYo ? [`Pagado por ${a.pagador} · ${formatoImporte(a.precio)}`, 'Solo lo ves tú'] : [`Pagado por ${a.pagador} · ${formatoImporte(a.precio)}`]
  if (soloYo) return ['Va a Mi cuenta', 'Solo lo ves tú']
  const adultos = a.marcados.filter((id) => !a.ninos?.has(id)).length
  const hayNinos = adultos < a.marcados.length
  const n = Math.max(adultos || a.marcados.length, 1)
  const cada = a.precio && a.marcados.length > 1 && n >= 1 ? `${formatoImporte({ amount: Math.round((a.precio.amount / n) * 100) / 100, currency: a.precio.currency })} ${hayNinos ? 'cada adulto' : 'cada uno'} · ` : ''
  const primera = `${cada}Va a ${nombreDeCuenta(a.cuenta)}`
  // (V116b) Nada de «Entra directo en el presupuesto».
  return a.permiso === 'recomendar' ? [primera, `Se lo enviamos a ${nombreVisible(a.nombreAdmin) || 'el administrador'}`] : [primera]
}

/** El texto del botón de abajo: quien solo recomienda y apunta algo para varios, «Enviar a Eric»; si no, el de cada hoja (`normal`: «Guardar el vuelo», «Añadir gasto»…). */
export function textoDelBoton(a: { normal: string; solo: boolean; marcados: readonly string[]; yoId: string | null; permiso: 'admin' | 'editar' | 'recomendar'; nombreAdmin: string }): string {
  const soloYo = Boolean(a.yoId) && a.marcados.length === 1 && a.marcados[0] === a.yoId
  if (a.solo || soloYo || a.permiso !== 'recomendar') return a.normal
  return `Enviar a ${nombreVisible(a.nombreAdmin) || 'el administrador'}`
}

interface EstadoPrecio {
  texto: string
  setTexto: (texto: string) => void
  moneda: string
  setMoneda: (moneda: string) => void
  opciones: { codigo: string; etiqueta: string }[]
  importe: Importe | null
}

export function BloqueDinero({
  tipo,
  solo = false,
  personas,
  yoId,
  paraQuien,
  onParaQuien,
  precio,
  pagadoPor,
  onPagadoPor,
  cuenta = 'conjunta',
  permiso = 'admin',
  nombreAdmin = '',
  soloParaAlgunos = false,
  onSoloParaAlgunos,
  destino,
  pregunta,
  sinParaQuien = false,
  sinLineas = false,
  quienSinPrecio = false,
  sinPrecio = false,
  cosa,
  notaPrecio,
  parte,
}: {
  /** (V123f) La hoja del vuelo pone «¿Quién va?» antes de las tarjetas y el dinero al final: cada parte, por separado. */
  parte?: 'quien' | 'dinero'
  /** (V121b §3 y §5) El gris de debajo del precio cuando lo propone la app. */
  notaPrecio?: string
  /** (V120b §3) Qué se reserva: decide la pregunta y el texto gris (tren, bus, ferry…). */
  cosa?: CosaReservada
  /** (V119a §5) Un tour gratis: solo «¿Para quién?»; ni precio ni quién lo ha pagado. */
  sinPrecio?: boolean
  tipo: TipoDeHoja
  /** Viajando solo: solo el precio. */
  solo?: boolean
  personas: PersonaElegible[]
  yoId: string | null
  /** Marcados en «¿Para quién…?» (en un `gasto`, quien está en «Solo para algunos»). */
  paraQuien: string[]
  onParaQuien: (id: string) => void
  precio: EstadoPrecio
  pagadoPor: string[]
  onPagadoPor: (id: string) => void
  cuenta?: CuentaComun
  permiso?: 'admin' | 'editar' | 'recomendar'
  nombreAdmin?: string
  /** Solo en `gasto` de la cuenta del grupo: «Solo para algunos» está abierto. */
  soloParaAlgunos?: boolean
  onSoloParaAlgunos?: (abierto: boolean) => void
  /** Sustituye las líneas pequeñas de destino (por si la hoja tiene un caso especial). */
  destino?: ReactNode
  pregunta?: string
  /** (V45 §4) La hoja ya preguntó «¿A qué cuenta lo sumamos?»: aquí no vuelve a salir «¿Para quién…?». */
  sinParaQuien?: boolean
  /** (V45 §4) Sin las líneas pequeñas en gris («Va a Mi cuenta», «Solo lo ves tú»). */
  sinLineas?: boolean
  /** (V45/V46) «¿Quién la ha pagado?» sale con la cuenta conjunta aunque el precio aún no se haya escrito (el paso «Casi lista» de las entradas y excursiones). */
  quienSinPrecio?: boolean
}) {
  const textoPregunta = pregunta ?? (cosa ? PREGUNTA_QUIEN_VA[cosa] : preguntaParaQuien(tipo))
  const ninos = new Set(personas.filter((p) => p.nino).map((p) => p.id))
  const esGasto = tipo === 'gasto'
  // Los marcados reales: en un gasto sin «Solo para algunos», es para todos; en «Mi cuenta» (cuenta no común) no se pregunta nada.
  const marcados = esGasto && !soloParaAlgunos ? personas.map((p) => p.id) : paraQuien
  const hayPrecio = precio.importe !== null
  // (V45 §4) En la hoja de dos pasos, con la cuenta conjunta o del grupo, «¿Quién la ha pagado?» sale siempre (con todos los viajeros), aunque el precio aún no se haya escrito.
  const unoSoloOtro = marcados.length === 1 && marcados[0] !== yoId
  const variosYPrecio = !sinPrecio && !solo && (marcados.length > 1 || unoSoloOtro) && (hayPrecio || quienSinPrecio)
  const pagador = personas.filter((p) => pagadoPor.includes(p.id)).map((p) => p.nombre || 'Alguien').join(' y ')
  const lineas = lineasDeDestino({ solo, marcados, yoId, precio: precio.importe, cuenta, permiso, nombreAdmin, ninos, pagador })
  // Quién puede haber pagado: los que van; si solo va otra persona (o solo niños), cualquiera del viaje.
  const puedenPagar = unoSoloOtro || marcados.every((id) => ninos.has(id)) ? personas : personas.filter((p) => marcados.includes(p.id) || pagadoPor.includes(p.id))
  return (
    <div className="flex flex-col gap-5" data-bloque-dinero={tipo} data-bloque-parte={parte}>
      {parte !== 'dinero' && !solo && !esGasto && textoPregunta && !sinParaQuien && (
        <div className="flex flex-col gap-2.5" data-para-quien-cuadrados>
          <span style={ESTILO_PREGUNTA}>{textoPregunta}</span>
          <PersonasCuadradas enLinea personas={personas} marcados={paraQuien} onAlternar={onParaQuien} datos="para-quien" etiqueta={textoPregunta} />
          {personas.length > 1 && <AyudaQuienVa cosa={cosa ?? (tipo as CosaReservada)} />}
        </div>
      )}
      {parte !== 'quien' && !sinPrecio && <CampoPrecio estado={precio} etiqueta={tipo === 'alojamiento' || tipo === 'entradas' || tipo === 'freetour' || tipo === 'excursion' ? 'Precio' : '¿Cuánto ha costado en total?'} ayuda={notaPrecio ? notaPrecio : tipo === 'vuelo' ? 'Solo entre los que van.' : cosa === 'seguro' ? 'Lo que costó el seguro entero.' : undefined} />}
      {parte !== 'quien' && !solo && esGasto && cuenta === 'grupo' && (
        <div className="flex flex-col gap-2.5" data-solo-para-algunos>
          <button type="button" onClick={() => onSoloParaAlgunos?.(!soloParaAlgunos)} aria-expanded={soloParaAlgunos} className="self-start text-[13px] font-semibold underline underline-offset-2" style={{ color: '#6F4E37' }}>
            Solo para algunos
          </button>
          {soloParaAlgunos && <PersonasCuadradas personas={personas} marcados={paraQuien} onAlternar={onParaQuien} datos="solo-para-algunos" etiqueta="Solo para algunos" />}
        </div>
      )}
      {parte !== 'quien' && variosYPrecio && (
        <div className="flex flex-col gap-2.5" data-quien-lo-ha-pagado>
          <span style={ESTILO_PREGUNTA}>{quienSinPrecio ? '¿Quién la ha pagado?' : '¿Quién lo ha pagado?'}</span>
          <PersonasCuadradas personas={puedenPagar.map((p) => ({ ...p, desactivada: p.nino }))} marcados={pagadoPor} onAlternar={onPagadoPor} enLinea datos="pagado" etiqueta={quienSinPrecio ? '¿Quién la ha pagado?' : '¿Quién lo ha pagado?'} />
        </div>
      )}
      {/* (V123f §2) En una reserva, sin ningún número escrito no sale: no hay nada que resumir. */}
      {parte !== 'quien' && (destino ?? (!sinLineas && (esGasto || hayPrecio) && lineas.length > 0 && <CajaDeDestino lineas={lineas} />))}
    </div>
  )
}

/** (V120b §3) El texto gris de debajo de «¿Quién va?». */
export function AyudaQuienVa({ cosa }: { cosa: CosaReservada }) {
  return (
    <span data-ayuda-quien-va style={{ font: "400 12.5px/1.4 'Geist'", color: 'rgba(28,34,48,.6)' }}>
      {ayudaQuienVa(cosa)}
    </span>
  )
}

/** (V116b, Design «Presupuesto» A) La línea de a dónde va el dinero, en su caja crema con ✓. */
export function CajaDeDestino({ lineas }: { lineas: string[] }) {
  return (
    <div className="flex items-start gap-2.5 rounded-[14px] px-3.5 py-2.5" data-linea-destino style={{ background: '#FBEFD6', border: '1px solid rgba(181,138,46,.4)', font: "400 12.5px/1.4 'Geist'", color: 'rgba(28,34,48,.7)' }}>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8A6420" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="mt-[2px] flex-none">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
      <span className="flex min-w-0 flex-col gap-0.5">
        {lineas.map((l, i) => (
          <span key={l} style={i === 0 ? { fontWeight: 600, color: '#1C2230' } : undefined}>
            {l}
          </span>
        ))}
      </span>
    </div>
  )
}
