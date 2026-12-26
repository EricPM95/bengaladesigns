import { useState } from 'react'
import { ImagenConFundido } from '../../ui/ImagenConFundido'
import { FlagIcon } from '../../ui/FlagIcon'
import { enlaceAlPuntoDeEncuentro, type FranjaDeAviso, type HoraRecomendada } from '../../../lib/actividadesDeLaApi'
import { limpiarImportes, precioConNumero } from '../../../lib/importesTexto'
import { precioTiendaEnVista } from '../../../lib/moneda'
import type { StopEntrada } from '../../../lib/types'
import { BOTON_ORO } from '../../ui/botonesOro'
import { ESTILO_TARJETA } from '../../ui/marmol'

/**
 * (V103g, Design «Ficha de parada» › «ENTRADAS»; antes V40D) CADA OPCIÓN DE LA PESTAÑA «ENTRADAS». Cerrada: la foto a la izquierda, el título en letra de titular, la ★ dorada con la nota y «· N opiniones», en la misma fila
 * LAS BANDERAS de los idiomas (no el texto «ES») y la duración, y a la derecha «desde» pequeño y el precio grande. Abierta (la entrada por dentro): la foto grande con la nota y «DESDE N €» encima, el nombre, la bandera y la duración,
 * «INCLUYE», el punto de encuentro (con [Ver mapa]), las dos cajitas (cancelación y reserva) y [Ver horas y reservar]. Los datos son los de la actividad tal como vienen (lo que no dan, no sale: nunca un «€» sin número).
 */

/** El idioma tal como lo da la actividad → el país de su bandera. Un idioma que no está aquí no lleva bandera. */
const BANDERA_DE_IDIOMA: Record<string, string> = {
  español: 'es', castellano: 'es', es: 'es', inglés: 'gb', ingles: 'gb', en: 'gb', italiano: 'it', it: 'it', francés: 'fr', frances: 'fr', fr: 'fr', alemán: 'de', aleman: 'de', de: 'de', portugués: 'pt', portugues: 'pt', pt: 'pt',
  neerlandés: 'nl', neerlandes: 'nl', holandés: 'nl', holandes: 'nl', nl: 'nl', polaco: 'pl', pl: 'pl', ruso: 'ru', ru: 'ru', chino: 'cn', zh: 'cn', japonés: 'jp', japones: 'jp', ja: 'jp', coreano: 'kr', ko: 'kr',
}

const NOMBRE_DE_PAIS: Record<string, string> = { es: 'español', gb: 'inglés', it: 'italiano', fr: 'francés', de: 'alemán', pt: 'portugués', nl: 'neerlandés', pl: 'polaco', ru: 'ruso', cn: 'chino', jp: 'japonés', kr: 'coreano' }

/** Pura: las banderas que se enseñan (como mucho 3, sin repetir) y cuántos idiomas más hay («+2»). Sin ningún idioma con bandera, nada. */
export function banderasDeIdiomas(idiomas: readonly string[] | null | undefined): { banderas: string[]; mas: number } {
  const limpios = [...new Set((idiomas ?? []).map((n) => n.trim().toLowerCase()).filter(Boolean))]
  const paises = [...new Set(limpios.map((n) => BANDERA_DE_IDIOMA[n]).filter((x): x is string => Boolean(x)))]
  if (paises.length === 0) return { banderas: [], mas: 0 }
  const sinBandera = limpios.filter((n) => !BANDERA_DE_IDIOMA[n]).length
  return { banderas: paises.slice(0, 3), mas: Math.max(0, paises.length - 3) + sinBandera }
}

