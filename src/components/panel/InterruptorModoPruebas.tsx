import { useEffect, useState, type ReactNode } from 'react'
import { llamar } from '../../lib/logros'
import { useModoPruebas } from '../../store/useModoPruebas'

/**
 * (V92b) EL INTERRUPTOR «MODO VIAJES DE PRUEBA» del panel de administrador (apagado de entrada). Solo existe aquí (el panel es solo para administradores) y el servidor lo comprueba otra vez: `POST /api/admin/modo-pruebas`
 * responde 403 a quien no sea administrador. Se guarda en la cuenta (`app_metadata`, sin migración) y vale en todos los móviles de esa cuenta. Encendido: calendario con días pasados, fotos de cualquier fecha (con ubicación),
 * reclamar sin el límite de 30 días y la fecha simulada también en jutrip.app. Mientras está encendido, la app enseña una pastilla «Modo pruebas».
 * Consultas a Supabase: una al abrir el panel (la misma `GET /api/pase/sin-pase`, ~100 bytes) y una al pulsar; nada en bucle.
 */
export function InterruptorModoPruebas(): ReactNode {
  const activo = useModoPruebas((s) => s.activo)
  const poner = useModoPruebas((s) => s.poner)
  const [leido, setLeido] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  useEffect(() => {
    let vivo = true
    void llamar<{ ok: boolean; modo_pruebas?: boolean }>('/api/pase/sin-pase').then((r) => {
      if (!vivo) return
      if (r?.ok) poner(Boolean(r.modo_pruebas))
      setLeido(true)
    })
    return () => {
      vivo = false
    }
  }, [poner])
  const cambiar = async (nuevo: boolean) => {
    setAviso(null)
    const r = await llamar<{ ok: boolean; activo?: boolean }>('/api/admin/modo-pruebas', { cuerpo: { activo: nuevo } })
    if (r?.ok) poner(nuevo)
    else setAviso('No se ha podido guardar. Todo queda como estaba.')
  }
  return (
    <div data-modo-pruebas-interruptor style={{ alignSelf: 'flex-start', display: 'flex', flexDirection: 'column', gap: 2 }}>
      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minHeight: 44, cursor: 'pointer', font: "600 13px 'Geist'", color: 'rgba(28,34,48,.75)' }}>
        <input type="checkbox" role="switch" data-modo-pruebas-check checked={activo} disabled={!leido} onChange={(e) => void cambiar(e.target.checked)} style={{ width: 40, height: 24, accentColor: '#C99A44' }} />
        Modo viajes de prueba
      </label>
      <span style={{ font: "400 12px/1.4 'Geist'", color: 'rgba(28,34,48,.6)', maxWidth: 520 }}>
        {activo
          ? 'Encendido en tu cuenta: viajes con fechas pasadas, fotos de cualquier fecha (con ubicación), reclamar sin límite y la fecha simulada también aquí.'
          : 'Apagado: la app va como para cualquier viajero. Encendido solo vale en tu cuenta de administrador.'}
      </span>
      {aviso && (
        <span role="status" style={{ font: "500 12px 'Geist'", color: 'oklch(0.55 0.19 5)' }}>
          {aviso}
        </span>
      )}
    </div>
  )
}
