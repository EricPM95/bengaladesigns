import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Insignia, Sello } from '../logros/dibujos'
import { SiluetaDeEmblema } from '../logros/dibujos/SiluetaDeEmblema'
import { pedirBaseDelDestino, type PaginaDeDestinoDatos } from '../logros/pantallas/destino/api'
import { pedirConReintentos } from '../../lib/pedirConReintentos'
import { esFresco, guardar, leerGuardado } from '../../lib/guardadoEnElMovil'
import { MONEDA_DE_MARAVILLA } from '../logros/dibujos/monedaDeMaravilla'

/** La moneda de oro de la maravilla: la MISMA pieza que la de «Una maravilla nueva». */
const EmblemaOro = lazy(() => import('../logros/dibujos/piezas/EmblemaOro'))

/**
 * (V103d, Design «Maravilla en el destino») LA MARAVILLA DEL MUNDO del destino, entre las medallas y las colecciones: solo si el destino tiene una (sus datos). No es un botón.
 */
function TarjetaMaravilla({ maravilla }: { maravilla: { id: string; nombre: string } }) {
  return (
    <div data-llevar-maravilla={maravilla.id} style={{ position: 'relative', overflow: 'hidden', borderRadius: 24, background: 'radial-gradient(120% 140% at 100% 0%,#3A3F5C 0%,#232840 45%,#1C2230 100%)', border: '1px solid rgba(243,213,154,.55)', boxShadow: '0 16px 30px -18px rgba(22,26,44,.8),inset 0 0 0 1px rgba(243,213,154,.12)', padding: '16px 16px 16px 10px', display: 'flex', alignItems: 'center', gap: 12 }}>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 24 }, (_, i) => (
          <span key={i} className="estrella-titila" style={{ position: 'absolute', left: `${(11 + i * 37) % 97}%`, top: `${(7 + i * 53) % 98}%`, width: (i % 2) + 1, height: (i % 2) + 1, borderRadius: '50%', background: '#FFF3D0', animationDuration: `${2 + (i % 4)}s`, animationDelay: `${((i * 4) % 31) / 10}s` }} />
        ))}
      </span>
      <span style={{ position: 'relative', flex: 'none', width: 136, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '50%', width: 170, height: 170, margin: '-85px 0 0 -85px', borderRadius: '50%', background: 'radial-gradient(circle,rgba(243,213,154,.42),rgba(243,213,154,0) 68%)' }} />
        <span style={{ position: 'relative', display: 'flex', filter: 'drop-shadow(0 0 14px rgba(243,213,154,.45))' }}>
          <Suspense fallback={null}>
            <EmblemaOro won kind={MONEDA_DE_MARAVILLA[maravilla.id] ?? 'coliseo'} size={120} interactive={false} tilt={false} flippable={false} />
          </Suspense>
        </span>
      </span>
      <span style={{ position: 'relative', flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#F3D59A' }}>MARAVILLA DEL MUNDO</span>
        <span data-maravilla-nombre style={{ font: "400 30px/1 'Instrument Serif',serif", color: '#FFFDF8' }}>{maravilla.nombre}</span>
        <span style={{ font: "500 13px/1.35 'Geist'", color: 'rgba(255,253,248,.78)' }}>
          Una de las 7 maravillas del mundo · <em style={{ font: "italic 400 15px 'Instrument Serif',serif", color: '#F3D59A' }}>Solo aquí</em>
        </span>
      </span>
    </div>
  )
}

/**
 * (V31, Design «Primera Vez» P2 y D1/D2) «LO QUE TE PUEDES LLEVAR» de un destino, SIEMPRE con los datos de ESE destino (los de la app, de `GET /api/logros/destino`): sus sellos de ciudad (la medalla: Roma, con el
 * Coliseo, y el Vaticano; Lanzarote, la suya), sus colecciones con su insignia de verdad y su número de sitios, y cuántos emblemas secretos tiene de verdad. Nada del prototipo de Design (sus datos eran de ejemplo).
 * `resumen`: los tres números de la tarjeta del mapa. `pagina`: la sección completa de [Ver destino], como un adelanto: cada colección con algunos pedazos en color y el resto sin rellenar (ni completas ni todas en gris).
 */
/**
 * (V34) LOS NÚMEROS AL MOMENTO: los datos de cada destino se guardan en memoria en cuanto llegan, y se piden POR ADELANTADO (`precargarDestinos`, al abrir el mapa y mientras la persona contesta las preguntas), así que al tocar
 * un destino la tarjeta y la página ya los tienen y no se ven los puntitos. Si aún no han llegado, se enseñan en cuanto lleguen (como antes).
 */
