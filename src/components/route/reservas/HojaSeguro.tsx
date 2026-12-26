import { useState } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useLoUtilDeCadaUno } from '../../../hooks/useLoUtilDeCadaUno'
import { claveDeSeguro, esYaTengo, segurosDeLaRuta, unirSeguros, type SeguroDelViaje } from '../../../lib/seguros'
import type { GeneralBooking } from '../../../lib/readiness'
import type { Route } from '../../../lib/types'
import { BOTON_ORO } from '../../ui/botonesOro'
import { DateField } from '../../ui/DateField'
import { AyudaDeGuardar, CabeceraDeFormulario } from '../../ui/Formulario'
import { Asterisco } from '../../ui/MarcaDeCampo'
import { useDineroDeReserva } from './DineroDeReserva'
import { HojaAbajo } from './HojaAbajo'
import { CasillaDeDatos, MasDatosDeHoja, ROTULO_DE_CASILLA, TituloDeSeccionDeHoja } from './MasDatosDeHoja'
import { BloqueSubirPapel } from './BloqueSubirPapel'
import { ConHojaDeEliminar } from './BotonesDeReserva'
import { archivoParaGuardar } from './CompartidoAlojCoche'

/**
 * (V120e §4; Design «Seguro y útil» U3) LA HOJA «TU SEGURO»: compañía*, desde*, hasta*, urgencias 24 h, «Más datos» (nº de póliza), «La póliza» [+ Foto o archivo], «¿A quién cubre?» (todos marcados),
 * precio y «¿Quién lo ha pagado?». Quien puede cambiar el viaje la guarda en la ruta; quien va invitado, en SU documento. Consultas a Supabase: las de cualquier documento del viaje, solo al guardar
 * (1 fila; con póliza, hasta ~700 KB).
 */
