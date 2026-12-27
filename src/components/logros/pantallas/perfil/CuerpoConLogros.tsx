import '../../../../../shared/textos/idiomas/es/comun.js'
import '../../../../../shared/textos/idiomas/es/perfil.cuerpo_con_logros.js'
import { t as tx } from '../../../../../shared/textos/index.js'
import { ViajesQueDeje } from '../../../perfil/ViajesQueDeje'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { MapaDeDestinos } from '../../../primeraVez/MapaDeDestinos'
import { Chapa } from '../../dibujos'
import { agruparViajes } from '../../../perfil/agruparViajes'
import { useRouteStore } from '../../../../store/useRouteStore'
import { useEliminarViaje } from '../../../../lib/eliminarViaje'
import { guardarPerfil, leerPerfilGuardado, mismoPerfil, uidDeLaSesion } from '../../../../lib/perfilEnCache'
import { nombreVisible } from '../../../../lib/nombrePersona'
import { usePerfilUi } from '../../../../store/usePerfilUi'
import { BotonEditarViajes } from '../../../perfil/BotonEditarViajes'
import { BotonAjustes } from '../../../perfil/BotonAjustes'
import { BarraDelPerfil } from '../../../layout/BarraDelPerfil'
import { PerfilEsqueleto } from '../../../perfil/PerfilEsqueleto'
import { cifrasDelPerfil, type ResumenViaje } from '../../../../lib/viajesPerfil'
import { logrosActivos } from '../../../../lib/logros'
import { Avatar } from '../../../ajustes/Avatar'
import { BilleteDelSorteo } from '../sorteo/Billete'
import { SORTEO_VISIBLE } from '../../../../lib/sorteo'
import { TarjetaPasaporte } from './TarjetaPasaporte'
import { useLogrosPantallas } from '../useLogrosPantallas'
import { precargarPantallasDeLogros } from '../PantallasHost'
import { EsperaCompleta } from '../../../ui/EsperaCompleta'
import { conReintentos } from '../../../../lib/conReintentos'
import { pedirPerfil, type PerfilLogros } from './api'
import { ElegirTitulo } from './ElegirTitulo'
import { InicialEnMarco, MarcoDeRango } from './MarcoDeRango'
import { ExpEnPequeno } from './NivelYBarra'
import { VitrinaDelPerfil } from './VitrinaDelPerfil'
import { TarjetaMisLogros } from './TarjetaMisLogros'
import { TarjetaPrimerViaje } from './TarjetaPrimerViaje'
import { empezarViajeNuevo } from '../../../../lib/nuevoViaje'
import { ponerTituloYa, useGanados, useTituloElegido } from '../todos/api'
import { trasGuardar } from '../../../../lib/avisoDeFallo'
import { TarjetaVueltaAlMundo } from './TarjetasDelPerfil'
import { useLaVuelta } from '../../../../lib/vueltaAlMundo'
import { useUltimasFotos } from '../../../../lib/useNumeroFotos'
import { TarjetaDeViaje, type EtiquetaDeViaje } from './TarjetaDeViaje'
import { ListaDeViajes } from './ListaDeViajes'
import { iconoDeLogrosDeViaje } from '../../../../lib/medallaDelViaje'
import { useMomentosUI } from '../../momentos/useMomentosUI'
import { textoDeNivel } from './util'
import { inicialDeNombre } from '../../../../lib/miPerfil'
import { useMiNombreYFoto } from '../../../../store/useMiPerfil'
import { useAjustesUi } from '../../../../store/useAjustesUi'