export function BanderasDeIdioma({ idiomas }: { idiomas: readonly string[] | null | undefined }) {
  const { banderas, mas } = banderasDeIdiomas(idiomas)
  if (banderas.length === 0) return null
  return (
    <span data-idioma-entrada role="img" aria-label={`En ${banderas.map((p) => NOMBRE_DE_PAIS[p]).join(', ')}${mas > 0 ? ` y ${mas} más` : ''}`} style={{ display: 'flex', flex: 'none', alignItems: 'center', gap: 5 }}>
      {banderas.map((pais) => (
        <span key={pais} data-bandera-idioma={pais} style={{ display: 'block', width: 26, height: 19, borderRadius: 4, overflow: 'hidden', boxShadow: 'inset 0 0 0 1px rgba(28,34,48,.15)', fontSize: 19, lineHeight: 1 }}>
          <FlagIcon countryCode={pais} className="!block !h-full !w-full !rounded-none !bg-cover" />
        </span>
      ))}
      {mas > 0 && <span style={{ font: "600 12px 'Geist'", color: 'rgba(28,34,48,.6)' }}>{`+${mas}`}</span>}
    </span>
  )
}

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
/** «hasta 24 horas antes.» → «Hasta 24 h antes» (lo que sigue a «hasta» en el texto de la actividad). */
const hastaCuando = (texto: string): string | null => {
  const m = /(hasta .+?)\.?$/i.exec(texto.trim())
  return m ? mayuscula(m[1]!.replace(/(\d+) horas?\b/, '$1 h').replace(/(\d+) minutos\b/, '$1 min')) : null
}

export interface CajaDeCondicion { clave: 'Cancelación' | 'Se reserva'; titulo: string; texto: string | null; tono: 'verde' | 'oro' | 'gris' }

/** Pura: las dos cajitas de la entrada por dentro, de los textos de la actividad. «Reserva rápida» solo si se puede reservar el mismo día (horas o minutos antes); con días de antelación dice «Se reserva». */
export function condicionesDeLaEntrada(cancelacion: string | null | undefined, reservarHasta: string | null | undefined): CajaDeCondicion[] {
  const cajas: CajaDeCondicion[] = []
  if (cancelacion) {
    const texto = limpiarImportes(cancelacion)
    const gratis = /gratis|gratuita/i.test(texto)
    cajas.push(gratis ? { clave: 'Cancelación', titulo: 'Cancelación gratis', texto: hastaCuando(texto), tono: 'verde' } : { clave: 'Cancelación', titulo: 'Cancelación', texto, tono: 'gris' })
  }
  if (reservarHasta) {
    const texto = limpiarImportes(reservarHasta)
    const rapida = /(horas?|minutos) antes|mismo día/i.test(texto)
    const corto = /mismo día/i.test(texto) ? mayuscula(texto.replace(/^.*?(el mismo día)/i, '$1').replace(/\.$/, '')) : (hastaCuando(texto) ?? texto)
    cajas.push({ clave: 'Se reserva', titulo: rapida ? 'Reserva rápida' : 'Se reserva', texto: corto, tono: 'oro' })
  }
  return cajas
}

/** Las etiquetas de la tarjeta (dos como mucho): lo que de verdad dicen los datos de la actividad. */
export function etiquetasDeLaEntrada(entrada: StopEntrada): string[] {
  const c = entrada.civitatis
  if (!c) return []
  const etiquetas: string[] = []
  if (c.cancelacion && /gratis/i.test(c.cancelacion)) etiquetas.push('Cancelación gratis')
  if (c.incluye.some((linea) => /audio ?gu[ií]a/i.test(linea))) etiquetas.push('Con audioguía')
  if (etiquetas.length < 2 && c.idiomas.length > 0) etiquetas.push(c.idiomas.slice(0, 2).join(' · '))
  return etiquetas.slice(0, 2)
}

/** El texto del precio de la tarjeta: «desde 7 €», «Gratis» o nada (si no hay precio con número, no sale ningún «€»). */
export function precioDeLaEntrada(entrada: StopEntrada): string | null {
  if (entrada.civitatis?.gratis) return 'Gratis'
  const importe = entrada.civitatis?.desde ?? entrada.desde
  if (importe == null) return null
  const texto = precioTiendaEnVista(importe, entrada.civitatis?.moneda ?? undefined)
  return precioConNumero(texto) ? `desde ${texto}` : null
}

const MONO = "600 10px 'Geist Mono',monospace"

const TONOS_DE_FRANJA: Record<FranjaDeAviso['tono'], { bg: string; bd: string; fg: string }> = {
  ambar: { bg: '#FFF1D6', bd: '#D9A23C', fg: '#6A4208' },
  rojo: { bg: '#FBE7E2', bd: '#D9806F', fg: '#8A3322' },
}

