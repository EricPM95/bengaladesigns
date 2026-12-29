import { useState, type ReactNode } from 'react'
import { ImagenConFundido } from '../../ui/ImagenConFundido'
import { Icono } from '../../ui/Icono'
import type { NombreIcono } from '../../../lib/iconos'
import type { Stop } from '../../../lib/types'
import { useFotoDeParada } from '../hoy/v2/useFotoDeParada'
import { TarjetaCrema } from './PiezasDesignReservas'
import { BilleteMarmol, FilaQueDespliega, RotuloDeBillete, LINEA_PUNTOS, textosDelTalon } from './BilleteMarmol'
import { ORO_SOBRE_NOCHE } from '../../ui/marmol'
import { nochesTexto } from '../../../lib/tuAlojamiento'

/**
 * (V106a §2; Design «Estados en RESERVAS» › C, cerrada y abierta) LA RESERVA GUARDADA, PLEGABLE: UNA sola pieza para entradas, Free Tour, excursiones, alojamiento y trenes, ferris, autobuses y «otra».
 * CERRADA (al abrir el bloque, siempre): foto pequeña a la izquierda (sin foto, el icono), el nombre, la línea «🕒 Lun 21 · 11:15» (`linea`), los iconos (QR, lápiz y papelera) arriba a la derecha y la flecha abajo a la derecha. Fondo verde muy suave.
 * ABIERTA: debajo, con una raya, solo lo que no está arriba (`children`): nunca se repiten la fecha ni la hora. Lo que no se puede esconder (el aviso naranja de un documento que no cuadra) va en `siempre` y se ve también cerrada.
 * Sin consultas (0 KB): la foto es la que ya tiene la parada (`useFotoDeLaEntrada`).
 */

/** (10S7) La foto del sitio de la entrada: la misma que tiene su parada en DÍAS y en su ficha (`parada.photoUrl`; si la parada viene sin ella, se pide por su nombre como en el resto de la app). Sin parada en la ruta, por el nombre del sitio (salvo el Free Tour). */
export function useFotoDeLaEntrada(parada: Stop | null | undefined, nombre: string, ciudad: string, freeTour: boolean): string {
  const base = parada ?? (freeTour ? null : ({ id: `entrada-${nombre}`, name: nombre } as Stop))
  return useFotoDeParada(base, ciudad, null)
}

function tono(nombre: string): number {
  let h = 0
  for (const c of nombre) h = (h * 31 + c.charCodeAt(0)) % 360
  return h
}

