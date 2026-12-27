import { useEffect, useState } from 'react'
import { formatHeaderDateRangeShortEs } from '../../lib/dateRange'
import { supabase } from '../../lib/supabaseClient'
import { useCuentasDelGrupo } from '../../hooks/useCuentasDelGrupo'
import { nombreVisible } from '../../lib/nombrePersona'
import { quitarReservasSinNadie } from '../../lib/reservasSinNadie'
import { avisoDeDeuda, fotoDeSusCuentas, type SalidaDelViaje } from '../../lib/salieron'
import { cambiarPermiso, dejarDeVerElViaje, infoQuitar, lineaDelPermiso, quitarDelViaje, salirDelViaje, textoDelPermiso, type InfoQuitar } from '../../lib/personasViaje'
import { useFotosDePerfil } from '../../hooks/useFotosDePerfil'
import { usePermisosDelViaje } from '../../hooks/usePermisosDelViaje'
import { useRouteStore } from '../../store/useRouteStore'
import { useSyncStore } from '../../store/useSyncStore'
import { usePersonasStore } from '../../store/usePersonasStore'
import { inicialDe, nombreDe, useViajeCompartido, type Permiso, type Persona } from '../../store/useViajeCompartido'
import { BotonHoja, Hoja } from '../ui/Hoja'
import { HojaOpciones, ICONOS_OPCION, OpcionTarjeta } from '../ui/HojaOpciones'
import { CaraDePersona } from './CarasDelViaje'
import { abrirHojaInvitar } from './abrirInvitar'
import { prepararCodigos } from '../../lib/codigosDeInvitacion'
import { cuentasActivas } from '../../lib/cuentas'
import { anadirSoloNombre, marcarInvitada, marcarSinApp, ordenarPorCompletar, ponerNombreCompleto, quitarSinJutrip, renombrarSinJutrip } from '../../lib/personasSinJutrip'
import { FilaPorCompletar, HojaAnadirAAlguien, HojaDeNombre, lineaDeEdad, TituloDeParte } from './PersonasSinJutrip'
import { HojaPagoCompartido } from './HojaPagoCompartido'
import { gruposDePago, juntarNombres } from '../../lib/cuentaPersonal'
import { cuentaDelViaje } from '../../lib/cuentaDelViaje'

const ICONO_PAGO = 'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1'

/** La etiqueta de cada permiso (Administrador en azul oscuro, Editar en dorado claro, Recomendar en gris), como en `Piezas/Hojas Opciones` 03. */
export function EtiquetaPermiso({ permiso }: { permiso: Permiso }) {
  const estilo = {
    admin: { background: '#1C2230', color: '#F3D59A' },
    editar: { background: '#F3E3B2', color: '#6E5018' },
    recomendar: { background: '#ECEBE7', color: 'rgba(28,34,48,.62)' },
  }[permiso]
  return (
    <span data-etiqueta-permiso={permiso} style={{ ...estilo, height: 30, padding: '0 13px', borderRadius: 999, display: 'inline-flex', alignItems: 'center', font: "600 13px 'Geist'", whiteSpace: 'nowrap', flex: 'none' }}>
      {textoDelPermiso[permiso]}
    </span>
  )
}

const nombreOInicial = (p: Persona) => nombreDe(p) || inicialDe(p)

/**
 * «PERSONAS DEL VIAJE» (Tanda 10N §4a, pantallas 02 a 05 de `Piezas/Viaje Compartido`).
 *   · El administrador (02): cada persona con su permiso; al tocar a alguien sale su hoja con «Cambiar permiso» y «Quitar del viaje»; abajo «Añadir a alguien · Con un enlace o un código» (Tanda 10N4).
 *     [Cambiar permiso] abre «Permiso de Ana» (03); [Quitar del viaje], «¿Quitar a Luis del viaje a Roma?» (04) con la plaza del pase que vuelve.
 *   · Un invitado (05): la misma lista, sin botones, con «· Tú» en su fila y abajo [Salir del viaje] (con su confirmación). El administrador no puede salir.
 */
