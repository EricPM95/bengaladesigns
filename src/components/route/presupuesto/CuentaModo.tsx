import { useEffect } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { esFamilia } from '../../../lib/cuentaDelViaje'
import { miPermisoAhora } from '../../../hooks/useModoInvitado'
import { ApuntarGente } from './ApuntarGente'

/**
 * (Tanda 10N10 §5a) Ya no hay botón, hoja, confirmación ni pregunta de «¿Cómo lleváis las cuentas?»: la forma de las cuentas sale sola del número de personas (`lib/cuentaDelViaje.ts`).
 * Este componente, siempre montado, solo hace una cosa: el ADMINISTRADOR apunta en la ruta cuántas personas hay (`cuentasPersonas`, que lee la base de datos, migración 0067) y, mientras son dos,
 * quiénes (`cuentaConjuntaCon`), para que al entrar una tercera persona lo apuntado en la cuenta conjunta se quede entre esos dos y no se reparta entre tres.
 */
export function ModoCuentasHost() {
  const gente = useViajeCompartido((s) => s.gente)
  const hayRuta = useRouteStore((s) => Boolean(s.route))
  useEffect(() => {
    // (V120g) Sin mí en la lista aún no ha llegado la gente del viaje (solo están los añadidos sin Jutrip): apuntar esos dos como «la cuenta conjunta» dejaba los vuelos fuera de mi presupuesto.
    if (!hayRuta || miPermisoAhora() !== 'admin' || !gente.some((p) => p.esYo)) return
    const ruta = useRouteStore.getState().route
    if (!ruta) return
    const ids = [...gente].sort((a, b) => Number(b.esAdmin) - Number(a.esAdmin)).map((p) => p.id)
    // Mientras son dos (y no es una familia), se apunta quiénes son; con tres o más, solo cuántos.
    useRouteStore.getState().setCuentasPersonas(gente.length, gente.length === 2 && !esFamilia(ruta) ? ids : null)
  }, [gente, hayRuta])
  // (V124g §5) Y quiénes están en las cuentas, para que quien entre después no cargue con lo de antes.
  // Solo se monta cuando hay alguien que aún no está apuntado (V36: así no pide nada a Supabase el resto del tiempo).
  const apuntados = useRouteStore((s) => s.route?.genteDeLasCuentas)
  const hayAlguienSinApuntar = gente.some((p) => !apuntados?.includes(p.id))
  const apunta = hayRuta && gente.length >= 2 && hayAlguienSinApuntar && miPermisoAhora() === 'admin' && gente.some((p) => p.esYo)
  return apunta ? <ApuntarGente /> : null
}
