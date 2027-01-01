import { desviarSiNoEsDeAqui, bloqueDeMedio } from '../../../lib/queEsElPapel'
import { LeyendoConQr } from './LeyendoConQr'
import { useRef, useState } from 'react'
import type { Route } from '../../../lib/types'
import { conCapturas, paginasDelOjo, leerCodigosEnElMovil, leerEntradasVarias, type CodigoConNombre } from '../../../lib/billeteLeer'
import { esOtroVuelo, nombreDeBCBP } from '../../../lib/billetesDelGrupo'
import { recordadosDelViaje, tramoDelCodigo } from '../../../lib/nombresDelBillete'
import { normalizarNombre, repartirDesdeUna } from '../../../lib/entradasPorPersona'
import { HojaValeParaTodos } from './LasEntradas'
import type { Importe } from '../../../lib/dinero'
import { decisionesDeSalida, HojaNombresDelBillete, todosSeguros, type NombreDelBillete } from './HojaNombresDelBillete'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'
import { datosDeLaTarjeta, revisarBilleteDelViaje, TITULO_NO_ES_DE_TU_VIAJE, type LineaDeNoCuadra } from '../../../lib/papelDelViaje'
import { ciudadDeSalida } from '../../../lib/billete'
import { leerBCBP } from '../../../lib/billeteLeer'
import { usePaseParaDocumentos } from '../../../lib/pago'
import { useBilletesDelTramo } from '../../../hooks/useBilletesDelTramo'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { HojaAbajo } from './HojaAbajo'
import type { LegKind, LegState } from '../../../lib/reservasLegs'

/**
 * (V113t; Design C y X) LA HOJA «LOS BILLETES» cuando el viaje tiene más de una persona: [Subir todos a la vez] (los repartimos por el nombre; con `repartirPorNombre`/`acertarPersona`),
 * [Subir solo el mío] y [Escribir los datos]. Viajando solo, la hoja de siempre (`HojaAnadirDocumento`).
 * (V121b) Al subir todos a la vez sale «Este billete es de N personas» (`HojaNombresDelBillete`): cada nombre, seguro, parecido o de nadie. Las tarjetas de embarque de avión, gratis.
 * Subir los documentos es del pase (con su candado sin pase); escribir los datos, gratis.
 */