export function HojaSeguro({ route, inicial, onClose }: { route: Route; inicial: SeguroDelViaje | null; onClose: () => void }) {
  const lo = useLoUtilDeCadaUno()
  const rango = route.answers.dateRange
  const previo = inicial?.seguro ?? null
  const primero = useRouteStore((s) => s.insuranceBooking)
  const pagadoEnRuta = useRouteStore((s) => (inicial?.origen === 'ruta' ? (s.route?.pagadoPorDe?.[inicial.clave] ?? null) : null))
  // (V122 §2) El de quien va invitado guarda «¿Quién lo ha pagado?» en su documento.
  const pagadoPrevio = inicial?.origen === 'doc' ? (lo.docs.find((d) => d.tipo === 'seguro' && d.refId === 'suyo' && d.clave === inicial.clave.slice(4))?.datos?.pagadoPor ?? null) : pagadoEnRuta
  const [compania, setCompania] = useState(previo?.provider ?? '')
  const [desde, setDesde] = useState(previo?.startDate || (rango?.start ?? ''))
  const [hasta, setHasta] = useState(previo?.endDate || (rango?.end ?? ''))
  const [urgencias, setUrgencias] = useState(previo?.urgencias ?? '')
  const [poliza, setPoliza] = useState(previo?.codigo ?? '')
  const [mas, setMas] = useState(Boolean(previo?.codigo))
  const refDoc = inicial?.origen === 'doc' ? 'suyo' : null
  const claveDoc = inicial?.origen === 'doc' ? inicial.clave.slice(4) : null
  const docDePoliza = inicial ? lo.docs.find((d) => d.tipo === 'seguro' && (refDoc ? d.refId === 'suyo' && d.clave === claveDoc : d.refId === inicial.clave && d.clave === 'comun')) : undefined
  const [fichero, setFichero] = useState<{ nombre: string; url: string } | null>(docDePoliza?.datos?.archivo ?? null)
  const [aviso, setAviso] = useState<string | null>(null)
  const dinero = useDineroDeReserva({ para: inicial?.cubre ?? null, precio: previo?.precio ?? null, pagado: pagadoPrevio })
  const falta = !compania.trim() || !desde || !hasta
  const subir = async (f: File) => {
    setAviso(null)
    const guardado = await archivoParaGuardar(f)
    if (!guardado) return setAviso('No hemos podido guardar ese archivo. Prueba con una captura.')
    setFichero(guardado)
  }
  /** La póliza se borra al confirmar, sin esperar a [Guardar]. */
  const quitarPoliza = () => {
    setFichero(null)
    if (!docDePoliza) return
    const docs = useDocumentosDeEntrada.getState()
    if (inicial?.origen === 'doc') docs.poner(lo.tripId, { ...docDePoliza, datos: { ...docDePoliza.datos, archivo: null } })
    else docs.quitar(lo.tripId, docDePoliza)
  }
  const guardar = () => {
    if (falta) return
    const booking: GeneralBooking = { id: previo?.id ?? (previo ? undefined : `seguro-${Date.now()}`), provider: compania.trim(), startDate: desde, endDate: hasta, precio: dinero.precio.importe, urgencias: urgencias.trim() || null, codigo: poliza.trim() || null, puestoPor: previo?.puestoPor ?? lo.yoId ?? undefined }
    const para = lo.enGrupo ? dinero.paraIds : []
    const docs = useDocumentosDeEntrada.getState()
    const base = { tipo: 'seguro' as const, nombre: null, localizador: null, personas: null, codigo: null }
    if (inicial ? inicial.origen === 'doc' : lo.porMiCuenta) {
      const de = claveDoc ?? lo.yoId
      // `para` de la fila es quién la ve (la regla de la base): los cubiertos y quien lo pagó. A quién cubre, en `datos.para`.
      const pagado = lo.enGrupo && booking.precio ? dinero.pagadoIds : []
      if (de) docs.poner(lo.tripId, { ...base, refId: 'suyo', clave: de, subidoPor: lo.yoId ?? de, para: [...new Set([...para, ...pagado])], datos: { seguro: booking, archivo: fichero, para, pagadoPor: pagado.length > 0 ? pagado : null } })
    } else {
      const lista = segurosDeLaRuta(primero).filter((s) => !esYaTengo(s))
      const i = inicial ? inicial.indice : -1
      const nueva = previo && i >= 0 ? segurosDeLaRuta(primero).map((s, n) => (n === i ? { ...booking, id: s.id } : s)).filter((s) => !esYaTengo(s)) : [...lista, booking]
      const clave = claveDeSeguro(previo && i >= 0 ? { ...booking, id: segurosDeLaRuta(primero)[i]?.id } : booking)
      const st = useRouteStore.getState()
      st.setInsuranceBooking(unirSeguros(nueva))
      st.setCuentasEntre(clave, lo.enGrupo ? para : null)
      st.setPagadoPorDe(clave, lo.enGrupo && booking.precio ? dinero.pagadoIds : null)
      if (fichero) docs.poner(lo.tripId, { ...base, refId: clave, clave: 'comun', subidoPor: lo.yoId ?? 'yo', para, datos: { archivo: fichero } })
      else if (docDePoliza) docs.quitar(lo.tripId, docDePoliza)
    }
    onClose()
  }
  const quitar = () => {
    if (!inicial) return
    const docs = useDocumentosDeEntrada.getState()
    if (inicial.origen === 'doc') {
      if (docDePoliza) docs.quitar(lo.tripId, docDePoliza)
    } else {
      useRouteStore.getState().setInsuranceBooking(unirSeguros(segurosDeLaRuta(primero).filter((_s, n) => n !== inicial.indice)))
    }
    onClose()
  }
  const fecha = (rotulo: string, valor: string, poner: (v: string) => void, dato: string) => (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5" data-seguro-campo={dato}>
      <span style={ROTULO_DE_CASILLA}>
        {rotulo}
        <Asterisco />
      </span>
      <DateField value={valor} onChange={poner} title={rotulo} ariaLabel={rotulo} />
    </div>
  )
  return (
    <HojaAbajo
      titleId="hoja-seguro"
      onClose={onClose}
      capa={100}
      pie={
        // (V124a §3) [Guardar], fijo abajo.
        <>
          <button type="button" onClick={guardar} disabled={falta} data-seguro-guardar className="h-[54px] w-full border-none text-[16px] font-bold disabled:opacity-45" style={{ ...BOTON_ORO, borderRadius: 999 }}>
            Guardar el seguro
          </button>
          <AyudaDeGuardar falta={falta} faltan={() => [!compania.trim() ? '[data-seguro-dato="compania"]' : '', !desde ? '[data-seguro-campo="desde"]' : '', !hasta ? '[data-seguro-campo="hasta"]' : ''].filter(Boolean)} />
        </>
      }
    >
      <div data-hoja-seguro className="flex flex-col gap-4">
        <CabeceraDeFormulario icono="seguro" kicker="Seguro de viaje" titulo="Tu seguro" id="hoja-seguro" />
        <TituloDeSeccionDeHoja datos="el-seguro">El seguro</TituloDeSeccionDeHoja>
        <label className="flex h-[60px] flex-col justify-center gap-0.5 rounded-[18px] campo-marmol px-3.5">
          <span style={ROTULO_DE_CASILLA}>
            Compañía
            <Asterisco />
          </span>
          <input value={compania} onChange={(e) => setCompania(e.target.value)} maxLength={60} placeholder="Ej.: Allianz Travel" autoComplete="off" data-seguro-dato="compania" className="w-full min-w-0 bg-transparent text-[15.5px] font-medium text-text outline-none placeholder:font-normal placeholder:text-text/35" />
        </label>
        <div className="flex gap-2.5">
          {fecha('Desde', desde, setDesde, 'desde')}
          {fecha('Hasta', hasta, setHasta, 'hasta')}
        </div>
        <label className="flex h-[60px] flex-col justify-center gap-0.5 rounded-[18px] campo-marmol px-3.5">
          <span style={ROTULO_DE_CASILLA}>Urgencias 24 h</span>
          <input value={urgencias} onChange={(e) => setUrgencias(e.target.value)} maxLength={30} inputMode="tel" placeholder="Ej.: +34 91 000 00 00" autoComplete="off" data-seguro-dato="urgencias" className="w-full min-w-0 bg-transparent text-[15.5px] font-medium text-text outline-none placeholder:font-normal placeholder:text-text/35" />
        </label>
        {/* (V124a §3) El orden de todas las hojas: los datos, a quién cubre, la póliza, «Más datos» y el precio. */}
        {!dinero.solo && (
          <>
            <TituloDeSeccionDeHoja datos="quien-va">A quién cubre</TituloDeSeccionDeHoja>
            {dinero.bloque('coche', 'seguro', undefined, undefined, 'quien')}
          </>
        )}
        <div data-la-poliza>
          <BloqueSubirPapel
            titulo="La póliza"
            seccion
            datos="poliza"
            onArchivo={(f) => void subir(f)}
            atributosArchivo={{ 'data-la-poliza-archivo': '' }}
            atributosAnadir={{ 'data-la-poliza-anadir': '' }}
            puesto={fichero ? (pedir) => ({
              texto: <span data-la-poliza-nombre>{fichero.nombre}</span>,
              botones: (
                <>
                  <button type="button" onClick={pedir} className="zona-toque h-9 flex-none rounded-full px-3 text-[12.5px] font-semibold btn-claro">Cambiar</button>
                  <ConHojaDeEliminar que="la póliza" datos="poliza-hoja" onEliminar={quitarPoliza}>
                    {(abrir) => <button type="button" onClick={abrir} data-la-poliza-quitar className="zona-toque flex-none text-[12.5px] underline underline-offset-2" style={{ color: 'oklch(0.52 0.19 25)' }}>Quitar</button>}
                  </ConHojaDeEliminar>
                </>
              ),
            }) : null}
          >
            {aviso && <p role="status" className="m-0 text-[12.5px] text-text/65">{aviso}</p>}
          </BloqueSubirPapel>
        </div>
        <MasDatosDeHoja abierto={mas} onToggle={() => setMas(!mas)} resumen="Nº de póliza" datos="seguro">
          <CasillaDeDatos rotulo="Nº de póliza" valor={poliza} onChange={setPoliza} ejemplo="ABC123" dato="poliza" mayusculas ancha />
        </MasDatosDeHoja>
        <TituloDeSeccionDeHoja datos="precio">Precio</TituloDeSeccionDeHoja>
        {dinero.bloque('coche', 'seguro', undefined, undefined, 'dinero')}
        {inicial && (
            <ConHojaDeEliminar que="el seguro" datos="seguro-hoja" onEliminar={quitar}>
              {(abrir) => (
                <button type="button" onClick={abrir} data-seguro-quitar className="zona-toque min-h-[40px] text-[13px] font-semibold underline underline-offset-2" style={{ color: 'oklch(0.52 0.19 25)' }}>
                  Quitar el seguro
                </button>
              )}
            </ConHojaDeEliminar>
        )}
      </div>
    </HojaAbajo>
  )
}
