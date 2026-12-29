/** (V130l §3; Design 19) La fila «¿Quién debe a quién?»: primero lo mío. Puro. */
import { ladoDe } from './frasesDeCuentas'
import { juntarNombres } from './cuentaPersonal'

export interface ResumenDeDeudas {
  variante: 'en-paz' | 'debes' | 'te-deben' | 'ambos' | 'grupo'
  partes: { texto: string; tono: 'debes' | 'te-deben' | 'grupo' }[]
  /** Las personas cuyas caras van a la derecha. */
  caras: string[]
}

export function resumenDeDeudas(
  cuentas: { pendientes: readonly { deudorId: string; acreedorId: string; centimos: number }[]; grupos: readonly (readonly string[])[] },
  yoId: string | null,
  nombreDe: (id: string) => string,
  texto: (centimos: number) => string,
): ResumenDeDeudas {
  const { pendientes } = cuentas
  if (pendientes.length === 0) return { variante: 'en-paz', partes: [], caras: [] }
  const miLado = yoId ? ladoDe(cuentas, yoId) : []
  const enPareja = miLado.length > 1
  const debo = pendientes.filter((x) => miLado.includes(x.deudorId))
  const meDeben = pendientes.filter((x) => miLado.includes(x.acreedorId))
  const suma = (l: typeof debo) => l.reduce((t, x) => t + x.centimos, 0)
  const otros = (ids: string[]) => [...new Set(ids.flatMap((id) => ladoDe(cuentas, id)))].filter((id) => !miLado.includes(id))
  const acreedores = [...new Set(debo.map((x) => ladoDe(cuentas, x.acreedorId)[0]))]
  const deudores = [...new Set(meDeben.map((x) => ladoDe(cuentas, x.deudorId)[0]))]
  const caras = otros([...debo.map((x) => x.acreedorId), ...meDeben.map((x) => x.deudorId)])
  const nombre = (id: string) => juntarNombres(ladoDe(cuentas, id).map(nombreDe))
  const tuDebes = enPareja ? 'Debéis' : 'Debes'
  if (debo.length && meDeben.length) return { variante: 'ambos', partes: [{ texto: `${tuDebes} ${texto(suma(debo))}`, tono: 'debes' }, { texto: `${enPareja ? 'Os deben' : 'Te deben'} ${texto(suma(meDeben))}`, tono: 'te-deben' }], caras }
  if (debo.length) return { variante: 'debes', partes: [{ texto: acreedores.length === 1 ? `${tuDebes} ${texto(suma(debo))} a ${nombre(acreedores[0])}` : `${tuDebes} ${texto(suma(debo))} a ${caras.length} personas`, tono: 'debes' }], caras }
  if (meDeben.length) {
    const uno = deudores.length === 1 && ladoDe(cuentas, deudores[0]).length === 1
    return { variante: 'te-deben', partes: [{ texto: uno ? `${nombre(deudores[0])} ${enPareja ? 'os' : 'te'} debe ${texto(suma(meDeben))}` : `${enPareja ? 'Os deben' : 'Te deben'} ${texto(suma(meDeben))} · ${caras.length} personas`, tono: 'te-deben' }], caras }
  }
  const n = pendientes.length
  return { variante: 'grupo', partes: [{ texto: `${enPareja ? 'Vosotros estáis' : 'Tú estás'} en paz · ${n} ${n === 1 ? 'pago pendiente' : 'pagos pendientes'} en el grupo`, tono: 'grupo' }], caras: otros(pendientes.flatMap((x) => [x.deudorId, x.acreedorId])) }
}