export function PersonasDelViaje() {
  const abierta = usePersonasStore((s) => s.abierta)
  if (!abierta) return null
  return <PersonasAbiertas />
}

function PersonasAbiertas() {
  const cerrar = usePersonasStore((s) => s.cerrar)
  const route = useRouteStore((s) => s.route)
  const idActivo = useSyncStore((s) => s.activeTripId)
  const idDeLaGente = useViajeCompartido((s) => s.tripId)
  // (V113u) Las personas existen aunque el viaje no se haya compartido: sin viaje en la nube se usa el de la ruta.
  const tripId = idActivo ?? idDeLaGente ?? route?.id ?? null
  const idEnLaNube = idActivo ?? idDeLaGente
  const gente = useViajeCompartido((s) => s.gente)
  const cargar = useViajeCompartido((s) => s.cargar)
  const { esAdmin, rol } = usePermisosDelViaje()
  const [abierto, setAbierto] = useState<string | null>(null)
  const [cambiando, setCambiando] = useState<Persona | null>(null)
  const [quitando, setQuitando] = useState<Persona | null>(null)
  const [saliendo, setSaliendo] = useState(false)
  // (V113u) «Añadir a alguien» (dos opciones), «Solo su nombre», «Renombrar» y la hoja de una persona sin Jutrip.
  const [anadiendo, setAnadiendo] = useState(false)
  const [soloNombre, setSoloNombre] = useState(false)
  const [renombrando, setRenombrando] = useState<Persona | null>(null)
  const [completando, setCompletando] = useState<Persona | null>(null)
  const [sinAbierta, setSinAbierta] = useState<Persona | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [compartiendo, setCompartiendo] = useState<Persona | null>(null)
  const fotos = useFotosDePerfil(gente.map((p) => p.foto))
  // (V115b) Al abrir «Personas del viaje» se pregunta quién está: CADA CUÁNTO, solo al abrir la hoja; CUÁNTO BAJA, una fila por persona (≈ 1 KB) y las recomendaciones pendientes.
  useEffect(() => {
    if (idEnLaNube) void cargar(idEnLaNube)
  }, [idEnLaNube, cargar])
  // (V123b §2) El código general y el de cada fila con [Invitar], pedidos ANTES de que se toquen (ver lib/codigosDeInvitacion.ts). También al abrir «Añadir a alguien».
  const porInvitar = esAdmin ? gente.filter((p) => p.sinJutrip && !p.sinApp).map((p) => p.id) : []
  const destino = route?.destination
  useEffect(() => {
    if (!idEnLaNube || !destino || !cuentasActivas()) return
    void prepararCodigos(destino, idEnLaNube, [undefined, ...porInvitar])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idEnLaNube, destino, anadiendo, porInvitar.join('|')])
  if (!route || !tripId) return null

  const rango = route.answers.dateRange ? formatHeaderDateRangeShortEs(route.answers.dateRange.start, route.answers.dateRange.end).toUpperCase() : null
  const etiqueta = [route.destination.toUpperCase(), rango, `${gente.length} PERSONA${gente.length === 1 ? '' : 'S'}`].filter(Boolean).join(' · ')
  const permisoDe = (p: Persona): Permiso => (p.esAdmin ? 'admin' : (p.permiso ?? 'recomendar'))
  const personaAbierta = gente.find((p) => p.id === abierto) ?? null
  // (V119a §1) Los dos caminos abren la MISMA hoja del enlace y el código. Sin viaje en la nube, la hoja lo dice («Primero guarda tu viaje…»).
  const invitar = (personaId?: string) => void abrirHojaInvitar(route, idEnLaNube, { personaId, desdePersonas: true })
  /** [Invitar] de alguien sin Jutrip: queda apuntado a quién se invita y sale su hoja. */
  const invitarA = (p: Persona) => {
    marcarInvitada(p.id)
    invitar(p.id)
  }
  const conJutrip = gente.filter((p) => !p.sinJutrip)
  // (V113z) Solo DOS partes. «POR COMPLETAR»: primero las que ya tienen nombre (en el orden en que se nombraron), después las genéricas («Persona 3»).
  const porCompletar = ordenarPorCompletar(gente.filter((p) => p.sinJutrip))
  // (V124g §2) «Pago compartido»: solo en un viaje de amigos; lo pone quien administra.
  const deAmigos = cuentaDelViaje(gente.length, route.answers?.companion) === 'grupo'
  const grupos = gruposDePago(route, deAmigos, gente.map((p) => p.id))
  const agrupados = new Set(grupos.flat())

  const pagaSolo = (p: Persona) => (deAmigos && !agrupados.has(p.id) ? <span data-paga-solo style={{ font: "500 12px 'Geist'", color: 'rgba(28,34,48,.5)' }}>Paga solo</span> : null)
  const filaCon = (p: Persona, i: number) => {
    const mio = p.esYo === true
    // (V124g §2) En un viaje de amigos, quien administra también entra en la suya (para «Pago compartido»).
    const puedeTocar = esAdmin && (!mio || deAmigos)
    return (
      <button
        key={p.id}
        type="button"
        role="listitem"
        data-persona-fila={p.id}
        disabled={!puedeTocar}
        onClick={() => setAbierto(p.id)}
        style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '9px 12px', borderRadius: 18, border: '1px solid rgba(181,138,46,.35)', background: '#fff', textAlign: 'left', cursor: puedeTocar ? 'pointer' : 'default', color: '#1C2230' }}
      >
        <CaraDePersona persona={p} tam={40} tono={i} foto={p.foto ? (fotos[p.foto] ?? null) : null} borde="#fff" />
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span style={{ font: "700 15px/1.2 'Geist'" }}>
            {nombreOInicial(p)}
            {mio && <span style={{ fontWeight: 400, color: 'rgba(28,34,48,.5)' }}> · TÚ</span>}
          </span>
          {pagaSolo(p)}
        </span>
        <EtiquetaPermiso permiso={permisoDe(p)} />
        {puedeTocar && (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(28,34,48,.4)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        )}
      </button>
    )
  }
  const filaSin = (p: Persona, i: number) => (
    <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <FilaPorCompletar persona={p} tono={i} puede={esAdmin} alAbrir={() => setSinAbierta(p)} alInvitar={() => invitarA(p)} />
      {pagaSolo(p) && <span style={{ paddingLeft: 14 }}>{pagaSolo(p)}</span>}
    </div>
  )

  /** (V124g §6) A los demás, «ERIC ha quitado a PEPE del viaje»: 1 llamada de ~0,2 KB al quitar a alguien. Sin la migración 0110 falla y no pasa nada. */
  const avisarQueSalio = (quien: string) => {
    if (idEnLaNube) void supabase?.rpc('avisar_persona_quitada', { p_trip: idEnLaNube, p_nombre: quien }).then(undefined, () => undefined)
  }

  return (
    <>
      {/* (Tanda 10N4 §3) «Hojas Opciones» 03: la lista de personas, cada una con su permiso; al tocar a alguien sale SU hoja (04) con «Cambiar permiso» y «Quitar del viaje»; abajo «Añadir a alguien». */}
      <HojaOpciones
        onCerrar={cerrar}
        titulo="Personas del viaje"
        etiqueta={etiqueta}
        datos="personas-del-viaje"
        z={93}
        cabecera={
          <div role="list" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {grupos.map((g) => {
              const suyas = g.flatMap((id) => gente.find((p) => p.id === id) ?? [])
              return (
                <div key={g[0]} role="listitem" data-pago-grupo={g.join(' ')} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 10, borderRadius: 22, border: '1px solid rgba(181,138,46,.45)', background: 'rgba(255,253,248,.7)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '2px 4px' }}>
                    <span style={{ display: 'inline-flex', flex: 'none' }}>
                      {suyas.map((p, i) => (
                        <span key={p.id} style={{ marginLeft: i ? -10 : 0 }}>
                          <CaraDePersona persona={p} tam={30} tono={i} foto={p.foto ? (fotos[p.foto] ?? null) : null} borde="#fff" />
                        </span>
                      ))}
                    </span>
                    <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span data-pago-grupo-nombres style={{ font: "700 14px/1.2 'Geist'" }}>{juntarNombres(suyas.map(nombreOInicial))}</span>
                      <span style={{ font: "500 12px 'Geist'", color: '#8A6420' }}>Pago compartido</span>
                    </span>
                  </div>
                  {suyas.map((p, i) => (p.sinJutrip ? filaSin(p, i) : filaCon(p, i)))}
                </div>
              )
            })}
            {conJutrip.some((p) => !agrupados.has(p.id)) && <TituloDeParte>Con JUTRIP</TituloDeParte>}
            {conJutrip.map((p, i) => (agrupados.has(p.id) ? null : filaCon(p, i)))}
            {porCompletar.some((p) => !agrupados.has(p.id)) && <TituloDeParte>Sin JUTRIP</TituloDeParte>}
            {porCompletar.map((p, i) => (agrupados.has(p.id) ? null : filaSin(p, i + 1)))}
          </div>
        }
      >
        {error && (
          <p role="alert" style={{ margin: 0, font: "500 13px/1.4 'Geist'", color: 'rgb(var(--accent-red))' }}>
            {error}
          </p>
        )}
        {esAdmin ? (
          <OpcionTarjeta discontinua icono={ICONOS_OPCION.mas} titulo="Añadir a alguien" linea="Añade a quien viene contigo" onClick={() => setAnadiendo(true)} atributos={{ 'data-invitar-a-alguien': '' }} />
        ) : (
          rol !== 'admin' && <OpcionTarjeta peligro icono={ICONOS_OPCION.salir} titulo="Salir del viaje" linea="Dejas de ver el viaje. Lo que ganaste se queda contigo" onClick={() => setSaliendo(true)} atributos={{ 'data-salir-del-viaje': '' }} />
        )}
      </HojaOpciones>

      {anadiendo && (
        <HojaAnadirAAlguien
          alCerrar={() => setAnadiendo(false)}
          alInvitar={() => {
            setAnadiendo(false)
            invitar()
          }}
          alSoloNombre={() => {
            setAnadiendo(false)
            setSoloNombre(true)
          }}
        />
      )}
      {soloNombre && (
        <HojaDeNombre
          etiqueta="Añadir a alguien"
          titulo="Añadir sin la app"
          boton="Añadir"
          alCerrar={() => setSoloNombre(false)}
          alGuardar={(n) => {
            anadirSoloNombre(n)
            setSoloNombre(false)
          }}
        />
      )}
      {renombrando && (
        <HojaDeNombre
          etiqueta="Personas del viaje"
          titulo={`Renombrar a ${renombrando.nombre ?? ''}`}
          inicial={renombrando.generica ? '' : (renombrando.nombre ?? '')}
          boton="Guardar"
          alCerrar={() => setRenombrando(null)}
          alGuardar={(n) => {
            renombrarSinJutrip(renombrando.id, n)
            setRenombrando(null)
            setSinAbierta(null)
          }}
        />
      )}
      {completando && (
        <HojaDeNombre
          etiqueta="Personas del viaje"
          titulo="Nombre y apellidos"
          inicial={completando.completo ?? ''}
          boton="Guardar"
          alCerrar={() => setCompletando(null)}
          alGuardar={(n) => {
            ponerNombreCompleto(completando.id, n)
            setCompletando(null)
            setSinAbierta(null)
          }}
        />
      )}
      {sinAbierta && esAdmin && (
        <HojaOpciones onCerrar={() => setSinAbierta(null)} etiqueta={sinAbierta.sinApp ? ['Va sin la app', lineaDeEdad(sinAbierta)].filter(Boolean).join(' · ') : 'Sin JUTRIP'} titulo={sinAbierta.nombre ?? ''} datos="persona-sin-jutrip" z={94}>
          {/* (V120b §6) [Invitar] (o [Invitar a la app] a quien «va sin la app») y, para quien no lo está, «Va sin la app». */}
          <OpcionTarjeta tono="arena" icono={ICONOS_OPCION.mas} titulo={sinAbierta.sinApp ? 'Invitar a la app' : 'Invitar'} linea={sinAbierta.sinApp ? 'Tendrá el viaje en su móvil' : undefined} flecha onClick={() => { const p = sinAbierta; setSinAbierta(null); invitarA(p) }} atributos={{ 'data-invitar-sin-jutrip': '' }} />
          {!sinAbierta.sinApp && <OpcionTarjeta tono="arena" icono="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20a7 7 0 0 1 14 0" titulo="Va sin la app" flecha onClick={() => { marcarSinApp(sinAbierta.id); setSinAbierta(null) }} atributos={{ 'data-va-sin-la-app': '' }} />}
          <OpcionTarjeta tono="arena" icono={ICONOS_OPCION.llave} titulo="Renombrar" linea="Cambia el nombre que llevan sus reservas" flecha onClick={() => setRenombrando(sinAbierta)} atributos={{ 'data-renombrar-sin-jutrip': '' }} />
          <OpcionTarjeta tono="arena" icono={ICONOS_OPCION.llave} titulo="Nombre y apellidos" linea="Para reconocer sus billetes y entradas" flecha onClick={() => setCompletando(sinAbierta)} atributos={{ 'data-completo-sin-jutrip': '' }} />
          {deAmigos && <OpcionTarjeta tono="arena" icono={ICONO_PAGO} titulo="Pago compartido" flecha onClick={() => setCompartiendo(sinAbierta)} atributos={{ 'data-pago-compartido': '' }} />}
          <OpcionTarjeta peligro icono={ICONOS_OPCION.salir} titulo="Quitar del viaje" onClick={() => { setQuitando({ id: sinAbierta.id, nombre: sinAbierta.nombre, sinJutrip: true } as Persona); setSinAbierta(null) }} atributos={{ 'data-quitar-sin-jutrip': '' }} />
        </HojaOpciones>
      )}

      {/* 04 · Al tocar a una persona. */}
      {abierto && personaAbierta && esAdmin && (
        <HojaOpciones onCerrar={() => setAbierto(null)} etiqueta={`Personas del viaje · ${textoDelPermiso[permisoDe(personaAbierta)]}`} titulo={nombreOInicial(personaAbierta)} datos="persona-del-viaje" z={94}>
          {!personaAbierta.esYo && <OpcionTarjeta tono="arena" icono={ICONOS_OPCION.llave} titulo="Cambiar permiso" linea="Editar o Recomendar" flecha onClick={() => setCambiando(personaAbierta)} atributos={{ 'data-cambiar-permiso': '' }} />}
          {deAmigos && <OpcionTarjeta tono="arena" icono={ICONO_PAGO} titulo="Pago compartido" flecha onClick={() => setCompartiendo(personaAbierta)} atributos={{ 'data-pago-compartido': '' }} />}
          {!personaAbierta.esYo && <OpcionTarjeta peligro icono={ICONOS_OPCION.salir} titulo="Quitar del viaje" linea="Pierde el acceso y su plaza del pase vuelve a ti" onClick={() => setQuitando(personaAbierta)} atributos={{ 'data-quitar-del-viaje': '' }} />}
        </HojaOpciones>
      )}

      {compartiendo && <HojaPagoCompartido persona={compartiendo} gente={gente} grupos={grupos} onCerrar={() => { setCompartiendo(null); setAbierto(null); setSinAbierta(null) }} />}

      {cambiando && (
        <HojaPermiso
          persona={cambiando}
          alCerrar={() => setCambiando(null)}
          alGuardar={async (permiso) => {
            const fallo = await cambiarPermiso(tripId, cambiando.id, permiso)
            if (fallo) return fallo
            await cargar(tripId)
            setCambiando(null)
            setAbierto(null)
            return null
          }}
        />
      )}
      {quitando && (
        <HojaQuitar
          persona={quitando}
          tripId={tripId}
          destino={route.destination}
          personasDelPase={gente}
          alCerrar={() => setQuitando(null)}
          alQuitar={async (foto) => {
            // (V121b §1) Primero la foto de sus gastos (antes de que salga de las listas); si no se puede quitar, se borra.
            const id = quitando.id
            const apuntar = (s: typeof foto | undefined) =>
              useRouteStore.setState((st) => {
                if (!st.route) return st
                const salieron = { ...(st.route.salieron ?? {}) }
                if (s) salieron[id] = s
                else delete salieron[id]
                return { route: { ...st.route, salieron } }
              })
            if (foto.lineas.length > 0) apuntar(foto)
            if (quitando.sinJutrip) {
              quitarReservasSinNadie(id)
              quitarSinJutrip(id)
              avisarQueSalio(foto.nombre)
              setQuitando(null)
              setSinAbierta(null)
              return null
            }
            const fallo = await quitarDelViaje(tripId, id)
            if (fallo) {
              apuntar(undefined)
              return fallo
            }
            quitarReservasSinNadie(id)
            avisarQueSalio(foto.nombre)
            // Su tarjeta «Debes…» o «… te debe»: 1 llamada de ~0,3 KB solo si hay algo pendiente. Sin la migración 0106 falla y no pasa nada.
            if (foto.deudas?.length || foto.meDeben?.length) void supabase?.rpc('apuntar_deudas_de_quien_salio', { p_trip: tripId, p_user: id, p_cuentas: { destino: route.destination, deudas: foto.deudas ?? [], me_deben: foto.meDeben ?? [] } }).then(undefined, () => undefined)
            await cargar(tripId)
            setQuitando(null)
            setAbierto(null)
            return null
          }}
        />
      )}
      {saliendo && (
        <HojaSalir
          destino={route.destination}
          alCerrar={() => setSaliendo(false)}
          alSalir={async () => {
            const fallo = await salirDelViaje(tripId)
            if (fallo) return fallo
            setSaliendo(false)
            cerrar()
            dejarDeVerElViaje(tripId)
            return null
          }}
          alFallar={setError}
        />
      )}
    </>
  )
}