/**
 * (V104f) «LO QUE TE PUEDES LLEVAR» AL MOMENTO Y SIEMPRE: son datos que casi no cambian (las medallas, colecciones y emblemas secretos de cada destino), así que:
 *   · vienen de `GET /api/logros/destino-base` (sin cuenta y sin base de datos: se calculan en memoria en el servidor; ~5-7 KB);
 *   · se guardan en el móvil (`guardadoEnElMovil`): al abrir la página salen en el primer cuadro, aunque no haya red;
 *   · se piden POR ADELANTADO, al abrir el viaje (`precargarDestinos` desde RouteView) y en el mapa de destinos, no al abrir la página;
 *   · si falla, reintenta con espera creciente (2, 6, 20 y 60 s; solo con la app a la vista) y para; la próxima vez que se abra la página vuelve a probar.
 * CADA CUÁNTO: una vez por destino cada 24 horas por móvil (más los reintentos si falla). CUÁNTO BAJA: unos 5-7 KB por destino.
 */
const CLAVE_GUARDADO = (clave: string) => `llevar:${clave}`
const TTL_MS = 24 * 60 * 60 * 1000
const MEMORIA = new Map<string, PaginaDeDestinoDatos | null>()
const EN_VUELO = new Map<string, Promise<PaginaDeDestinoDatos | null>>()
/** Los destinos que ya probaron todos sus intentos sin conseguirlo (la tarjeta deja de esperar; se vuelve a intentar al abrir la página). */
const SIN_SUERTE = new Set<string>()
/** Lo que ya hay de un destino: lo de esta sesión o, si no, lo guardado en el móvil (de cualquier edad: mejor eso que nada mientras llega lo nuevo). */
function datosYaGuardados(clave: string): PaginaDeDestinoDatos | null {
  const enMemoria = MEMORIA.get(clave)
  if (enMemoria) return enMemoria
  const g = leerGuardado<PaginaDeDestinoDatos>(CLAVE_GUARDADO(clave))
  if (g?.d?.ok) {
    MEMORIA.set(clave, g.d)
    return g.d
  }
  return null
}
function pedirConMemoria(clave: string): Promise<PaginaDeDestinoDatos | null> {
  const ya = EN_VUELO.get(clave)
  if (ya) return ya
  const guardado = leerGuardado<PaginaDeDestinoDatos>(CLAVE_GUARDADO(clave))
  if (esFresco(guardado, TTL_MS) && guardado?.d?.ok) {
    MEMORIA.set(clave, guardado.d)
    return Promise.resolve(guardado.d)
  }
  SIN_SUERTE.delete(clave)
  const p = pedirConReintentos(() => pedirBaseDelDestino(clave))
    .then((datos) => {
      if (datos) {
        MEMORIA.set(clave, datos)
        guardar(CLAVE_GUARDADO(clave), datos)
        return datos
      }
      SIN_SUERTE.add(clave)
      return datosYaGuardados(clave)
    })
    .finally(() => EN_VUELO.delete(clave))
  EN_VUELO.set(clave, p)
  return p
}
/** Pide ya los datos de estos destinos (los que están listos), sin esperar a que se toque ninguno. Los que están frescos en el móvil no se piden. */
export function precargarDestinos(claves: string[]): void {
  for (const c of claves) if (c) void pedirConMemoria(c)
}
/** Solo la prueba: vacía lo guardado. */
export function olvidarDatosDeDestinos(): void {
  MEMORIA.clear()
  EN_VUELO.clear()
  SIN_SUERTE.clear()
}
/** Lo que enseña la pantalla: `undefined` = todavía llegando (se reserva su hueco), `null` = no hay y ya no se espera, los datos = ya están. */
export function useLoQueTePuedesLlevar(clave: string): PaginaDeDestinoDatos | null | undefined {
  const [datos, setDatos] = useState<{ clave: string; d: PaginaDeDestinoDatos | null | undefined }>({ clave, d: clave ? (datosYaGuardados(clave) ?? undefined) : undefined })
  useEffect(() => {
    let vivo = true
    if (!clave) return undefined
    const yaHay = datosYaGuardados(clave)
    setDatos({ clave, d: yaHay ?? undefined })
    void pedirConMemoria(clave).then((d) => vivo && setDatos({ clave, d: d ?? (SIN_SUERTE.has(clave) ? null : undefined) }))
    return () => {
      vivo = false
    }
  }, [clave])
  // Al cambiar de destino, en el primer pintado ya se usa lo guardado (nunca los datos del anterior ni los puntitos si ya los tenemos).
  return datos.clave === clave ? datos.d : (clave ? (datosYaGuardados(clave) ?? undefined) : undefined)
}