/**
 * (V60, Design `Entrada Free Tour` F1-F3) LA HORA QUE TE RECOMENDAMOS: la caja verde «TE RECOMENDAMOS» con el día y la hora en grande y debajo el porqué; si el día de la parada no vale (no llegas / no quedan plazas), encima
 * una franja aparte (ámbar o roja) con el problema y, debajo de la caja, en gris, que al añadir la reserva la parada pasa a ese día. La caja verde es siempre la misma. Sin otro día que valga, solo la franja.
 */
export function HoraQueTeRecomendamos({ recomendada }: { recomendada: HoraRecomendada }) {
  const franja = recomendada.franja
  const tono = franja ? TONOS_DE_FRANJA[franja.tono] : null
  return (
    <div data-hora-recomendada={recomendada.tipo} data-franja={franja?.tono ?? ''} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {franja?.tono === 'rojo' && (
        <div data-franja-hora style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 16, background: '#FBE6EA', border: '1px solid rgba(194,50,90,.35)' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#A3214A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
            <path d="M5 5h14v15H5zM5 10h14M9 3v4M15 3v4M10 13.5l4 4M14 13.5l-4 4" />
          </svg>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <span style={{ font: "700 14px 'Geist'", color: '#A3214A' }}>{franja.texto}</span>
            <span style={{ font: "500 12.5px 'Geist'", color: '#8A3A50' }}>Mira otros días al reservar</span>
          </span>
        </div>
      )}
      {franja && tono && franja.tono !== 'rojo' && (
        <div data-franja-hora style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '9px 12px', borderRadius: 14, background: tono.bg, border: `1px solid ${tono.bd}`, font: "700 13px/1.3 'Geist'", color: tono.fg }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
            <path d="M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
          </svg>
          {franja.texto}
        </div>
      )}
      {recomendada.tipo === 'hora' && (
        <>
          <div data-caja-recomendada style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '15px 16px', borderRadius: 20, background: 'linear-gradient(135deg,#DDF0E0,#EAF5EA)', border: '1.5px solid #5FAE79', boxShadow: '0 10px 18px -14px rgba(43,127,69,.7)' }}>
            <span style={{ width: 48, height: 48, borderRadius: '50%', flex: 'none', background: '#2B7F45', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 4px rgba(43,127,69,.15)' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.2 2" />
              </svg>
            </span>
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ font: "700 9.5px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#1F6236' }}>TE RECOMENDAMOS</span>
              <span data-hora-cuando style={{ font: "400 30px/1.05 'Instrument Serif',serif", color: '#14502B' }}>{recomendada.cuando}</span>
              <span data-hora-porque style={{ font: "500 13px/1.35 'Geist'", color: '#2B6B42' }}>{recomendada.porque}</span>
            </span>
          </div>
          {recomendada.pasaAlDia && (
            <span data-hora-pasa-al-dia style={{ marginTop: -4, padding: '0 4px', font: "400 12.5px/1.4 'Geist'", color: 'rgba(28,34,48,.55)' }}>
              {recomendada.pasaAlDia}
            </span>
          )}
        </>
      )}
    </div>
  )
}

const TONOS_DE_CAJA = { verde: { fondo: '#E8F3EA', titulo: '#1F6B3A', texto: '#3F6B4E' }, oro: { fondo: '#F3E6C8', titulo: '#6E5018', texto: '#6E5018' }, gris: { fondo: '#F7F1E4', titulo: '#1C2230', texto: '#5F6470' } } as const

export const Estrella = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="#C99A44" aria-hidden="true">
    <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
  </svg>
)

