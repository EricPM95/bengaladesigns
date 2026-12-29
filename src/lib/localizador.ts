import { leerBCBP } from './billeteLeer'
import { useAddFlowStore } from '../store/useAddFlowStore'

/** (V127b §1) El localizador es de la COMPRA: el de una tarjeta es el que va impreso en su código (y, si no, el guardado en la fila de su persona). */
export const localizadorDeLaTarjeta = (d: { codigo?: { texto?: string | null } | null; localizador?: string | null } | null | undefined): string | null =>
  (leerBCBP(d?.codigo?.texto ?? null)?.localizador ?? d?.localizador ?? '').trim().toUpperCase() || null

/** Tocar un localizador lo copia (para pegarlo en la web de la aerolínea). */
export function copiarLocalizador(localizador: string, que: 'Localizador' | 'Nº de reserva' = 'Localizador') {
  void navigator.clipboard?.writeText(localizador).catch(() => {})
  useAddFlowStore.setState({ toast: { message: `${que} copiado`, previous: null, id: Date.now(), arriba: true } })
}