export function HojaLosBilletes({ route, leg, onSoloMio, onEscribir, onClose }: { route: Route; leg: LegState; onSoloMio: () => void; onEscribir: () => void; onClose: () => void }) {
  const uso = useBilletesDelTramo(route, leg.kind)
  const archivosRef = useRef<HTMLInputElement>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [porNombres, setPorNombres] = useState<{ codigos: CodigoConNombre[]; filas: NombreDelBillete[]; recordados: Record<string, string>; total: Importe | null; tarjetas: boolean } | null>(null)
  // (V123e §3) Las tarjetas que no son del viaje no se guardan.
  const [noDelViaje, setNoDelViaje] = useState<LineaDeNoCuadra[] | null>(null)
  const [fuera, setFuera] = useState(0)
  // (V124b §1) Un solo código de tren, autobús o ferry y varias personas.
  const [unQr, setUnQr] = useState<{ codigo: CodigoConNombre; kind: LegKind; personas: string[] } | null>(null)
  const usoIda = useBilletesDelTramo(route, 'arrival')
  const usoVuelta = useBilletesDelTramo(route, 'departure')
  const sinPase = usePaseParaDocumentos() !== 'con'

  const pedirVarios = () => {
    if (archivosRef.current) {
      archivosRef.current.value = ''
      archivosRef.current.click()
    }
  }

  /** Guarda un billete leído en la fila de su persona (con el asiento y el localizador del propio código si es BCBP), en el trayecto que diga su día. */
  const guardarLeido = (c: CodigoConNombre, nombreDoc: string | null, personaId: string, kind: LegKind) => {
    const destino = kind === 'arrival' ? usoIda : usoVuelta
    const bcbp = leerBCBP(c.codigo.texto)
    const numero = bcbp ? `${bcbp.companiaCodigo}${bcbp.vuelo}`.toUpperCase() : null
    const delGrupo = (kind === 'arrival' ? route.arrivalCodigo : route.departureCodigo) ?? null
    destino.guardar(personaId, {
      codigo: c.codigo,
      localizador: c.localizador ?? bcbp?.localizador ?? null,
      nombre: nombreDoc,
      marcas: {
        asiento: bcbp?.asiento ?? null,
        numero,
        otroVuelo: numero && delGrupo && esOtroVuelo({ numero }, { numero: delGrupo }) ? true : undefined,
        nombreEnDocumento: null,
        revisado: undefined,
      },
    })
  }

  const mioRef = useRef<HTMLInputElement>(null)
  /** (V125f §1) Sin pase, guardar MI billete es gratis: el código se saca en el móvil. */
  const alElegirElMio = async (archivo: File | undefined) => {
    if (!archivo || !uso.yoId) return
    // (V133d §2) Si el papel es claramente de otra cosa, va a su sitio y aquí no se guarda.
    if (await desviarSiNoEsDeAqui(archivo, bloqueDeMedio(leg.mode))) return
    setLeyendo(true)
    setMensaje(null)
    try {
      const codigo = (await leerCodigosEnElMovil(archivo))?.codigos?.[0]
      if (!codigo) {
        setMensaje('No hemos encontrado ningún código en el archivo. Puedes rellenar los datos a mano.')
        return
      }
      const paginas = await paginasDelOjo(archivo)
      const c: CodigoConNombre = { nombre: null, localizador: null, codigo: paginas ? { ...codigo, paginas } : codigo, origen: archivo.name }
      guardarLeido(c, null, uso.yoId, tramoDe(c))
      onClose()
    } finally {
      setLeyendo(false)
    }
  }

  const fechas = () => ({ ida: route.answers.dateRange?.start ?? null, vuelta: route.answers.dateRange?.end ?? null })
  const tramoDe = (c: CodigoConNombre) => tramoDelCodigo(c.codigo.texto, fechas().ida, fechas().vuelta, leg.kind)

  const alElegirVarios = async (archivos: FileList | null) => {
    if (!archivos || archivos.length === 0) return
    // (V133d §2) Si el papel es claramente de otra cosa, va a su sitio y aquí no se guarda.
    if (await desviarSiNoEsDeAqui(archivos[0], bloqueDeMedio(leg.mode))) return
    setLeyendo(true)
    setMensaje(null)
    try {
      const leidos: CodigoConNombre[] = []
      let aviso: string | null = null
      let total: Importe | null = null
      for (const a of Array.from(archivos)) {
        if (sinPase) {
          // (V121b §5) Gratis: el QR de una tarjeta de embarque ya lleva el nombre, el vuelo, el día y el asiento. Se lee en el móvil, sin IA.
          const r = await leerCodigosEnElMovil(a)
          for (const codigo of r?.codigos ?? []) if (leg.mode !== 'avion' || leerBCBP(codigo.texto)) leidos.push({ nombre: null, localizador: null, codigo, origen: a.name })
        } else {
          const r = await leerEntradasVarias(a, {})
          leidos.push(...r.codigos)
          aviso = aviso ?? r.aviso
          total = total ?? ((r.total as Importe | null | undefined) ?? null)
        }
      }
      if (leidos.length === 0) {
        setMensaje(aviso ?? 'No hemos encontrado ningún código en los archivos. Súbelos uno a uno o escribe los datos.')
        return
      }
      const sinRepetir = leidos.filter((c, i) => !c.codigo.texto || leidos.findIndex((x) => x.codigo.texto === c.codigo.texto) === i)
      let lineas: LineaDeNoCuadra[] | null = null
      const unicos: CodigoConNombre[] = []
      for (const c of sinRepetir) {
        const datos = await datosDeLaTarjeta(c.codigo.texto, Number((fechas().ida ?? '').slice(0, 4)) || undefined)
        const kind = tramoDe(c)
        const fallo = datos ? revisarBilleteDelViaje(datos, { kind, destino: { ciudad: route.destination }, ciudadFuera: ciudadDeSalida(route) || null, inicio: fechas().ida, fin: fechas().vuelta }) : null
        if (fallo) lineas = lineas ?? fallo.lineas
        else unicos.push(c)
      }
      if (unicos.length === 0) {
        setNoDelViaje(lineas)
        return
      }
      setFuera(sinRepetir.length - unicos.length)
      const conNombre = unicos.map((c) => ({ c, nombre: c.nombre ?? nombreDeBCBP(c.codigo.texto) ?? c.origen }))
      const dosTramos = new Set(conNombre.map((x) => tramoDe(x.c))).size > 1
      const filas: NombreDelBillete[] = conNombre.map(({ c, nombre }) => ({ nombre, asiento: leerBCBP(c.codigo.texto)?.asiento ?? null, trayecto: dosTramos ? (tramoDe(c) === 'arrival' ? 'IDA' : 'VUELTA') : null }))
      const recordados = await recordadosDelViaje(uso.tripId)
      if (sinRepetir.length === unicos.length && colocarSinPreguntar(conNombre.map((x) => x.c), filas, recordados)) return
      setPorNombres({ codigos: conNombre.map((x) => x.c), filas, recordados, total, tarjetas: conNombre.every((x) => leerBCBP(x.c.codigo.texto)) })
    } finally {
      setLeyendo(false)
    }
  }

  /**
   * (V124b §1) Sin preguntar: con nombres seguros, cada uno al suyo; sin ningún nombre, en orden (yo primero, luego quien no tiene). Con un nombre que no se sabe de quién es, o con más
   * billetes que personas, se pregunta en la hoja de siempre.
   */
  const colocarSinPreguntar = (codigos: CodigoConNombre[], filas: NombreDelBillete[], recordados: Record<string, string>): boolean => {
    const conNombres = codigos.map((c) => c.nombre ?? nombreDeBCBP(c.codigo.texto))
    if (conNombres.every(Boolean)) {
      const d = decisionesDeSalida(filas, uso.gente, recordados)
      if (!todosSeguros(d)) return false
      codigos.forEach((c, i) => {
        const id = d[normalizarNombre(filas[i].nombre)].personaId
        if (id) guardarLeido(c, filas[i].nombre, id, tramoDe(c))
      })
      onClose()
      return true
    }
    if (conNombres.some(Boolean) || leg.mode === 'avion') return false
    const porTramo = (['arrival', 'departure'] as const).map((kind) => {
      const g = (kind === 'arrival' ? usoIda : usoVuelta).grupo
      return { kind, suyos: codigos.filter((c) => tramoDe(c) === kind), personas: [g.yo, ...g.losDemas].flatMap((x) => (x ? [x] : [])) }
    }).filter((t) => t.suyos.length > 0)
    if (porTramo.some((t) => t.suyos.length > t.personas.length)) return false
    const unico = porTramo.length === 1 ? porTramo[0] : null
    if (unico && unico.suyos.length === 1 && unico.personas.length > 1 && unico.personas.every((x) => !x.doc?.codigo) && unico.suyos[0].codigo.texto) {
      setUnQr({ codigo: unico.suyos[0], kind: unico.kind, personas: unico.personas.map((x) => x.persona.id) })
      return true
    }
    for (const t of porTramo) {
      const tiene = new Set(t.personas.filter((x) => x.doc?.codigo).map((x) => x.persona.id))
      const reparto = repartirDesdeUna(t.suyos.map((c) => ({ nombre: null, c })), t.personas.map((x) => ({ id: x.persona.id, nombre: x.persona.nombre })), uso.yoId ?? '', (id) => tiene.has(id))
      for (const [id, x] of Object.entries(reparto)) guardarLeido(x.c, null, id, t.kind)
    }
    onClose()
    return true
  }

  if (unQr) {
    const soloMia = () => {
      guardarLeido(unQr.codigo, null, uso.yoId ?? unQr.personas[0], unQr.kind)
      setUnQr(null)
      onClose()
    }
    return (
      <HojaValeParaTodos
        onClose={() => setUnQr(null)}
        onNo={soloMia}
        onSi={() => {
          for (const id of unQr.personas) guardarLeido(unQr.codigo, null, id, unQr.kind)
          setUnQr(null)
          onClose()
        }}
      />
    )
  }

  if (porNombres)
    return (
      <HojaNombresDelBillete
        filas={porNombres.filas}
        personas={uso.gente}
        yoId={uso.yoId}
        tripId={uso.tripId}
        recordados={porNombres.recordados}
        kicker={porNombres.tarjetas ? 'Subir tarjetas' : 'Subir el billete'}
        titulo={porNombres.tarjetas && porNombres.codigos.length > 1 ? `${porNombres.codigos.length} tarjetas de embarque` : undefined}
        archivo={[porNombres.codigos[0]?.origen, fuera > 0 ? `${fuera} fuera: no ${fuera === 1 ? 'es' : 'son'} de tu viaje` : null].filter(Boolean).join(' · ') || null}
        cuantas
        onClose={() => setPorNombres(null)}
        onGuardar={(ids) => {
          porNombres.codigos.forEach((c, i) => {
            const id = ids[i]
            if (id) guardarLeido(c, porNombres.filas[i].nombre, id, tramoDe(c))
          })
          setPorNombres(null)
          onClose()
        }}
      />
    )

  return (
    <HojaAbajo titleId="hoja-los-billetes" onClose={onClose} capa={118}>
      <div data-hoja-los-billetes={leg.kind} className="flex flex-col gap-3">
        <h2 data-titulo-de-hoja="1" id="hoja-los-billetes" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[26px] leading-[1.05] text-text">
          Los billetes
        </h2>
        {noDelViaje && <HojaPapelNoCuadra datos="viaje" titulo={TITULO_NO_ES_DE_TU_VIAJE} lineas={noDelViaje} onClose={() => setNoDelViaje(null)} />}
        {leyendo && <LeyendoConQr que="billete" />}
        <input ref={archivosRef} type="file" accept="application/pdf,image/*" multiple hidden data-billetes-archivo="varios" onChange={(e) => void alElegirVarios(e.target.files)} />
        <button type="button" onClick={pedirVarios} disabled={leyendo} data-billetes-subir-todos data-con-candado="0" className="relative flex items-center justify-center gap-2.5" style={{ ...BOTON_ORO, border: 'none', height: 56, borderRadius: 18, font: "700 16px 'Geist'" }}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#4A3510" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
          </svg>
          {leyendo ? 'Leyendo los billetes…' : 'Subir todos a la vez'}
        </button>
        <p style={{ margin: '-4px 0 0', padding: '0 6px', textAlign: 'center', font: "400 12.5px/1.4 'Geist'", color: 'rgba(28,34,48,.55)' }}>Los repartimos por el nombre</p>
        {mensaje && (
          <p role="status" data-billetes-mensaje style={{ margin: 0, textAlign: 'center', font: "500 13px/1.4 'Geist'", color: '#1C2230' }}>
            {mensaje}
          </p>
        )}
        <input ref={mioRef} type="file" accept="application/pdf,image/*" multiple hidden data-billetes-archivo="mio" onChange={(e) => void alElegirElMio(conCapturas(e.target.files))} />
        <button type="button" onClick={() => { if (sinPase) { mioRef.current?.click(); return } onClose(); onSoloMio() }} data-billetes-solo-mio className="relative flex items-center justify-center gap-2.5" style={{ ...BOTON_CLARO, height: 56, borderRadius: 18, font: "700 16px 'Geist'" }}>
          Subir solo el mío
        </button>
        <p style={{ margin: '-4px 0 0', padding: '0 6px', textAlign: 'center', font: "400 12.5px/1.4 'Geist'", color: 'rgba(28,34,48,.55)' }}>PDF, foto o captura</p>
        <button type="button" onClick={() => { onClose(); onEscribir() }} data-billetes-escribir className="flex items-center justify-center" style={{ ...BOTON_CLARO, height: 56, borderRadius: 18, font: "700 16px 'Geist'" }}>
          Rellenar a mano
        </button>
        <p style={{ margin: '-4px 0 0', padding: '0 6px', textAlign: 'center', font: "400 12.5px/1.4 'Geist'", color: 'rgba(28,34,48,.55)' }}>Asiento, embarque, terminal…</p>
      </div>
    </HojaAbajo>
  )
}

