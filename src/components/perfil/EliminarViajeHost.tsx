import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { guardarTodasMisFotos, SEGUNDOS_PARA_DESHACER, useEliminarViaje, type DatosDeLaHoja } from '../../lib/eliminarViaje'
import { accesoLibreSabido } from '../../lib/paseEstado'
import { textoDeFotos } from '../../lib/viajesPerfil'
import { Hoja, BotonHoja } from '../ui/Hoja'
import { AvisoSobreLaBarra } from '../ui/AvisoSobreLaBarra'

/** «Ana», «Ana y Luis», «Ana, Luis y Marta». */
export function listaDeNombres(nombres: string[]): string {
  if (nombres.length <= 1) return nombres[0] ?? ''
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`
}

/**
 * LA HOJA DE ELIMINAR UN VIAJE (Tanda 10F), de las que suben desde abajo como las demás de la app (no una ventana del navegador): «¿Eliminar tu viaje a Roma?» con sus fechas, lo que se BORRA (la ruta, los días,
 * las reservas apuntadas y las fotos del viaje; con fotos, «Tienes 155 fotos en este viaje» y [Guardar en mi galería]), lo que se QUEDA (los logros, sellos y EXP, y el Pase de ese destino), los avisos que
 * hagan falta (es el viaje abierto, estás de viaje ahora mismo, también desaparece para los invitados) y [Eliminar viaje] en el rojo de los avisos importantes. Quien está invitada no lo borra para los demás:
 * su botón es [Salir de este viaje].
 */
function ContenidoDeLaHoja({ datos }: { datos: DatosDeLaHoja }) {
  const confirmar = useEliminarViaje((s) => s.confirmar)
  const cerrar = useEliminarViaje((s) => s.cerrarHoja)
  const [bajando, setBajando] = useState<{ hechas: number; total: number } | null>(null)
  const [guardadas, setGuardadas] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { viaje, fotos, invitados, esInvitado } = datos
  const fechas = [viaje.cuando, viaje.duracion].filter(Boolean).join(' · ')

  const guardarFotos = async () => {
    setError(null)
    setBajando({ hechas: 0, total: fotos ?? 0 })
    const fallo = await guardarTodasMisFotos(viaje.id, (hechas, total) => setBajando({ hechas, total }))
    setBajando(null)
    if (fallo) setError(fallo)
    else setGuardadas(true)
  }

  // (V104f, Design «Eliminar viaje» A) Dos cajas que se leen de un vistazo: en rojo lo que se pierde (cada cosa con su ✕) y en verde lo que se queda (con su ✓). Lo que de verdad se borra no ha cambiado: solo cómo se explica.
  const aviso = (texto: string, dato: string) => (
    <p data-aviso-eliminar={dato} style={{ margin: 0, padding: '9px 12px', borderRadius: 12, background: 'rgb(var(--accent-red) / .08)', font: "600 13px/1.35 'Geist'", color: 'rgb(var(--accent-red))' }}>
      {texto}
    </p>
  )
  // La pastilla naranja de arriba («Es el viaje que tienes abierto ahora», «Estás de viaje ahora mismo»).
  const pastilla = (texto: string, dato: string) => (
    <span data-aviso-eliminar={dato} style={{ alignSelf: 'flex-start', minHeight: 28, padding: '5px 11px', borderRadius: 999, background: '#FDEBD8', display: 'flex', alignItems: 'center', gap: 6, font: "600 12.5px 'Geist'", color: '#B4570F' }}>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#B4570F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
      {texto}
    </span>
  )
  const fila = (texto: string, bueno: boolean, subtexto?: string, datos?: string) => (
    <div data-fila-eliminar={datos} style={{ display: 'flex', alignItems: 'flex-start', gap: 11 }}>
      <span aria-hidden="true" style={{ flex: 'none', width: 24, height: 24, borderRadius: '50%', background: bueno ? '#1F6B3A' : '#B3263E', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
          <path d={bueno ? 'M5 12.5l4.5 4.5L19 7.5' : 'M6 6l12 12M18 6L6 18'} />
        </svg>
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ font: "600 15px/1.35 'Geist'", color: '#1C2230' }}>{texto}</span>
        {subtexto && <span style={{ font: "400 13px/1.4 'Geist'", color: '#6B6F78' }}>{subtexto}</span>}
      </span>
    </div>
  )
  const hayFotos = fotos !== null && fotos > 0

  return (
    <Hoja onCerrar={cerrar} etiqueta={esInvitado ? 'Salir del viaje' : 'Eliminar viaje'} titulo={esInvitado ? `¿Salir de tu viaje a ${viaje.destino}?` : `¿Eliminar tu viaje a ${viaje.destino}?`} datos="eliminar-viaje">
      {fechas && (
        <span data-fechas-del-viaje style={{ font: "500 13px 'Geist Mono',monospace", color: '#6B6F78', marginTop: -4 }}>
          {fechas}
        </span>
      )}
      {datos.esElAbierto && pastilla('Es el viaje que tienes abierto ahora', 'abierto')}
      {datos.esAhora && pastilla('Estás de viaje ahora mismo', 'ahora')}
      {!esInvitado && invitados.length > 0 && aviso(`También desaparece para ${listaDeNombres(invitados)}`, 'compartido')}

      <div data-se-borra style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16, borderRadius: 20, background: '#FDF1F2', border: '1px solid #F2C9CF' }}>
        <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', textTransform: 'uppercase', color: '#B3263E' }}>Se borra para siempre</span>
        {esInvitado ? fila('Este viaje, solo de tu cuenta', false, 'Para los demás el viaje sigue.') : (
          <>
            {fila('Tu ruta y tus días', false)}
            {fila('Las reservas que has apuntado', false)}
          </>
        )}
        {hayFotos && (
          <div data-fotos-del-viaje style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {fila(fotos === 1 ? "Tu foto de este viaje" : `Tus ${textoDeFotos(fotos)} de este viaje`, false)}
            {guardadas ? (
              <span data-fotos-guardadas style={{ marginLeft: 35, font: "600 13px 'Geist'", color: '#1F6B3A' }}>✓ Guardadas en tu galería</span>
            ) : (
              <button
                type="button"
                data-boton-hoja="guardar-fotos"
                onClick={() => void guardarFotos()}
                disabled={bajando !== null}
                style={{ marginLeft: 35, alignSelf: 'flex-start', minHeight: 40, padding: '0 14px', borderRadius: 999, border: '1.5px solid #C9A04A', background: '#FFFDF8', display: 'flex', alignItems: 'center', gap: 8, font: "600 14px 'Geist'", color: '#6E5018', cursor: bajando ? 'default' : 'pointer', opacity: bajando ? 0.75 : 1 }}
              >
                <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
                  <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
                </svg>
                {bajando ? `Bajando ${bajando.hechas} de ${bajando.total}…` : 'Guárdalas antes en tu galería'}
              </button>
            )}
            {error && <span style={{ marginLeft: 35, font: "500 12.5px 'Geist'", color: 'rgb(var(--accent-red))' }}>{error}</span>}
          </div>
        )}
      </div>

      <div data-se-queda style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16, borderRadius: 20, background: '#EEF6F0', border: '1px solid #BFDDC7' }}>
        <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', textTransform: 'uppercase', color: '#1F6B3A' }}>No se borra</span>
        {fila('Tus logros, medallas y EXP', true)}
        {!accesoLibreSabido() && fila(`Tu Pase ${viaje.destino}, si lo tienes`, true, `Es de ${viaje.destino}, no de este viaje: te sirve para el próximo.`, 'pase')}
      </div>

      <button
        type="button"
        onClick={() => void confirmar()}
        data-confirmar-eliminar
        style={{ height: 56, border: 'none', borderRadius: 999, background: 'rgb(var(--accent-red))', color: '#FFFFFF', font: "700 16.5px 'Geist'", cursor: 'pointer', marginTop: 4, boxShadow: '0 10px 20px -12px rgba(180,30,40,.7)' }}
      >
        {esInvitado ? 'Salir de este viaje' : 'Eliminar viaje'}
      </button>
      <BotonHoja tipo="secundario" onClick={cerrar} datos="cancelar-eliminar">
        Cancelar
      </BotonHoja>
    </Hoja>
  )
}

/** El aviso de abajo: «Viaje eliminado» con [Deshacer] unos segundos (o el error, sin [Deshacer]). */
function AvisoViajeEliminado() {
  const aviso = useEliminarViaje((s) => s.aviso)
  const deshacer = useEliminarViaje((s) => s.deshacer)
  const cerrarAviso = useEliminarViaje((s) => s.cerrarAviso)
  // Un error se va solo a los pocos segundos; el de «Viaje eliminado» lo quita el propio plazo de la tienda.
  useEffect(() => {
    if (!aviso || aviso.deshacer) return undefined
    const t = window.setTimeout(cerrarAviso, 6000)
    return () => window.clearTimeout(t)
  }, [aviso, cerrarAviso])
  if (!aviso) return null
  return createPortal(
    <AvisoSobreLaBarra z={96} datos={{ 'data-aviso-viaje-eliminado': '' }} linea={{ total: aviso.deshacer ? SEGUNDOS_PARA_DESHACER * 1000 : 6000, clave: aviso.texto }}>
      <>
        <p className="min-w-0 flex-1 text-[14px] font-medium">{aviso.texto}</p>
        {aviso.deshacer && (
          <button type="button" onClick={deshacer} data-deshacer-eliminar className="shrink-0 text-[14px] font-semibold" style={{ color: '#E9C77A' }}>
            Deshacer
          </button>
        )}
      </>
    </AvisoSobreLaBarra>,
    document.body,
  )
}

/** Montado una vez en App.tsx: la hoja y el aviso de eliminar un viaje, desde el Perfil o desde la pantalla antigua «Mis viajes». */
export function EliminarViajeHost() {
  const hoja = useEliminarViaje((s) => s.hoja)
  return (
    <>
      {hoja && <ContenidoDeLaHoja key={hoja.viaje.id} datos={hoja} />}
      <AvisoViajeEliminado />
    </>
  )
}
