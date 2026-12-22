import { tituloDeHoja } from '../../ui/tituloDeHoja'
import { HojaV2 } from '../hoy/v2/HojasV2'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { DosBotonesHoja, EnlaceHoja } from '../../ui/Hoja'
import { Icono } from '../../ui/Icono'
import { cosasDe, type LineaDeTiempo, type RevisionDeHoras, type TramoDeLinea } from '../../../lib/revisarLasHoras'
import { ESTILO_TARJETA } from '../../ui/marmol'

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

const MONO = { fontFamily: "'Geist Mono',ui-monospace,monospace" } as const
const AZUL_VUELO = '#2F6FA6'
const NARANJA = '#B4570F'
const RAYAS = 'repeating-linear-gradient(135deg,#F2B37A 0 5px,#FBE3C8 5px 10px)'

/**
 * (V111d, Design «Revisa las horas» T y T2) LA LÍNEA DE TIEMPO DEL DÍA: las dos horas que no cuadran en una sola mirada. Arriba el día y «No cuadra» / «Coinciden»; las horas en pastillas (la reserva, oscura; lo otro, clara),
 * la barra con la franja naranja de lo que sobra («2 h antes de aterrizar») o con la visita en oscuro y el trayecto en naranja («+ 40 min de trayecto»), las horas del eje y, debajo, qué es cada punto.
 * Todo sale de `revisarLasHoras` (las horas de la ruta y de las reservas): aquí solo se dibuja.
 */
