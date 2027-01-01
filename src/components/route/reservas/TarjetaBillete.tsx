import { OjoDeDocumento, VisorDeDocumento } from './DocumentoDeReserva'
import type { Persona } from '../../../store/useViajeCompartido'
import { CarasPequenas } from './ReservaEnGrupo'
import { useRouteStore } from '../../../store/useRouteStore'
import { copiarLocalizador } from '../../../lib/localizador'
import { D_QR } from './BotonesDeReserva'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { TEXTO_SIN_PERMISO } from '../../../lib/sinPermiso'
import { etiquetaDeTerminal } from '../../../lib/etiquetaDeTerminal'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ICONOS } from '../../../lib/iconos'
import { createPortal } from 'react-dom'
import type { LegState } from '../../../lib/reservasLegs'
import { diaEntero } from '../../../lib/billete'
import type { BilleteGuardado, CodigoDelBillete } from '../../../store/useBilleteStore'
import { Icono } from '../../ui/Icono'
import { iconoDeMedio, INK } from './BloqueReservas'
import { BotonAnadirDocumento, IconoDeDocumento, LapizDeReserva, PapeleraRoja, claveDocumentoDeMedio, type SoloLoMio } from './BotonesDeReserva'
import { CajasGrandes, ListaFinaDeDatos, TextoDeFilaConDocumento, cajasDelBilleteGrandes, resumenDeFilas, textoAnadir, type CajaGrande, type FilaFina, type TipoDeDocumento } from './FilasDeDatos'
import { BilleteMarmol, FilaQueDespliega, RotuloDeBillete } from './BilleteMarmol'
import { ESTILO_ICONO_MARMOL } from '../../ui/marmol'
import { puntoCorto } from '../../../lib/arrivalReturn'
import { estacionDeLaMitad } from '../../../lib/estacionDeSalida'
import { ciudadDeSalida, ladoDeFuera } from '../../../lib/billete'
import { ComoLlegarEstacion } from './ComoLlegarEstacion'
import { ladoCortoDeBillete } from '../../../lib/aeropuertosCiudad'
import { queEliminarTramo } from '../../../lib/queEliminar'
import { minDeHora } from '../../../lib/vuelosConEscala'
import { MasDatosPlegable, PlegableDeTarjetas } from './BilletesEnGrupo'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { CaraDePersona } from '../../compartir/CarasDelViaje'
import { useFotosDePerfil } from '../../../hooks/useFotosDePerfil'
import { nombreDe, useViajeCompartido } from '../../../store/useViajeCompartido'
import { ReservaDelTramo } from './EsLaReserva'
import { CandadoRedondo } from '../../pase/Candado'
import { textoBotonTarjetas } from '../../../lib/asignarTarjetas'
import { BotonTarjetas } from './BotonTarjetas'
import { useSubirTarjetas } from './SubirTarjetas'
import { LINEA_CHECKIN, tocaLineaDelCheckin } from '../../../lib/reservaDelVuelo'

/**
 * LA MITAD DEL VUELO (O DEL TREN…) EN RESERVAS, con su billete (Tanda 10S5 §4; 10S8 §3, `Piezas/Billete Reservas` B1b a B3). Todo lo del billete es de esta persona (se guarda en su móvil y se ve sin internet). Por bloques:
 *   1. El día y las horas: «IDA · Jueves 26 noviembre» con su lápiz (abre la hoja del vuelo), la hora grande (sin tarjeta, «Llegas a las 11:25»; con ella, las dos horas) y el trayecto.
 *   2. Los datos (solo con tarjeta o con datos puestos): vuelo, duración, terminal, asiento, localizador, con su lápiz («Datos del vuelo»).
 *   3. El código en pequeño con «Toca para ampliar»; o, sin él, [Añadir tarjeta de embarque] (con el candado sin pase). Sin duración calculada, sin «Desde el PDF…» y sin «Cambiar los datos».
 *   4. (V75) La papelera roja que quita ese lado va ARRIBA a la derecha, tras el QR y el lápiz.
 */

/** Los dibujos de las filas, los del diseño (avión, reloj, terminal, asiento, tren, billete). */
const DIBUJO = {
  avion: <path d="M21 15v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V8l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5.5z" />,
  tren: <path d={ICONOS.tren} />,
  reloj: <path d="M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />,
  terminal: <path d="M4 20V8l8-4 8 4v12M9 20v-6h6v6" />,
  asiento: <path d="M8 4v8h7l2 5M8 12v6M13 12v6" />,
  coche: <path d="M4 7h16v10H4zM4 12h16M9 7v10" />,
  billete: <path d={ICONOS.pase} />,
}

export interface FilaDeDato {
  clave: string
  texto: string
  dibujo: keyof typeof DIBUJO
}

/**
 * Los datos en su fila con su nombre: «Vuelo VY 6102», «1 h 55 min», «Terminal 1», «Asiento 14C», «Localizador ABC123» (tren: «Tren 03180», «3 h 2 min», «Coche 003», «Asiento 01D»). Solo los que haya.
 * (10S8) La duración calculada solo se pasa con la tarjeta puesta: sin tarjeta no sale.
 */
export function filasDelBillete(leg: Pick<LegState, 'mode' | 'codigo'>, billete: BilleteGuardado | null, duracion: string | null): FilaDeDato[] {
  const palabra = leg.mode === 'avion' ? 'Vuelo' : leg.mode === 'tren' ? 'Tren' : leg.mode === 'bus' ? 'Autobús' : 'Barco'
  const filas: FilaDeDato[] = []
  if (leg.codigo) filas.push({ clave: 'numero', texto: `${palabra} ${leg.codigo.toUpperCase()}`, dibujo: leg.mode === 'avion' ? 'avion' : 'tren' })
  if (duracion) filas.push({ clave: 'duracion', texto: duracion, dibujo: 'reloj' })
  if (billete?.terminal) filas.push({ clave: 'terminal', texto: /^terminal/i.test(billete.terminal) ? billete.terminal : `Terminal ${billete.terminal}`, dibujo: 'terminal' })
  if (billete?.coche) filas.push({ clave: 'coche', texto: /^coche/i.test(billete.coche) ? billete.coche : `Coche ${billete.coche}`, dibujo: 'coche' })
  if (billete?.asiento) filas.push({ clave: 'asiento', texto: /^asiento/i.test(billete.asiento) ? billete.asiento : `Asiento ${billete.asiento}`, dibujo: 'asiento' })
  if (billete?.localizador) filas.push({ clave: 'localizador', texto: `${leg.mode === 'avion' ? 'Localizador' : 'Nº de reserva'} ${billete.localizador.toUpperCase()}`, dibujo: 'billete' })
  return filas
}

