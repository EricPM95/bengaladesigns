import { origenPublico } from '../../lib/direccionDeLaApp'
import '../../../shared/textos/idiomas/es/perfil.ajustes_screen.js'
import { t } from '../../../shared/textos/index.js'
import { FONDO_DE_HOJA } from '../ui/fondoDeHoja'
import { CORREO_SOPORTE, enlaceDeCorreo } from '../../lib/contacto'
import { useUnirseUi } from '../../store/useUnirseUi'
import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { textoDeComoEntra, textoDeMisPases } from '../../lib/ajustes'
import { borrarMiCuenta, cerrarSesion } from '../../lib/cuentas'
import { compartirEnlace } from '../../lib/compartirEnlace'
import { enlaceDeAmigo, miCodigoDeAmigo } from '../../lib/invitaciones'
import { marca } from '../../lib/marca'
import { apagarAvisosDelMovil, avisosDelMovilEncendidos, encenderAvisosDelMovil } from '../../lib/permisoAvisos'
import { enviarAvisoDePrueba } from '../../lib/avisosViaje'
import { puedeEmpezarDeCero } from '../../lib/empezarDeCero'
import { misPases, type PaseMio } from '../../lib/pagoPase'
import { ponerSonido, sonidoActivado } from '../../lib/sonidos'
import { ponerSugerenciasDelCompanero, sugerenciasDelCompanero } from '../../lib/sugerenciasCompanero'
import { useAjustesUi } from '../../store/useAjustesUi'
import { useMomentosUI } from '../logros/momentos/useMomentosUI'
import { PrivacidadScreen } from '../cuenta/PrivacidadScreen'
import { MisCorreos } from './MisCorreos'
import { usePedirNombre } from '../../store/usePedirNombre'
import { useCuenta } from '../cuenta/useCuenta'
import { Icono } from '../ui/Icono'
import type { NombreIcono } from '../../lib/iconos'
import { MisPases } from './MisPases'
import { UbicacionAjustes } from './UbicacionAjustes'
import listaAjustes from '../../../data/pase/lista_ajustes.json'
import { TextoConPase } from '../cuenta/TextoConPase'
import { HojaMonedaViajero } from '../moneda/HojaMonedaViajero'
import { useMonedaViajero } from '../../lib/moneda'
import { monedaConNombre } from '../../lib/dinero'
import { guardarPaisVive, leerPaisVive, nombreDelPais } from '../../lib/paisVive'
import { ponerMonedaDelPais } from '../../lib/monedaDelPais'
import { HojaPaisVive } from './HojaPaisVive'
import { HojaSueno } from './HojaSueno'
import { guardarSueno, leerSueno, type Sueno } from '../../lib/suenos'

const ROJO = 'oklch(0.52 0.19 25)'

function Fila({ icono, titulo, sub, color, onClick, interruptor, chevron = false, boton, datos }: { icono: NombreIcono; titulo: string; sub?: ReactNode; color?: string; onClick?: () => void; interruptor?: { activo: boolean; cambiar: () => void }; chevron?: boolean; boton?: string; datos?: string }) {
  const contenido: ReactNode = (
    <>
      <span aria-hidden="true" className="flex h-8 w-8 flex-none items-center justify-center rounded-[10px] bg-[#F1EADC] text-[#1C2230]">
        <Icono nombre={icono} size={16} grosor={1.8} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <span className="text-[14.5px] font-medium" style={{ color: color ?? '#1C2230' }}>
          {titulo}
        </span>
        {sub && <span className="text-[12px] leading-[1.35] text-text/60">{sub}</span>}
      </span>
      {interruptor && (
        <span aria-hidden="true" className="flex h-7 w-[46px] flex-none rounded-full p-[3px]" style={{ background: interruptor.activo ? 'oklch(0.55 0.11 150)' : 'rgba(28,34,48,.18)', justifyContent: interruptor.activo ? 'flex-end' : 'flex-start' }}>
          <span className="h-[22px] w-[22px] rounded-full bg-white" style={{ boxShadow: '0 1px 3px rgba(0,0,0,.25)' }} />
        </span>
      )}
      {boton && <span className="flex h-9 flex-none items-center rounded-full btn-champan px-3.5 text-[12.5px] font-semibold ">{boton}</span>}
      {chevron && <Icono nombre="adelante" size={16} grosor={2} className="text-text/45" />}
    </>
  )
  const clase = 'flex min-h-[56px] w-full items-center gap-3 border-t border-text/[.07] px-3.5 py-2 first:border-t-0'
  return interruptor ? (
    <button type="button" role="switch" aria-checked={interruptor.activo} data-ajuste={datos} onClick={interruptor.cambiar} className={clase}>
      {contenido}
    </button>
  ) : (
    <button type="button" data-ajuste={datos} onClick={onClick} className={clase}>
      {contenido}
    </button>
  )
}