/** Cuántos pedazos «de adelanto» lleva en color la colección número `i` (como Design: 5, 3, 2, 3, 1, 0…), sin pasarse de su total ni completarla. */
export const PEDAZOS_DE_ADELANTO = [5, 3, 2, 3, 1, 0]
export const pedazosDeAdelanto = (i: number, total: number): number => Math.max(0, Math.min(PEDAZOS_DE_ADELANTO[i % PEDAZOS_DE_ADELANTO.length] ?? 0, total - 1))

export function NumerosDelDestino({ datos, conSorpresa = false }: { datos: PaginaDeDestinoDatos | null | undefined; /** (V116a §3) La cuarta caja, solo con un «?»: hay más cosas por descubrir. */ conSorpresa?: boolean }): ReactNode {
  const numeros = datos ? [{ n: datos.sellos.length, l: datos.sellos.length === 1 ? 'medalla' : 'medallas' }, { n: datos.colecciones.length, l: datos.colecciones.length === 1 ? 'colección' : 'colecciones' }, { n: datos.emblemas.total, l: datos.emblemas.total === 1 ? 'emblema secreto' : 'emblemas secretos' }] : [{ n: '·', l: 'medallas' }, { n: '·', l: 'colecciones' }, { n: '·', l: 'emblemas secretos' }]
  return (
    <div data-llevar-numeros style={{ display: 'grid', gridTemplateColumns: conSorpresa ? 'repeat(4,minmax(0,1fr))' : '1fr 1fr 1fr', gap: conSorpresa ? 6 : 8 }}>
      {numeros.map((k) => (
        <div key={k.l} style={{ borderRadius: 18, background: '#F7F1E4', padding: conSorpresa ? '12px 2px' : '12px 6px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
          <span style={{ font: "400 28px/1 'Instrument Serif',serif", color: '#8A6A2C' }}>{k.n}</span>
          <span style={{ font: conSorpresa ? "500 11px/1.25 'Geist'" : "500 12px/1.25 'Geist'", color: 'rgba(28,34,48,.7)' }}>{k.l}</span>
        </div>
      ))}
      {conSorpresa && (
        <div data-llevar-sorpresa aria-label="Y más cosas por descubrir" style={{ borderRadius: 18, background: '#F7F1E4', display: 'flex', alignItems: 'center', justifyContent: 'center', font: "400 40px/1 'Instrument Serif',serif", color: '#8A6A2C' }}>
          ?
        </div>
      )}
    </div>
  )
}

/**
 * (V104g, Eric 15-dic; Design «Maravilla en el destino» › C) El BLOQUE APARTE de «Lo que te puedes llevar»: crema dorado, con su borde de luz, sus brillos y sus estrellitas, separado de lo de arriba
 * (esquinas de arriba redondas de 36, sombra hacia arriba y se funde con el fondo por abajo). SOLO es el fondo y el marco: lo de DENTRO (medallas, maravilla, colecciones, emblemas) no cambia de tamaño ni de pieza.
 * Lo usa la sección ya con datos y el hueco de mientras llegan, para que no salte nada. Los huecos de las fotos del dibujo no se copian.
 */
export function BloqueConsiguelo({ children, datos = 'lo-que-te-puedes-llevar' }: { children: ReactNode; datos?: string }): ReactNode {
  return (
    <section
      {...{ [`data-${datos}`]: '' }}
      data-bloque-consiguelo
      className="relative flex flex-col gap-4 overflow-hidden px-6 pb-7 pt-[30px]"
      style={{
        isolation: 'isolate',
        borderRadius: '36px 36px 0 0',
        background: 'linear-gradient(180deg,#F6E6BE 0%,#F3E3C0 40%,#F5EFE4 100%)',
        boxShadow: '0 -14px 30px -18px rgba(160,110,30,.45), inset 0 1.5px 0 rgba(201,160,74,.55)',
      }}
    >
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1, pointerEvents: 'none', background: 'radial-gradient(60% 40% at 50% 0%,rgba(255,250,235,.9),transparent 70%)' }} />
      <span aria-hidden="true" style={{ position: 'absolute', left: '10%', top: 18, fontSize: 10, color: '#C9A04A', zIndex: -1, pointerEvents: 'none' }}>✦</span>
      <span aria-hidden="true" style={{ position: 'absolute', right: '14%', top: 40, fontSize: 8, color: '#C9A04A', zIndex: -1, pointerEvents: 'none' }}>✦</span>
      <span aria-hidden="true" style={{ position: 'absolute', right: '30%', top: 12, fontSize: 6, color: '#C9A04A', zIndex: -1, pointerEvents: 'none' }}>✦</span>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center' }}>
        <span style={{ flex: 1, height: 1, background: 'linear-gradient(90deg,transparent,#C9A04A)' }} />
        <span data-consiguelo-viajando style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.2em', color: '#8E6820' }}>✦ CONSÍGUELO VIAJANDO ✦</span>
        <span style={{ flex: 1, height: 1, background: 'linear-gradient(90deg,#C9A04A,transparent)' }} />
      </div>
      <span className="relative text-center text-[36px] leading-[1.05]" style={{ fontFamily: "'Instrument Serif',serif" }}>
        Lo que te puedes <em className="text-[#8E6820]">llevar</em>
      </span>
      {children}
    </section>
  )
}