/**
 * EL PERFIL (Tanda 10N5, apartado 4: el orden nuevo, `Piezas/Perfil Orden` y `Piezas/Mis Viajes Tarjeta` de Design, exactamente igual). De arriba abajo:
 *   1. UNA sola cabecera: la foto en su moneda con el marco de nivel, «Hola, {nombre}», «Nivel 1 · Soñador» y, debajo, la EXP en pequeño (la barra y «0 / 500 · Te faltan 500 para el nivel 2»).
 *      (V93c) Los ajustes van en esta tarjeta, arriba a la derecha; ya no hay cruz ni palabra «PERFIL».
 *   2. «Mis viajes» en fila para deslizar de lado (el en curso o el próximo, primero; el siguiente asoma), «Ver todos (N)» a la derecha del título y los de antes de la app («Antes de la app · 3 países») como una tarjeta más, al final.
 *   3. «Mi vitrina» y «Mi pasaporte», sin tocar.   4. El billete del sorteo, abajo del todo.
 * El [+] y el menú de abajo los pinta PerfilSheet. (V93c §3) Sin ningún viaje, «Mis viajes» no sale. Sin los logros: la misma cabecera sin EXP, sus viajes y su pasaporte de este móvil (ni vitrina, ni sorteo).
 * Se abre AL MOMENTO: lo último que se vio del Perfil se guarda en el móvil (`perfilEnCache`) y sale al instante; los datos nuevos llegan por detrás y solo cambian lo que cambie.
 * Tanda 10N4: es el ÚNICO Perfil de la app; sin logros no pide NADA de logros al servidor.
 */
export interface PropsCuerpoConLogros {
  viajes: ResumenViaje[]
  fotos: Map<string, number> | null
  rutaAbiertaId: string | null
  onAbrirAlbum: (id: string) => void
  onAbrirViaje: (viaje: ResumenViaje) => void
  /** Los datos de prueba (el escaparate, la prueba): si vienen, no se llama al servidor ni se usa lo guardado. */
  perfilInicial?: PerfilLogros | null
}

/** Pide el perfil al servidor y lo deja guardado en el móvil (para que la próxima vez salga al instante). Se llama en reposo, antes de que nadie abra el Perfil. */
export async function precalentarPerfil(): Promise<void> {
  if (!logrosActivos()) return
  const p = await pedirPerfil()
  if (p) guardarPerfil(await uidDeLaSesion(), p)
}

const CHEVRON = 'M9 5l7 7-7 7'

