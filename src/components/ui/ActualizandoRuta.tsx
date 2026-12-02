/** Encima de la cabecera, el calendario (130) y las hojas, pero sin tapar nada: es una barrita de 3 px y una pastilla pequeña. */
export const ACTUALIZANDO_Z = 140

/**
 * (Tanda 6y7) EL aviso de «estoy rehaciendo tu ruta», una sola pieza para toda la app: una barrita fina arriba del todo y, debajo, una pastilla pequeña «Actualizando tu ruta…».
 * (P2b) Más visible: barrita de 4 px, pastilla con borde de acento, un aro que gira y una entrada suave; desaparece sola al acabar (`RehacerRuta` deja de pintarla en cuanto la ruta nueva está puesta).
 * No tapa nada y no bloquea nada (el viajero sigue en su pantalla). Sustituye a la pantalla de carga antigua en los cambios y rehacer. Si el rehacer falla, la pastilla lo dice y
 * ofrece [Reintentar] o [Dejarla como estaba].
 */
export function ActualizandoRuta({ error, onReintentar, onDejarla }: { error?: string; onReintentar?: () => void; onDejarla?: () => void }) {
  return (
    <div data-actualizando-ruta className="pointer-events-none fixed inset-x-0 top-0 flex flex-col items-center" style={{ zIndex: ACTUALIZANDO_Z }}>
      <div aria-hidden="true" className="h-[4px] w-full overflow-hidden bg-accent/20">
        {!error && <div className="actualizando-barra h-full w-1/3 rounded-full bg-accent" />}
      </div>
      <div
        role="status"
        aria-live="polite"
        data-actualizando-pastilla
        className="actualizando-entra mt-2 flex items-center gap-2 rounded-full border border-accent/30 bg-bg-card px-3.5 py-1.5 text-[13.5px] font-semibold text-text shadow-[0_10px_22px_-10px_rgba(28,34,48,.55)]"
        style={{ marginTop: 'calc(0.5rem + env(safe-area-inset-top))' }}
      >
        {error ? (
          <>
            <span>No se pudo actualizar tu ruta.</span>
            <button type="button" onClick={onReintentar} className="pointer-events-auto font-semibold text-accent underline underline-offset-2">
              Reintentar
            </button>
            <button type="button" onClick={onDejarla} className="pointer-events-auto font-semibold text-text-soft underline underline-offset-2">
              Dejarla como estaba
            </button>
          </>
        ) : (
          <>
            {/* (P2b, 3) Una animación pequeña para que se vea que está trabajando: el aro que gira (con «reducir movimiento», quieto). Se va solo cuando la ruta está lista. */}
            <span aria-hidden="true" data-actualizando-aro className="actualizando-aro inline-block h-4 w-4 shrink-0 rounded-full border-2 border-accent border-t-transparent" />
            <span>Actualizando tu ruta…</span>
          </>
        )}
      </div>
    </div>
  )
}