/**
 * (V64 §3; Design «Billete Datos» B1-B3) LAS CAJAS DE «DATOS DEL VUELO» (o del tren…): SEIS cajas en TRES filas de dos: COMPAÑÍA / VUELO, TERMINAL / ASIENTO, DURACIÓN / LOCALIZADOR (tren: COMPAÑÍA / TREN, ESTACIÓN / ASIENTO, DURACIÓN / LOCALIZADOR).
 * Una caja SIN DATO no sale y las demás se recolocan sin huecos (B2). La duración es la de las horas reales (la calcula quien llama; sin tarjeta no sale). Solo los datos que haya; nunca uno inventado.
 */
export interface CajaDelBillete {
  /** (V107b) Una línea gris debajo del valor («Con la tarjeta»). */
  sub?: string
  clave: string
  rotulo: string
  valor: string
  /** El trazo del icono (los de Design). */
  d: string
}
export const D_CAJAS = {
  compania: 'M4 8h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18',
  vuelo: 'M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z',
  tren: 'M7 3h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM4 11h16M8 21l2-3M16 21l-2-3M8.5 14.5h.01M15.5 14.5h.01',
  terminal: 'M4 21V9l8-5 8 5v12M9 21v-7h6v7',
  estacion: 'M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10zM12 8.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  asiento: 'M7 4h6a2 2 0 0 1 2 2v7H7zM15 13h3a2 2 0 0 1 2 2v3H9M9 18v3M18 18v3',
  duracion: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  localizador: 'M3 7h18v10H3zM9 7v10M13 10h4M13 14h3',
}
export function cajasDelBillete(leg: Pick<LegState, 'kind' | 'mode' | 'codigo' | 'compania' | 'otroPunto' | 'point'>, billete: BilleteGuardado | null, duracion: string | null): CajaDelBillete[] {
  const avion = leg.mode === 'avion'
  const conCoche = leg.mode === 'tren' || leg.mode === 'bus'
  const esIda = leg.kind === 'arrival'
  const cajas: CajaDelBillete[] = []
  const pon = (clave: string, rotulo: string, valor: string | null | undefined, d: string) => {
    const v = (valor ?? '').trim()
    if (v) cajas.push({ clave, rotulo, valor: v, d })
  }
  pon('compania', leg.mode === 'ferry' ? 'NAVIERA' : 'COMPAÑÍA', leg.compania, D_CAJAS.compania)
  pon('numero', avion ? 'VUELO' : leg.mode === 'tren' ? 'TREN' : leg.mode === 'bus' ? 'AUTOBÚS' : 'BARCO', leg.codigo?.toUpperCase(), avion ? D_CAJAS.vuelo : D_CAJAS.tren)
  // El lado por donde se sale: fuera en la ida (el otro punto) y Roma en la vuelta (el punto elegido). Entre paréntesis, «Barcelona (El Prat)» → «El Prat».
  const lugarDeSalida = esIda ? (leg.otroPunto ?? '') : leg.point ? puntoCorto(leg.point) : ''
  if (avion) {
    const t = etiquetaDeTerminal(billete?.terminal) // (V86) la misma función que HOY
    const aeropuerto = esIda ? (/\(([^)]+)\)/.exec(lugarDeSalida)?.[1] ?? '') : lugarDeSalida
    pon('terminal', 'TERMINAL', t ? `${t}${aeropuerto ? ` · ${aeropuerto}` : ''}` : null, D_CAJAS.terminal)
  } else if (lugarDeSalida) {
    pon('estacion', leg.mode === 'ferry' ? 'PUERTO' : 'ESTACIÓN', lugarDeSalida, D_CAJAS.estacion)
  }
  const coche = conCoche ? (billete?.coche ?? '').trim().replace(/^coche\s*/i, '') : ''
  const asiento = (billete?.asiento ?? '').trim().replace(/^asiento\s*/i, '')
  pon('asiento', 'ASIENTO', [coche ? `Coche ${coche}` : '', asiento].filter(Boolean).join(' · '), D_CAJAS.asiento)
  pon('duracion', 'DURACIÓN', duracion, D_CAJAS.duracion)
  pon('localizador', avion ? 'LOCALIZADOR' : 'Nº DE RESERVA', billete?.localizador?.toUpperCase(), D_CAJAS.localizador)
  // (V113q) Lo de «Más datos»: embarque, puerta (andén) y equipaje, solo los que se hayan escrito.
  pon('embarque', 'EMBARQUE', billete?.embarque, D_CAJAS.duracion)
  pon('puerta', avion ? 'PUERTA' : 'ANDÉN', billete?.puerta, D_CAJAS.estacion)
  if (leg.mode === 'tren') pon('altura', 'ALTURA / PISO', billete?.altura, D_CAJAS.asiento)
  if (avion) pon('equipaje', 'EQUIPAJE', billete?.equipaje, D_CAJAS.compania)
  return cajas
}

/**
 * (V116b, Eric) LOS TRES DATOS GRANDES de un billete, SIEMPRE (también sin pase): los de `cajasDelBilleteGrandes`. Devuelve además las claves de la lista fina que ya van arriba, para no repetirlas.
 */
export function cajasGrandesDelBillete(leg: Pick<LegState, 'kind' | 'mode' | 'codigo' | 'otroPunto' | 'point'>, billete: BilleteGuardado | null): { grandes: CajaGrande[]; usadas: Set<string> } {
  const puerto = leg.kind === 'arrival' ? (leg.otroPunto ?? '') : leg.point ? puntoCorto(leg.point) : ''
  const grandes = cajasDelBilleteGrandes(leg.mode, { terminal: etiquetaDeTerminal(billete?.terminal), numero: leg.codigo, coche: billete?.coche, puerto, asiento: billete?.asiento })
  const usadas = new Set(grandes.map((c) => c.clave))
  if (usadas.has('puerto')) usadas.add('estacion')
  return { grandes, usadas }
}

/** (V64 §3) El rótulo y la frase del bloque oscuro del documento: «TARJETA DE EMBARQUE · Enséñala en la puerta»; tren «TU BILLETE · Enséñalo al revisor»; ferry «Enséñalo al embarcar»; autobús «Enséñalo al conductor». */
export function textoDelDocumento(mode: LegState['mode']): { rotulo: string; frase: string } {
  if (mode === 'avion') return { rotulo: 'TARJETA DE EMBARQUE', frase: 'Enséñala en la puerta' }
  return { rotulo: 'TU BILLETE', frase: mode === 'ferry' ? 'Enséñalo al embarcar' : mode === 'bus' ? 'Enséñalo al conductor' : 'Enséñalo al revisor' }
}

