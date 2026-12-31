import { useSubirPapelDeReserva } from '../../reservas/useSubirPapelDeReserva'
import { useState } from 'react'
import { FranjaCoincideEnDias } from '../../reservas/CoincideConTuVisita'
import type { Coincidencia } from '../../../../lib/reservasQueCoinciden'
import { comidaIncluidaDeLaReserva } from '../../../../lib/actividadDelDia'
import type { DayPlan, Excursion, Route } from '../../../../lib/types'
import type { Reservation } from '../../../../lib/bookings'
import { fechaCorta } from '../../../../lib/nombreDeDia'
import { enlaceComoLlegarAlojamiento } from '../../../../lib/direccionAlojamiento'
import { filasDeBilletes, horaSinCero, nombreDeLaExcursion, palabraDelMedio } from '../../../../lib/reservasUnidas'
import { trayectoDeLaReservaExtra, type ReservaExtra } from '../../../../lib/reservasExtra'
import { excursionConCodigo } from '../../../../store/useBilleteStore'
import { useBilletesDeExcursiones } from '../../../../hooks/useBilleteExcursion'
import { segunGrupo } from '../../../../lib/viajaEnGrupo'
import { Icono } from '../../../ui/Icono'
import { ImagenConFundido } from '../../../ui/ImagenConFundido'
import { BOTON_ORO } from '../../../ui/botonesOro'
import { IconoDeDocumento, LapizDeReserva } from '../../reservas/BotonesDeReserva'
import { FilaQueDespliega, LINEA_PUNTOS } from '../../reservas/BilleteMarmol'
import { CodigoPantallaCompleta } from '../../reservas/TarjetaBillete'
import { CajasGrandes, D_FILAS, ListaFinaDeDatos, TextoDeFilaConDocumento, cajasDelBilleteGrandes, type CajaGrande, type FilaFina, type TipoDeDocumento } from '../../reservas/FilasDeDatos'
import { iconoDeMedio } from '../../reservas/BloqueReservas'
import { ComoLlegarEstacion } from '../../reservas/ComoLlegarEstacion'
import { estacionDeLaReserva } from '../../../../lib/estacionDeSalida'
import { useRouteStore } from '../../../../store/useRouteStore'
import { CajaDeParada, NOMBRE_SOBRE_FOTO, PILDORA_FOTO, TARJETA_PARADA } from './ParadaHoy'
import { BloqueDeConsejos } from './ConsejosDelDia'
import type { ConsejoDelDia } from '../../../../lib/consejosDelDia'

/**
 * (V76; Design «Añadir una reserva» R9 y R10) HOY, EL FERRY (TREN, AUTOBÚS) QUE LLEVA UNA RESERVA, con el formato de la tarjeta de la parada (la misma de la llegada, V62): la imagen arriba con su etiqueta y su título, dos cajas y, debajo, UNA FILA POR BILLETE
 * con su QR (dorado si el billete está guardado en RESERVAS, gris con «+» si falta; al tocar el gris, RESERVAS a subirlo).
 *  · `TarjetaDeExcursionConTransporte` (R9): la excursión que se hace por tu cuenta con el ferry unido. Cajas «SALIDA · Órzola · 10:00» y «EXCURSIÓN · Día entero · Con ferry» («RECOGIDA» es solo de una excursión organizada, con su punto de encuentro, y no sale aquí);
 *    filas «Ferry de las 10:00 desde Órzola» y «Ferry de vuelta · 17:30 · Falta tu billete»; [Cómo llegar] (al puerto de salida).
 *  · `TarjetaDeReservaExtraHoy` (R10): un ferry, tren, autobús u «otra» que no es de ninguna excursión, en su día: «FERRY · Ferry a Fuerteventura», cajas SALE y LLEGA y la fila con su QR. En DÍAS (`sinFoto`) lleva la misma tarjeta sin la imagen.
 * REGLA «HOY y RESERVAS, los mismos datos»: aquí no se guarda NADA. La hora, el puerto y el billete (el código) se leen de la reserva guardada en RESERVAS (`useBilletesDeExcursiones`, la clave es el id de la reserva).
 * Consultas a Supabase: ninguna (todo sale de la ruta y del móvil).
 */
