import { BOTON_CLARO, BOTON_ORO } from '../ui/botonesOro'
import { ESTILO_TARJETA } from '../ui/marmol'
import { useDestinosCurados } from '../../lib/destinosCurados'
import { createPortal } from 'react-dom'
import { titularDeInvitacion, textoDeInvitacionNoValida, type VistaDeInvitacion } from '../../lib/invitaciones'
import { formatHeaderDateRangeShortEs } from '../../lib/dateRange'
import { TextoConPase } from './TextoConPase'
import { LogoPequeno } from '../ui/LogoJutrip'

/** «Roma · 16 – 19 oct 2026»: el destino y las fechas, en una línea. Sin fechas, solo el destino. */
export function lineaDelViaje(v: Pick<VistaDeInvitacion, 'destino' | 'inicio' | 'fin'>): string {
  const destino = v.destino?.trim() ?? ''
  if (!v.inicio || !v.fin) return destino
  return `${destino ? `${destino} · ` : ''}${formatHeaderDateRangeShortEs(v.inicio, v.fin)} ${v.fin.slice(0, 4)}`
}

/**
 * LO QUE VE QUIEN RECIBE EL ENLACE (V115b §1; Design «Entrar con tu cuenta», A1): sobre el mármol, «Eric te invita a su viaje a Roma», la tarjeta con la foto del destino y las fechas y [Unirme].
 * Si todavía no tiene cuenta, [Unirme] lleva a la pantalla de entrar y, al entrar, se une. Una invitación que no vale (anulada, sin plazas) lo dice y deja seguir.
 */
export function InvitacionRecibida({ vista, onUnirme, onSeguir, ocupado = false, error = null }: { vista: VistaDeInvitacion; onUnirme: () => void; onSeguir: () => void; ocupado?: boolean; error?: string | null }) {
  const quien = vista.invitador?.trim() || "Alguien"
  const curados = useDestinosCurados()
  const destino = vista.destino?.trim() ?? ""
  // La foto sale de los datos del destino (nunca escrita a mano); sin ella, la tarjeta va en azul noche.
  const foto = (curados ?? []).find((c) => c.nombre.toLowerCase() === destino.toLowerCase())?.portada ?? null
  const fechas = vista.inicio && vista.fin ? `${formatHeaderDateRangeShortEs(vista.inicio, vista.fin)} ${vista.fin.slice(0, 4)}` : ""
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Te invitan a un viaje"
      data-invitacion-recibida
      className="bg-marmol fixed inset-0 z-[91] flex flex-col items-center overflow-y-auto px-6 text-center"
      style={{ paddingTop: "calc(22px + env(safe-area-inset-top))", paddingBottom: "calc(24px + env(safe-area-inset-bottom))", color: "#2A2318", gap: 16 }}
    >
      {/* (Tanda 10N §5) El logo de JUTRIP, pequeño, arriba del todo y en el centro. */}
      <span data-logo-invitacion className="flex flex-none justify-center">
        <LogoPequeno tono="claro" tam={22} />
      </span>
      {vista.valida ? (
        <>
          <p className="m-0 mt-6 text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: "#9A7228" }}>Invitación</p>
          <h1 data-titular className="m-0 font-serif text-[34px] font-normal leading-[1.12]" style={{ textWrap: "balance" }}>
            <TextoConPase texto={titularDeInvitacion(vista)} />
          </h1>
          <div className="w-full max-w-[420px] flex-none overflow-hidden rounded-[26px] text-left" style={ESTILO_TARJETA}>
            <div className="relative flex h-[190px] items-end p-4" style={{ background: foto ? `linear-gradient(180deg,rgba(20,16,10,0) 40%,rgba(20,16,10,.65)), url(${foto}) center/cover` : "var(--azul-noche)", color: "#FFFDF8" }}>
              <span className="flex flex-col">
                <span className="font-serif text-[30px] leading-none">{destino}</span>
                <span className="mt-1 text-[13px]">{fechas}</span>
              </span>
            </div>
            <p className="m-0 flex items-center gap-2.5 px-4 py-3 text-[14px]">
              <span aria-hidden="true" className="flex h-8 w-8 flex-none items-center justify-center rounded-full font-serif text-[17px]" style={{ background: "var(--azul-noche)", color: "#F3D59A" }}>{quien[0]?.toUpperCase()}</span>
              {quien} te invita a su viaje
            </p>
          </div>
          {vista.con_pase && <p className="m-0 text-[13px] font-medium" style={{ color: "#9A7228" }}>Sin pagar nada</p>}
        </>
      ) : (
        <h1 data-titular className="m-0 mt-24 font-serif text-[30px] font-normal leading-[1.15]" style={{ textWrap: "balance" }}>
          {textoDeInvitacionNoValida(vista.motivo)}
        </h1>
      )}
      <span className="min-h-[16px] flex-1" />
      {error && (
        <p role="alert" className="m-0 text-[13px] font-medium" style={{ color: "#B3261E" }}>
          {error}
        </p>
      )}
      {vista.valida ? (
        <button type="button" onClick={onUnirme} disabled={ocupado} data-unirme className="h-[54px] w-full max-w-[420px] flex-none rounded-[16px] text-[16px] font-bold disabled:opacity-60" style={BOTON_ORO}>
          Unirme
        </button>
      ) : (
        <button type="button" onClick={onSeguir} data-seguir className="h-[54px] w-full max-w-[420px] flex-none rounded-[16px] text-[15px] font-semibold" style={BOTON_CLARO}>
          Seguir
        </button>
      )}
    </div>,
    document.body,
  )
}