/** El código en una imagen (el recorte guardado). Sin imagen, nada. */
export function ImagenDelCodigo({ codigo, tam, datos }: { codigo: CodigoDelBillete; tam: number; datos?: string }) {
  const fuente = codigo.dibujo ?? codigo.imagen
  if (!fuente) return null
  return <img src={fuente} alt="Código de tu billete" width={tam} height={tam} data-codigo-imagen={datos} style={{ width: tam, height: tam, objectFit: 'contain', display: 'block', background: '#fff', imageRendering: codigo.dibujo ? 'auto' : 'pixelated' }} />
}

/** La cabecera de una mitad: «IDA» / «VUELTA», el día y el lápiz de arriba (la hoja del vuelo). `onToggle`: la Ida plegada (B2c) se abre y se cierra tocando su línea. */
export function CabeceraDeMitad({ leg, fecha, resto, onCambiar, onToggle, pasada, documento, onQuitar, rotulo, clave }: { /** (V76) «IDA · 1 DE 2»: el rótulo de un tramo cuando hay escalas (sin él, «IDA» / «VUELTA»), y la clave de sus iconos (`escala-arrival-0`; sin ella, la mitad). */ rotulo?: string; clave?: string; /** (V75) La papelera, la tercera tras el QR y el lápiz. */ onQuitar?: () => void; /** (V45 §1) El QR junto al lápiz: gris con «+» si falta la tarjeta, dorado si está (al tocarlo, en grande). */ documento?: { hay: boolean; onAbrir: () => void }; leg: Pick<LegState, 'kind' | 'mode'>; fecha: string; /** (B2c) Lo que va tras el día en la línea plegada: «11:25 · Fiumicino». */ resto?: string; onCambiar: () => void; onToggle?: () => void; pasada?: boolean }) {
  const esIda = leg.kind === 'arrival'
  const contenido = (
    <>
      <span className="inline-flex h-6 flex-none items-center gap-1.5 rounded-full px-[11px]" style={{ background: '#1C2230', color: '#F3D88F', font: "700 11px 'Geist Mono',monospace", letterSpacing: '.14em' }}>
        <Icono nombre={iconoDeMedio(leg.mode)} size={12} />
        {rotulo ?? (esIda ? 'IDA' : 'VUELTA')}
      </span>
      <span className={resto ? "min-w-0 flex-1" : "min-w-0 flex-auto whitespace-nowrap"} style={{ font: "600 14px 'Geist'", color: INK, textAlign: 'left' }} data-mitad-fecha>
        {fecha}
        {resto ? <span data-mitad-resumen> · {resto}</span> : null}
      </span>
    </>
  )
  return (
    <div className="flex items-center gap-2.5" data-mitad-cabecera={leg.kind}>
      {onToggle ? (
        <button type="button" onClick={onToggle} aria-expanded={!pasada} data-mitad-plegable={leg.kind} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1 border-none bg-transparent p-0">
          {contenido}
        </button>
      ) : (
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">{contenido}</span>
      )}
      <span className="-my-2 -mr-2.5 flex flex-none items-center">
        {documento && <IconoDeDocumento hay={documento.hay} onAbrir={documento.onAbrir} datos={`vuelo-${clave ?? leg.kind}`} />}
        <LapizDeReserva onClick={onCambiar} etiqueta={`Cambiar ${rotulo ? 'este tramo' : esIda ? 'la ida' : 'la vuelta'}`} datos={`mitad-${clave ?? leg.kind}`} atributos={{ 'data-cambiar-mitad': '' }} />
        {onQuitar && <PapeleraRoja onClick={onQuitar} etiqueta={`Quitar ${rotulo ? 'este tramo' : esIda ? 'la ida' : 'la vuelta'}`} que={rotulo ? `tu escala ${leg.kind === 'arrival' ? 'de la ida' : 'de la vuelta'}` : queEliminarTramo(leg.mode, esIda)} datos={`mitad-${clave ?? leg.kind}`} atributos={{ 'data-eliminar': 'derecha' }} />}
      </span>
    </div>
  )
}

