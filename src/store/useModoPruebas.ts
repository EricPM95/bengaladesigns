import { create } from 'zustand'

/**
 * «MODO VIAJES DE PRUEBA» (V92b, solo para el administrador). Lo decide SIEMPRE el servidor: `GET /api/pase/sin-pase` dice `modo_pruebas: true` solo a una cuenta de administrador que lo encendió en el panel
 * (se guarda en `app_metadata` de su cuenta, sin migración; lo escribe `POST /api/admin/modo-pruebas`). Aquí solo se recuerda lo que contestó, para tres cosas del móvil: el calendario que deja días pasados
 * (`TrazoCalendar`), el «hoy» simulado y el plazo de reclamar sin los 30 días (`reclamar.ts`, `visto/fechas.ts`) y la pastilla «Modo pruebas». Que una foto o un Visto valgan sin su fecha lo decide el servidor,
 * nunca este valor: aunque alguien lo pusiera a mano en su móvil, el servidor no le dejaría nada.
 */
interface Estado {
  activo: boolean
  poner: (activo: boolean) => void
}

export const useModoPruebas = create<Estado>((set) => ({ activo: false, poner: (activo) => set({ activo }) }))

export const modoPruebasActivo = (): boolean => useModoPruebas.getState().activo
