import { conLosDelCoche } from '../lib/reservaCompartida'
import { conLoCongelado, precioDeAhora, sinLosQueNoPagaron } from '../lib/salieron'
import { esNino, repartenEntre } from '../lib/quienVa'
import { useMemo } from 'react'
import { aCentimos, aportacionesDelViaje, calcularCuentas, posiblesDuplicados, type Aportacion, type Cuentas, type LineaQueEntraSola, type PosibleDuplicado } from '../lib/cuentasGrupo'
import { usePresupuesto } from '../lib/usePresupuesto'
import { useCambio } from '../lib/useMoneda'
import { MONEDA_BASE, formatearCentimosBase, useMonedaViajero } from '../lib/moneda'
import { aportacionesSinCambio, type SinCambio } from '../lib/cuentasMoneda'
import { useRouteStore } from '../store/useRouteStore'
import { useGastosCompartidos } from '../store/useGastosCompartidos'
import type { Persona } from '../store/useViajeCompartido'
import { useGastosDelViaje } from './useGastosDelViaje'
import { useLoSuyoDelViaje } from './useLoSuyoDelViaje'
import { useLoSuyo } from '../store/useLoSuyo'
import { idsConLoSuyo } from '../lib/loSuyo'
import { nombreVisible } from '../lib/nombrePersona'
import { resolverModo } from '../lib/modoCuentas'
import { cuentaDelViaje, entreSinDecir } from '../lib/cuentaDelViaje'
import { modoDelDinero } from '../lib/modoDinero'
import { gruposDePago } from '../lib/cuentaPersonal'
import { entreDeLosVuelos, gastosDeVuelos } from '../lib/vuelosDelGrupo'
import { useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { gastosDeSeguros } from '../lib/seguros'
import { useSyncStore } from '../store/useSyncStore'
import { convertir } from '../lib/dinero'

/**
 * LAS CUENTAS DEL GRUPO DEL VIAJE ABIERTO (Tanda 10N2). Solo en un viaje compartido (`compartido`): los gastos [Para todos] aceptados y las entradas del dueño reservadas para varios, repartidos entre los marcados.
 * Quien salió del viaje (o a quien quitaron) sigue en las cuentas con su nombre si puso algo o le tocaba algo.
 */
export interface CuentasDelGrupo {
  compartido: boolean
  /** (10N7) La BASE de las cuentas: siempre el euro, con el cambio del día. Lo que se enseña lo pasa `texto` a la moneda de quien mira. */
  moneda: string
  /** (10N7) Céntimos de la base → texto en la moneda del viajero («≈ 322 MXN»; en euros si es la suya o no hay cambio). */
  texto: (centimos: number) => string
  /** (10N7) La moneda con la que mira esta persona, y si lo que enseña es aproximado («≈»). */
  monedaVista: string
  aproximado: boolean
  /** (V124g §5) Lo apuntado sin decir entre quién (ids de línea). */
  sinDecir: string[]
  /** (10N7) Lo que cuenta pero está en una moneda sin cambio: no entra en las cuentas en euros, sale aparte con su moneda. */
  sinCambio: SinCambio[]
  cuentas: Cuentas
  /** Las personas que salen en las cuentas (las del viaje y quien salió con algo pendiente); `salio` marca a quien ya no está. */
  personas: (Persona & { salio: boolean })[]
  /** ¿Existe la migración 0040? Sin ella no se pueden marcar pagos. */
  puedeMarcarPagos: boolean
  nombreDe: (id: string) => string
  /** (Tanda 10N3) Todo lo que cuenta, con el alojamiento y el coche que entran solos desde RESERVAS. */
  aportaciones: Aportacion[]
  /** Lo que parece contado dos veces (un gasto [Para todos] igual que el alojamiento o el coche de RESERVAS). */
  duplicados: PosibleDuplicado[]
}

export function useCuentasDelGrupo(): CuentasDelGrupo {
  const gv = useGastosDelViaje()
  const route = useRouteStore((s) => s.route)
  const reservations = useRouteStore((s) => s.reservations)
  const pagos = useGastosCompartidos((s) => s.pagos)
  const exMiembros = useGastosCompartidos((s) => s.exMiembros)
  const cuentasOk = useGastosCompartidos((s) => s.cuentas)
  const cambio = useCambio()
  const todosLosGastos = useGastosCompartidos((s) => s.gastos)
  const gastosLeidos = useGastosCompartidos((s) => s.disponible === true)
  const { presupuesto } = usePresupuesto()
  const moneda = MONEDA_BASE
  const vista = useMonedaViajero()
  const tripId = useSyncStore((s) => s.activeTripId)
  const docsDelViaje = useDocumentosDeEntrada((s) => (s.tripId === tripId ? s.docs : null))
  const admin = gv.personas.find((p) => p.esAdmin)?.id ?? null
  useLoSuyoDelViaje()
  const grupoLoSuyo = useLoSuyo((s) => s.grupo)
  const entradasInv = useLoSuyo((s) => s.entradas)

  return useMemo(() => {
    const ids = gv.personas.map((p) => p.id)
    const modo = resolverModo(route, ids.length).modo
    // (Tanda 10N10 §5a) Lo apuntado en la cuenta conjunta de cuando eran dos se queda entre esos dos al pasar a la del grupo.
    const porDefecto = entreSinDecir(route, cuentaDelViaje(ids.length, route?.answers?.companion), ids)
    const conNombre = [
      ...gv.personas.map((p) => ({ id: p.id, nombre: nombreVisible(p.nombre) })),
      ...exMiembros.filter((e) => !ids.includes(e.id)).map((e) => ({ id: e.id, nombre: nombreVisible(e.nombre) })),
    ]
    // (V121b §1) Quien se quitó (con o sin cuenta) sigue en las cuentas con su nombre y sus gastos como estaban.
    const salieron = route?.salieron
    for (const [id, s] of Object.entries(salieron ?? {})) if (!conNombre.some((p) => p.id === id)) conNombre.push({ id, nombre: nombreVisible(s.nombre) })
    const compartido = gv.compartido || Object.keys(salieron ?? {}).length > 0
    // (Tanda 10N3) El alojamiento y el coche del administrador entran solos (los billetes de avión, no: cada uno paga el suyo).
    const entran: LineaQueEntraSola[] = []
    const vuelos = gastosDeVuelos(docsDelViaje ?? [])
    for (const l of [...(presupuesto?.bloques ?? []).flatMap((b) => b.lineas), ...(presupuesto?.ocultas ?? [])]) {
      // (V120c) Los billetes comprados aparte entran más abajo, con quién los pagó.
      if (l.aparte) continue
      if (l.abrir.tipo === 'alojamiento') entran.push({ clave: l.id, nombre: l.nombre, precio: l.sumado ? { ...l.precio, amount: l.precio.amount - l.sumado.amount } : l.precio, tipo: 'alojamiento' })
      else if (l.abrir.tipo === 'coche') entran.push({ clave: l.id, nombre: l.nombre, precio: l.precio, tipo: 'coche' })
      // (V122 §2) El seguro, como cualquier reserva.
      else if (l.abrir.tipo === 'seguro') entran.push({ clave: l.id, nombre: l.nombre, precio: l.precio, tipo: 'seguro' })
      // (Tanda 10N5 §6c) Los vuelos del administrador ahora SÍ entran (cambia lo de la 10N3): se reparten entre para quién son, sin quien ha puesto el suyo.
      else if (l.abrir.tipo === 'llegada' || l.abrir.tipo === 'vuelta') entran.push({ clave: l.id, nombre: l.nombre, precio: l.sumado ? { ...l.precio, amount: l.precio.amount - l.sumado.amount } : l.precio, tipo: 'vuelo' })
    }
    const entradaAportaciones = { gastos: gv.gastos, reservas: reservations, adminId: admin, todos: ids, porDefecto, modo, pagadoPorDe: route?.pagadoPorDe ?? null, cambio, entran, entreDe: entreDeLosVuelos(conLosDelCoche(route?.cuentasEntre, docsDelViaje, [useRouteStore.getState().rentalVehicleBooking, ...(useRouteStore.getState().otrosCoches ?? [])], route?.quienVaEn) ?? null, modo === 'conjunta', vuelos, porDefecto) ?? null, conVueloPropio: idsConLoSuyo(grupoLoSuyo, 'vuelo'), conAlojamientoPropio: idsConLoSuyo(grupoLoSuyo, 'alojamiento'), entradasDeInvitados: entradasInv }
    // (V120b §3) El precio se reparte entre los ADULTOS que van: los niños no cuentan.
    const ninos = new Set(gv.personas.filter(esNino).map((p) => p.id))
    const adultos = ids.filter((id) => !ninos.has(id))
    // (V123a §1) EL GASTO ES COPIA DEL PRECIO: lo que vale hoy cada línea (con lo que no me toca y lo mío), para que nada se quede sin su reserva.
    const lineasDeHoy = [...(presupuesto?.bloques ?? []).flatMap((b) => b.lineas), ...(presupuesto?.ocultas ?? []), ...(presupuesto?.loTuyo ?? [])]
    const precios = new Map<string, number | null>()
    for (const l of lineasDeHoy) {
      const c = convertir(l.sumado ? { ...l.precio, amount: l.precio.amount - l.sumado.amount } : l.precio, moneda, cambio)
      precios.set(l.id, c ? aCentimos(c) : null)
    }
    const hayVueloDelGrupo = Boolean(route?.arrivalPrecio ?? route?.departurePrecio)
    // (V130h §1) Lo mío es «Tu billete», nunca «Billete de …» con mi nombre.
    const deQuien = (que: string, id: string) => (id === gv.yoId ? `Tu ${que}` : `${que[0].toUpperCase()}${que.slice(1)} de ${nombreVisible(gv.personas.find((p) => p.id === id)?.nombre) || 'Alguien'}`)
    const deCadaUno: Aportacion[] = vuelos.flatMap((g) => {
      // (V123a §1) «Lo pagué yo» sin precio del grupo: ese gasto ya no existe.
      if (g.sumado && !(g.leg.startsWith('aloj-') ? precios.has(g.leg) : hayVueloDelGrupo)) return []
      const c = convertir(g.precio, moneda, cambio)
      return c && c.amount > 0 ? [{ id: `vuelo-aparte-${g.leg}-${g.personaId}`, nombre: deQuien(g.leg.startsWith('aloj-') ? 'alojamiento' : g.leg.startsWith('coche-') ? 'coche' : 'billete', g.personaId), origen: g.leg.startsWith('aloj-') ? ('alojamiento' as const) : g.leg.startsWith('coche-') ? ('coche' as const) : ('vuelo' as const), centimos: aCentimos(c), pagan: g.pagan, entre: modo === 'conjunta' ? porDefecto : g.entre }] : []
    })
    const segurosDeCadaUno: Aportacion[] = gastosDeSeguros(docsDelViaje ?? []).flatMap((g) => {
      const c = convertir(g.precio, moneda, cambio)
      return c ? [{ id: `seguro-doc-${g.personaId}`, nombre: deQuien('seguro', g.personaId), origen: 'seguro' as const, centimos: aCentimos(c), pagan: g.pagan, entre: modo === 'conjunta' ? porDefecto : g.entre }] : []
    })
    const todasLasAportaciones = conLoCongelado([...aportacionesDelViaje({ ...entradaAportaciones, moneda }), ...deCadaUno, ...segurosDeCadaUno], salieron, presupuesto ? precioDeAhora(precios, salieron, gastosLeidos ? new Set(todosLosGastos.map((g) => `gasto-${g.id}`)) : null) : undefined)
    // (V124g §1) Lo pasado a «Mi cuenta» sale de la cuenta compartida. (V124g §5) Lo apuntado sin «entre quién» antes de que entrara alguien se queda entre quienes estaban.
    const enSuCuenta = new Set(lineasDeHoy.filter((l) => l.miCuenta).map((l) => l.id))
    const fijas = route?.antesDeEntrar ?? {}
    const dicho = (a: Aportacion): boolean => {
      if (a.origen === 'gasto') return Boolean(gv.gastos.find((g) => `gasto-${g.id}` === a.id)?.entre?.length)
      if (a.origen === 'reserva') return Boolean(reservations.find((r) => `reserva-${r.id}` === a.id)?.paraQuien?.length)
      return Boolean(route?.cuentasEntre?.[a.clave ?? a.id]?.length)
    }
    const sinDecir = todasLasAportaciones.filter((a) => !dicho(a)).map((a) => a.clave ?? a.id)
    const quitados = new Set(route?.quitadosSinPagos ?? [])
    const aportaciones = todasLasAportaciones
      .filter((a) => !enSuCuenta.has(a.clave ?? a.id))
      .map((a) => (fijas[a.clave ?? a.id] && !dicho(a) ? { ...a, entre: fijas[a.clave ?? a.id] } : a))
      .map((a) => sinLosQueNoPagaron(a, quitados))
      .map((a) => (ninos.size === 0 ? a : { ...a, entre: repartenEntre(a.entre.length > 0 ? a.entre : ids, ninos, a.pagan) }))
    const sinCambio = aportacionesSinCambio(entradaAportaciones)
    // (V124g §2) «Pago compartido»: en cada grupo representa a todos quien mira; si no, quien tiene cuenta.
    const peso = (id: string) => (id === gv.yoId ? 2 : gv.personas.find((p) => p.id === id)?.sinJutrip ? 0 : 1)
    const grupos = gruposDePago(route, modoDelDinero(route) === 'parejas', ids).map((g) => [...g].sort((a, b) => peso(b) - peso(a)))
    const calculadas = compartidoVacio(compartido) ?? calcularCuentas({ aportaciones, pagos, personas: conNombre, todos: adultos, grupos })
    // (V130i §2) «Todo junto»: sin deudas en ningún sitio. Quién pagó cada cosa sigue guardado: al volver a «Cada uno lo suyo», salen.
    const cuentas = modoDelDinero(route) === 'junto' ? { ...calculadas, pendientes: [], originales: [], pendientesSueltos: [], enPaz: calculadas.hayGastos } : calculadas
    // (Alguien que ya no está y no aparece en ningún gasto no sale; si sale con algo, lleva su nombre o «Alguien».)
    const personas = cuentas.personas.map((c) => {
      const viva = gv.personas.find((p) => p.id === c.id)
      return viva ? { ...viva, salio: false } : ({ id: c.id, nombre: c.nombre || null, foto: null, esAdmin: false, salio: true } as Persona & { salio: boolean })
    })
    return { compartido, moneda, texto: (c: number) => formatearCentimosBase(c, { codigo: vista.moneda, cambio: vista.cambio }), monedaVista: vista.moneda, aproximado: vista.moneda !== MONEDA_BASE && Boolean(vista.cambio?.tasas?.[vista.moneda]), sinCambio, cuentas, personas, puedeMarcarPagos: cuentasOk, nombreDe: (id: string) => cuentas.personas.find((p) => p.id === id)?.nombre || gv.nombreDe(id), aportaciones, duplicados: posiblesDuplicados(aportaciones), sinDecir }
  }, [route?.enMiCuenta, route?.antesDeEntrar, route?.pagoCompartido, route?.modoDinero, route?.quitadosSinPagos, gv, reservations, admin, moneda, cambio, pagos, exMiembros, cuentasOk, presupuesto, route?.cuentasEntre, route?.cuentaConjuntaCon, route?.answers?.companion, route?.salieron, docsDelViaje, grupoLoSuyo, entradasInv, vista.moneda, vista.cambio, todosLosGastos, gastosLeidos])
}

/** Sin viaje compartido no se calcula nada. */
function compartidoVacio(compartido: boolean): Cuentas | null {
  return compartido ? null : { total: 0, personas: [], aPartesIguales: true, porPersona: null, pendientes: [], originales: [], grupos: [], pendientesSueltos: [], pagados: [], enPaz: false, hayGastos: false }
}