export function TarjetaBillete({
  leg,
  trayecto,
  fecha,
  billete,
  duracion,
  horaFuera,
  onCambiar,
  onQuitar,
  onAnadirTarjeta,
  onAmpliar,
  onDatos,
  miQr,
  rotulo,
  clave,
  precio,
  enGrupo,
  papelera,
}: {
  /** (V113t) Billetes en grupo: «3 de 4» en la fila cerrada, la lista fina plegada («Más datos») con 2 o más personas y, debajo, «Los de cada uno» y «Cambiar mi billete». */
  enGrupo?: { /** (V131a §3) Quien va en este trayecto. */ van?: Persona[]; chapita: string | null; plegarDatos: boolean; resumenDatos: string; billetes?: { puestos: number; total: number; faltan?: { nombre: string; yo: boolean }[] }; localizador?: string | null; /** El número de vuelo que traen las tarjetas del grupo, para quien no lo escribió. */ numero?: string | null; lista: ReactNode }
  /** (V120b §1) Hay algún QR que enseñar (el mío o el de quien va conmigo). */
  /** (V129s §5) En el vuelo de otro grupo: ¿tengo YO mi código? (el icono de arriba es de quien mira). */
  miQr?: boolean
  /** (V119b §2) En grupo: la pregunta «¿solo tu billete o para todos?», quitar solo el mío (quien no administra) o ninguna papelera (no administra y no tiene nada suyo). */
  papelera?: { oculta?: boolean; onClick?: () => void; que?: string; pregunta?: string; soloLoMio?: SoloLoMio }
  /** (V113p) La fila del PRECIO (siempre la última de la lista fina): solo la lleva la mitad que guarda el precio. */
  precio?: FilaFina | null
  /** (V76) Un tramo de un vuelo con escala: «IDA · 1 DE 2» y la clave de sus iconos. */
  rotulo?: string
  clave?: string
  leg: LegState
  trayecto: string
  fecha: string
  billete: BilleteGuardado | null
  duracion: string | null
  /** La hora del lado de fuera (salida de la ida / llegada de la vuelta), si el viajero la puso o el billete la trae. */
  horaFuera: string | null
  /** El lápiz de arriba: la hoja del vuelo (horas, aeropuertos). */
  onCambiar: () => void
  onQuitar: () => void
  onAnadirTarjeta: () => void
  onAmpliar: () => void
  /** El lápiz del bloque de datos: «Datos del vuelo». */
  onDatos?: () => void
  /** (B2c) Con la Ida ya pasada, tocar la cabecera la pliega. */
  onToggle?: () => void
  /** (V45 §6) «⚠ Esta tarjeta es del viernes 13 y tu vuelo es el lunes 23. Revisa que sea la buena» con [Es correcta]: dentro de la tarjeta, junto al QR. */
}) {
  const esIda = leg.kind === 'arrival'
  const conCodigo = Boolean(billete?.codigo && (billete.codigo.dibujo || billete.codigo.imagen))
  // (10S8, B1b) Sin tarjeta ni datos guardados: solo la hora grande y el trayecto (ni fila de datos ni su lápiz). Con datos (o con la tarjeta): sus filas y el lápiz de «Datos del vuelo».
  // (10S9b §1) Lo escrito a mano en «Datos del vuelo» (localizador, terminal, asiento, coche) ya cuenta igual que lo leído del documento: guarda la misma fila privada y abre el bloque con su lápiz. El número del vuelo solo NO lo abre (viene también de la hoja del vuelo, «Ref. vuelo»).
  const conDatos = conCodigo || Boolean(leg.codigo) || Boolean(leg.compania) || Boolean(billete && (billete.localizador || billete.terminal || billete.asiento || billete.coche || billete.embarque || billete.puerta || billete.equipaje))
  // (V116b) Al abrir: los tres datos grandes SIEMPRE (con «—» el que falte), la lista fina con lo que haya (el precio el último) y, si falta, el botón «+ Añade tu …».
  // (V127b §1) Sin localizador de la reserva, el de la primera tarjeta.
  const billeteVisto = !billete?.localizador && enGrupo?.localizador ? ({ ...(billete ?? {}), localizador: enGrupo.localizador } as BilleteGuardado) : billete
  // (V132d §4) La duración es del vuelo, no de quien mira: sale si CUALQUIERA del tramo tiene su tarjeta (antes, solo en el móvil de quien tenía la suya).
  const duracionVista = conCodigo || (enGrupo?.billetes?.puestos ?? 0) > 0 ? duracion : null
  const cajasBase = conDatos || enGrupo?.localizador || duracionVista ? cajasDelBillete(leg, billeteVisto, duracionVista) : []
  // (V116b) Los tres datos grandes salen siempre, con pase o sin él; la lista no los repite.
  const { grandes, usadas } = cajasGrandesDelBillete({ ...leg, codigo: leg.codigo ?? enGrupo?.numero ?? null }, billete)
  // (V129a §5) El equipaje de toda la reserva; el mío solo aparte si es distinto.
  const equipajeReserva = useRouteStore((s) => (clave?.startsWith('aparte') ? null : ((leg.kind === 'arrival' ? s.route?.arrivalEquipaje : s.route?.departureEquipaje) ?? null)))
  const cajasConEquipaje = !equipajeReserva ? cajasBase : [
    ...cajasBase.filter((c) => c.clave !== 'equipaje' || c.valor.trim().toLowerCase() !== equipajeReserva.trim().toLowerCase()).map((c) => (c.clave === 'equipaje' ? { ...c, rotulo: 'TU EQUIPAJE' } : c)),
    { clave: 'equipaje-reserva', rotulo: 'EQUIPAJE', valor: equipajeReserva, d: D_CAJAS.compania },
  ]
  const filasFinas: FilaFina[] = [
    // (V129y §1) Con fila por persona, el equipaje va SOLO en su fila; viajando solo (sin filas) se queda en la lista.
    ...cajasConEquipaje.filter((c) => !usadas.has(c.clave) && !(enGrupo?.billetes && (c.clave === 'equipaje' || c.clave === 'equipaje-reserva'))).map((c) => ({ clave: c.clave, rotulo: c.rotulo.charAt(0) + c.rotulo.slice(1).toLowerCase(), valor: c.valor, d: c.d, ...(c.clave === 'localizador' ? { onClick: () => copiarLocalizador(c.valor, leg.mode === 'avion' ? 'Localizador' : 'Nº de reserva') } : {}) })),
    ...(precio ? [{ ...precio, onClick: precio.onClick }] : []),
  ]
  const conLaReserva = leg.mode === 'avion' && !clave?.startsWith('aparte')
  const tipoDoc: TipoDeDocumento = leg.mode === 'avion' ? 'vuelo' : leg.mode === 'tren' ? 'tren' : leg.mode === 'bus' ? 'bus' : 'ferry'
  // (V129k §1) Con el avión el botón elige el archivo directamente: dice «Sube».
  const botonTexto = textoAnadir(tipoDoc)
  // (V127a §2; V129a §1) Lo que dice el botón de abajo: cuántas faltan (en solitario, la mía).
  const botonTarjetas: { texto: string; nota?: string } | null = enGrupo?.billetes?.faltan
    ? textoBotonTarjetas(enGrupo.billetes.total, enGrupo.billetes.faltan, leg.mode === 'avion' ? 'tarjeta' : 'billete')
    : conCodigo ? null : { texto: botonTexto }
  // (V129a) Elegir el archivo directamente: el avión y, en grupo, también tren, autobús y ferry.
  const directo = !clave?.startsWith('aparte') && (leg.mode === 'avion' || Boolean(enGrupo?.billetes))
  const subirTarjetas = useSubirTarjetas(leg.kind)
  const detalleCerrado = (() => {
    const asiento = (billete?.asiento ?? '').trim().replace(/^asiento\s*/i, '')
    const coche = leg.mode === 'tren' || leg.mode === 'bus' ? (billete?.coche ?? '').trim().replace(/^coche\s*/i, '') : ''
    if (leg.mode === 'avion') return asiento ? `Asiento ${asiento}` : null
    const partes = [coche ? `Coche ${coche}` : '', asiento ? `asiento ${asiento}` : ''].filter(Boolean)
    return partes.length ? partes.join(', ') : null
  })()
  // (V113t) Con datos escritos a mano (asiento, localizador…) la fila cerrada también dice «Tu billete»: se ve en «Los de cada uno».
  const tieneMio = Boolean(billete && (billete.asiento || billete.localizador || billete.terminal || billete.coche || billete.embarque || billete.puerta || billete.equipaje))
  const iconoMedio = iconoDeMedio(leg.mode)
  const horas = horaFuera ? (esIda ? [horaFuera, leg.time] : [leg.time, horaFuera]) : null
  const [izqLargo, derLargo] = trayecto.split(' → ')
  // (V132d §3) Tren, autobús y ferry: «cómo llegar» junto a la estación (puerto) de salida.
  const ruta = useRouteStore((s) => s.route)
  const estacion = ruta ? estacionDeLaMitad({ mode: leg.mode, esIda, ladoFuera: ladoDeFuera(ciudadDeSalida(ruta), leg.otroPunto), point: leg.point, ciudadFuera: ciudadDeSalida(ruta), destino: ruta.destination }) : null
  const izq = ladoCortoDeBillete(izqLargo, leg.mode === 'avion')
  const der = derLargo == null ? undefined : ladoCortoDeBillete(derLargo, leg.mode === 'avion')
  // (V111k, Design A, A2 e I) El billete se ve CERRADO (el día, el rótulo, las horas, las ciudades) y debajo una fila fina «Datos del vuelo» con su flecha: al tocarla se abre y esa fila pasa a ser el título.
  const [abierto, setAbierto] = useState(false)
  // (V126b §1) El desplegable de las tarjetas: cerrado cada vez que se abre la tarjeta del vuelo; abierto, el botón de abajo no sale.
  const [tarjetasAbiertas, setTarjetasAbiertas] = useState(false)
  const hoy = new Date()
  const hoyIso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
  const notaCheckin = leg.mode === 'avion' && enGrupo?.billetes && tocaLineaDelCheckin(leg.dateIso, hoyIso, enGrupo.billetes.puestos, enGrupo.billetes.total) ? LINEA_CHECKIN : null
  const palabraDatos = leg.mode === 'avion' ? 'vuelo' : leg.mode === 'tren' ? 'tren' : leg.mode === 'bus' ? 'autobús' : 'ferry'
  return (
    <div data-mitad={clave ?? leg.kind} {...(rotulo ? { 'data-tramo': rotulo } : {})} data-mitad-hecha="1" data-billete-privado={conCodigo ? 'con-codigo' : 'sin-codigo'} className="mx-3.5 mb-3">
      {/* (V111b, Design A) El vuelo como BILLETE: el talón azul noche con el día a la izquierda y, a la derecha, «IDA», las horas grandes con el avión en medio y las ciudades. Lo de debajo de la línea de puntos (datos, tarjeta de embarque) es lo de siempre. */}
      <BilleteMarmol
        iso={leg.dateIso}
        dayNumber={leg.dayNumber}
        datos={`vuelo-${clave ?? leg.kind}`}
        abajo={
          <>
            <FilaQueDespliega
              abierta={abierto}
              onToggle={() => { setAbierto((a) => !a); setTarjetasAbiertas(false) }}
              datos="datos-vuelo"
              atributos={{ 'data-vuelo-abrir': '1', 'data-billete-datos-fila': '1' }}
            >
              {enGrupo?.billetes ? (
                // (V125e §1) Arriba solo «Billetes»; quién tiene su tarjeta va en el desplegable de dentro.
                // (V131a §3) Como «✓ Tu reserva» del hotel: el ✓ cuando todos los que van tienen el suyo, y sus caras junto a la flecha.
                <span data-billetes-n={`${enGrupo.billetes.puestos}/${enGrupo.billetes.total}`} className="flex min-w-0 flex-1 items-center">
                  <TextoDeFilaConDocumento tipo={tipoDoc} rotulo="Billetes" sinCheck={!(enGrupo.billetes.total > 0 && enGrupo.billetes.puestos >= enGrupo.billetes.total)} caras={<CarasPequenas gente={enGrupo.van ?? []} tam={20} />} />
                </span>
              ) : conCodigo || tieneMio ? (
                <TextoDeFilaConDocumento tipo={tipoDoc} detalle={detalleCerrado} chapita={enGrupo?.chapita ?? null} />
              ) : (
                <span style={{ font: "500 15px 'Geist'", color: '#6F6A60' }}>Datos del {palabraDatos}</span>
              )}
            </FilaQueDespliega>
            {/* (V129o) Fuera de lo desplegado: el QR gris de una tarjeta cerrada también abre el selector. */}
            <div data-billete-extra className="empty:hidden">{subirTarjetas.nodos}</div>
            {abierto && (
              <div data-reserva-abierta={`vuelo-${clave ?? leg.kind}`} className="flex flex-col gap-3 px-4 pb-4 pt-1">
                {/* (V119b §1) Cada bloque entre su raya de arriba y la de abajo: las 3 cajas · «Más datos» · los de cada uno. El botón de añadir, fuera. */}
                <div className="bloques-del-billete" data-bloques-del-billete>
                <div><CajasGrandes cajas={grandes} datos={`vuelo-${clave ?? leg.kind}`} /></div>
                {/* (V129s §3) «La reserva», su bloque, justo debajo de las cajas; «Más datos», el último y solo si tiene algo. */}
                {conLaReserva && <div><ReservaDelTramo kind={leg.kind} /></div>}
                {enGrupo?.lista && (enGrupo.billetes ? (
                  <PlegableDeTarjetas titulo={leg.mode === 'avion' ? 'Tarjetas de embarque' : 'Billetes'} puestos={enGrupo.billetes.puestos} total={enGrupo.billetes.total} abierto={tarjetasAbiertas} onAbrir={setTarjetasAbiertas} nota={notaCheckin}>{enGrupo.lista}</PlegableDeTarjetas>
                ) : enGrupo.lista)}
                {filasFinas.length > 0 && (
                  <div data-billete-datos>
                    {enGrupo?.plegarDatos ? (
                      <MasDatosPlegable resumen={enGrupo.resumenDatos || resumenDeFilas(filasFinas)}>
                        <ListaFinaDeDatos filas={filasFinas} datos={`vuelo-${clave ?? leg.kind}`} />
                      </MasDatosPlegable>
                    ) : (
                      <ListaFinaDeDatos filas={filasFinas} datos={`vuelo-${clave ?? leg.kind}`} />
                    )}
                  </div>
                )}
                </div>
                {botonTarjetas && (directo ? (
                  <BotonTarjetas {...botonTarjetas} datos={`vuelo-${clave ?? leg.kind}`} onClick={() => subirTarjetas.pedir(null)} />
                ) : (
                  <BotonAnadirDocumento estilo="fila" texto={botonTarjetas.texto} clave={claveDocumentoDeMedio(leg.mode)} onAnadir={onAnadirTarjeta} datos={`vuelo-${clave ?? leg.kind}`} aMano={onDatos} />
                ))}
              </div>
            )}
          </>
        }
      >
        <div className="flex items-start justify-between gap-2" data-mitad-cabecera={leg.kind}>
          <RotuloDeBillete datos="vuelo" icono={<span style={{ color: '#3A6FB0', display: 'inline-flex' }}><Icono nombre={iconoMedio} size={14} /></span>}>
            {rotulo ?? (esIda ? 'IDA' : 'VUELTA')}
          </RotuloDeBillete>
          <span className="-mr-3 -mt-2 flex flex-none items-center">
            <IconoDeDocumento hay={miQr ?? conCodigo} onAbrir={onAmpliar} directo onAnadir={() => subirTarjetas.pedir(null)} datos={`vuelo-${clave ?? leg.kind}`} />
            <LapizDeReserva onClick={onCambiar} etiqueta={`Cambiar ${rotulo ? 'este tramo' : esIda ? 'la ida' : 'la vuelta'}`} datos={`mitad-${clave ?? leg.kind}`} atributos={{ 'data-cambiar-mitad': '' }} />
            {!papelera?.oculta && <PapeleraRoja onClick={papelera?.onClick ?? onQuitar} soloLoMio={papelera?.soloLoMio} pregunta={papelera?.pregunta} etiqueta={`Quitar ${rotulo ? 'este tramo' : esIda ? 'la ida' : 'la vuelta'}`} que={papelera?.que ?? (rotulo ? `tu escala ${leg.kind === 'arrival' ? 'de la ida' : 'de la vuelta'}` : queEliminarTramo(leg.mode, esIda))} datos={`mitad-${clave ?? leg.kind}`} atributos={{ 'data-eliminar': 'derecha' }} />}
          </span>
        </div>
        {/* El día entero para quien lee con el lector de pantalla y para las pruebas: el talón lo dice con letras pequeñas. */}
        <span className="sr-only" data-mitad-fecha>{fecha}</span>
        {horas ? (
          <div className="mt-1 flex items-center gap-1.5" data-billete-horas>
            <span className="flex-none" style={{ font: "400 40px/1 'Instrument Serif',serif" }} data-billete-hora-izq>
              {horas[0]}
            </span>
            <span aria-hidden="true" className="h-px min-w-[6px] flex-1" style={{ background: 'rgba(181,138,46,.6)' }} />
            <span aria-hidden="true" className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full" style={ESTILO_ICONO_MARMOL}>
              <Icono nombre={iconoMedio} size={16} style={{ transform: leg.mode === 'avion' ? 'rotate(45deg)' : undefined }} />
            </span>
            <span aria-hidden="true" className="h-px min-w-[6px] flex-1" style={{ background: 'rgba(181,138,46,.6)' }} />
            <span className="flex-none text-right" style={{ font: "400 40px/1 'Instrument Serif',serif" }} data-billete-hora-der>
              {horas[1]}
              {/* (V105a) «+1» si se llega al día siguiente. */}
              {(minDeHora(horas[1]) ?? 0) < (minDeHora(horas[0]) ?? 0) && (
                <sup data-mas-dias style={{ font: "700 13px 'Geist'", color: '#B4570F', marginLeft: 3, top: '-1em' }}>
                  +1
                </sup>
              )}
            </span>
          </div>
        ) : (
          <div className="mt-1 flex items-baseline gap-2.5" data-billete-horas>
            <span style={{ font: "400 15px 'Geist'", color: 'rgba(28,34,48,.65)' }}>{esIda ? 'Llegas a las' : 'Sales a las'}</span>
            <span style={{ font: "400 44px/1 'Instrument Serif',serif" }} data-billete-hora-sola>
              {leg.time}
            </span>
          </div>
        )}
        <span data-billete-trayecto className="mt-2.5 flex items-start justify-between gap-2" style={{ font: "600 11.5px 'Geist Mono',monospace", letterSpacing: '.1em', color: '#5F5A52', textTransform: 'uppercase' }}>
          {der != null ? (
            <>
              <span className="flex min-w-0 items-center gap-1.5">
                <ComoLlegarEstacion estacion={estacion} />
                <span className="min-w-0">{izq}</span>
              </span>
              <span className="sr-only"> → </span>
              <span className="min-w-0 text-right">{der}</span>
            </>
          ) : (
            <span>{trayecto}</span>
          )}
        </span>
      </BilleteMarmol>
    </div>
  )
}