/** «Permiso de Ana» con el formato de tarjetas (Tanda 10N4 §3 y §4): «Administrador» en gris con el candado y «Solo Eric»; «Editar · Puede cambiar la ruta» y «Recomendar · Propone cambios», la elegida con el estilo de elegir (azul oscuro); [Guardar permiso]. */
export function HojaPermiso({ persona, alCerrar, alGuardar, nombreAdmin = 'el administrador' }: { persona: Persona; alCerrar: () => void; alGuardar: (permiso: Exclude<Permiso, 'admin'>) => Promise<string | null>; nombreAdmin?: string }) {
  const actual: Exclude<Permiso, 'admin'> = persona.permiso === 'editar' ? 'editar' : 'recomendar'
  const [elegido, setElegido] = useState<Exclude<Permiso, 'admin'>>(actual)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const admin = useViajeCompartido((s) => s.gente.find((p) => p.esAdmin))
  const solo = nombreDe(admin) || nombreAdmin
  const guardar = async () => {
    setOcupado(true)
    const fallo = await alGuardar(elegido)
    setOcupado(false)
    if (fallo) setError(fallo)
  }
  const opcion = (permiso: Exclude<Permiso, 'admin'>, tono: 'arena' | 'azul', icono: string) => {
    const marcado = elegido === permiso
    return (
      <OpcionTarjeta
        key={permiso}
        tono={tono}
        icono={icono}
        titulo={textoDelPermiso[permiso]}
        linea={lineaDelPermiso[permiso]}
        elegida={marcado}
        onClick={() => setElegido(permiso)}
        atributos={{ 'data-opcion-permiso': permiso }}
      />
    )
  }
  return (
    <HojaOpciones onCerrar={alCerrar} etiqueta="Personas del viaje" titulo={`Permiso de ${nombreOInicial(persona)}`} datos="permiso-de" z={95}>
      <OpcionTarjeta
        deshabilitada
        icono={ICONOS_OPCION.candado}
        titulo={textoDelPermiso.admin}
        atributos={{ 'data-opcion-permiso': 'admin', 'aria-disabled': 'true' }}
        derecha={<span style={{ font: "600 12px 'Geist'", color: 'rgba(28,34,48,.7)', whiteSpace: 'nowrap' }}>Solo {solo}</span>}
      />
      {opcion('editar', 'arena', 'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3')}
      {opcion('recomendar', 'azul', 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z')}
      {error && (
        <p role="alert" style={{ margin: 0, font: "500 13px/1.4 'Geist'", color: 'rgb(var(--accent-red))' }}>
          {error}
        </p>
      )}
      <BotonHoja tipo="principal" onClick={() => void guardar()} disabled={ocupado || elegido === actual} datos="guardar-permiso">
        Guardar permiso
      </BotonHoja>
    </HojaOpciones>
  )
}

/** 04 · «¿Quitar a Luis del viaje a Roma?»: si tenía plaza del pase, el recuadro con su plaza vacía y «Vuelve a ti»; [Quitar a Luis] en rojo y [Cancelar]. */
export function HojaQuitar({ persona, tripId, destino: _destino, personasDelPase, alCerrar, alQuitar }: { persona: Persona; tripId: string; destino: string; personasDelPase: Persona[]; alCerrar: () => void; alQuitar: (foto: SalidaDelViaje) => Promise<string | null> }) {
  // (V121b §1) Si debe o le deben, se avisa (no se impide).
  const c = useCuentasDelGrupo()
  const yoId = personasDelPase.find((p) => p.esYo)?.id ?? null
  const deuda = avisoDeDeuda(c.cuentas, persona.id, yoId, (id) => nombreVisible(c.nombreDe(id)) || 'Alguien', c.texto)
  const [info, setInfo] = useState<InfoQuitar | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (persona.sinJutrip) return undefined
    let vivo = true
    void infoQuitar(tripId, persona.id).then((i) => vivo && setInfo(i))
    return () => {
      vivo = false
    }
  }, [tripId, persona.id])
  const nombre = nombreOInicial(persona)
  const plaza = info?.plaza ?? null
  const quitar = async () => {
    setOcupado(true)
    const fallo = await alQuitar({ nombre: nombreOInicial(persona), en: new Date().toISOString(), lineas: fotoDeSusCuentas(c.aportaciones, persona.id, personasDelPase.map((p) => p.id)), deudas: c.cuentas.pendientesSueltos.filter((x) => x.deudorId === persona.id).map((x) => ({ acreedor: x.acreedorId, nombre: nombreVisible(c.nombreDe(x.acreedorId)) || 'alguien', centimos: x.centimos })), meDeben: c.cuentas.pendientesSueltos.filter((x) => x.acreedorId === persona.id).map((x) => ({ deudor: x.deudorId, nombre: nombreVisible(c.nombreDe(x.deudorId)) || 'alguien', centimos: x.centimos })) })
    setOcupado(false)
    if (fallo) setError(fallo)
  }
  return (
    <Hoja onCerrar={alCerrar} titulo={`¿Quitar a ${nombre} del viaje?`} datos="quitar-del-viaje" z={95}>
      <span style={{ font: "400 13.5px/1.5 'Geist'", color: 'rgba(28,34,48,.65)' }}>{persona.sinJutrip ? 'Saldrá de todas las reservas.' : plaza ? 'Dejará de ver el viaje, saldrá de todas las reservas y su plaza del pase vuelve a ti.' : 'Dejará de ver el viaje y saldrá de todas las reservas.'}</span>
      {deuda && (
        <p data-aviso-de-deuda style={{ margin: 0, padding: '10px 14px', borderRadius: 14, background: '#FBEBD3', color: '#8A4B0F', font: "600 13px/1.4 'Geist'" }}>
          {deuda}
        </p>
      )}
      {plaza && (
        <div data-plaza-del-pase style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, background: '#F5EFE4' }}>
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
            <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase', color: 'rgba(28,34,48,.55)' }}>Plaza del pase {plaza.tipo === 'grupo' ? 'Grupo' : 'Dúo'}</span>
            <span style={{ font: "600 15px 'Geist'" }}>
              {plaza.usos_usados} de {plaza.usos_max} usadas
            </span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center' }}>
            {personasDelPase.slice(0, plaza.usos_max).map((p, i) => (
              <span key={p.id} style={{ marginLeft: i === 0 ? 0 : -8, opacity: p.id === persona.id ? 0.35 : 1 }}>
                <CaraDePersona persona={p} tam={26} tono={i} borde="#F5EFE4" />
              </span>
            ))}
          </span>
          <span data-plaza-vuelve style={{ font: "600 12.5px 'Geist'", color: '#6B4E0E' }}>→ Vuelve a ti</span>
        </div>
      )}
      {error && (
        <p role="alert" style={{ margin: 0, font: "500 13px/1.4 'Geist'", color: 'rgb(var(--accent-red))' }}>
          {error}
        </p>
      )}
      <div style={{ display: 'flex', flexDirection: 'column-reverse', gap: 8 }}>
        <button type="button" data-cancelar-quitar data-boton-hoja="cancelar-quitar" onClick={alCerrar} style={{ flex: 'none', height: 54, borderRadius: 999, border: '1px solid rgba(28,34,48,.15)', background: 'transparent', color: '#1C2230', font: "600 15px 'Geist'", cursor: 'pointer' }}>
          Cancelar
        </button>
        <button type="button" data-confirmar-quitar disabled={ocupado} onClick={() => void quitar()} style={{ flex: 'none', height: 54, borderRadius: 999, border: 'none', background: 'rgb(var(--accent-red))', color: '#fff', font: "700 15px 'Geist'", cursor: 'pointer', opacity: ocupado ? 0.6 : 1 }}>
          Quitar del viaje
        </button>
      </div>
    </Hoja>
  )
}