function Grupo({ titulo, children }: { titulo?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      {titulo && (
        <span className="px-1.5 uppercase text-text/50" style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em' }}>
          {titulo}
        </span>
      )}
      <div className="overflow-hidden rounded-[20px] border border-text/[.07] bg-[#FFFDF8]">{children}</div>
    </div>
  )
}

/**
 * AJUSTES (P3 de «Logros · Pantallas», cuentas parte 3): «Mi cuenta» (su email, cómo entra y [Cerrar sesión]), «Mis pases» (con los suyos de verdad), «La app» (el sonido de los momentos, los
 * avisos en el móvil —se encienden y se apagan de verdad—, ver otra vez el tutorial), «Privacidad y condiciones», invitar a un amigo y [Borrar mi cuenta] (P5). Lo abre el botón de Ajustes del Perfil.
 */
export function AjustesScreen({ onVolver, emailInicial, proveedorInicial, pasesIniciales = null, borrandoInicial = false, avisosInicial = false }: { onVolver: () => void; emailInicial?: string | null; proveedorInicial?: string | null; pasesIniciales?: PaseMio[] | null; borrandoInicial?: boolean; avisosInicial?: boolean }) {
  const cuenta = useCuenta()
  const pantalla = useAjustesUi((s) => s.pantalla)
  const abrir = useAjustesUi((s) => s.abrir)
  const [pases, setPases] = useState<PaseMio[]>(pasesIniciales ?? [])
  const [sonido, setSonido] = useState(() => sonidoActivado())
  const [avisosMovil, setAvisosMovil] = useState(avisosInicial)
  // (HOY3) Solo el administrador (lo decide el servidor) ve [Enviarme un aviso de prueba].
  const [esAdmin, setEsAdmin] = useState(false)
  // (HOY1, apartado 10, C27) «Sugerencias del compañero»: apaga el juego de los emblemas ocultos, el reto del día y «Estás en… / Estás junto a…» en HOY.
  const [sugerencias, setSugerencias] = useState(() => sugerenciasDelCompanero())
  const [privacidad, setPrivacidad] = useState(false)
  const [misCorreos, setMisCorreos] = useState(false)
  const [hojaMoneda, setHojaMoneda] = useState(false)
  // (V35B) El país donde vive (opcional): se lee al abrir y se cambia con la hoja.
  const [paisVive, setPaisVive] = useState<string | null>(null)
  const [hojaPais, setHojaPais] = useState(false)
  // (V39) El viaje de sus sueños (opcional). `suenoDisponible` false = el servidor no puede guardarlo (falta la 0093): la fila no sale.
  const [sueno, setSueno] = useState<Sueno | null>(null)
  const [suenoDisponible, setSuenoDisponible] = useState(false)
  const [hojaSueno, setHojaSueno] = useState(false)
  const { moneda: monedaViajero } = useMonedaViajero()
  const [borrando, setBorrando] = useState(borrandoInicial)
  const [errorBorrar, setErrorBorrar] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [palabra, setPalabra] = useState('')
  const [mensaje, setMensaje] = useState<string | null>(null)

  const email = emailInicial ?? (cuenta.tipo === 'cuenta' ? cuenta.email : null)
  // (V37) Borrar la cuenta: solo con sesión de verdad (hay correo) y nunca un administrador.
  const noPuedeBorrar = esAdmin || !email
  const proveedor = proveedorInicial ?? (cuenta.tipo === 'cuenta' ? (cuenta.proveedor ?? null) : null)

  useEffect(() => {
    let vivo = true
    void leerPaisVive().then((p) => vivo && setPaisVive(p))
    // (V39) Una consulta al abrir Ajustes (una fila de ~150 bytes); nada en bucle.
    void leerSueno().then((r) => {
      if (!vivo) return
      setSueno(r.sueno)
      setSuenoDisponible(r.disponible)
    })
    return () => {
      vivo = false
    }
  }, [])
  useEffect(() => {
    if (pasesIniciales) return undefined
    let vivo = true
    void misPases().then((p) => vivo && setPases(p))
    void avisosDelMovilEncendidos().then((v) => vivo && setAvisosMovil(v))
    void puedeEmpezarDeCero().then((v) => vivo && setEsAdmin(v))
    return () => {
      vivo = false
    }
  }, [pasesIniciales])

  const cambiarAvisos = async () => {
    if (avisosMovil) {
      await apagarAvisosDelMovil()
      setAvisosMovil(false)
      setMensaje(null)
      return
    }
    const ok = await encenderAvisosDelMovil()
    setAvisosMovil(ok)
    setMensaje(ok ? null : t('perfil.ajustes_screen.no_se_han_podido_encender'))
  }
  const mandarPrueba = async () => {
    setMensaje(t('perfil.ajustes_screen.mandando_el_aviso_de_prueba'))
    setMensaje(await enviarAvisoDePrueba())
  }
  const invitarAmigo = async () => {
    const c = await miCodigoDeAmigo()
    if (!c) {
      setMensaje(t('perfil.ajustes_screen.no_se_ha_podido_crear'))
      return
    }
    const r = await compartirEnlace({ titulo: marca.nombre, texto: `Te invito a ${marca.nombre}`, url: enlaceDeAmigo(origenPublico(), c) })
    setMensaje(r === 'copiado' ? t('perfil.ajustes_screen.enlace_copiado') : r === 'error' ? 'No se ha podido compartir.' : null)
  }
  const borrar = async () => {
    if (palabra.trim() !== 'BORRAR') return
    setOcupado(true)
    setErrorBorrar(null)
    const e = await borrarMiCuenta()
    setOcupado(false)
    if (e) setErrorBorrar(e)
  }
  if (pantalla === 'pases') return <MisPases onVolver={() => abrir('ajustes')} />
  if (pantalla === 'ubicacion') return <UbicacionAjustes onVolver={() => abrir('ajustes')} />

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t('perfil.ajustes_screen.ajustes')} data-ajustes-pantalla className="fixed inset-0 z-[76] flex flex-col bg-marmol text-text">
      <header className="flex shrink-0 items-center gap-2.5 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+4px)]">
        <button type="button" onClick={onVolver} aria-label={t('perfil.ajustes_screen.volver')} className="flex h-11 w-11 items-center justify-center rounded-full border border-text/[.14] bg-[#FFFDF8]">
          <Icono nombre="atras" size={16} grosor={2} />
        </button>
        <h1 data-titulo-de-hoja="1" className="m-0 titulo-de-hoja text-[26px] leading-none">{t('perfil.ajustes_screen.ajustes')}</h1>
      </header>
      <main className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-4 pb-10 pt-0.5" style={{ scrollbarWidth: 'none' }}>
        <Grupo titulo={t('perfil.ajustes_screen.mi_cuenta')}>
          <Fila icono="correo" titulo={email ?? t('perfil.ajustes_screen.tu_cuenta')} sub={textoDeComoEntra(proveedor)} datos="cuenta" />
          <Fila icono="compartido" titulo={t('perfil.ajustes_screen.tu_nombre_y_apellidos')} sub={t('perfil.ajustes_screen.como_en_tu_dni_o')} chevron onClick={() => void usePedirNombre.getState().pedir({ siempre: true })} datos="nombre-completo" />
          <Fila icono="correo" titulo={t('perfil.ajustes_screen.mis_correos')} sub={t('perfil.ajustes_screen.desde_cuales_reenvias_tus_reservas')} chevron onClick={() => setMisCorreos(true)} datos="mis-correos" />
          <Fila icono="presupuesto" titulo={t('perfil.ajustes_screen.moneda')} sub={monedaConNombre(monedaViajero)} chevron onClick={() => setHojaMoneda(true)} datos="moneda" />
          <Fila icono="mapa" titulo={t('perfil.ajustes_screen.pais_donde_vives')} sub={paisVive ? nombreDelPais(paisVive) : t('perfil.ajustes_screen.sin_decirlo')} chevron onClick={() => setHojaPais(true)} datos="pais-vive" />
          {suenoDisponible && <Fila icono="mapa" titulo={t('perfil.ajustes_screen.el_viaje_de_tus_suenos')} sub={sueno ? sueno.nombre : t('perfil.ajustes_screen.sin_decirlo')} chevron onClick={() => setHojaSueno(true)} datos="sueno" />}
          <Fila icono="llave" titulo={t('perfil.ajustes_screen.tengo_un_codigo_de_invitacion')} chevron onClick={() => useUnirseUi.getState().abrir()} datos="codigo" />
        </Grupo>
        <Grupo titulo={t('perfil.ajustes_screen.mis_pases')}>
          <Fila icono="pase" titulo={t('perfil.ajustes_screen.mis_pases')} sub={textoDeMisPases(pases)} chevron onClick={() => abrir('pases')} datos="mis-pases" />
        </Grupo>
        <Grupo titulo={t('perfil.ajustes_screen.la_app')}>
          <Fila icono="ubicacion" titulo={t('perfil.ajustes_screen.ubicacion')} sub={t('perfil.ajustes_screen.para_ganar_recompensas_con_tus')} chevron onClick={() => abrir('ubicacion')} datos="ubicacion" />
          <Fila
            icono="altavoz"
            titulo={t('perfil.ajustes_screen.sonido_de_los_momentos')}
            interruptor={{
              activo: sonido,
              cambiar: () => {
                ponerSonido(!sonido)
                setSonido(!sonido)
              },
            }}
            datos="sonido"
          />
          <Fila icono="avisos" titulo={t('perfil.ajustes_screen.avisos_en_el_movil')} sub={t('perfil.ajustes_screen.los_avisos_del_viaje_tambien')} interruptor={{ activo: avisosMovil, cambiar: () => void cambiarAvisos() }} datos="avisos-movil" />
          {esAdmin && <Fila icono="avisos" titulo={t('perfil.ajustes_screen.enviarme_un_aviso_de_prueba')} sub={t('perfil.ajustes_screen.te_llega_a_este_movil')} onClick={() => void mandarPrueba()} datos="aviso-de-prueba" />}
          <Fila
            icono="destello"
            titulo={t('perfil.ajustes_screen.sugerencias_del_companero')}
            sub={t('perfil.ajustes_screen.el_juego_de_los_emblemas')}
            interruptor={{
              activo: sugerencias,
              cambiar: () => {
                ponerSugerenciasDelCompanero(!sugerencias)
                setSugerencias(!sugerencias)
              },
            }}
            datos="sugerencias-companero"
          />
          <Fila
            icono="seguir"
            titulo={t('perfil.ajustes_screen.ver_otra_vez_el_tutorial')}
            chevron
            onClick={() => {
              onVolver()
              useMomentosUI.getState().ponerPrimerDia(true)
            }}
            datos="tutorial"
          />
        </Grupo>
        <Grupo>
          <Fila icono="compartido" titulo={t('perfil.ajustes_screen.invitar_a_un_amigo')} sub={<TextoConPase texto={listaAjustes.textos['Invita a un amigo']} />} boton={t('perfil.ajustes_screen.compartir_el_enlace')} onClick={() => void invitarAmigo()} datos="invitar-amigo" />
          <Fila icono="correo" titulo={t('perfil.ajustes_screen.contactar')} sub={CORREO_SOPORTE} chevron onClick={() => { window.location.href = enlaceDeCorreo(CORREO_SOPORTE, t('perfil.ajustes_screen.ayuda_con_jutrip')) }} datos="contactar" />
          <Fila icono="candado" titulo={t('perfil.ajustes_screen.privacidad_y_condiciones')} chevron onClick={() => setPrivacidad(true)} datos="privacidad" />
        </Grupo>
        {/* (Tanda 10N8 §1b) «Cerrar sesión», al final de todo, sola en su bloque. */}
        <Grupo>
          <Fila icono="salir" titulo={t('perfil.ajustes_screen.cerrar_sesion')} chevron onClick={() => void cerrarSesion()} datos="cerrar-sesion" />
        </Grupo>
        {mensaje && (
          <p role="status" data-mensaje-ajustes className="m-0 px-1.5 text-[13px] text-text/70">
            {mensaje}
          </p>
        )}
        <button type="button" onClick={() => setBorrando(true)} data-borrar-cuenta className="zona-toque h-12 bg-transparent text-[14px] font-semibold" style={{ color: ROJO }}>
          {t('perfil.ajustes_screen.borrar_mi_cuenta')}
        </button>
      </main>
      {privacidad && <PrivacidadScreen onVolver={() => setPrivacidad(false)} />}
      {misCorreos && <MisCorreos cuenta={email ?? ''} onClose={() => setMisCorreos(false)} />}
      {hojaPais && (
        <HojaPaisVive
          actual={paisVive}
          onCerrar={() => setHojaPais(false)}
          onElegir={(iso) => {
            setPaisVive(iso)
            setHojaPais(false)
            // (V56, 4) Manda lo último que dice el viajero: el país nuevo pone la moneda de ese país (después, si cambia la moneda, manda esa).
            void ponerMonedaDelPais(iso)
            void guardarPaisVive(iso).then((ok) => {
              if (!ok) setMensaje(t('perfil.ajustes_screen.no_se_ha_podido_guardar'))
            })
          }}
        />
      )}
      {hojaSueno && (
        <HojaSueno
          actual={sueno}
          onCerrar={() => setHojaSueno(false)}
          onElegir={(s) => {
            setSueno(s)
            setHojaSueno(false)
            void guardarSueno(s).then((ok) => {
              if (!ok) setMensaje(t('perfil.ajustes_screen.no_se_ha_podido_guardar_2'))
            })
          }}
        />
      )}
      {hojaMoneda && <HojaMonedaViajero etiqueta={t('perfil.ajustes_screen.ajustes')} onCerrar={() => setHojaMoneda(false)} z={90} />}
      {borrando && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center px-[22px] py-4" role="dialog" aria-modal="true" aria-label={t('perfil.ajustes_screen.borrar_la_cuenta')} data-borrar-dialogo>
          <div className="hoja-fondo absolute inset-0" style={{ background: FONDO_DE_HOJA }} onClick={() => setBorrando(false)} />
          <div className="relative flex max-h-full w-full max-w-[420px] flex-col items-center overflow-y-auto gap-2.5 rounded-[26px] bg-[#FFFDF8] px-5 pb-[18px] pt-[22px] text-center">
            <span aria-hidden="true" className="flex h-[52px] w-[52px] items-center justify-center rounded-full" style={{ background: 'oklch(0.52 0.19 25 / .12)', color: ROJO }}>
              <Icono nombre="papelera" size={24} grosor={1.8} />
            </span>
            <span data-titulo-de-hoja="1" className="titulo-de-hoja text-[23px] leading-[1.05]">{t('perfil.ajustes_screen.borrar_tu_cuenta')}</span>
            {noPuedeBorrar ? (
              // (V37) Un administrador no se borra solo (lo hace otro administrador) y una sesión sin cuenta no tiene nada que borrar.
              <span data-borrar-no-puede className="text-[14px] leading-[1.5] text-text/75">
                {esAdmin ? t('perfil.ajustes_screen.pideselo_a_otro_administrador') : t('perfil.ajustes_screen.entra_con_tu_cuenta_para')}
              </span>
            ) : (
              <>
                <span data-borrar-explicacion className="text-[14px] leading-[1.5] text-text/75">
                  {t('perfil.ajustes_screen.se_borran_tus_viajes_fotos')}
                </span>
                <label className="flex w-full flex-col gap-1.5 text-left text-[13px] text-text/70">
                  {t('perfil.ajustes_screen.para_confirmar_escribe_borrar')}
                  <input
                    type="text"
                    value={palabra}
                    onChange={(e) => setPalabra(e.target.value)}
                    disabled={ocupado}
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    data-borrar-palabra
                    className="h-11 w-full rounded-xl border border-text/[.18] bg-white px-3 text-[16px] tracking-wide text-text"
                  />
                </label>
              </>
            )}
            {errorBorrar && (
              <p role="alert" className="m-0 text-[13px]" style={{ color: ROJO }}>
                {errorBorrar}
              </p>
            )}
            {!(noPuedeBorrar) && (
              <button type="button" disabled={ocupado || palabra.trim() !== 'BORRAR'} onClick={() => void borrar()} data-confirmar-borrar className="mt-1.5 h-[50px] w-full rounded-full text-[14.5px] font-semibold text-white disabled:opacity-40" style={{ background: ROJO }}>
                {t('perfil.ajustes_screen.borrar_mi_cuenta_para_siempre')}
              </button>
            )}
            <button type="button" disabled={ocupado} onClick={() => setBorrando(false)} className="h-[46px] w-full rounded-full bg-[#F1EADC] text-[14px] font-semibold text-[#1C2230]">
              {noPuedeBorrar ? t('perfil.ajustes_screen.cerrar') : t('perfil.ajustes_screen.cancelar')}
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}

/** El anfitrión de Ajustes: se abre desde el Perfil (el botón de Ajustes) y se monta una sola vez. */
export function AjustesHost() {
  const pantalla = useAjustesUi((s) => s.pantalla)
  const cerrar = useAjustesUi((s) => s.cerrar)
  if (!pantalla) return null
  return <AjustesScreen onVolver={cerrar} />
}