/**
 * EL CÓDIGO EN GRANDE (V113z; Design «Reservas en grupo · entradas y excursiones» B y C, capturas 08): fondo AZUL NOCHE, la × arriba a la derecha, el rótulo dorado («TU ENTRADA · VIE 25») y el título («Coliseo · 4 personas»),
 * y debajo una tarjeta blanca con el QR LO MÁS GRANDE POSIBLE (cuadrado, casi todo el ancho de la tarjeta) para que se lea bien en la puerta.
 * Arriba del QR, SOLO de quién es: con un QR por persona, su cara y su nombre («Tú · Eric Peña»); con un QR para todos, las caras de quienes van («Para 4 personas»).
 * Fuera de esta pantalla: la hora, el tipo, la salida, el punto de encuentro, el embarque, la terminal… (ya están en la tarjeta y en «Más datos»). Con varios QR se desliza de uno en uno (se ve asomar el siguiente) y debajo salen los puntitos y los nombres.
 * Todos los billetes y todas las entradas y excursiones usan ESTA pantalla (vuelo, tren, bus, ferry, entrada, excursión). Sin consultas a Supabase (la foto de perfil se firma como en el resto de la app).
 */
export interface PaginaDeCodigo {
  nombre: string
  /** Sin tarjeta todavía: `null` (solo en los billetes de transporte). */
  codigo: CodigoDelBillete | null
  pie: string
  /** La persona de este QR (para su cara y su nombre completo). */
  personaId?: string | null
  /** (V120b) El asiento de esa persona (billetes). */
  asiento?: string | null
}