export function EntradaDeLaFicha({
  entrada,
  reservarTexto,
  recomendada,
  onReservar,
  abierta: abiertaDeFuera,
  onAlternar,
  fotoDelSitio = null,
  fotoGrandeDelSitio = null,
}: {
  entrada: StopEntrada
  reservarTexto: string
  recomendada: HoraRecomendada | null
  /** null = sin botón (no hay página de ese sitio en ninguna tienda): nunca un botón que lleve a otra página. */
  onReservar: (() => void) | null
  /** (V103g) Quien pinta varias puede llevar cuál está abierta (una cada vez: así solo hay un botón dorado). Sin ello, cada tarjeta se abre sola. */
  abierta?: boolean
  onAlternar?: () => void
  /** (V107d) La foto del propio sitio (la de su ficha): la usa la entrada OFICIAL, que no trae foto de ninguna actividad. */
  fotoDelSitio?: string | null
  fotoGrandeDelSitio?: string | null
}) {
  const [propia, setPropia] = useState(false)
  const abierta = abiertaDeFuera ?? propia
  const alternar = onAlternar ?? (() => setPropia((v) => !v))
  const c = entrada.civitatis
  // (V107d) La entrada oficial lleva la etiqueta «Web oficial».
  const oficial = entrada.esOficial === true && !c
  // (V124c, punto 2) Si hay entrada, SIEMPRE el mismo bloque: sin foto de la actividad (no llegan sus datos), la foto del sitio. Vale para todos los destinos.
  const foto = c?.fotos.principal?.url ?? fotoDelSitio
  const fotoGrande = c?.fotos.principal?.grande ?? c?.fotos.principal?.url ?? fotoGrandeDelSitio ?? foto
  const precio = precioDeLaEntrada(entrada)
  const enlaceMapa = enlaceAlPuntoDeEncuentro(c?.puntoDeEncuentro ?? null)
  const nota = c?.valoracion != null ? c.valoracion.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : null
  const precioGrande = precio ? precio.replace(/^desde /, '') : null
  // (V108a) Si el precio de antes es mayor, se enseña tachado; si la actividad es de grupo, se dice «por grupo»; el precio con día y hora variables siempre lleva «desde».
  const precioDeAntes = c && c.original != null && c.desde != null && c.original > c.desde && precioConNumero(precioTiendaEnVista(c.original, c.moneda ?? undefined)) ? precioTiendaEnVista(c.original, c.moneda ?? undefined) : null
  const conDesde = Boolean(precio && precio.startsWith('desde '))
  const incluye = c ? c.incluye.slice(0, 5).map((linea) => limpiarImportes(linea)) : entrada.incluye ? [limpiarImportes(entrada.incluye)] : []
  const condiciones = condicionesDeLaEntrada(c?.cancelacion, c?.reservarHasta)
  const hayBanderas = banderasDeIdiomas(c?.idiomas).banderas.length > 0
  const opiniones = c?.opiniones != null ? c.opiniones.toLocaleString('de-DE') : null
  // (V117a) El mínimo de personas por reserva de la actividad (0 o 1 = sin mínimo que contar). La app avisa, no prohíbe.
  const lineaDeMinimo = (c?.minPasajeros ?? 0) > 1 && (
    <span data-minimo-personas style={{ font: "600 13px/1.35 'Geist'", color: '#8E6820' }}>Mínimo {c?.minPasajeros} personas por reserva</span>
  )
  const etiquetaOficial = oficial && (
    <span data-etiqueta-oficial style={{ alignSelf: 'flex-start', height: 22, padding: '0 9px', borderRadius: 999, background: '#F3E6C8', display: 'inline-flex', alignItems: 'center', font: "600 11.5px 'Geist'", color: '#6E5018' }}>
      Web oficial
    </span>
  )
  const lineaDeIncluye = oficial && entrada.incluye && (
    <span data-incluye-oficial style={{ font: "500 13px/1.35 'Geist'", color: 'rgba(28,34,48,.62)' }}>{limpiarImportes(entrada.incluye)}</span>
  )
  const lineaDeNota = (nota || opiniones) && (
    <span data-nota-entrada style={{ display: 'flex', alignItems: 'center', gap: 6, font: "500 13px 'Geist'", color: 'rgba(28,34,48,.62)' }}>
      {nota && <Estrella />}
      {nota && <b style={{ fontSize: 15, color: '#1C2230' }}>{nota}</b>}
      {opiniones && <span>{nota ? '· ' : ''}{opiniones} opiniones</span>}
    </span>
  )
  const precioEnLinea = precioGrande && (
    <span style={{ display: 'flex', flex: 'none', alignItems: 'baseline', gap: 4, marginLeft: 'auto' }}>
      {conDesde && <span style={{ font: "500 11.5px 'Geist'", color: 'rgba(28,34,48,.5)' }}>desde</span>}
      {precioDeAntes && <s data-precio-original style={{ font: "500 13px 'Geist'", color: 'rgba(28,34,48,.45)', whiteSpace: 'nowrap' }}>{precioDeAntes}</s>}
      <span data-precio-entrada style={{ font: "400 24px/1 'Instrument Serif',serif", color: '#1C2230', whiteSpace: 'nowrap' }}>{precioGrande}</span>
      {c?.esGrupo && <span data-precio-grupo style={{ font: "500 11.5px 'Geist'", color: 'rgba(28,34,48,.5)' }}>por grupo</span>}
    </span>
  )
  return (
    <div data-entrada-ficha={entrada.nombre} data-abierta={abierta ? '1' : '0'} style={{ borderRadius: 24, ...ESTILO_TARJETA, overflow: 'hidden' }}>
      {!abierta ? (
        <button type="button" onClick={alternar} aria-expanded={false} data-entrada-tarjeta style={{ display: 'flex', width: '100%', gap: 14, padding: 12, textAlign: 'left', border: 'none', background: 'transparent', cursor: 'pointer' }}>
          {foto && (
            // El fondo suave ocupa el tamaño de la foto desde el principio: al llegar, no salta nada.
            <span data-entrada-foto style={{ position: 'relative', display: 'block', flex: 'none', width: 96, height: 96, borderRadius: 18, overflow: 'hidden', background: '#E9DFC8' }}>
              <ImagenConFundido src={foto} fondo="#E9DFC8" loading="eager" decoding="async" />
            </span>
          )}
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span data-entrada-nombre style={{ font: "400 20px/1.1 'Instrument Serif',serif", textWrap: 'balance' as never, color: '#1C2230' }}>{entrada.nombre}</span>
            {etiquetaOficial}
            {lineaDeNota}
            {lineaDeIncluye}
            {lineaDeMinimo}
            {(hayBanderas || c?.duracion || precio) && (
              <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <BanderasDeIdioma idiomas={c?.idiomas} />
                {c?.duracion && <span data-duracion-entrada style={{ font: "500 13px 'Geist'", color: 'rgba(28,34,48,.6)' }}>{c.duracion}</span>}
                {precioEnLinea}
              </span>
            )}
          </span>
        </button>
      ) : (
        <>
          <button type="button" onClick={alternar} aria-expanded data-entrada-tarjeta style={{ display: 'flex', flexDirection: 'column', width: '100%', padding: 0, textAlign: 'left', border: 'none', background: 'transparent', cursor: 'pointer' }}>
            {fotoGrande && (
              <span data-entrada-foto-grande style={{ position: 'relative', display: 'block', width: '100%', height: 150, background: '#E9DFC8' }}>
                <ImagenConFundido src={fotoGrande} fondo="#E9DFC8" loading="eager" decoding="async" />
                <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(10,12,20,0) 40%,rgba(10,12,20,.55))' }} />
                {(nota || opiniones) && (
                  <span data-nota-entrada style={{ position: 'absolute', left: 12, top: 12, height: 30, padding: '0 10px', borderRadius: 999, background: 'rgba(255,253,248,.95)', display: 'flex', alignItems: 'center', gap: 6, font: "700 14px 'Geist'", color: '#1C2230' }}>
                    {nota && <Estrella />}
                    {nota}
                    {opiniones && <span style={{ font: "500 12px 'Geist'", color: '#5F6470' }}>{nota ? `· ${opiniones}` : `${opiniones} opiniones`}</span>}
                  </span>
                )}
                {precioGrande && (
                  <span data-precio-sobre-foto style={{ position: 'absolute', right: 12, bottom: 12, height: 44, padding: '0 14px', borderRadius: 14, background: '#1C2230', display: 'flex', alignItems: 'center', gap: 6 }}>
                    {conDesde && <span style={{ font: "500 11px 'Geist Mono',monospace", letterSpacing: '.08em', color: 'rgba(251,243,226,.7)' }}>DESDE</span>}
                    <span data-precio-entrada style={{ font: "400 26px/1 'Instrument Serif',serif", color: '#F3D88F' }}>{precioGrande}</span>
                  </span>
                )}
              </span>
            )}
            <span style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '14px 16px 0', width: '100%' }}>
              <span data-entrada-nombre style={{ font: "400 24px/1.1 'Instrument Serif',serif", textWrap: 'balance' as never, color: '#1C2230' }}>{entrada.nombre}</span>
              {etiquetaOficial}
              {!fotoGrande && lineaDeNota}
              {lineaDeMinimo}
              {(hayBanderas || c?.duracion || (!fotoGrande && precioGrande)) && (
                <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                  <BanderasDeIdioma idiomas={c?.idiomas} />
                  {c?.duracion && (
                    <span data-duracion-entrada style={{ height: 26, padding: '0 10px', borderRadius: 999, background: '#F3E6C8', display: 'flex', alignItems: 'center', gap: 5, font: "600 12.5px 'Geist'", color: '#6E5018' }}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9" />
                      </svg>
                      {c.duracion}
                    </span>
                  )}
                  {!fotoGrande && precioEnLinea}
                </span>
              )}
            </span>
          </button>
          <div data-entrada-detalle style={{ padding: '16px 16px 18px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {incluye.length > 0 && (
              <div data-incluye style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 14, borderRadius: 18, background: '#FBF4E4' }}>
                <span style={{ font: MONO, letterSpacing: '.16em', color: '#1F6B3A' }}>INCLUYE</span>
                {incluye.map((linea) => (
                  <span key={linea} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, font: "500 14.5px/1.4 'Geist'", color: '#1C2230' }}>
                    <span style={{ flex: 'none', width: 22, height: 22, borderRadius: '50%', background: '#DCEFE1', color: '#1F6B3A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    </span>
                    {linea}
                  </span>
                ))}
              </div>
            )}
            {c?.puntoDeEncuentro?.texto && (
              <div data-punto-de-encuentro style={{ borderRadius: 18, overflow: 'hidden', border: '1px solid rgba(28,34,48,.1)' }}>
                {/* El dibujo del mapa es solo adorno (Design): el mapa de verdad se abre con [Ver mapa]. */}
                <div aria-hidden="true" style={{ position: 'relative', height: 74, background: 'repeating-linear-gradient(35deg,#EFE9DC 0 18px,#E6DDCA 18px 20px),#EFE9DC' }}>
                  <span style={{ position: 'absolute', left: '50%', top: '50%', width: 30, height: 30, margin: '-24px 0 0 -15px', borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)', background: '#C2325A', boxShadow: '0 4px 8px rgba(0,0,0,.3)' }} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', background: '#FFFDF8' }}>
                  <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <span style={{ font: MONO, letterSpacing: '.16em', color: '#8E6820' }}>PUNTO DE ENCUENTRO</span>
                    <span style={{ font: "500 14px/1.35 'Geist'", color: '#1C2230' }}>{limpiarImportes(c.puntoDeEncuentro.texto)}</span>
                  </span>
                  {enlaceMapa && (
                    <a className="btn-claro" href={enlaceMapa} target="_blank" rel="noopener noreferrer" data-ver-mapa style={{ flex: 'none', height: 38, padding: '0 14px', borderRadius: 999, display: 'flex', alignItems: 'center', font: "600 13.5px 'Geist'", textDecoration: 'none' }}>
                      Ver mapa
                    </a>
                  )}
                </div>
              </div>
            )}
            {condiciones.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: condiciones.length > 1 ? 'repeat(2,minmax(0,1fr))' : '1fr', gap: 10 }}>
                {condiciones.map((caja) => {
                  const tono = TONOS_DE_CAJA[caja.tono]
                  return (
                    <div key={caja.clave} data-caja-entrada={caja.clave} style={{ padding: 12, borderRadius: 16, background: tono.fondo, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={tono.titulo} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d={caja.clave === 'Cancelación' ? 'M12 3l7 3v5c0 5-3.2 8.3-7 10-3.8-1.7-7-5-7-10V6zM9 12l2 2 4-4' : 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2'} />
                      </svg>
                      <span style={{ font: "700 14px/1.3 'Geist'", color: tono.titulo }}>{caja.titulo}</span>
                      {caja.texto && <span style={{ font: "500 12.5px/1.3 'Geist'", color: tono.texto }}>{caja.texto}</span>}
                    </div>
                  )
                })}
              </div>
            )}
            {recomendada && <HoraQueTeRecomendamos recomendada={recomendada} />}
            {onReservar && (
              <button type="button" onClick={onReservar} data-ver-horas-y-reservar style={{ height: 54, borderRadius: 16, border: 'none', ...BOTON_ORO, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, font: "700 16px 'Geist'", cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {reservarTexto}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M7 17L17 7M8 7h9v9" />
                </svg>
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