export const TRAZO = {
  barco: 'M3 17l2 3h14l2-3M5 17l1-6h12l1 6M12 11V4M12 4l4 3-4 1',
  dia: 'M7 3v3M17 3v3M4 8h16v12H4zM8 13h3',
  maleta: 'M6 8h12l1 12H5zM9 8a3 3 0 0 1 6 0',
  reloj: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  lugar: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
}

/** La imagen fija del trayecto (el mar, el tren…): ningún sitio tiene foto, así que va una de colores como la de la llegada. */
function ImagenDelTrayecto({ foto }: { foto?: string | null }) {
  if (foto) return <ImagenConFundido src={foto} fondo="#2F7C95" loading="lazy" alt="" />
  return (
    <span aria-hidden="true" className="absolute inset-0 block" style={{ background: 'linear-gradient(180deg,#86B4CC 0%,#3B7FA0 52%,#173B5A 100%)' }}>
      <span className="absolute inset-0" style={{ background: 'repeating-linear-gradient(135deg,rgba(255,255,255,.05) 0 2px,transparent 2px 16px)' }} />
    </span>
  )
}

/** Cada reserva se sube en su sitio de RESERVAS: la excursión unida, en «Excursiones»; la suelta, en su bloque (Ferry, Tren…). */

/** Una fila de billete: el círculo oscuro con el medio, el título, la línea de debajo y el QR a la derecha. */
export function FilaDeBilleteHoy({ reserva, titulo, sub, sencilla = false }: { reserva: ReservaExtra; titulo: string; sub: string; /** (V81, R13) La fila de una reserva suelta: solo «Tu reserva» y su QR, sin el círculo del medio (el nombre y la hora ya están arriba). */ sencilla?: boolean }) {
  const billetes = useBilletesDeExcursiones()
  const billete = billetes.de(reserva.id)
  const hay = Boolean(excursionConCodigo(billete)) && Boolean(billete?.codigo)
  const [ampliado, setAmpliado] = useState(false)
  const papel = useSubirPapelDeReserva(reserva)
  return (
    <div data-hoy-fila-billete={reserva.id} data-hoy-fila-billete-tipo={reserva.kind} className={`flex items-center gap-3 ${sencilla ? 'rounded-2xl py-2.5 pl-3.5 pr-2.5' : 'rounded-[18px] py-2.5 pl-3 pr-1.5'}`} style={{ background: '#FBF3E2', border: `1px solid rgba(181,138,46,${sencilla ? '.45' : '.4'})` }}>
      {!sencilla && (
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full" style={{ background: '#1C2230', color: '#F3D88F' }}>
          <Icono nombre={reserva.kind === 'otra' ? 'reservas' : iconoDeMedio(reserva.kind === 'tren' ? 'tren' : reserva.kind === 'bus' ? 'bus' : 'ferry')} size={18} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span data-hoy-fila-titulo className="[overflow-wrap:anywhere]" style={{ font: "700 14.5px/1.2 'Geist'", color: '#1C2230' }}>
          {titulo}
        </span>
        {sub && (
          <span data-hoy-fila-sub style={{ font: "500 12px 'Geist'", color: 'rgba(28,34,48,.6)' }}>
            {sub}
          </span>
        )}
      </span>
      <IconoDeDocumento hay={hay} tipo={reserva.kind === 'otra' ? 'reserva' : 'qr'} onAbrir={() => setAmpliado(true)} directo onAnadir={papel.pedir} etiqueta={hay ? 'Ver el código en grande' : 'Sube tu billete en RESERVAS'} datos={`hoy-${reserva.kind}`} />
      {papel.nodos}
      {ampliado && hay && billete?.codigo && <CodigoPantallaCompleta codigo={billete.codigo} titulo={reserva.name} cuando={`${reserva.dateIso ? fechaCorta(reserva.dateIso) : ''} · ${reserva.time}`.replace(/^ · /, '')} pie={trayectoDeLaReservaExtra(reserva)} onClose={() => setAmpliado(false)} />}
    </div>
  )
}

/**
 * (V113n, Design A1-A3) LA FILA FINA «Datos de tu reserva» de una reserva suelta en DÍAS (tren, autobús, ferry, coche, «otra»): la línea de puntos y la misma fila de la V113d, SIEMPRE cerrada al pintarse (se abre a mano).
 * Abierta: «+ Añade tu billete» (entradas: «tu entrada»; lo demás: «tu reserva») con el QR a la derecha (candado sin pase); si el documento ya está, «Ver tu billete» con el QR dorado. Sin franja blanca: va dentro de la tarjeta.
 * Sin consultas a Supabase (todo sale de lo guardado).
 */
export function FilaDatosDeTuReserva({ datos, texto, hay, tipoQr = 'qr', onAbrir, tipoDoc, detalle, filas, cajas }: { /** (V116b) Los tres datos grandes del billete (tren, autobús, ferry), siempre. */ cajas?: CajaGrande[]; /** (V113p) Qué documento es (para «✓ Tu billete · …» con él subido) y lo que dice la fila cerrada. */ tipoDoc?: TipoDeDocumento; detalle?: string | null; /** (V113p) La lista fina de lo que haya (el precio, el último); la misma que en RESERVAS. */ filas?: FilaFina[]; datos: string; /** «Añade tu billete» / «Añade tu reserva» / «Añade tu entrada». */ texto: string; hay: boolean; tipoQr?: 'qr' | 'reserva'; onAbrir?: () => void; }) {
  const [abierta, setAbierta] = useState(false)
  return (
    <div data-datos-de-tu-reserva={datos} data-datos-estado={abierta ? 'abierta' : 'cerrada'} className="-mx-1.5">
      <div aria-hidden="true" className="mx-1.5 mb-0.5" style={{ borderTop: LINEA_PUNTOS }} />
      <FilaQueDespliega abierta={abierta} onToggle={() => setAbierta((a) => !a)} datos={datos} sinNada={!hay && !cajas?.length && !filas?.length} atributos={{ 'aria-label': abierta ? 'Cerrar los datos de tu reserva' : 'Abrir los datos de tu reserva' }}>
        {hay && tipoDoc ? <TextoDeFilaConDocumento tipo={tipoDoc} detalle={detalle} /> : <span style={{ font: "500 15px 'Geist'", color: '#6F6A60' }}>Datos de tu reserva</span>}
      </FilaQueDespliega>
      {abierta && (
        <div data-datos-abiertos={datos} className="flex flex-col gap-2 px-1.5 pb-1 pt-1">
          {cajas && <CajasGrandes cajas={cajas} datos={datos} />}
          {filas && filas.length > 0 && <ListaFinaDeDatos filas={filas} datos={datos} />}
          {/* (V129u §3) En DÍAS, solo para ver: se sube con el icono gris de arriba. */}
          {hay && (
            <div className="flex h-[50px] items-center justify-between rounded-[15px] pl-4 pr-1" style={{ background: '#FBF3E2', border: '1px solid rgba(181,138,46,.45)' }}>
              <span style={{ font: "700 14.5px 'Geist'", color: '#1C2230' }}>{texto.replace(/^Añade/, 'Ver')}</span>
              <IconoDeDocumento hay tipo={tipoQr} onAbrir={onAbrir} datos={datos} etiqueta="Ver el código en grande" />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function CabeceraDeTrayecto({ etiqueta, titulo, foto }: { etiqueta: string; titulo: string; foto?: string | null }) {
  return (
    <div data-hoy-foto-parada className="relative overflow-hidden" style={{ height: 150 }}>
      <ImagenDelTrayecto foto={foto} />
      <span className="absolute inset-0" style={{ background: 'linear-gradient(180deg,rgba(0,0,0,.14) 0%,rgba(0,0,0,0) 40%,rgba(0,0,0,.38))' }} />
      <span data-hoy-insignia className="absolute left-3.5 top-3.5 flex h-7 items-center rounded-full px-[13px]" style={{ ...PILDORA_FOTO, font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.14em' }}>
        {etiqueta}
      </span>
      <span data-hoy-transporte-titulo className="absolute inset-x-[18px] bottom-3.5 text-left" style={NOMBRE_SOBRE_FOTO}>
        {titulo}
      </span>
    </div>
  )
}

export const columnas = (n: number) => ({ gridTemplateColumns: `repeat(${Math.max(n, 2)}, minmax(0, 1fr))` }) as const

/** R9: la excursión por tu cuenta, con su ferry (tren, autobús) unido. */
export function TarjetaDeExcursionConTransporte({ route, day, excursion, unidas, consejos = [] }: { route: Route; day: DayPlan; excursion: Excursion | null; unidas: ReservaExtra[]; /** (V77, 13) Los consejos de la excursión (de los datos del destino), entre las cajas y los billetes. */ consejos?: ConsejoDelDia[] }) {
  const billetes = useBilletesDeExcursiones()
  const primero = unidas[0]
  if (!primero) return null
  const nombre = excursion ? nombreDeLaExcursion(excursion) : (day.curatedTitle ?? day.title ?? `Excursión desde ${day.city}`)
  const medio = palabraDelMedio(primero).toLowerCase()
  const mediaJornada = excursion?.page?.halfDay ?? excursion?.length === 'half-day'
  const filas = filasDeBilletes(unidas, (r) => Boolean(excursionConCodigo(billetes.de(r.id))))
  const salida = primero.origen?.trim() || route.destination
  const enlace = enlaceComoLlegarAlojamiento([primero.origen, route.destination].filter(Boolean).join(', '))
  return (
    <div data-hoy-excursion-transporte={excursion?.id ?? day.id} data-tarjeta="clara" className="flex-none overflow-hidden rounded-[28px]" style={TARJETA_PARADA}>
      <CabeceraDeTrayecto etiqueta="EXCURSIÓN" titulo={nombre} foto={excursion?.page?.photoUrl ?? null} />
      <div className="flex flex-col gap-3 px-3.5 pb-4 pt-3.5">
        <div className="grid gap-2" style={columnas(2)}>
          {/* Por tu cuenta: SALIDA (el puerto de donde sale el ferry y su hora); «RECOGIDA» es solo de una excursión organizada. */}
          <CajaDeParada dato="salida" trazo={TRAZO.dia} etiqueta="SALIDA" grande={salida} sub={horaSinCero(primero.time)} />
          <CajaDeParada dato="excursion" trazo={TRAZO.maleta} etiqueta="EXCURSIÓN" grande={mediaJornada ? 'Medio día' : 'Día entero'} sub={`Con ${medio}`} />
        </div>
        <BloqueDeConsejos consejos={consejos} cuando="la excursión" tono="claro" />
        {filas.map((f) => (
          <FilaDeBilleteHoy key={f.reserva.id} reserva={f.reserva} titulo={f.titulo} sub={f.sub} />
        ))}
        {enlace && (
          <a href={enlace} target="_blank" rel="noopener noreferrer" data-hoy-excursion-como-llegar className="flex h-[54px] items-center justify-center gap-[9px] rounded-2xl text-[15px] font-bold no-underline" style={BOTON_ORO}>
            <Icono nombre="comoIr" size={18} grosor={2} />
            {segunGrupo('Cómo llegar', 'Cómo llegar')}
          </a>
        )}
      </div>
    </div>
  )
}

/** (V113p) La lista fina de una reserva suelta, como en RESERVAS: compañía, estación o puerto, asiento, nº de reserva y el precio el último. Solo lo que haya. */
function filasDeUnaExtra(r: ReservaExtra, localizadorDelBillete: string | null): FilaFina[] {
  const loc = (r.locator ?? localizadorDelBillete ?? '').trim()
  return ([
    r.compania ? { clave: 'compania', rotulo: r.kind === 'ferry' ? 'Naviera' : 'Compañía', valor: r.compania, d: D_FILAS.compania } : null,
    r.kind !== 'otra' && r.kind !== 'ferry' && r.origen ? { clave: 'estacion', rotulo: 'Estación', valor: r.origen, d: D_FILAS.estacion } : null,
    loc ? { clave: 'localizador', rotulo: 'Nº de reserva', valor: loc.toUpperCase(), d: D_FILAS.localizador } : null,
  ] as (FilaFina | null)[]).filter((f): f is FilaFina => f !== null)
}

/** (V129u §3) El icono del documento de una reserva suelta en DÍAS: blanco si está; gris con «+» si falta (lleva a RESERVAS a subirlo). */
function IconoDeLaExtra({ reserva }: { reserva: ReservaExtra }) {
  const billete = useBilletesDeExcursiones().de(reserva.id)
  const hay = Boolean(excursionConCodigo(billete)) && Boolean(billete?.codigo)
  const [ampliado, setAmpliado] = useState(false)
  const papel = useSubirPapelDeReserva(reserva)
  return (
    <>
      <IconoDeDocumento
        hay={hay}
        tipo={reserva.kind === 'otra' ? 'reserva' : 'qr'}
        directo
        onAbrir={() => setAmpliado(true)}
        onAnadir={papel.pedir}
        datos={`dias-${reserva.kind}`}
      />
      {papel.nodos}
      {ampliado && hay && billete?.codigo && <CodigoPantallaCompleta codigo={billete.codigo} titulo={reserva.name} cuando={`${reserva.dateIso ? fechaCorta(reserva.dateIso) : ''} · ${reserva.time}`.replace(/^ · /, '')} pie={trayectoDeLaReservaExtra(reserva)} onClose={() => setAmpliado(false)} />}
    </>
  )
}

/** (V113n) La fila «Datos de tu reserva» de una reserva suelta, con su documento leído de RESERVAS (la clave es el id de la reserva). */
function FilaDeDatosDeUnaExtra({ reserva }: { reserva: ReservaExtra }) {
  const billetes = useBilletesDeExcursiones()
  const billete = billetes.de(reserva.id)
  const hay = Boolean(excursionConCodigo(billete)) && Boolean(billete?.codigo)
  const [ampliado, setAmpliado] = useState(false)
  const esOtra = reserva.kind === 'otra'
  return (
    <>
      <FilaDatosDeTuReserva
        datos={`dias-${reserva.kind}`}
        texto={esOtra ? 'Sube tu reserva' : 'Sube tu billete'}
        hay={hay}
        tipoQr={esOtra ? 'reserva' : 'qr'}
        onAbrir={() => setAmpliado(true)}
        tipoDoc={esOtra ? 'otra' : reserva.kind === 'bus' ? 'bus' : reserva.kind === 'ferry' ? 'ferry' : 'tren'}
        detalle={[reserva.coche ? `Coche ${reserva.coche.replace(/^coche\s*/i, '')}` : '', reserva.asiento ? `asiento ${reserva.asiento.replace(/^asiento\s*/i, '')}` : ''].filter(Boolean).join(', ') || null}
        filas={filasDeUnaExtra(reserva, billete?.localizador ?? null)}
        cajas={esOtra ? undefined : cajasDelBilleteGrandes(reserva.kind, { numero: reserva.numero, coche: reserva.coche, puerto: reserva.origen, asiento: reserva.asiento })}
      />
      {ampliado && hay && billete?.codigo && <CodigoPantallaCompleta codigo={billete.codigo} titulo={reserva.name} cuando={`${reserva.dateIso ? fechaCorta(reserva.dateIso) : ''} · ${reserva.time}`.replace(/^ · /, '')} pie={trayectoDeLaReservaExtra(reserva)} onClose={() => setAmpliado(false)} />}
    </>
  )
}

/**
 * R10 y (V81) R13 / R13b: un ferry, tren, autobús u «otra» que no es de ninguna excursión, en su día. `sinFoto`: la misma tarjeta sin la imagen (la lista de DÍAS): borde dorado que se ve, la etiqueta de su tipo y el nombre UNA vez,
 * las cajas A LAS / HASTA / LUGAR (las que haya; si solo hay una, de punta a punta) y, abajo, la fila «Tu reserva» con su QR (sin repetir el nombre ni la hora). En HOY (con imagen), un ferry, tren o autobús sigue con SALE y LLEGA.
 */
export function TarjetaDeReservaExtraHoy({ reserva, sinFoto = false, onEditar, coincidencias }: { reserva: Reservation; sinFoto?: boolean; /** (V108e) Solo en DÍAS: el lápiz de RESERVAS (abre la misma hoja de editar). */ onEditar?: () => void; /** (V108e) Solo en DÍAS: con qué otra reserva ya hecha coincide su hora. */ coincidencias?: Coincidencia[] }) {
  const r = reserva as ReservaExtra
  const esOtra = r.kind === 'otra'
  // (V132d §3) En DÍAS, «cómo llegar» junto a la estación (puerto) de salida: en la esquina de la caja LUGAR.
  const destino = useRouteStore((s) => s.route?.destination ?? '')
  const estacion = !sinFoto ? null : esOtra ? (r.lugar?.trim() ? { lugar: r.lugar.trim(), ciudad: destino } : null) : estacionDeLaReserva({ kind: r.kind, origen: r.origen, destinoDeViaje: r.destinoDeViaje, destino })
  const etiqueta = esOtra ? 'OTRA' : palabraDelMedio(r).toUpperCase()
  const hasta = r.returnTime ? horaSinCero(r.returnTime) : null
  const cajas: { dato: string; etiqueta: string; grande: string; sub: string; trazo: string }[] = []
  if (esOtra || sinFoto) {
    cajas.push({ dato: 'hora', etiqueta: 'A LAS', grande: horaSinCero(r.time), sub: '', trazo: TRAZO.reloj })
    if (hasta) cajas.push({ dato: 'hasta', etiqueta: 'HASTA', grande: hasta, sub: '', trazo: TRAZO.reloj })
    const lugar = esOtra ? r.lugar : r.origen
    if (lugar) cajas.push({ dato: 'lugar', etiqueta: 'LUGAR', grande: lugar, sub: '', trazo: TRAZO.lugar })
  } else {
    cajas.push({ dato: 'sale', etiqueta: 'SALE', grande: horaSinCero(r.time), sub: r.origen ?? '', trazo: TRAZO.barco })
    if (hasta) cajas.push({ dato: 'llega', etiqueta: 'LLEGA', grande: hasta, sub: r.destinoDeViaje ?? '', trazo: TRAZO.dia })
  }
  const titulo = r.name
  return (
    <div data-hoy-reserva-extra={r.kind} data-hoy-reserva-extra-id={r.id} data-tarjeta="clara" className="flex-none overflow-hidden rounded-[28px]" style={sinFoto ? { ...TARJETA_PARADA, border: '1.5px solid rgba(181,138,46,.7)', boxShadow: '0 14px 24px -18px rgba(110,80,24,.6)' } : TARJETA_PARADA}>
      {sinFoto ? (
        <div className="flex items-center gap-2.5 px-3.5 pt-3.5">
          <span data-hoy-insignia className="flex h-7 flex-none items-center rounded-full px-[11px]" style={{ background: '#1C2230', color: '#F3D88F', font: "700 10.5px 'Geist Mono',monospace", letterSpacing: '.12em' }}>
            {etiqueta}
          </span>
          <span data-hoy-transporte-titulo className="min-w-0 flex-1 [overflow-wrap:anywhere]" style={{ font: "400 24px/1.1 'Instrument Serif',serif" }}>
            {titulo}
          </span>
          <span className="-my-2 -mr-1 flex flex-none items-center"><IconoDeLaExtra reserva={r} /></span>
          {onEditar && <span className="-my-2 -mr-2.5 flex flex-none items-center"><LapizDeReserva onClick={onEditar} etiqueta={`Cambiar ${esOtra ? 'la reserva' : palabraDelMedio(r).toLowerCase()}`} datos={`dias-${r.kind}`} /></span>}
        </div>
      ) : (
        <CabeceraDeTrayecto etiqueta={etiqueta} titulo={titulo} />
      )}
      <div className="flex flex-col gap-3 px-3.5 pb-4 pt-3.5">
        {sinFoto && coincidencias && coincidencias.length > 0 && <FranjaCoincideEnDias coincidencias={coincidencias} />}
        <div data-hoy-cajas className="grid gap-2" style={{ gridTemplateColumns: sinFoto && cajas.some((c) => c.dato === 'lugar') && cajas.length > 1 ? cajas.map((c) => (c.dato === 'lugar' ? 'minmax(0, 1.7fr)' : 'minmax(0, 1fr)')).join(' ') : `repeat(${Math.max(cajas.length, 1)}, minmax(0, 1fr))` }}>
          {cajas.map((c) => (
            <CajaDeParada key={c.dato} dato={c.dato} trazo={c.trazo} etiqueta={c.etiqueta} grande={c.grande} sub={c.sub} compacta={sinFoto} arriba={c.dato === 'lugar' && estacion ? <ComoLlegarEstacion estacion={estacion} /> : undefined} />
          ))}
        </div>
        {sinFoto ? <FilaDeDatosDeUnaExtra reserva={r} /> : <FilaDeBilleteHoy reserva={r} titulo="Tu reserva" sub="" sencilla />}
        {/* (V87, 4) Una actividad con la cena o la comida incluida y su hora de fin: al acabar, la vuelta al alojamiento (sin hora de fin, ocupa el resto del día y no se dice nada). */}
        {esOtra && hasta && (comidaIncluidaDeLaReserva(r).cena || comidaIncluidaDeLaReserva(r).comida) && (
          <p data-hoy-vuelta-alojamiento className="m-0 text-[13px] font-medium text-[#1C2230]/65">
            {hasta} · Vuelta a tu alojamiento
          </p>
        )}
      </div>
    </div>
  )
}