export function CodigoPantallaCompleta({ codigo, titulo, cuando, pie, onClose, otros, nombreDelPrimero = 'TÚ', rotulo, quienId = null, paraIds, asiento = null, datos, inicial = 0, embarque, sinCodigo }: { /** (V129o §2) Entradas: quien no tiene la suya sale igual, con «Aún sin entrada» y su botón. */ sinCodigo?: { puede: (pagina: number) => boolean; subir: (pagina: number) => void }; /** (V125c §4) Tarjetas de embarque: quien no la tiene sale igual, con el botón de subirla. */ embarque?: { avion: boolean; puede: (pagina: number) => boolean; subir: (pagina: number) => void }; /** La página en la que se abre (el QR que se ha tocado). */ inicial?: number; /** (V120b) Mi asiento y la fila VUELO · EMBARQUE · TERMINAL (billetes). */ asiento?: string | null; datos?: { rotulo: string; valor: string }[]; codigo: CodigoDelBillete | null; titulo: string; cuando: string; pie: string; onClose: () => void; /** (V113x) El nombre de la primera página (si no es la tuya). */ nombreDelPrimero?: string; /** (V113t, Design D) Los QR de los demás del viaje: empieza en el tuyo y se pasa de lado. */ otros?: PaginaDeCodigo[]; /** (V113z) «TU ENTRADA», «TU BILLETE», «EXCURSIÓN»… (sin él, «TU CÓDIGO»). */ rotulo?: string; /** (V113z) La persona del primer QR (por defecto, tú). */ quienId?: string | null; /** (V113z) Un solo QR para todos: quiénes van (sus caras y «Para 4 personas»). */ paraIds?: string[] }) {
  const gente = useViajeCompartido((st) => st.gente)
  const fotos = useFotosDePerfil(gente.map((x) => x.foto))
  const paginas: PaginaDeCodigo[] = [{ nombre: nombreDelPrimero, codigo, pie, personaId: quienId, asiento }, ...(otros ?? [])]
  const [pagina, setPagina] = useState(inicial)
  /** (V133e §2) Varios archivos de un billete: el ojo los abre todos. */
  const [todos, setTodos] = useState<string | null>(null)
  const [enBlanco, setEnBlanco] = useState<CodigoDelBillete | null>(null)
  const [ancho, setAncho] = useState(() => (typeof window === 'undefined' ? 390 : window.innerWidth))
  const [alto, setAlto] = useState(() => (typeof window === 'undefined' ? 800 : window.innerHeight))
  useEffect(() => {
    const medir = () => {
      setAncho(window.innerWidth)
      setAlto(window.innerHeight)
    }
    medir()
    window.addEventListener('resize', medir)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('resize', medir)
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])
  const varios = paginas.length > 1
  const falta = sinCodigo
    ? { texto: 'Aún sin entrada', boton: 'Subir entrada', ...sinCodigo }
    : embarque
      ? { texto: embarque.avion ? 'Aún sin tarjeta de embarque' : 'Aún sin billete', boton: embarque.avion ? 'Subir tarjeta de embarque' : 'Subir reserva', puede: embarque.puede, subir: embarque.subir }
      : undefined
  // Al abrir, el carrusel va a la tarjeta que se ha tocado.
  const irA = useCallback((el: HTMLDivElement | null) => {
    const hijo = el?.children[inicial] as HTMLElement | undefined
    if (el && hijo && inicial > 0) el.scrollLeft = hijo.offsetLeft - (el.children[0] as HTMLElement).offsetLeft
  }, [inicial])
  // La tarjeta blanca: casi todo el ancho (con la siguiente asomando si hay varias) y el QR, cuadrado, lo más grande que quepa en ella.
  const anchoTarjeta = Math.min(varios ? ancho - 64 : ancho - 40, 560)
  const lado = Math.max(180, Math.min(anchoTarjeta - 48, alto - 330, 520))
  const yo = gente.find((x) => x.esYo) ?? null
  const personaDe = (x: PaginaDeCodigo, i: number) => (x.personaId ? gente.find((g) => g.id === x.personaId) ?? null : i === 0 ? yo : (gente.find((g) => !g.esYo && (nombreDe(g).trim().split(/\s+/)[0] === x.nombre)) ?? null))
  const [dia] = cuando.split(' · ')
  const etiqueta = [rotulo ?? 'TU CÓDIGO', dia].filter(Boolean).join(' · ').toUpperCase()
  const caras = (paraIds ?? []).map((id) => gente.find((g) => g.id === id)).filter((g): g is NonNullable<typeof g> => Boolean(g))
  const paraTodos = caras.length >= 2
  const cabecera = (x: PaginaDeCodigo, i: number) => {
    if (paraTodos && i === 0) {
      return (
        <div className="flex flex-col gap-2.5" data-codigo-para-todos>
          <span style={{ font: "400 26px/1.1 'Instrument Serif',serif" }}>Para {caras.length} personas</span>
          <span className="flex items-center" data-codigo-caras>
            {caras.map((g, k) => (
              <span key={g.id} style={{ marginLeft: k === 0 ? 0 : -8 }}>
                <CaraDePersona persona={g} tam={34} tono={k} foto={g.foto ? (fotos[g.foto] ?? null) : null} borde="#fff" />
              </span>
            ))}
          </span>
        </div>
      )
    }
    const persona = personaDe(x, i)
    const completo = persona ? nombreDe(persona).trim() : ''
    const pila = i === 0 && (!x.personaId || persona?.esYo) && x.nombre === 'TÚ' ? 'TÚ' : x.nombre
    const sub = completo && completo !== pila && !(pila === 'TÚ' && !completo) ? completo : null
    return (
      <div className="flex items-center gap-3" data-codigo-de-quien={persona?.id ?? ''}>
        {persona && <CaraDePersona persona={persona} tam={44} tono={i} foto={persona.foto ? (fotos[persona.foto] ?? null) : null} borde="#fff" />}
        <span className="flex min-w-0 flex-col">
          <span style={{ font: "400 28px/1.05 'Instrument Serif',serif" }} data-codigo-varios-nombre={i === pagina ? '' : undefined}>
            {pila}
          </span>
          {sub && <span style={{ font: "500 13px 'Geist'", color: 'rgba(28,34,48,.55)' }}>{sub}</span>}
        </span>
        {x.asiento && (
          <span className="ml-auto flex flex-none flex-col items-end" data-codigo-asiento>
            <span style={{ font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: 'rgba(28,34,48,.5)' }}>ASIENTO</span>
            <span style={{ font: "400 28px/1 'Instrument Serif',serif" }}>{x.asiento}</span>
          </span>
        )}
      </div>
    )
  }
  const tarjeta = (x: PaginaDeCodigo, i: number) => (
    <div className="relative flex flex-none flex-col gap-3 rounded-[28px] bg-white p-6" style={{ width: anchoTarjeta, color: INK, boxShadow: '0 18px 40px -18px rgba(0,0,0,.5)' }} data-codigo-tarjeta={i}>
      {cabecera(x, i)}
      {datos && datos.length > 0 && (
        <div className="flex justify-between gap-3" data-codigo-datos>
          {datos.map((d) => (
            <span key={d.rotulo} className="flex min-w-0 flex-col">
              <span style={{ font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: 'rgba(28,34,48,.5)' }}>{d.rotulo}</span>
              <span className="truncate" style={{ font: "700 15px 'Geist'" }}>{d.rotulo === 'VUELO' ? d.valor.toUpperCase() : d.valor}</span>
            </span>
          ))}
        </div>
      )}
      <span aria-hidden="true" style={{ borderTop: '1.5px dotted rgba(181,138,46,.6)' }} />
      <div className="flex flex-1 items-center justify-center">
        {x.codigo ? (
          <ImagenDelCodigo codigo={x.codigo} tam={lado} datos={i === 0 ? 'grande' : 'grande-otro'} />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-4 rounded-[18px] px-4" style={{ background: '#F6F1E6', border: '1.5px solid rgba(181,138,46,.2)', minHeight: lado }} data-codigo-sin-tarjeta={x.personaId ?? ''}>
            <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-[16px]" style={{ background: '#EDE5D3', color: 'rgba(28,34,48,.35)' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={D_QR} /></svg>
            </span>
            <span className="text-center" style={{ font: "600 15px 'Geist'", color: 'rgba(28,34,48,.55)' }}>{falta?.texto ?? 'Aún sin tarjeta de embarque'}</span>
            {falta && (
              <button type="button" data-codigo-subir disabled={!falta.puede(i)} onClick={() => falta.subir(i)} className="zona-toque flex min-h-[46px] items-center justify-center gap-2 rounded-[16px] px-4 text-[14px] font-bold" style={falta.puede(i) ? BOTON_CLARO : { border: 'none', background: '#EDE7D9', color: 'rgba(28,34,48,.35)' }}>
                <span aria-hidden="true">↥</span> {falta.boton}
              </button>
            )}
            {falta && !falta.puede(i) && (
              <span className="flex items-center gap-1.5 text-center" style={{ font: "500 12px 'Geist'", color: 'rgba(28,34,48,.5)' }} data-codigo-sin-permiso>
                <CandadoRedondo tamano="pequeno" diametro={20} datos="codigo-sin-permiso" /> {TEXTO_SIN_PERMISO}
              </span>
            )}
          </div>
        )}
      </div>
      {x.codigo?.paginas && (
        <span className="absolute bottom-3 left-3" data-codigo-todos-los-archivos>
          <OjoDeDocumento onVer={() => setTodos(x.codigo!.paginas!)} />
        </span>
      )}
      {x.codigo && (
        <button type="button" data-codigo-ampliar aria-label="Ver el código más grande" onClick={() => setEnBlanco(x.codigo)} className="zona-toque absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white" style={{ border: '1.5px solid rgba(181,138,46,.6)', color: '#8E6820' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></svg>
        </button>
      )}
    </div>
  )
  const piePrincipal = paginas[0].pie
  const numero = /^(Localizador|Nº de reserva) /i.exec(piePrincipal)
  const localizador = numero ? piePrincipal.slice(numero[0].length) : null
  const textoDeAbajo = embarque ? null : varios ? (paraTodos ? piePrincipal : paginas.map((x) => x.nombre).join(' · ')) : paraTodos ? piePrincipal : null
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Tu código" data-billete-pantalla-completa className="fixed inset-0 flex flex-col" style={{ zIndex: 300, background: 'var(--azul-noche-degradado)', color: '#FFFDF8', paddingTop: 'max(18px, env(safe-area-inset-top))', paddingBottom: 'max(22px, env(safe-area-inset-bottom))' }}>
      <CruzDeHoja onCerrar={onClose} oscura datos={{ 'data-billete-cerrar': '' }} estilo={{ top: 'max(10px, env(safe-area-inset-top))', right: 14 }} />
      {todos && <VisorDeDocumento url={todos} titulo={titulo} onClose={() => setTodos(null)} />}
      <div className="flex flex-col gap-1.5 px-5 pr-[68px]">
        <span style={{ font: "700 11px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#E7C97F' }} data-billete-grande-cuando>
          {etiqueta}
        </span>
        <span style={{ font: "400 28px/1.1 'Instrument Serif',serif" }} data-billete-grande-titulo>
          {titulo}
        </span>
      </div>
      {varios ? (
        <div className="mt-5 flex min-h-0 w-full flex-1 flex-col items-center" data-codigo-varios={paginas.length}>
          <div ref={irA} className="flex w-full flex-1 snap-x snap-mandatory gap-3 overflow-x-auto px-5" style={{ scrollbarWidth: 'none', scrollPaddingLeft: 20 }} onScroll={(e) => setPagina(Math.round(e.currentTarget.scrollLeft / Math.max(1, anchoTarjeta + 12)))}>
            {paginas.map((x, i) => (
              <div key={i} className="flex snap-start" data-codigo-pagina={i}>
                {tarjeta(x, i)}
              </div>
            ))}
          </div>
          <div className="flex gap-1.5 pb-2 pt-3" aria-hidden="true">
            {paginas.map((_, i) => (
              <span key={i} className="h-1.5 rounded-full" style={{ width: i === pagina ? 22 : 6, background: i === pagina ? '#E7C97F' : 'rgba(255,253,248,.3)' }} />
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-5 flex min-h-0 flex-1 justify-center px-5" data-codigo-uno>
          {tarjeta(paginas[0], 0)}
        </div>
      )}
      {textoDeAbajo ? (
        <span className="mt-1 text-center" style={{ font: "500 14px 'Geist'", color: 'rgba(255,253,248,.72)' }} data-billete-grande-pie>
          {textoDeAbajo}
        </span>
      ) : localizador && !embarque ? (
        <span className="mt-1 flex flex-col items-center gap-0.5" data-billete-grande-pie>
          <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.2em', color: 'rgba(255,253,248,.55)' }}>{numero![1].toUpperCase()}</span>
          <span style={{ font: "600 20px 'Geist Mono',monospace", letterSpacing: '.08em' }}>{localizador}</span>
        </span>
      ) : null}
      {enBlanco && (
        <button type="button" data-codigo-en-blanco aria-label="Volver" onClick={() => setEnBlanco(null)} className="fixed inset-0 flex items-center justify-center border-none bg-white p-4" style={{ zIndex: 1 }}>
          <ImagenDelCodigo codigo={enBlanco} tam={Math.min(ancho - 40, alto - 120, 640)} datos="en-blanco" />
        </button>
      )}
    </div>,
    document.body,
  )
}

export { diaEntero }
