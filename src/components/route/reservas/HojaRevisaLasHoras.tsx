import { tituloDeHoja } from '../../ui/tituloDeHoja'
import { HojaV2 } from '../hoy/v2/HojasV2'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { DosBotonesHoja, EnlaceHoja } from '../../ui/Hoja'
import { Icono } from '../../ui/Icono'
import { cosasDe, type RevisionDeHoras } from '../../../lib/revisarLasHoras'

const AVISO = 'M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'

/** Una cosa que no cuadra: icono ámbar + título en negrita + detalle en gris. UNA sola pieza para todos los avisos de «no cuadra» (la hoja, el aviso de RESERVAS, el de las escalas de un vuelo). */
export function FilaQueNoCuadra({ titulo, detalle, datos = 'revisa-cosa' }: { titulo: string; detalle: string; datos?: string }) {
  return (
    <div data-revisa-cosa={datos} className="flex items-center gap-3 rounded-2xl bg-white px-3 py-[11px]" style={{ border: '1px solid rgba(28,34,48,.1)' }}>
      <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full" style={{ background: '#FDEBD8' }} aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B4570F" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d={AVISO} />
        </svg>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[14.5px] font-bold leading-[1.25] text-[#1C2230]">{titulo}</span>
        <span className="text-[12.5px] font-medium leading-[1.3] text-[#6B6F78]">{detalle}</span>
      </span>
    </div>
  )
}

/**
 * «REVISA LAS HORAS» (V69; V106d: UN solo aspecto para TODOS los avisos de «no cuadra»; Design «Avisos al añadir una reserva» B y C). Sale al GUARDAR una reserva que no cuadra, antes de meterla en la ruta:
 *  · arriba, el título «Revisa las horas» con «Puedes guardarlo igualmente» (con varias cosas, «3 cosas no cuadran · puedes guardarlo igualmente»);
 *  · la reserva que se guarda, en oscuro («Tu tren a Florencia» · «Martes 22 · 19:30 → 18:15»);
 *  · «LO QUE NO CUADRA»: una línea por cosa (icono + título + detalle): «Llegas antes de salir» · «Sale a las 19:30 y llega a las 18:15», «Coincide con Trastevere» · «Tu visita de las 19:20»…;
 *  · dos botones lado a lado ([Ver el día] / [Revisar el vuelo] dorado: lleva a lo otro; [Revisar el tren] blanco con borde: vuelve a cambiar esta) y, abajo y pequeño, «Guardarla igualmente».
 * Cuando no hay «lo otro» a lo que ir (el sitio cerrado, la hora rara), solo el botón de revisar esta (dorado) y «Guardarla igualmente».
 * Si se guarda así: línea naranja en su tarjeta de RESERVAS con la misma frase, y no entra en el día como si cupiera (`reservation.revisarHoras`). La app avisa, no prohíbe. Sin red: todo sale de la ruta y de las reservas del móvil.
 * La frase entera sigue ahí, para quien usa un lector de pantalla (`data-revisa-texto`).
 */
export function HojaRevisaLasHoras({ revision, onOtro, onEsta, onGuardarIgualmente, onCerrar, z, guardada = false }: { revision: RevisionDeHoras; onOtro: () => void; onEsta: () => void; onGuardarIgualmente: () => void; onCerrar: () => void; /** (V76) Encima de la hoja del formulario. */ z?: number; /** (V106d) El aviso de RESERVAS de algo que YA está guardado: un solo botón dorado y sin «Guardarla igualmente». */ guardada?: boolean }) {
  const cosas = cosasDe(revision)
  const sinOtro = revision.caso === 'cerrado' || revision.caso === 'hora' || guardada
  const BTN = 'flex min-h-[54px] items-center justify-center rounded-2xl px-3 text-center text-[14.5px] font-bold leading-[1.15]'
  return (
    <HojaV2 onCerrar={onCerrar} etiqueta="Revisa las horas" fondo="#FBF3E2" z={z}>
      <div data-hoja-revisa-las-horas={revision.caso} data-avisa-no-cuadra="1" className="flex flex-col gap-3">
        <div className="flex items-center gap-3 pt-1">
          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full" style={{ background: '#FDEBD8' }} aria-hidden="true">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#B4570F" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d={AVISO} />
            </svg>
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span data-titulo-de-hoja="1" style={{ ...tituloDeHoja(28) }}>Revisa las horas</span>
            <span data-revisa-subtitulo className="text-[13px] font-medium text-[#6B6F78]">
              {guardada ? (cosas.length > 1 ? `${cosas.length} cosas no cuadran` : 'Algo no cuadra en tu reserva') : cosas.length > 1 ? `${cosas.length} cosas no cuadran · puedes guardarlo igualmente` : 'Puedes guardarlo igualmente'}
            </span>
          </span>
        </div>
        {revision.resumen && (
          <div data-revisa-reserva className="flex items-center gap-3 rounded-2xl px-3 py-[11px]" style={{ background: '#1C2230' }}>
            <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full" style={{ background: 'linear-gradient(135deg,#F3E2B0,#D2B67A 55%,#B58A2E)', color: '#4A3510' }} aria-hidden="true">
              <Icono nombre="reloj" size={18} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[14.5px] font-bold leading-[1.25] text-[#FBF3E2]">{revision.resumen.titulo}</span>
              <span className="text-[12.5px] font-semibold text-[#F3D88F]" style={{ fontFamily: "'Geist Mono',ui-monospace,monospace" }}>{revision.resumen.cuando}</span>
            </span>
          </div>
        )}
        <span className="text-[10.5px] font-semibold tracking-[.14em] text-[#6F4E37]" style={{ fontFamily: "'Geist Mono',ui-monospace,monospace" }}>LO QUE NO CUADRA</span>
        <div className="flex flex-col gap-2">
          {cosas.map((c, i) => (
            <FilaQueNoCuadra key={i} titulo={c.titulo} detalle={c.detalle} />
          ))}
        </div>
        <span data-revisa-texto className="sr-only">
          {revision.texto}
        </span>
        {sinOtro ? (
          <button type="button" onClick={onEsta} data-revisa-esta className={`${BTN} mt-1`} style={BOTON_ORO}>
            {revision.esta}
          </button>
        ) : (
          <DosBotonesHoja>
            <button type="button" onClick={onOtro} data-revisa-otro className={BTN} style={BOTON_ORO}>
              {revision.otro.etiqueta}
            </button>
            <button type="button" onClick={onEsta} data-revisa-esta className={BTN} style={BOTON_CLARO}>
              {revision.esta}
            </button>
          </DosBotonesHoja>
        )}
        {!guardada && (
          <EnlaceHoja onClick={onGuardarIgualmente} datos="guardarla-igualmente">
            Guardarla igualmente
          </EnlaceHoja>
        )}
      </div>
    </HojaV2>
  )
}
