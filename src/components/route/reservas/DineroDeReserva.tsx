import { useState } from 'react'
import { useEntradasDelGrupo } from '../../../hooks/useEntradasDelGrupo'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { usePrecioEditable } from '../../../lib/useMoneda'
import type { Importe } from '../../../lib/dinero'
import { nombreDe } from '../../../store/useViajeCompartido'
import { useRouteStore } from '../../../store/useRouteStore'
import { cuentaDelViaje } from '../../../lib/cuentaDelViaje'
import { BloqueDinero, type CuentaComun, type TipoDeHoja } from '../presupuesto/BloqueDinero'
import { esNino, type CosaReservada } from '../../../lib/quienVa'

/**
 * EL BLOQUE DEL DINERO DE LAS HOJAS DE RESERVAS (Tanda 10N10 §6 y §7): vuelo, alojamiento y entradas. Guarda el estado de «¿Para quién…?», «¿Cuánto ha costado en total?» y «¿Quién lo ha pagado?»
 * y pinta el `BloqueDinero` de Presupuesto (una sola pieza para todas las hojas). Viajando solo, solo el precio.
 *   const dinero = useDineroDeReserva({ para: [...], precio, pagado: [...] })
 *   dinero.bloque('vuelo') // el JSX
 *   dinero.paraIds / dinero.pagadoIds / dinero.precio.importe // al guardar
 */
export function useDineroDeReserva(inicial: { para?: readonly string[] | null; precio?: Importe | null; pagado?: readonly string[] | null; marcarTodos?: boolean } = {}) {
  const g = useEntradasDelGrupo()
  const permisos = usePermisosDelViaje()
  const personas = g.gente.map((p) => ({ id: p.id, nombre: nombreDe(p), nino: esNino(p) }))
  const ninos = new Set(personas.filter((p) => p.nino).map((p) => p.id))
  const adultos = g.gente.filter((p) => !ninos.has(p.id)).map((p) => p.id)
  const route = useRouteStore((s) => s.route)
  const laCuenta = cuentaDelViaje(g.gente.length, route?.answers?.companion)
  const solo = laCuenta === 'solo'
  const yoId = g.yoId
  const [para, setPara] = useState<string[]>(() => (inicial.para && inicial.para.length > 0 ? [...inicial.para] : inicial.marcarTodos !== false ? g.gente.map((p) => p.id) : yoId ? [yoId] : []))
  const [pagado, setPagado] = useState<string[]>(() => (inicial.pagado && inicial.pagado.length > 0 ? [...inicial.pagado] : yoId ? [yoId] : []))
  const precio = usePrecioEditable(inicial.precio ?? null)
  const alternar = (lista: string[], id: string) => (lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id])
  // (10N10 §4/§6) Cuenta común: dos personas, conjunta; tres o más, del grupo. (La regla de la familia la decide `cuentaDelViaje` del presupuesto cuando exista.)
  const cuenta: CuentaComun = laCuenta === 'grupo' ? 'grupo' : 'conjunta'
  const paraIds = solo ? (yoId ? [yoId] : []) : para.length > 0 ? para : yoId ? [yoId] : []
  // (V121b, cambia V120b §3) «¿Quién lo ha pagado?» viene SIEMPRE marcado con quien sube o añade la reserva, vaya o no; se puede cambiar. Si quien la sube es un niño, el primer adulto.
  const elegidos = pagado.filter((id) => !ninos.has(id))
  const pagadoIds = elegidos.length > 0 ? elegidos : yoId && !ninos.has(yoId) ? [yoId] : adultos.slice(0, 1)
  /** `ocupadas`: (V123d §2) quien ya tiene otro, en gris con su texto y sin marcar. */
  const bloque = (tipo: TipoDeHoja, cosa?: CosaReservada, notaPrecio?: string, ocupadas?: { ids: readonly string[]; nota: string }, /** (V123f) Solo «¿Quién va?» o solo el dinero. */ parte?: 'quien' | 'dinero') => (
    <BloqueDinero
      parte={parte}
      notaPrecio={notaPrecio}
      tipo={tipo}
      cosa={cosa}
      solo={solo}
      personas={ocupadas?.ids.length ? personas.map((p) => (ocupadas.ids.includes(p.id) ? { ...p, nota: ocupadas.nota } : p)) : personas}
      yoId={yoId}
      paraQuien={ocupadas?.ids.length ? paraIds.filter((id) => !ocupadas.ids.includes(id)) : paraIds}
      onParaQuien={(id) => setPara(alternar(paraIds, id))}
      precio={precio}
      pagadoPor={pagadoIds}
      onPagadoPor={(id) => setPagado(alternar(pagadoIds, id))}
      cuenta={cuenta}
      permiso={permisos.rol}
      nombreAdmin={g.nombreAdmin}
    />
  )
  return { bloque, solo, paraIds, pagadoIds, precio, personas, yoId, gente: g.gente, esAdmin: g.esAdmin, setPara, setPagado, permiso: permisos.rol, nombreAdmin: g.nombreAdmin }
}