export function LineaDeTiempoDelDia({ linea }: { linea: LineaDeTiempo }) {
  const total = linea.hasta - linea.desde
  const x = (min: number) => Math.max(0, Math.min(100, ((min - linea.desde) / total) * 100))
  const hh = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
  // (V113n) Las marcas de ARRIBA y las de ABAJO (la pastilla debajo de la barra) se reparten por separado; dos cercanas de arriba se apartan para no pisarse.
  const arriba = linea.marcas.filter((m) => !m.abajo)
  const hayAbajo = linea.marcas.some((m) => m.abajo)
  const pegadas = arriba.length === 2 && Math.abs(x(arriba[0].min) - x(arriba[1].min)) < 26
  const antes = arriba.length === 2 && arriba[0].min <= arriba[1].min ? arriba[0] : arriba[1]
  const alto = hayAbajo ? 152 : 112
  const topDeLasHoras = hayAbajo ? 136 : 98
  // El eje con horas de trecho en trecho (Design B1-B4): cada 1, 2 o 4 horas según lo largo que sea.
  const paso = total <= 4 * 60 ? 60 : total <= 9 * 60 ? 120 : 240
  const horasDelEje: number[] = []
  for (let m = linea.desde; m <= linea.hasta; m += paso) horasDelEje.push(m)
  if (horasDelEje[horasDelEje.length - 1] !== linea.hasta) horasDelEje.push(linea.hasta)
  const colorDelTramo = (t: TramoDeLinea['tono']) => (t === 'noche' ? 'var(--azul-noche)' : t === 'azul' ? '#9DBFE6' : t === 'verde' ? '#3E9B66' : RAYAS)
  const colorDeNota = (t: 'naranja' | 'verde' | 'gris') => (t === 'naranja' ? NARANJA : t === 'verde' ? '#2E7D54' : '#6B6F78')
  const conTexto = linea.tramos.filter((t) => t.texto && !t.arriba)
  return (
    <div data-linea-de-tiempo data-linea-estado={linea.estado} className="rounded-[28px] px-4 pb-4 pt-4" style={ESTILO_TARJETA}>
      <div className="flex items-center justify-between">
        <span data-linea-dia className="text-[11.5px] font-semibold tracking-[.16em] text-[#8E6820]" style={MONO}>
          {linea.dia}
        </span>
        <span className="flex items-center gap-1 rounded-full px-2.5 py-[5px] text-[12.5px] font-bold" style={{ background: '#FDEBD8', color: NARANJA }}>
          <Icono nombre="alerta" size={13} />
          {linea.estado}
        </span>
      </div>
      <div className="relative mx-1 mt-3" style={{ height: alto }}>
        {linea.marcas.map((m, i) => {
          const desplaza = !m.abajo && pegadas ? (m === antes ? '-88%' : '-12%') : '-50%'
          const nombreIcono = m.tipo === 'vuelo' ? 'avion' : m.tipo === 'tren' ? 'tren' : m.tipo === 'bus' ? 'bus' : m.tipo === 'ferry' ? 'barco' : m.tipo === 'coche' ? 'coche' : 'reservas'
          const pastilla = (
            <span
              className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[15px] font-bold"
              style={m.oscura ? { background: 'var(--azul-noche-degradado)', color: 'var(--oro-sobre-noche)', ...MONO } : { background: '#FFFFFF', color: 'var(--azul-noche)', boxShadow: '0 4px 12px -6px rgba(28,34,48,.45)', ...MONO }}
            >
              <span style={{ color: m.oscura ? 'var(--oro-sobre-noche)' : AZUL_VUELO }} className="flex">
                <Icono nombre={nombreIcono} size={14} />
              </span>
              {m.rotulo ? `${m.rotulo} ${m.hora}` : m.hora}
            </span>
          )
          const tallo = (
            <span className="block w-[2px]" style={{ height: 16, background: m.oscura ? 'var(--azul-noche)' : AZUL_VUELO, transform: !m.abajo && pegadas ? `translateX(${m === antes ? '-38%' : '38%'})` : undefined }} />
          )
          return m.abajo ? (
            <div key={i} data-marca-de-linea={m.tipo} data-marca-abajo="1" className="absolute flex flex-col items-center" style={{ top: 76, left: `${x(m.min)}%`, transform: 'translateX(-50%)' }}>
              <span className="-mt-px block w-[2px]" style={{ height: 14, background: AZUL_VUELO }} />
              <span className="mt-1">{pastilla}</span>
            </div>
          ) : (
            <div key={i} data-marca-de-linea={m.tipo} className="absolute top-0 flex flex-col items-center" style={{ left: `${x(m.min)}%`, transform: `translateX(${desplaza})` }}>
              {pastilla}
              <span className="-mb-px mt-1 block">{tallo}</span>
            </div>
          )
        })}
        <div className="absolute inset-x-0" style={{ top: 66, height: 10 }}>
          <div className="absolute inset-0 rounded-full" style={{ background: '#F3E8D8' }} />
          {[...linea.tramos].sort((p, q) => (p.tono === 'azul' ? -1 : 0) - (q.tono === 'azul' ? -1 : 0)).map((t, i) => (
            <div key={i} data-tramo-de-linea={t.tono} className="absolute inset-y-0 rounded-full" style={{ left: `${x(t.desde)}%`, width: `${Math.max(1, x(t.hasta) - x(t.desde))}%`, background: colorDelTramo(t.tono) }} />
          ))}
          {linea.marcas.map((m, i) => (
            <span key={i} className="absolute top-1/2 h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${x(m.min)}%`, background: m.oscura ? 'var(--azul-noche)' : AZUL_VUELO, boxShadow: '0 0 0 3px #FFFFFF' }} />
          ))}
        </div>
        {/* (V113n) El texto de un tramo que va ENCIMA de la barra («Chocan»). */}
        {linea.tramos.filter((t) => t.texto && t.arriba).map((t, i) => (
          <span key={`arr-${i}`} data-texto-de-tramo data-texto-arriba="1" className="absolute whitespace-nowrap text-[13.5px] font-bold" style={{ top: 44, left: `${Math.min(80, Math.max(20, (x(t.desde) + x(t.hasta)) / 2))}%`, transform: 'translateX(-50%)', color: t.tono === 'naranja' ? NARANJA : '#6B6F78' }}>
            {t.texto}
          </span>
        ))}
        {/* Los textos de los tramos: con uno solo, centrado bajo él; con varios, el primero a la izquierda de su tramo y el último pegado a su final (a la derecha), para que nunca se pisen. */}
        {conTexto.map((t, i) => {
          const varios = conTexto.length > 1
          const ultimo = i === conTexto.length - 1
          const estilo = !varios ? { left: `${Math.min(78, Math.max(22, (x(t.desde) + x(t.hasta)) / 2))}%`, transform: 'translateX(-50%)' } : ultimo ? { right: 0 } : { left: `${Math.max(0, x(t.desde) - 2)}%` }
          return (
            <span key={i} data-texto-de-tramo className="absolute whitespace-nowrap text-[14px]" style={{ top: 82, ...estilo, color: t.tono === 'naranja' ? NARANJA : '#6B6F78', fontWeight: t.tono === 'naranja' ? 700 : 600 }}>
              {t.texto}
            </span>
          )
        })}
        {/* (V113n, B2) Notas bajo la barra: «Abierto 8:30 – 19:15» y «Ya ha cerrado» (la última, pegada a su lado si está cerca del borde). */}
        {(linea.notas ?? []).map((n, i) => {
          const px = x(n.min)
          const estilo = px > 74 ? { right: 0 } : px < 26 ? { left: 0 } : { left: `${px}%`, transform: 'translateX(-50%)' }
          return (
            <span key={`nota-${i}`} data-nota-de-linea={n.tono} className="absolute whitespace-nowrap text-[13px] font-bold" style={{ top: 82, ...estilo, color: colorDeNota(n.tono) }}>
              {n.texto}
            </span>
          )
        })}
        {horasDelEje.map((m, i) => {
          const primera = i === 0
          const ultima = i === horasDelEje.length - 1
          return (
            <span key={m} data-hora-del-eje className="absolute text-[13px] text-[#8A8F98]" style={{ top: topDeLasHoras, ...MONO, ...(primera ? { left: 0 } : ultima ? { right: 0 } : { left: `${x(m)}%`, transform: 'translateX(-50%)' }) }}>
              {hh(m)}
            </span>
          )
        })}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3 text-[14.5px] font-bold text-[#1C2230]">
        <span className="flex min-w-0 max-w-[50%] items-start gap-1.5 leading-[1.2]">
          <span className="mt-[5px] h-2.5 w-2.5 flex-none rounded-full" style={{ background: linea.puntos?.[0] ?? 'var(--azul-noche)' }} />
          <span>{linea.leyenda[0]}</span>
        </span>
        <span className="flex min-w-0 max-w-[50%] items-start gap-1.5 text-right leading-[1.2]">
          <span className="mt-[5px] h-2.5 w-2.5 flex-none rounded-full" style={{ background: linea.puntos?.[1] ?? AZUL_VUELO }} />
          <span>{linea.leyenda[1]}</span>
        </span>
      </div>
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
              {guardada ? (cosas.length > 1 ? `${cosas.length} cosas no cuadran` : 'Algo no cuadra en tu reserva') : cosas.length > 1 ? `${cosas.length} cosas no cuadran · puedes guardarlo igualmente` : (revision.subtitulo ?? 'Puedes guardarlo igualmente')}
            </span>
          </span>
        </div>
        {revision.linea && <LineaDeTiempoDelDia linea={revision.linea} />}
        {revision.resumen && !revision.linea && (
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
        {/* (V111d) Con la línea de tiempo, la lista de debajo solo sale si hay VARIAS cosas que no cuadran (la línea ya cuenta la primera). */}
        {(!revision.linea || cosas.length > 1) && (
          <>
            <span className="text-[10.5px] font-semibold tracking-[.14em] text-[#6F4E37]" style={{ fontFamily: "'Geist Mono',ui-monospace,monospace" }}>LO QUE NO CUADRA</span>
            <div className="flex flex-col gap-2">
              {cosas.map((c, i) => (
                <FilaQueNoCuadra key={i} titulo={c.titulo} detalle={c.detalle} />
              ))}
            </div>
          </>
        )}
        <span data-revisa-texto className="sr-only">
          {revision.texto}
        </span>
        {sinOtro ? (
          <button type="button" onClick={onEsta} data-revisa-esta className={`${BTN} mt-1 gap-2`} style={BOTON_ORO}>
            {revision.linea?.iconos && <Icono nombre={revision.linea.iconos[1]} size={17} />}
            {revision.esta}
          </button>
        ) : (
          <>
            {revision.linea?.pregunta && <span data-revisa-pregunta className="text-[15px] font-medium text-[#3B3F48]">{revision.linea.pregunta}</span>}
            <DosBotonesHoja>
              <button type="button" onClick={onOtro} data-revisa-otro className={`${BTN} gap-2`} style={BOTON_ORO}>
                {revision.linea?.botones && <Icono nombre={revision.linea.iconos?.[0] ?? (revision.caso === 'vuelo' ? 'avion' : 'reservas')} size={17} />}
                {revision.linea?.botones?.[0] ?? revision.otro.etiqueta}
              </button>
              <button type="button" onClick={onEsta} data-revisa-esta className={`${BTN} gap-2`} style={BOTON_CLARO}>
                {revision.linea?.botones && <span style={{ color: 'var(--marmol-icono)' }} className="flex"><Icono nombre={revision.linea.iconos?.[1] ?? 'reservas'} size={17} /></span>}
                {revision.linea?.botones?.[1] ?? revision.esta}
              </button>
            </DosBotonesHoja>
          </>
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