/** 05 · [Salir del viaje], con su confirmación: pasa lo mismo que si te quitaran (la plaza del pase vuelve a quien la compró). */
export function HojaSalir({ destino, alCerrar, alSalir, alFallar }: { destino: string; alCerrar: () => void; alSalir: () => Promise<string | null>; alFallar: (texto: string) => void }) {
  const [ocupado, setOcupado] = useState(false)
  const salir = async () => {
    setOcupado(true)
    const fallo = await alSalir()
    setOcupado(false)
    if (fallo) {
      alFallar(fallo)
      alCerrar()
    }
  }
  return (
    <Hoja onCerrar={alCerrar} titulo={`¿Salir del viaje a ${destino}?`} datos="salir-del-viaje" z={95}>
      <span style={{ font: "400 13.5px/1.5 'Geist'", color: 'rgba(28,34,48,.65)' }}>Dejarás de ver el viaje. Lo que ya has ganado se queda contigo</span>
      <button type="button" data-confirmar-salir disabled={ocupado} onClick={() => void salir()} style={{ height: 54, borderRadius: 999, border: 'none', background: 'rgb(var(--accent-red))', color: '#fff', font: "700 15px 'Geist'", cursor: 'pointer', opacity: ocupado ? 0.6 : 1 }}>
        Salir del viaje
      </button>
      <BotonHoja tipo="secundario" onClick={alCerrar} datos="cancelar-salir">
        Cancelar
      </BotonHoja>
    </Hoja>
  )
}