export function ReservaPlegable({
  datos,
  nombreDatos,
  foto,
  icono,
  nombre,
  linea,
  franja,
  iconos,
  siempre,
  pie,
  children,
  abiertaAlInicio = false,
  atributos,
  sinMiniatura = false,
  billete,
  lunas,
}: {
  atributos?: Record<string, string>
  datos: string
  /** El atributo `data-*` que ya llevaba el nombre de ese tipo de tarjeta (`data-entrada-nombre`, …). */
  nombreDatos?: Record<string, string>
  /** La foto pequeña; null = el icono sobre un degradado. */
  foto: string | null
  icono: NombreIcono
  nombre: string
  /** «Lun 21 · 11:15» (con el reloj delante). */
  linea: string | null
  /** (V109b) Sustituye a la línea con el reloj: la franja amarilla de fechas y la pastilla de noches del alojamiento («21 → 23 dic» · «2 noches»). */
  franja?: ReactNode
  /** Los tres iconos: QR, lápiz y papelera. Con función, recibe `abrir` (abre la tarjeta): el QR gris «+» de una tarjeta cerrada la abre, porque su botón «Sube…» está dentro. */
  iconos: ReactNode | ((abrir: () => void) => ReactNode)
  siempre?: ReactNode
  /** (V108e) Lo último de la tarjeta, cerrada o abierta: la línea «Coincide con tu visita a…». */
  pie?: ReactNode
  children?: ReactNode
  abiertaAlInicio?: boolean
  /** (V110b, Design «Varios alojamientos» B) Sin el cuadro de la izquierda (ni foto ni icono): el alojamiento. */
  sinMiniatura?: boolean
  /** (V111b, Design I y L) La reserva como BILLETE: el talón azul noche con el día, el rótulo («TU ENTRADA»), la hora grande, el nombre y la foto pequeña; debajo de la línea de puntos, `textoAbajo` («Datos de la entrada») con su flecha. Al abrir, `tituloAbierto` («DATOS DE LA ENTRADA») y los datos dentro del mismo billete. */
  billete?: { iso: string | null; dayNumber?: number | null; rotulo: string; hora?: string | null; textoAbajo: ReactNode; tituloAbierto: string; /** (V111k) El lápiz de los datos: se ve al lado de la flecha con el billete abierto. */ accion?: ReactNode }
  /** (V111b, Design M y M2) El alojamiento con LUNAS: «TU ALOJAMIENTO», el nombre, la entrada y la salida en azul noche y una luna por noche. */
  lunas?: { /** (V129z §5) Solo la zona: ni fila de «Tu reserva» ni nada debajo. */ sinFila?: boolean; /** (V129x §4) No hay nada que desplegar. */ sinNada?: boolean; entrada: string | null; salida: string | null; noches: number; textoAbajo: ReactNode; /** (V113v) «ENTRADA 14:00» / «SALIDA 11:00» (coche: «RECOGIDA» / «DEVOLUCIÓN»): la hora va debajo de la fecha grande. */ horas?: { entrada?: string | null; salida?: string | null }; /** (V113v) El rótulo de arriba: «TU ALOJAMIENTO» o «HOTEL DE LUIS». */ rotulo?: string; /** (V113v) La línea gris bajo el nombre: «Habitación 1 · Eric y Alicia». */ subtitulo?: string | null; /** (V113f) El mismo bloque para el COCHE: «TU COCHE», una línea bajo el nombre, «RECOGIDA» / «DEVOLUCIÓN», un coche entre las dos fechas y «3 DÍAS»; `sinFila` = «Mi coche» (sin desplegable). */ coche?: { rotulo: string; subtitulo: string | null; dias: number; sinFila?: boolean } }
}) {
  const [abierta, setAbierta] = useState(abiertaAlInicio)
  const h = tono(nombre)
  const iconosEn = typeof iconos === 'function' ? iconos(() => setAbierta(true)) : iconos
  if (billete) {
    const hayHora = /^\d{1,2}:\d{2}$/.test(billete.hora ?? '')
    return (
      <div data-tarjeta-crema={datos} {...atributos} className="relative">
        <div data-reserva-plegable={abierta ? 'abierta' : 'cerrada'}>
          <BilleteMarmol
            iso={billete.iso}
            dayNumber={billete.dayNumber}
            datos={datos}
            abajo={
              <>
                <FilaQueDespliega abierta={abierta} onToggle={() => setAbierta((a) => !a)} datos={datos} accion={billete.accion}>
                  {/* (V113p) La misma fila abierta y cerrada (Design B y F): «Datos de la entrada» o, con el documento subido, «✓ Tu entrada · …». */}
                  {typeof billete.textoAbajo === 'string' ? <span style={{ font: "500 15px 'Geist'", color: '#6F6A60' }}>{billete.textoAbajo}</span> : billete.textoAbajo}
                </FilaQueDespliega>
                {siempre && <div data-billete-extra className="flex flex-col gap-3 px-4 pb-3">{siempre}</div>}
                {abierta && (
                  <div data-reserva-abierta={datos} className="flex flex-col gap-3 px-4 pb-4">
                    {children}
                  </div>
                )}
                {pie && <div data-billete-extra className="px-4 pb-3">{pie}</div>}
              </>
            }
          >
            <div className="flex items-start justify-between gap-2">
              <RotuloDeBillete datos={datos}>{billete.rotulo}</RotuloDeBillete>
              <span className="-mr-3 -mt-2 flex flex-none items-center">{iconosEn}</span>
            </div>
            <div className="mt-1 flex items-end justify-between gap-3">
              <div className="min-w-0 flex-1">
                {hayHora && (
                  <span className="block" data-reserva-hora style={{ font: "400 44px/1 'Instrument Serif',serif" }}>
                    {billete.hora}
                  </span>
                )}
                <span {...nombreDatos} className="mt-1 block min-w-0 [overflow-wrap:anywhere]" style={{ font: "400 24px/1.1 'Instrument Serif',serif", color: '#5A4425' }}>
                  {nombre}
                </span>
              </div>
              <span
                data-miniatura-reserva={foto ? 'foto' : 'icono'}
                className="relative flex h-[68px] w-[68px] flex-none items-center justify-center overflow-hidden text-white"
                style={{ borderRadius: 20, boxShadow: '0 8px 16px -10px rgba(28,34,48,.55)', background: `linear-gradient(150deg,oklch(0.72 0.07 ${h}),oklch(0.46 0.06 ${(h + 25) % 360}))` }}
              >
                {foto ? <ImagenConFundido src={foto} fondo="transparent" loading="lazy" /> : <Icono nombre={icono} size={24} />}
              </span>
            </div>
            {linea && (
              <span className="sr-only" data-reserva-linea>
                {linea}
              </span>
            )}
            <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => setAbierta((a) => !a)} data-reserva-flecha={datos} className="sr-only" />
          </BilleteMarmol>
        </div>
      </div>
    )
  }
  if (lunas) {
    const nombreSolo = ['aloj'].includes(datos)
    void nombreSolo
    const noches = Math.max(0, lunas.noches)
    return (
      // (V113n) El alojamiento y el coche también son un BILLETE (sin talón): los mismos tres mordiscos, hechos por `BilleteMarmol`.
      <div data-tarjeta-crema={datos} {...atributos} className="relative">
        <BilleteMarmol
          sinTalon
          datos={datos}
          estilo={{ background: 'linear-gradient(160deg,#FFFFFF 55%,#FFF8E8)' }}
          abajo={
            lunas.sinFila || lunas.coche?.sinFila ? undefined : (
              <>
                <div data-alojamiento-fila className="-mx-0">
                  <FilaQueDespliega sinNada={lunas.sinNada} abierta={abierta && !lunas.sinNada} onToggle={() => setAbierta((x) => !x)} datos={datos} atributos={{ 'aria-label': abierta ? 'Cerrar la reserva' : 'Abrir la reserva', 'data-reserva-flecha': datos }}>
                    {typeof lunas.textoAbajo === 'string' ? <span style={{ font: "500 15px 'Geist'", color: '#6F6A60' }}>{lunas.textoAbajo}</span> : lunas.textoAbajo}
                  </FilaQueDespliega>
                </div>
                {siempre && <div data-billete-extra className="px-4 pb-3">{siempre}</div>}
                {abierta && (
                  <div data-reserva-abierta={datos} className="flex flex-col gap-3 px-4 pb-4 pt-2">
                    {children}
                  </div>
                )}
                {pie && <div data-billete-extra className="px-4 pb-3">{pie}</div>}
              </>
            )
          }
        >
        <div data-reserva-plegable={abierta ? 'abierta' : 'cerrada'} className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-1">
            <div className="min-w-0 flex-1">
              <RotuloDeBillete datos={datos}>{lunas.rotulo ?? lunas.coche?.rotulo ?? 'TU ALOJAMIENTO'}</RotuloDeBillete>
              <span {...nombreDatos} className="mt-1 block min-w-0 [overflow-wrap:anywhere]" style={{ font: "400 30px/1.05 'Instrument Serif',serif" }}>
                {nombre}
              </span>
              {(lunas.subtitulo ?? lunas.coche?.subtitulo) && (
                <span data-coche-subtitulo className="mt-1 block" style={{ font: "400 14px/1.3 'Geist'", color: '#6F6A60' }}>
                  {lunas.subtitulo ?? lunas.coche?.subtitulo}
                </span>
              )}
            </div>
            <span className="-mr-2.5 -mt-1.5 flex flex-none items-center">{iconosEn}</span>
          </div>
          <div className="flex items-start gap-2">
            {linea && <span className="sr-only" data-reserva-linea data-alojamiento-franja>{linea}</span>}
            <FechaDeLuna iso={lunas.entrada} rotulo={lunas.coche ? 'RECOGIDA' : 'ENTRADA'} hora={lunas.horas?.entrada} datos="entrada" />
            <div className="mt-[18px] flex min-w-0 flex-1 flex-col items-center gap-2.5">
              <div className="flex w-full items-center gap-1.5">
                <span aria-hidden="true" className="h-0 flex-1" style={{ borderTop: LINEA_PUNTOS }} />
                {lunas.coche ? (
                  <span aria-hidden="true" className="flex flex-none items-center" style={{ color: '#B58A2E' }} data-coche-icono>
                    <IconoCoche />
                  </span>
                ) : (
                  <span aria-hidden="true" className="flex flex-none items-center gap-1.5" style={{ color: '#B58A2E' }} data-lunas={noches}>
                    {Array.from({ length: Math.min(noches, 4) }).map((_, i) => (
                      <Luna key={i} />
                    ))}
                    {noches > 4 && (
                      <span data-lunas-mas style={{ font: "700 13px 'Geist'", color: '#6E5018' }}>{`+${noches - 4}`}</span>
                    )}
                  </span>
                )}
                <span aria-hidden="true" className="h-0 flex-1" style={{ borderTop: LINEA_PUNTOS }} />
              </div>
              {lunas.coche && (
                <span data-coche-dias className="whitespace-nowrap rounded-full px-3.5 py-1.5" style={{ background: '#F7EBD2', color: '#6E5018', font: "700 12px 'Geist Mono',monospace", letterSpacing: '.14em' }}>
                  {lunas.coche.dias === 1 ? '1 DÍA' : `${lunas.coche.dias} DÍAS`}
                </span>
              )}
              {!lunas.coche && noches > 0 && (
                <span data-alojamiento-noches-tarjeta className="whitespace-nowrap rounded-full px-3.5 py-1.5" style={{ background: '#F7EBD2', color: '#6E5018', font: "700 14px 'Geist'" }}>
                  {nochesTexto(noches)}
                </span>
              )}
            </div>
            <FechaDeLuna iso={lunas.salida} rotulo={lunas.coche ? 'DEVOLUCIÓN' : 'SALIDA'} hora={lunas.horas?.salida} datos="salida" />
          </div>
        </div>
        </BilleteMarmol>
        {lunas.coche?.sinFila && siempre}
        {lunas.coche?.sinFila && pie}
      </div>
    )
  }
  return (
    <TarjetaCrema datos={datos} atributos={atributos}>
      <div data-reserva-plegable={abierta ? 'abierta' : 'cerrada'} className="flex gap-3">
        {!sinMiniatura && (
          <span
            data-miniatura-reserva={foto ? 'foto' : 'icono'}
            className="relative flex w-[62px] flex-none items-center justify-center self-stretch overflow-hidden text-white"
            style={{ minHeight: 76, borderRadius: 14, background: `linear-gradient(150deg,oklch(0.72 0.07 ${h}),oklch(0.46 0.06 ${(h + 25) % 360}))` }}
          >
            {foto ? <ImagenConFundido src={foto} fondo="transparent" loading="lazy" /> : <Icono nombre={icono} size={22} />}
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-start gap-1">
            <span {...nombreDatos} className="min-w-0 flex-1 [overflow-wrap:anywhere]" style={{ font: sinMiniatura ? "400 27px/1.08 'Instrument Serif',serif" : "400 22px/1.08 'Instrument Serif',serif" }}>
              {nombre}
            </span>
            <span className="-mr-2.5 -mt-1.5 flex flex-none items-center">{typeof iconos === 'function' ? iconos(() => setAbierta(true)) : iconos}</span>
          </div>
          <div className="mt-auto flex items-center justify-between gap-2">
            {franja ? <span data-reserva-linea className="flex min-w-0 flex-wrap items-center gap-1.5">{franja}</span> : null}
            {!franja && linea && (
              <span data-reserva-linea className="flex min-w-0 items-center gap-1.5" style={{ font: "600 11.5px 'Geist Mono',monospace", letterSpacing: '.04em', color: '#6F4E37' }}>
                <Icono nombre="reloj" size={13} style={{ color: '#B58A2E' }} />
                <span className="truncate">{linea}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setAbierta((a) => !a)}
              aria-expanded={abierta}
              aria-label={abierta ? 'Cerrar la reserva' : 'Abrir la reserva'}
              data-reserva-flecha={datos}
              className="zona-toque ml-auto flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full border-none bg-[#F3EDE2]"
            >
              <Icono nombre="abajo" size={13} style={{ color: '#1C2230', transform: abierta ? 'rotate(180deg)' : 'none', transition: 'transform .25s' }} />
            </button>
          </div>
        </div>
      </div>
      {siempre}
      {abierta && (
        <div data-reserva-abierta={datos} className="flex flex-col gap-3 pt-3" style={{ borderTop: '1px dashed rgba(28,34,48,.2)' }}>
          {children}
        </div>
      )}
      {pie}
    </TarjetaCrema>
  )
}

/** (V111b, Design M) La fecha de entrada o de salida de un hotel: un cuadrito azul noche («LUN / 21 / DIC») con su rótulo debajo. */
function FechaDeLuna({ iso, rotulo, hora, datos }: { iso: string | null; rotulo: string; hora?: string | null; datos: string }) {
  const t = textosDelTalon(iso, null)
  return (
    <span data-fecha-luna={datos} className="flex flex-none flex-col items-center gap-1.5">
      <span className="flex flex-col items-center justify-center rounded-[18px]" style={{ width: 86, height: 80, background: 'var(--azul-noche-degradado)', color: ORO_SOBRE_NOCHE, boxShadow: '0 10px 18px -12px rgba(14,21,48,.7)' }}>
        <span style={{ font: "700 10.5px 'Geist Mono',monospace", letterSpacing: '.18em' }}>{t.semana}</span>
        <span style={{ font: "400 34px/1 'Instrument Serif',serif", color: '#FFFFFF' }}>{t.num}</span>
        <span style={{ font: "700 10.5px 'Geist Mono',monospace", letterSpacing: '.18em', minHeight: 12 }}>{t.mes}</span>
      </span>
      <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#7A756B' }}>{rotulo}</span>
      {/* (V113v) La hora, debajo de la fecha grande y de su rótulo. */}
      {hora && /^\d{1,2}:\d{2}$/.test(hora) && (
        <span data-fecha-luna-hora={datos} className="-mt-1" style={{ font: "700 15px 'Geist'", color: '#1C2230' }}>
          {hora}
        </span>
      )}
    </span>
  )
}

/** (V113f) El coche entre las dos fechas. */
function IconoCoche() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 16V11l1.8-4.2A1.5 1.5 0 0 1 8.2 6h7.6a1.5 1.5 0 0 1 1.4.8L19 11v5M5 16h14M5 16v2.5M19 16v2.5M7.5 13.2h.01M16.5 13.2h.01" />
    </svg>
  )
}

/** Una luna (una noche). */
function Luna() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
    </svg>
  )
}