export function LoQueTePuedesLlevar({ datos, children }: { datos: PaginaDeDestinoDatos | null | undefined; children?: ReactNode }): ReactNode {
  if (!datos) return null
  const colecciones = datos.colecciones.slice(0, 6)
  return (
    <BloqueConsiguelo>
      <div data-llevar-medallas style={{ borderRadius: 24, background: 'radial-gradient(120% 140% at 0% 0%,#3A3F5C 0%,#232840 45%,#1C2230 100%)', border: '1px solid rgba(243,213,154,.35)', padding: '14px 10px', display: 'flex', justifyContent: 'space-around', flexWrap: 'wrap', gap: 8 }}>
        {datos.sellos.map((s, i) => (
          <div key={s.id} data-medalla={s.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <Sello id={s.id} grado={i === 0 ? 'diamante' : 'oro'} tam={92} animado={false} etiqueta={false} />
            <span style={{ font: "600 11px 'Geist Mono',monospace", letterSpacing: '.1em', color: '#F3D59A', textTransform: 'uppercase' }}>{s.nombre}</span>
          </div>
        ))}
      </div>
      {datos.maravilla && <TarjetaMaravilla maravilla={datos.maravilla} />}
      <div className="flex flex-col gap-2.5">
        <span data-llevar-colecciones-titulo className="font-mono text-[10px] font-semibold tracking-[.14em] text-text/50">
          {datos.colecciones.length > colecciones.length ? `${datos.colecciones.length} COLECCIONES · ESTAS SON ALGUNAS` : `${datos.colecciones.length} ${datos.colecciones.length === 1 ? 'COLECCIÓN' : 'COLECCIONES'}`}
        </span>
        <div className="grid grid-cols-3 gap-2.5">
          {colecciones.map((c, i) => (
            <div key={c.id} data-coleccion-adelanto={c.id} className="flex flex-col items-center gap-1.5 rounded-[20px] border border-text/[.08] bg-white px-1.5 py-2.5 text-center">
              <Insignia coleccion={c.id} ganados={c.sitios.slice(0, pedazosDeAdelanto(i, c.total)).map((x) => x.sitio)} tam={84} />
              <span className="min-h-[30px] text-[13.5px] leading-[1.1]" style={{ fontFamily: "'Instrument Serif',serif" }}>{c.nombre}</span>
              <span data-sitios className="font-mono text-[10px] text-text/50">{c.total} {c.total === 1 ? 'sitio' : 'sitios'}</span>
            </div>
          ))}
        </div>
      </div>
      <div data-llevar-emblemas style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '14px 0 14px 14px', borderRadius: 20, background: 'radial-gradient(120% 100% at 50% 0%,#2A3050 0%,#1C2230 70%)' }}>
        <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#F3D59A' }}>{datos.emblemas.total} {datos.emblemas.total === 1 ? 'EMBLEMA SECRETO TE ESPERA' : 'EMBLEMAS SECRETOS TE ESPERAN'}</span>
        <div style={{ display: 'flex', gap: 10, overflowX: 'auto', overflowY: 'hidden', padding: '2px 14px 4px 0', scrollbarWidth: 'none', touchAction: 'pan-x', overscrollBehavior: 'contain' }}>
          {Array.from({ length: datos.emblemas.total }, (_, i) => (
            <span key={i} data-emblema-silueta style={{ flex: 'none', width: 66, height: 66, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <SiluetaDeEmblema k={i} tam={66} />
            </span>
          ))}
        </div>
      </div>
      {children}
    </BloqueConsiguelo>
  )
}