export default function CuerpoConLogros({ viajes, fotos, onAbrirAlbum, onAbrirViaje, perfilInicial = null }: PropsCuerpoConLogros): ReactNode {
  // (Tanda 10N4) UN solo Perfil: con los logros apagados es este mismo, sin lo de los logros y sin pedir NADA de logros al servidor.
  const conLogros = logrosActivos()
  // (Tanda 10N5) Lo último que se vio, al instante (si no hay datos de prueba): el `uid` se confirma justo después.
  const [guardado] = useState(() => (perfilInicial || !conLogros ? null : leerPerfilGuardado()))
  const [perfil, setPerfil] = useState<PerfilLogros | null>(perfilInicial ?? guardado?.perfil ?? null)
  const [eligiendo, setEligiendo] = useState(false)
  const [verTodos, setVerTodos] = useState(false)
  // (V96c) Lo ganado (la MISMA fuente de «Todos mis logros»): de ahí salen las cifras de «Mis logros». Lo último que se vio sale al instante (guardado en el móvil).
  const ganados = useGanados((s) => s.datos)
  const estadoDeGanados = useGanados((s) => s.estado)
  // (V97d) El perfil no ha podido llegar y no había nada guardado: solo entonces se enseña el esqueleto de siempre (con los viajes de este móvil); mientras tanto, la pantalla de carga.
  const [falloElPerfil, setFalloElPerfil] = useState(false)
  const editando = usePerfilUi((s) => s.editando)
  const pedirEliminar = useEliminarViaje((s) => s.pedir)
  const pantallas = useLogrosPantallas((s) => s.pila.length)
  const abrir = useLogrosPantallas.getState().abrir
  // Mi nombre y mi foto (cuentas parte 3): «Hola, {nombre}» y la foto en el marco; tocar el círculo los cambia.
  const yo = useMiNombreYFoto()
  const editarPerfil = useAjustesUi((s) => s.editarPerfil)
  const nombre = nombreVisible(yo.nombre) || yo.nombre

  // Al abrir el Perfil y cada vez que se vuelve de una pantalla de logros (por si ha cambiado el título o la vitrina): los datos nuevos llegan por detrás y SOLO cambian lo que cambie.
  useEffect(() => {
    if (!conLogros || perfilInicial || pantallas > 0) return
    let vivo = true
    void (async () => {
      // (V99) Si hay algo guardándose (un título, la vitrina), se pide después: así no llega lo de antes del toque.
      await trasGuardar()
      // (V102b) Sin nada guardado que enseñar, un fallo se reintenta solo (como mucho 3 veces y se para); con el Perfil ya a la vista, un intento. ~5 KB por intento.
      const [p, uid] = await Promise.all([leerPerfilGuardado() ? pedirPerfil() : conReintentos(pedirPerfil, () => vivo), uidDeLaSesion()])
      if (!vivo) return
      // Lo guardado era de otra cuenta: fuera.
      if (guardado && uid && guardado.uid !== uid) setPerfil((prev) => (prev === guardado.perfil ? null : prev))
      if (!p) {
        setFalloElPerfil(true)
        return
      }
      setFalloElPerfil(false)
      guardarPerfil(uid, p)
      setPerfil((prev) => (mismoPerfil(prev, p) ? prev : p))
      useTituloElegido.setState({ clave: undefined })
    })()
    return () => {
      vivo = false
    }
  }, [conLogros, pantallas, perfilInicial, guardado])

  // (V96c) Supabase: UNA petición a `/api/logros/ganados` cada vez que se abre el Perfil con los logros (la misma que hace «Todos mis logros» al abrirse, que deja el resultado en la memoria y en el móvil); no se repite
  // al volver de una pantalla de logros, ni en bucle, ni en segundo plano. Baja lo ganado de la cuenta: unas decenas de filas (~15–40 KB). Sin logros o con datos de prueba (`perfilInicial`), no pide nada.
  useEffect(() => {
    if (!conLogros || perfilInicial) return
    void useGanados.getState().cargar(true)
  }, [conLogros, perfilInicial])

  // (V97d) En reposo, baja los archivos de las pantallas que se abren desde aquí (sin Supabase: son archivos de la app) para que al tocarlas no se vea el Perfil un momento.
  useEffect(() => {
    if (conLogros) precargarPantallasDeLogros()
  }, [conLogros])

  // El pasaporte de este móvil (sin logros): lo que cuentan los viajes guardados; no abre el pasaporte por dentro, que es de los logros.
  const pasaporteLocal = useMemo(() => {
    const c = cifrasDelPerfil(viajes)
    return { paises: c.paises, ciudades: c.lugares, sellos: 0, paises_iso: [...new Set(viajes.flatMap((v) => v.paises))] }
  }, [viajes])

  const hoySimulado = useRouteStore((s) => s.dev_simulated_today_iso)
  const grupos = useMemo(() => agruparViajes(viajes, hoySimulado ?? undefined), [viajes, hoySimulado])
  // La fila de Mis viajes: el en curso, luego los próximos y al final los ya hechos (con su etiqueta).
  const enFila = useMemo(() => grupos.flatMap((g) => g.viajes.map((v) => ({ viaje: v, etiqueta: g.clave as EtiquetaDeViaje }))), [grupos])
  // (V99) El título cambia en el toque (aquí o en la ficha de un logro) y se guarda por detrás.
  const tituloElegido = useTituloElegido((s) => s.clave)
  const tituloVisto = !perfil ? null : tituloElegido === undefined ? perfil.titulo : tituloElegido === null ? null : (perfil.titulos.find((t) => t.clave === tituloElegido) ?? perfil.titulo)
  const elegir = useCallback(
    (clave: string | null) => {
      setEligiendo(false)
      if (!perfil) return
      const nuevo = clave ? (perfil.titulos.find((t) => t.clave === clave) ?? null) : null
      const cambiado = { ...perfil, titulo: nuevo }
      setPerfil(cambiado)
      void ponerTituloYa(nuevo ? { clave: nuevo.clave, nombre: nuevo.nombre } : null).then(async (ok) => {
        if (!ok) return setPerfil(perfil)
        // (V8) Se guarda también en lo último que se vio, para que al volver a abrir el Perfil salga ya el título nuevo (y no el viejo hasta que llegan los datos).
        guardarPerfil(await uidDeLaSesion(), cambiado)
      })
    },
    [perfil],
  )

  const antes = conLogros ? (perfil?.previos.paises ?? 0) : 0
  // (Tanda 10N8 §1) Con una sola tarjeta, a todo el ancho; con más, el 72 % (V114c) para que se vea la siguiente y se entienda que se desliza.
  const anchoDeTarjeta = enFila.length + (antes > 0 ? 1 : 0) <= 1 ? '100%' : '72%'
  // (V113l; V118a) La foto redonda del álbum de cada tarjeta (una por viaje, solo de los que tienen fotos; consultas comentadas en `ultimasFotosDeViajes`).
  const ultimasFotos = useUltimasFotos(useMemo(() => viajes.map((v) => v.id), [viajes]), fotos)
  const eliminar = (viaje: ResumenViaje) => pedirEliminar(viaje, fotos ? (fotos.get(viaje.id) ?? 0) : null)
  // (V116a §2) TOCAR un viaje abre su página ([Abrir el viaje], el resumen, «Álbum» y «Tu viaje en el mapa»); el «+» y las fotos de la tarjeta van derechos al álbum.
  const abrirDentro = (viaje: ResumenViaje) => (conLogros ? abrir({ t: 'viaje', tripId: viaje.id }) : onAbrirAlbum(viaje.id))
  const abrirSuAlbum = (viaje: ResumenViaje) => usePerfilUi.getState().abrirAlbum(viaje.id, 'album', () => undefined)

  // (V102b §3) La tarjeta del primer viaje: directo a «Origen Destino».
  const crearViaje = () => {
    usePerfilUi.getState().cerrar()
    empezarViajeNuevo()
  }

  // «Mis viajes»: sale igual con y sin los datos del servidor. (V93c §3) El viajero sin ningún viaje (ni de antes de la app) es el ÚNICO bloque que no ve: lo demás del Perfil sale igual, a cero.
  const hayViajes = viajes.length > 0 || antes > 0
  const misViajes = !hayViajes ? null : (
    <section data-mis-viajes style={{ marginTop: 40 }}>
      <div style={{ padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <h3 style={{ margin: 0, font: "400 30px/1 'Instrument Serif',serif" }}>{tx('perfil.cuerpo_con_logros.mis_viajes')}</h3>
          {viajes.length > 0 && <BotonEditarViajes />}
        </span>
        {viajes.length > 0 && (
          <button className="zona-toque" type="button" onClick={() => setVerTodos(true)} data-ver-todos style={{ font: "600 14px 'Geist'", color: '#6F4E37', display: 'flex', alignItems: 'center', gap: 3, background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', minHeight: 36, flex: 'none' }}>
            <span data-numero-de-viajes>{tx('perfil.cuerpo_con_logros.ver_todos', { n: viajes.length })}</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#6F4E37" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
              <path d={CHEVRON} />
            </svg>
          </button>
        )}
      </div>
      {/* (V41 §5.1, Eric) Sin el botón grande «Crear un viaje» bajo «Mis viajes»: para crear viajes están el globo («¿A dónde te apetece ir?») y el botón +. */}
      {(
        <div data-fila-de-viajes data-ancho-tarjeta={anchoDeTarjeta} className="trazo-noscroll" style={{ display: 'flex', gap: 12, overflowX: 'auto', overflowY: 'hidden', overscrollBehaviorX: 'contain', scrollSnapType: 'x mandatory', scrollPaddingLeft: 20, padding: '14px 20px 6px 20px', scrollbarWidth: 'none' }}>
          {enFila.map(({ viaje, etiqueta }) => (
            <TarjetaDeViaje key={viaje.id} viaje={viaje} etiqueta={etiqueta} onAbrirViaje={() => abrirDentro(viaje)} onRecuerdos={() => abrirSuAlbum(viaje)} iconoDeLogros={conLogros ? iconoDeLogrosDeViaje({ destino: viaje.destino, ciudades: viaje.ciudades, fase: etiqueta }, perfil?.destinos) : null} onLogros={() => useMomentosUI.getState().abrirResumenViaje({ tripId: viaje.guardado?.id ?? viaje.id, route: viaje.route })} editando={editando} onEliminar={() => eliminar(viaje)} ancho={anchoDeTarjeta} fotosCuenta={fotos ? (fotos.get(viaje.id) ?? 0) : null} fotosUrls={ultimasFotos.get(viaje.id) ?? []} />
          ))}
          {antes > 0 && (
            <button type="button" onClick={() => abrir({ t: 'previos' })} data-viajes-de-antes style={{ flex: 'none', width: anchoDeTarjeta, minHeight: 190, scrollSnapAlign: 'start', borderRadius: 26, background: '#F1E8D6', border: '1.5px dashed rgba(28,34,48,.25)', padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10, boxSizing: 'border-box', textAlign: 'left', color: '#1C2230', cursor: 'pointer' }}>
              <span style={{ width: 42, height: 42, borderRadius: 13, background: '#FFFDF8', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6E5018' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
                  <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
                </svg>
              </span>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span style={{ font: "400 26px/1.05 'Instrument Serif',serif" }}>{tx('perfil.cuerpo_con_logros.antes_de_la_app')}</span>
                <span style={{ font: "500 13px 'Geist'", color: 'rgba(28,34,48,.65)' }}>{tx('comun.paises', { n: antes })}</span>
              </span>
            </button>
          )}
          <span aria-hidden="true" style={{ flex: 'none', width: 8 }} />
        </div>
      )}
    </section>
  )

  // (V83, V93c) No hay un Perfil distinto para el viajero nuevo: el mismo, a cero, sin «Mis viajes».
  const vistaDeViajes = misViajes
  // (V83) «¿A dónde te apetece ir?» ya no es la bola grande del Perfil: es una tarjeta (tres postales) que, al tocarla, abre la MISMA pantalla en grande de siempre (el globo con lo suyo de cada destino:
  // ya has estado, tu viaje). Va con «La vuelta al mundo» en una fila de dos tarjetas del mismo tamaño, para todos (también quien aún no tiene viajes: 0 km).
  const vuelta = useLaVuelta(viajes)
  const filaDeTarjetas = (
    <div data-fila-de-tarjetas style={{ display: 'flex', gap: 12 }}>
      <MapaDeDestinos paraTodos comoTarjeta viajes={viajes} destinosDelPerfil={perfil?.destinos ?? null} onAbrirViaje={onAbrirViaje} />
      {conLogros ? <TarjetaVueltaAlMundo vuelta={vuelta} onAbrir={() => abrir({ t: 'vuelta_mundo' })} /> : <span aria-hidden="true" style={{ flex: 1 }} />}
    </div>
  )

  const lista = verTodos && (
    <ListaDeViajes
      grupos={grupos}
      antesDeLaApp={antes}
      menu={<BarraDelPerfil />}
      onVolver={() => setVerTodos(false)}
      onAbrirViaje={(v) => abrirDentro(v)}
      onAbrirAntes={() => abrir({ t: 'previos' })}
      editando={editando}
      onEliminar={eliminar}
    />
  )

  // Sin logros (Tanda 10N4): el mismo Perfil, sin EXP, vitrina, título ni billete. Su foto con el nombre, sus viajes y su pasaporte de este móvil.
  if (!conLogros) {
    return (
      <>
        <div style={{ padding: '0 20px' }} data-cabecera-sin-logros>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 6 }}>
            <button type="button" onClick={() => editarPerfil(true)} aria-label={tx('perfil.cuerpo_con_logros.cambiar_mi_foto_y_mi')} data-editar-perfil className="flex-none rounded-full" style={{ boxShadow: '0 0 0 3px rgb(var(--bg)),0 0 0 4.5px rgb(var(--accent))' }}>
              <Avatar foto={yo.foto} inicial={inicialDeNombre(yo.tieneNombre ? yo.nombre : null)} tam={118} encuadre={yo.encuadre} />
            </button>
            <h2 style={{ margin: 0, minWidth: 0, flex: 1, font: "400 34px/1 'Instrument Serif',serif", overflowWrap: 'anywhere' }}>
              {tx('perfil.cuerpo_con_logros.hola')}{' '}<em>{nombre}</em>
            </h2>
            <span className="flex-none self-start">
              <BotonAjustes />
            </span>
          </div>
        </div>
        <div style={{ margin: '14px 20px 0', display: 'flex', flexDirection: 'column', gap: 8 }} className="empty:hidden"><ViajesQueDeje /></div>
      {vistaDeViajes}
        <div style={{ margin: '20px 20px 0' }}>
          <TarjetaPasaporte pasaporte={pasaporteLocal} />
        </div>
        <div style={{ margin: '20px 20px 0' }}>{filaDeTarjetas}</div>
        {lista}
      </>
    )
  }

  // (V97d) NUNCA un Perfil a medias que luego salta: sin nada guardado, ni el perfil vacío de mentira ni la tarjeta «Mis logros» apareciendo después. Se espera (con la pantalla de carga si pasa de ~0,5 s) hasta tener el perfil y lo ganado;
  // si lo ganado no puede llegar, el Perfil sale sin esa tarjeta; si el perfil no puede llegar, el esqueleto de siempre con los viajes de este móvil.
  const esperandoGanados = !perfilInicial && !ganados && estadoDeGanados !== 'error'
  if ((!perfil && !falloElPerfil) || (perfil && esperandoGanados)) return <EsperaCompleta onCerrar={() => usePerfilUi.getState().cerrar()} />
  if (!perfil) {
    return (
      <>
        <PerfilEsqueleto nombre={yo.tieneNombre ? nombre : null} titulo={false} />
        <div style={{ margin: '14px 20px 0', display: 'flex', flexDirection: 'column', gap: 8 }} className="empty:hidden"><ViajesQueDeje /></div>
      {vistaDeViajes}
        {lista}
      </>
    )
  }
  const { exp } = perfil
  return (
    <>
      <div style={{ padding: '0 20px' }} data-cabecera-con-marco>
        <div data-tarjeta-del-viajero style={{ marginTop: 6, borderRadius: 30, background: '#FFFDF8', border: '1px solid rgba(28,34,48,.06)', boxShadow: '0 16px 30px -22px rgba(28,34,48,.5)', padding: '18px 18px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button type="button" onClick={() => editarPerfil(true)} aria-label={tx('perfil.cuerpo_con_logros.cambiar_mi_foto_y_mi')} data-editar-perfil className="flex-none rounded-full">
              <MarcoDeRango rango={exp.rango_ix} estrellas={exp.estrellas} leyenda={exp.leyenda_estrellas} tam={118} etiqueta={tx('perfil.cuerpo_con_logros.marco_nivel_de_5', { rango: exp.rango, estrellas: exp.estrellas })}>
                <InicialEnMarco letra={inicialDeNombre(yo.tieneNombre ? yo.nombre : null)} tam={118} foto={yo.foto} encuadre={yo.encuadre} />
              </MarcoDeRango>
            </button>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0, flex: 1 }}>
              {/* (V93c §2) Los ajustes, arriba a la derecha de la tarjeta, junto al nombre. */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }} data-nombre-y-ajustes>
                <h2 style={{ margin: 0, minWidth: 0, flex: 1, font: "400 34px/1 'Instrument Serif',serif", overflowWrap: 'anywhere' }}>
                  {tx('perfil.cuerpo_con_logros.hola')}{' '}<em>{nombre}</em>
                </h2>
                <span style={{ flex: 'none', margin: '-6px -6px 0 0' }}>
                  <BotonAjustes />
                </span>
              </div>
              <span data-nivel-y-rango style={{ font: "600 13px 'Geist'", color: 'rgba(28,34,48,.6)' }}>
                {textoDeNivel(exp)}
              </span>
              {perfil.titulos.length > 0 && (
                <button type="button" onClick={() => setEligiendo(true)} data-titulo-del-perfil className="-my-2 flex min-h-[44px] items-center self-start">
                  <span className="flex h-[26px] items-center gap-1.5 rounded-full py-0 pl-[5px] pr-[11px]" style={{ background: 'rgba(201,154,68,.16)', color: '#6F4E37', font: "italic 400 15px/1 'Instrument Serif',serif" }}>
                    {tituloVisto ? <Chapa logro={tituloVisto.id} escalon={tituloVisto.escalon ?? undefined} tam={18} /> : <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: '50%', border: '1.5px dashed rgba(111,78,55,.5)' }} />}
                    {tituloVisto ? tituloVisto.nombre : tx('perfil.cuerpo_con_logros.elige_tu_titulo')}
                  </span>
                </button>
              )}
            </div>
          </div>
          <ExpEnPequeno exp={exp} />
        </div>
      </div>

      <div style={{ margin: '14px 20px 0', display: 'flex', flexDirection: 'column', gap: 8 }} className="empty:hidden"><ViajesQueDeje /></div>
      {vistaDeViajes}

      <div style={{ margin: hayViajes ? '40px 20px 0' : '22px 20px 0', display: 'flex', flexDirection: 'column', gap: 22 }}>
        {/* (V102b §2, pantalla A) Sin ningún viaje: «Tu primer viaje empieza aquí» y las dos tarjetas de destinos van primero; con un viaje, el orden de siempre. */}
        {!hayViajes && <TarjetaPrimerViaje onCrear={crearViaje} />}
        {!hayViajes && filaDeTarjetas}

        {/* (V96c, PV1) «Mis logros»: entre «Mis viajes» y «Mi vitrina»; las cifras de la MISMA cuenta que «Todos mis logros». Sin los datos de lo ganado aún, no sale (nunca ceros falsos). */}
        {ganados && <TarjetaMisLogros g={ganados} onAbrir={() => abrir({ t: 'todos', pestana: 'todos' })} />}

        {/* (V83, PV1) «Mi vitrina» mucho más grande: las 3 medallas reales de los logros elegidos sobre su peana; sin «+». (V96c) Al tocar una pieza, su ficha en grande; el título o la flecha (V99), «Todos mis logros» en «Mi vitrina». */}
        <VitrinaDelPerfil recientes={perfil.vitrina.recientes} nueva={ganados?.total === 0} onAbrirPieza={(clave) => abrir({ t: 'ficha', clave })} onAbrir={() => abrir({ t: 'todos', pestana: 'vitrina' })} />

        {/* (10P, 1.8) Un solo «Mi pasaporte»: lo visitado, con su mapa en el círculo. */}
        <TarjetaPasaporte pasaporte={perfil.pasaporte} onAbrir={() => abrir({ t: 'pasaporte' })} />

        {/* (V83, PV1) Fuera la bola grande: una fila con DOS tarjetas del mismo tamaño, «¿A dónde te apetece ir?» y «La vuelta al mundo». */}
        {hayViajes && filaDeTarjetas}

        {/* El billete del sorteo, abajo del todo. */}
        {SORTEO_VISIBLE && perfil.sorteo && <BilleteDelSorteo sorteo={perfil.sorteo} onAbrir={() => abrir({ t: 'sorteo' })} />}
      </div>

      {eligiendo && <ElegirTitulo titulos={perfil.titulos} elegido={tituloVisto?.clave ?? null} onElegir={elegir} onCerrar={() => setEligiendo(false)} />}
      {lista}
    </>
  )
}
