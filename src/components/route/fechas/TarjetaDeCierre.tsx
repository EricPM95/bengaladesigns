import type { DateNotice } from '../../../lib/types'

/**
 * (V113i, Design «Fechas especiales», capturas 4 y 5) La tarjeta de UN cierre, con el calendario de oro: lo que ve el viajero al abrir su ruta DESPUÉS de la fecha especial.
 * Se arma con los datos que da el motor (`notice.cierre`, `hecho`), sin escribir textos a mano:
 *  · varios sitios que cierran ese día → «Dos sitios cierran los lunes» (o «el 25 de diciembre» si es un festivo), cada sitio en su chapita y debajo la línea de lo que hemos hecho;
 *  · un solo sitio → su nombre y, si lo hemos pasado a otro día, «MIÉ 23 → JUE 24».
 * Vale igual para todos los destinos: los nombres, los días y las frases salen de los datos del viaje.
 */

const DIAS_CORTOS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const NUMEROS = ['', 'Un', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve']
/** Las chapitas que caben a la vista; el resto, «+N». */
const CHAPITAS_VISIBLES = 6

const fecha = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`)
const diaCorto = (iso: string) => `${DIAS_CORTOS[fecha(iso).getUTCDay()]} ${Number(iso.slice(8, 10))}`
const diaLargo = (iso: string) => `${DIAS[fecha(iso).getUTCDay()]} ${Number(iso.slice(8, 10))}`
const plural = (dia: string) => (/s$/.test(dia) ? dia : `${dia}s`)

/** El título: el nombre del sitio, o «Dos sitios cierran los lunes» / «8 sitios cierran el 25 de diciembre». */
export function tituloDeCierre(notice: DateNotice): string {
  const cierre = notice.cierre
  if (!cierre) return notice.title
  const n = cierre.sitios.length
  if (n === 1) return cierre.sitios[0].nombre
  const cuantos = n < NUMEROS.length ? `${NUMEROS[n]} sitios` : `${n} sitios`
  const iso = notice.dateIso ?? ''
  const cuando = cierre.motivo === 'semanal' ? `los ${plural(cierre.dia_semana)}` : iso ? `el ${Number(iso.slice(8, 10))} de ${MESES[Number(iso.slice(5, 7)) - 1]}` : 'ese día'
  return `${cuantos} cierran ${cuando}`
}

/** La línea de lo que hemos hecho: la frase de lo hecho del motor (`hecho`) sin su «Por eso» (aquí el título ya dice qué cierra). Sin ella (un viaje de antes), el texto del aviso entero. */
export function lineaDeCierre(notice: DateNotice): string {
  const hecho = (notice.hecho ?? notice.texts[0] ?? '').trim().replace(/^Por eso\s+/, '')
  return hecho.charAt(0).toUpperCase() + hecho.slice(1)
}

function IconoEdificio() {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8E6820" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
      <path d="M3 21h18M4 10h16M12 3 3 8h18zM6 10v8M10 10v8M14 10v8M18 10v8" />
    </svg>
  )
}

/** El calendario de oro con el sello «Cerrado» (Design 4 y 5). */
export function CalendarioDeOro({ dateIso }: { dateIso: string | null }) {
  const dia = dateIso ? String(Number(dateIso.slice(8, 10))) : ''
  const nombre = dateIso ? DIAS_CORTOS[fecha(dateIso).getUTCDay()] : ''
  return (
    <div className="bg-marmol relative h-[240px] overflow-hidden" style={{ backgroundColor: '#F6EFE2' }} data-calendario-de-oro>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 50% 60%,rgba(243,216,143,.55),rgba(243,216,143,0) 60%)' }} />
      <div className="absolute left-1/2 top-[34px] -ml-[62px] h-[132px] w-[124px] overflow-hidden rounded-[24px]" style={{ background: '#FFFEFB', boxShadow: '0 22px 34px -18px rgba(110,80,24,.6), inset 0 0 0 1.5px #E3C98C', transform: 'rotate(-4deg)' }}>
        <div className="flex h-9 items-center justify-center font-mono text-[11px] font-bold tracking-[.2em]" style={{ background: 'linear-gradient(135deg,#F6E7BD 0%,#D9BC7C 35%,#B58A2E 62%,#E9CF8E 100%)', color: '#3E2A0C' }} data-calendario-dia-semana>{nombre}</div>
        <div className="flex h-24 items-center justify-center font-display text-[62px] leading-none" style={{ color: '#2A2418' }} data-calendario-dia>{dia}</div>
        <span className="absolute left-2 top-1.5 h-1.5 w-1.5 rounded-full" style={{ background: '#7a5a1e' }} />
        <span className="absolute right-2 top-1.5 h-1.5 w-1.5 rounded-full" style={{ background: '#7a5a1e' }} />
      </div>
      <div className="absolute left-1/2 top-[150px] -ml-3.5 flex h-[34px] items-center gap-1.5 rounded-[10px] px-3.5 font-mono text-[11.5px] font-bold tracking-[.18em]" style={{ transform: 'rotate(-8deg)', background: 'radial-gradient(circle at 35% 25%,#3A4258,#1C2230 60%,#111522)', boxShadow: '0 10px 18px -8px rgba(10,13,26,.7), 0 0 0 2px #FFFEFB', color: '#F3D88F' }} data-calendario-sello>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F3D88F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="m9.5 9.5 5 5M14.5 9.5l-5 5" />
        </svg>
        CERRADO
      </div>
      <div className="absolute inset-x-0 top-[196px] h-11" style={{ background: 'linear-gradient(180deg,rgba(255,254,251,0),#FFFEFB 85%)' }} />
    </div>
  )
}

export function TarjetaDeCierre({ notice }: { notice: DateNotice }) {
  const cierre = notice.cierre
  const iso = notice.dateIso ?? ''
  const sitios = cierre?.sitios ?? []
  const uno = sitios.length === 1 ? sitios[0] : null
  const titulo = tituloDeCierre(notice)
  const eyebrow = `${iso ? diaLargo(iso).toUpperCase() : ''} · ${sitios.length > 1 ? 'CIERRAN' : 'CIERRA'}`
  const linea = lineaDeCierre(notice)
  const visibles = sitios.slice(0, CHAPITAS_VISIBLES)
  const resto = sitios.length - visibles.length
  return (
    <div className="flex flex-col" data-aviso-tarjeta={notice.id} data-aviso-cierre data-aviso-icono="cierre">
      <CalendarioDeOro dateIso={notice.dateIso} />
      <div className="relative z-[2] flex flex-col items-center gap-3 px-[22px] pb-3 pt-1 text-center">
        <span className="font-mono text-[9.5px] font-semibold tracking-[.24em]" style={{ color: '#8E6820' }} data-aviso-eyebrow>{eyebrow}</span>
        <h2 data-aviso-titulo className="m-0 font-display text-[27px] font-normal leading-[1.08]" style={{ color: '#2A2418' }}>{titulo}</h2>
        {uno?.estado === 'movido' && uno.a && iso && (
          <div className="flex items-center justify-center gap-2.5" data-aviso-cambio-de-dia>
            <span className="rounded-full px-3 py-1 font-mono text-[11.5px] font-bold tracking-[.06em] line-through" style={{ background: '#F2EEE6', color: '#8A7F6B' }}>{diaCorto(iso)}</span>
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8E6820" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            <span className="rounded-full px-3 py-1 font-mono text-[11.5px] font-bold tracking-[.06em]" style={{ background: 'linear-gradient(135deg,#F6E7BD 0%,#D9BC7C 35%,#B58A2E 62%,#E9CF8E 100%)', color: '#3E2A0C' }}>{diaCorto(notice.cierre?.sitios[0].a ?? iso)}</span>
          </div>
        )}
        {sitios.length > 1 && (
          <div className="flex flex-wrap justify-center gap-[7px]" data-aviso-chapitas>
            {visibles.map((sitio) => (
              <span key={sitio.nombre} className="flex items-center gap-2 rounded-full py-[5px] pl-[5px] pr-3" style={{ background: '#FBF6EC', boxShadow: 'inset 0 0 0 1px rgba(181,138,46,.3)' }} data-aviso-chapita>
                <span className="flex h-7 w-7 items-center justify-center rounded-full" style={{ background: 'linear-gradient(160deg,#EDE3CF,#C9B48A)' }}><IconoEdificio /></span>
                <span className="text-[12.5px] font-semibold" style={{ color: '#3E372C' }}>{sitio.nombre}</span>
              </span>
            ))}
            {resto > 0 && <span className="flex items-center rounded-full px-3 py-[9px] text-[12.5px] font-semibold" style={{ background: '#FBF6EC', boxShadow: 'inset 0 0 0 1px rgba(181,138,46,.3)', color: '#3E372C' }}>{`+${resto}`}</span>}
          </div>
        )}
        {linea && (
          <div className="flex items-center justify-center gap-2 rounded-[14px] px-3 py-2.5 text-[13px] font-medium leading-[1.4]" style={{ background: '#FBF6EC', color: '#4A4236' }} data-aviso-hecho>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#8E6820" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}><path d="m5 12 4.5 4.5L19 7" /></svg>
            <span>{linea}</span>
          </div>
        )}
      </div>
    </div>
  )
}

/** (Para el aviso de la campana) «MIÉ 23 → JUE 24», por si otra pieza lo quiere decir en una línea. */
export const cambioDeDia = (desde: string, a: string): string => `${diaCorto(desde)} → ${diaCorto(a)}`
