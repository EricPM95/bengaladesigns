import { DURACION as DURACION_APERTURA } from '../../../shared/marca/aperturaJutrip.js'
import type { SonidoSintetico } from './sintesis'
import {
  paraFinalSiete,
  RETRASO_DEL_PEDAZO,
  TIEMPOS_DE_COLECCION_PANTALLA,
  TIEMPOS_DE_EMBLEMA,
  TIEMPOS_DE_MARAVILLA_NUEVA,
  TIEMPOS_DE_PEDAZO,
  TIEMPOS_DE_PEDAZO_REDUCIDO,
  TIEMPOS_DE_RESUMEN,
  TIEMPOS_DE_VUELO,
  TIEMPOS_SELLADO,
  TIEMPOS_ESTAMPADO,
  TIEMPOS_SELLO,
  tiemposDeEscena,
  TIEMPOS_DEL_AVISO,
  TIEMPOS_FINAL_SIETE,
  tiemposDeLaApertura,
  type ConfigDeTiemposDeEscena,
} from './tiempos'

/**
 * (V29) LAS PARTITURAS: para cada animación, la lista de sonidos con el instante EXACTO (segundos desde que empieza la animación) en que suena cada uno. Los instantes salen de `tiempos.ts`, las mismas constantes que
 * usa el movimiento: si una animación dura más, su sonido la sigue solo. Un sonido puede ser sintético (se genera en el móvil: `sintesis.ts`) o un archivo de premio (`public/sonidos/premio/`): del archivo se dice
 * cuándo tiene que CAER SU GOLPE (`golpe`), y el motor lo arranca justo antes para que el golpe caiga en ese milisegundo (el instante del golpe dentro del archivo está en `manifiesto.json`). Pura: sin pantalla.
 */
export type Nota =
  | { tipo: 'sint'; sonido: SonidoSintetico; en: number; dura?: number; vol?: number }
  | { tipo: 'archivo'; archivo: string; golpe: number; vol?: number }

export interface Partitura {
  id: string
  /** Lo que dura la animación (el sonido nunca pasa de aquí, salvo la cola del último). */
  dura: number
  /** Los premios no se solapan nunca: uno corta (con fundido) al anterior. */
  premio: boolean
  notas: Nota[]
}

export interface OpcionesDePartitura {
  /** «Reducir movimiento» del móvil: las animaciones son más cortas y el sonido las sigue. */
  reducido?: boolean
  /** (V30) Los tiempos de la escena (, , ) cuando es una escena de sitio con tiempos propios. */
  escena?: ConfigDeTiemposDeEscena
  /** (V38B) Pedazos repetidos en una pantalla: los sonidos grabados suenan estos semitonos más agudos (el golpe sigue cayendo en su sitio). 0 = tal cual. */
  semitonos?: number
  /** (V38E) En qué segundo de la animación ENTERA empieza esta partitura (la escena de un emblema empieza cuando acaba su suspense): «desde el principio» y «desde el golpe» se cuentan desde el principio de la animación, no de la partitura. Sin él, el que fijó el estudio (`ponerEstudio`) o 0. */
  inicio?: number
  /** (V38E) «▶ desde aquí» (solo el estudio): se empieza a oír desde este segundo de la animación entera; lo que ya sonó antes no suena y lo que está sonando entra a mitad. Sin él, el que fijó el estudio o desde el principio. */
  desde?: number
  /** (V38B) Es la 2.ª, 3.ª… vez del mismo sonido en la misma pantalla: los sonidos de Eric del estudio se repiten también. */
  repeticion?: boolean
}

export const GRADOS_DE_MEDALLA = ['bronce', 'plata', 'oro', 'diamante'] as const
/** (V30) Los sonidos grabados de verdad (`public/sonidos/v30/`, con candidatos A a E; `scripts/destino/sonidos/prepararCandidatos.mjs`). Los de [Visto], la campanita del aviso y el tic se quedan hechos por código. */
export const ARCHIVOS_DE_PREMIO = ['clic', 'vuelo', 'brillo', 'brillo_titulo', 'estallido', 'redoble', 'medalla_bronce', 'medalla_plata', 'medalla_oro', 'medalla_diamante', 'coleccion', 'emblema', 'maravilla', 'pais', 'apertura'] as const

const sint = (sonido: SonidoSintetico, en: number, extra: { dura?: number; vol?: number } = {}): Nota => ({ tipo: 'sint', sonido, en, ...extra })
const archivo = (a: string, golpe: number, vol?: number): Nota => ({ tipo: 'archivo', archivo: a, golpe, ...(vol ? { vol } : {}) })

/** Los números que suben: un tic cada `tic` segundos durante `sube`, empezando en `desde`. */
const tics = (desde: number, sube: number, cada: number): Nota[] => {
  const salida: Nota[] = []
  for (let t = 0; t < sube - 1e-9; t += cada) salida.push(sint('tic', desde + t, { vol: 0.6 + 0.4 * (t / sube) }))
  return salida
}

export function partituraDe(id: string, o: OpcionesDePartitura = {}): Partitura | null {
  const reducido = Boolean(o.reducido)
  // Con «reducir movimiento» las animaciones se acortan a la mitad y el sonido las sigue (los instantes se escalan, los golpes caen al final igual).
  const k = reducido ? 0.5 : 1
  const e = (s: number) => s * k
  switch (id) {
    case 'visto':
      // FIJO (Eric, V30): el toque y el brillo pequeño de [Visto] se quedan como están (hechos por código).
      return { id, dura: 0.5, premio: false, notas: [sint('toque', 0), sint('brillo', 0.06, { vol: 0.5 })] }
    case 'aviso':
      // FIJO (Eric, V30): la campanita del aviso se queda como está.
      return { id, dura: TIEMPOS_DEL_AVISO.remate + 0.9, premio: false, notas: [sint('campanita', TIEMPOS_DEL_AVISO.campanita)] }
    case 'pedazo': {
      const t = TIEMPOS_DE_PEDAZO
      const r = TIEMPOS_DE_PEDAZO_REDUCIDO
      if (reducido) return { id, dura: RETRASO_DEL_PEDAZO + r.fin, premio: false, notas: [archivo('clic', RETRASO_DEL_PEDAZO + r.color), archivo('brillo', RETRASO_DEL_PEDAZO + r.color + 0.05, 0.8), sint('tic', RETRASO_DEL_PEDAZO + r.fin)] }
      return {
        id,
        dura: RETRASO_DEL_PEDAZO + t.fin,
        premio: false,
        notas: [
          // el trozo llega volando (de `llega` a `encaja`): la cresta del vuuush cae justo antes de encajar; encaja con un clic; se llena de color con un brillo; el número sube con un tic (el tic se queda fijo)
          archivo('vuelo', RETRASO_DEL_PEDAZO + t.encaja - 0.06, 0.9),
          archivo('clic', RETRASO_DEL_PEDAZO + t.encaja),
          archivo('brillo', RETRASO_DEL_PEDAZO + t.color + 0.05, 0.8),
          sint('tic', RETRASO_DEL_PEDAZO + t.fin),
        ],
      }
    }
    case 'emblema': {
      const t = TIEMPOS_DE_EMBLEMA
      return {
        id,
        dura: e(t.estalla) + 0.6,
        premio: true,
        // un latido por aro, cada vez más rápido (el latido es el toque de siempre), y cuando la luz estalla un ESTALLIDO suave y corto (V38D: no es el golpe del premio; ese suena solo cuando aparece el emblema, en la partitura «escena»)
        notas: [...t.aros.map((a, i) => sint('toque', e(a), { vol: 0.35 + 0.1 * i })), archivo('estallido', e(t.estalla), 0.9)],
      }
    }
    case 'maravilla': {
      const t = TIEMPOS_FINAL_SIETE
      return {
        id,
        dura: paraFinalSiete() + 0.7,
        premio: true,
        notas: [
          ...t.latidos.map((l, i) => sint('toque', l, { vol: 0.3 + 0.08 * i })),
          // el redoble dura lo que dura el giro de la medalla (el grabado se alinea por el final: nunca estirado) y el golpe final cae cuando para
          archivo('redoble', paraFinalSiete(), 0.55),
          archivo('maravilla', paraFinalSiete()),
        ],
      }
    }
    case 'maravilla_nueva': {
      // (V39B) «Una maravilla nueva» (1.ª a 6.ª): la moneda baja girando (el «vuuush», con su cresta justo antes de tocar), encaja con un clic y, cuando su emblema llega al brillo más fuerte, un brillo. Con los mismos archivos de premio que el pedazo: ningún sonido nuevo, y distinta del final de las 7 (que es el redoble y el golpe grande).
      const t = TIEMPOS_DE_MARAVILLA_NUEVA
      return { id, dura: e(t.cta), premio: false, notas: [archivo('vuelo', e(t.encaja) - 0.06, 0.9), archivo('clic', e(t.encaja)), archivo('brillo', e(t.brilla), 0.8)] }
    }
    case 'resumen_sitio':
      // (V91) El resumen del sitio está quieto: un brillo suave al entrar (provisional).
      return { id, dura: 1.6, premio: false, notas: [archivo('brillo', 0.4, 0.6)] }
    case 'coleccion': {
      // La insignia empieza a `retraso`; el último pedazo encaja y se cierra el círculo cuando acaba el giro de la pieza final.
      const t = TIEMPOS_DE_COLECCION_PANTALLA
      const cierra = t.retraso + TIEMPOS_DE_PEDAZO.fin
      return { id, dura: e(t.cta) + 0.6, premio: true, notas: [archivo('redoble', e(cierra), 0.55), archivo('coleccion', e(cierra))] }
    }
    case 'sello': {
      // Un sello nuevo (sin subir de grado): cae con «moDrop» y la estampa asienta al acabar; clic y brillo ahí.
      const t = TIEMPOS_SELLO
      const asienta = t.cae + t.caeDura
      return { id, dura: e(asienta) + 0.9, premio: false, notas: [archivo('vuelo', e(asienta) - 0.06, 0.9), archivo('clic', e(asienta)), archivo('brillo', e(asienta) + 0.05, 0.7)] }
    }
    case 'pais':
    case 'destino_nuevo':
    case 'continente': {
      // El sellado de pasaporte: la estampa cae con «moStamp» y asienta al acabar; ahí cae el golpe del premio.
      const t = TIEMPOS_SELLADO
      const asienta = t.empieza + t.dura
      return { id, dura: e(asienta) + 0.9, premio: true, notas: [archivo('vuelo', e(asienta) - 0.2, 0.5), archivo('pais', e(asienta))] }
    }
    case 'patrimonio':
    case 'viajero':
    case 'dia_completo': {
      const t = TIEMPOS_DE_RESUMEN
      return { id, dura: t.golpe + 0.6, premio: false, notas: [...tics(0, t.sube, t.tic), archivo('brillo', t.golpe, 0.9)] }
    }
    case 'vuelta_completa': {
      // (V93c §4) La meta «La vuelta al mundo» (40.075 km): los tics de logro de viajero, un redoble que acaba en el golpe grande y un brillo detrás. Provisional: Eric pone el suyo en el estudio.
      const t = TIEMPOS_DE_RESUMEN
      return { id, dura: t.golpe + 2, premio: true, notas: [...tics(0, t.sube, t.tic), archivo('redoble', t.golpe, 0.55), archivo('maravilla', t.golpe), archivo('brillo', t.golpe + 0.25, 0.8)] }
    }
    case 'tu_mundo':
      // (V93c §5) «Tu mundo» (al añadir los países de antes de la app): el globo entra (vuuush), el número de países (brillo) y los sellos de recuerdo (clic). Provisional.
      return { id, dura: 3.4, premio: false, notas: [archivo('vuelo', 0.3, 0.7), archivo('brillo', 1.6, 0.85), archivo('clic', 2.35, 0.5)] }
    case 'llega_destino':
      // (V93c §5) Un destino nuevo que llega a la app (o una excursión que ahora cuenta): un latido suave y un brillo. Provisional.
      return { id, dura: 1.6, premio: false, notas: [sint('toque', 0.1, { vol: 0.4 }), archivo('brillo', 0.5, 0.8)] }
    case 'antes_viaje':
      // (V93c §5) «Con tu ruta puedes completar…»: las colecciones van saliendo una a una (tics) y un brillo. Provisional.
      return { id, dura: 2.2, premio: false, notas: [...tics(0.15, 1.1, 0.22), archivo('brillo', 1.45, 0.7)] }
    case 'pasaporte_abre':
      // (V93c §5) El pasaporte al abrirlo: los sellos que ya tienes van cayendo en la página, flojito. Provisional.
      return { id, dura: 1.4, premio: false, notas: [sint('toque', 0.3, { vol: 0.35 }), sint('toque', 0.55, { vol: 0.3 }), sint('toque', 0.8, { vol: 0.25 })] }
    case 'mapa_pins':
      // (V93c §5) El mapa del pasaporte en grande: caen las chinchetas. Provisional.
      return { id, dura: 1.3, premio: false, notas: [sint('toque', 0.2, { vol: 0.35 }), sint('toque', 0.4, { vol: 0.45 }), archivo('clic', 0.85, 0.5)] }
    case 'primer_dia': {
      // (V35B) «Tu primer día» («Hoy empiezas a ganar logros»): el título entra a los 0,1 s y cada fila de lo que hay que hacer sube a los 0,3, 0,45 y 0,6 s (`moUp` de PrimerDia.tsx): un clic suave por fila y un brillo al acabar. (V38D) El brillo del título y el del final son dos sonidos con su fila cada uno (`brillo_titulo` y `brillo`): antes compartían archivo y Eric no podía separarlos.
      return { id, dura: e(1.4) + 0.6, premio: false, notas: [archivo('brillo_titulo', e(0.3), 0.6), archivo('clic', e(0.5), 0.55), archivo('clic', e(0.65), 0.55), archivo('clic', e(0.8), 0.55), archivo('brillo', e(1.4), 0.9)] }
    }
    case 'oculto':
      // (V52 §5) «¡Aquí se esconde un Emblema Oculto!» (la hoja que sale al llegar al sitio): dos latidos suaves y un brillo. Provisional: Eric pone el suyo en el estudio.
      return { id, dura: 1.6, premio: false, notas: [sint('toque', 0.15, { vol: 0.4 }), sint('toque', 0.45, { vol: 0.55 }), archivo('brillo', 0.8, 0.8)] }
    case 'exp':
      // (V52 §5) La barra de experiencia que se llena («+405 EXP»): tics que suben y un brillo al llenarse. Provisional: Eric pone el suyo en el estudio.
      return { id, dura: 1.9, premio: false, notas: [...tics(0.2, 0.9, 0.15), archivo('brillo', 1.2, 0.9)] }
    case 'vuelta_mundo':
      // (V83) «La vuelta al mundo» al abrirla: el número de km sube de 0 al total (1,4 s) con un tic cada vez y un brillo al llegar. Provisional: Eric pone el suyo en el estudio.
      return { id, dura: 2.2, premio: false, notas: [...tics(0.05, 1.4, 0.14), archivo('brillo', 1.5, 0.85)] }
    case 'nivel':
      // (V86i) «¡Subes de nivel!» (SubeDeNivel, 8 s): la barra se llena de 0,8 a 2,56 s (tics que suben), la estrella baja de 2,64 a 3,68 s (un vuuush), el nivel nuevo entra a 3,84 s (clic y brillo). Provisional: Eric pone el suyo en el estudio.
      return { id, dura: 4.6, premio: false, notas: [...tics(0.8, 1.7, 0.17), archivo('vuelo', 3.5, 0.8), archivo('clic', 3.84), archivo('brillo', 3.9, 0.9)] }
    case 'rango':
      // (V86i) «Ahora eres Explorador» (CambioDeRango, 9 s): el marco viejo tiembla (latidos a 0,9 / 1,4 / 1,8 s), se da la vuelta (vuuush a 2,9 s), el fogonazo a 3 s (estallido) y el marco nuevo con su texto a 3,96 s (brillo). Provisional.
      return { id, dura: 5.2, premio: false, notas: [sint('toque', 0.9, { vol: 0.4 }), sint('toque', 1.4, { vol: 0.5 }), sint('toque', 1.8, { vol: 0.6 }), archivo('vuelo', 2.9, 0.8), archivo('estallido', 3.0, 0.8), archivo('brillo', 3.96, 0.9)] }
    case 'oculto_brilla':
      // (V95a) «Un Dorado anda cerca» (DR1): suena una vez al salir la tarjeta en HOY: un latido suave y un brillo pequeño. (Antes era el bucle de «Algo brilla cerca…».) Provisional.
      return { id, dura: 4, premio: false, notas: [sint('toque', 0.1, { vol: 0.25 }), archivo('brillo', 1.6, 0.3)] }
    case 'oculto_mas_cerca':
      // (V95a) «¡Está aquí al lado!» (DR3): dos latidos y un brillo más fuerte, una vez. (Antes era el bucle de «Más cerca…».) Provisional.
      return { id, dura: 2.4, premio: false, notas: [sint('toque', 0.1, { vol: 0.35 }), sint('toque', 0.55, { vol: 0.45 }), archivo('brillo', 1.1, 0.5)] }
    case 'dorado':
      // (V95a) «¡Has encontrado un Dorado!» (DR6): el escudo baja (vuuush), asienta a 0,9 s con un estallido suave y un brillo cuando entra el título. Provisional: Eric pone el suyo en el estudio.
      return { id, dura: 2.8, premio: true, notas: [archivo('vuelo', 0.4, 0.7), archivo('estallido', 0.95, 0.7), archivo('brillo', 1.3, 0.9)] }
    case 'coleccion_dorados':
      // (V95a) La colección oculta (CD-ANIM): un toque por cada escudo que cae (0,7 a 2,3 s), redoble hasta el estallido de 5,3 s y un brillo cuando entran los textos. Provisional.
      return { id, dura: 8, premio: true, notas: [...[0, 1, 2, 3, 4].map((i) => sint('toque', 0.72 + i * 0.4, { vol: 0.35 + 0.1 * i })), archivo('redoble', 5.3, 0.55), archivo('coleccion', 5.3), archivo('brillo', 6.4, 0.7)] }
    case 'vuelta_viaje':
      // (V86i) «La vuelta al mundo» al cerrar el viaje (LV1, LV2): los km suben (tics de 1,4 a 6 s), con meta nueva un destello y el brillo del final. Provisional.
      return { id, dura: 7, premio: false, notas: [...tics(1.4, 4.6, 0.2), archivo('brillo', 6.3, 0.9)] }
    case 'aviso_abajo':
      // (V86i) El aviso de abajo con [Deshacer] (sobre el menú): un toque suave. Provisional; aún no suena en la app.
      return { id, dura: 0.7, premio: false, notas: [sint('toque', 0.05, { vol: 0.35 })] }
    case 'aviso_arriba':
      // (V86i) El aviso de arriba (los que solo informan): un brillo pequeño. Provisional; aún no suena en la app.
      return { id, dura: 0.9, premio: false, notas: [archivo('brillo', 0.2, 0.4)] }
    case 'hoja_visto':
      // (V86i) La hoja de abajo que sube (Visto, cámara): un vuuush corto. Provisional; aún no suena en la app.
      return { id, dura: 1, premio: false, notas: [archivo('vuelo', 0.5, 0.5)] }
    case 'sorteo':
      // (V92) El billete del sorteo que gira y brilla: un toque al abrirlo y dos brillos que pasan por encima. Provisional: Eric pone el suyo en el estudio.
      return { id, dura: 2.6, premio: false, notas: [sint('toque', 0.1, { vol: 0.4 }), archivo('brillo', 0.7, 0.6), archivo('brillo', 1.7, 0.45)] }
    case 'exclusivo_holo':
      // (V92) Un exclusivo holográfico (Fundador, Pionero, Edición del año, Probador) en [Volver a ver]: un vuuush al girar y brillos de holograma. Provisional.
      return { id, dura: 2.8, premio: false, notas: [archivo('vuelo', 0.4, 0.5), archivo('brillo', 1.0, 0.7), archivo('brillo', 1.9, 0.45)] }
    // (V96) Los cuatro exclusivos, cada uno con su sonido (provisional; Eric elige el de cada uno en el estudio). Sustituyen a «exclusivo_holo» (el holográfico de la V92).
    case 'exclusivo_fundador':
      // Viajero fundador: el borde se completa y se enciende la estrella: un vuuush, un toque al cerrar el borde y un brillo.
      return { id, dura: 3.4, premio: false, notas: [archivo('vuelo', 0.3, 0.45), sint('toque', 1.6, { vol: 0.35 }), archivo('brillo', 2.3, 0.7)] }
    case 'exclusivo_cero':
      // Edición Cero: el círculo, el 0, «EDICIÓN» y «CERO» y la estrella: tres toques seguidos y un brillo al final.
      return { id, dura: 5.8, premio: false, notas: [sint('toque', 0.8, { vol: 0.3 }), sint('toque', 2.9, { vol: 0.3 }), sint('toque', 3.5, { vol: 0.3 }), archivo('brillo', 4.8, 0.7)] }
    case 'exclusivo_huellas':
      // Primeras huellas: la gema se forma por partes y se dibujan los monumentos; al final llega la chapa del número: toques cortos y un brillo.
      return { id, dura: 7.6, premio: false, notas: [sint('toque', 0.4, { vol: 0.28 }), sint('toque', 1.2, { vol: 0.28 }), sint('toque', 2.4, { vol: 0.28 }), archivo('vuelo', 3.4, 0.35), sint('toque', 6.9, { vol: 0.4 }), archivo('brillo', 7.0, 0.65)] }
    case 'exclusivo_anio':
      // La edición del año: las 12 partes del borde se ponen uno a uno, se graba el destino con el año y aparece el icono central.
      return { id, dura: 5.6, premio: false, notas: [archivo('vuelo', 0.2, 0.4), sint('toque', 2.9, { vol: 0.3 }), archivo('brillo', 4.5, 0.65), archivo('brillo', 5.0, 0.4)] }
    case 'tiempo_lluvia':
      // (V93b) El aviso de lluvia: cuatro gotas suaves. Provisional: Eric pone el suyo en el estudio.
      return { id, dura: 1.3, premio: false, notas: [sint('toque', 0.1, { vol: 0.22 }), sint('toque', 0.32, { vol: 0.16 }), sint('toque', 0.5, { vol: 0.2 }), sint('toque', 0.86, { vol: 0.14 })] }
    case 'tiempo_nubes':
      // (V93b) El aviso de las nubes: un vuuush muy suave. Provisional.
      return { id, dura: 1.2, premio: false, notas: [archivo('vuelo', 0.4, 0.28)] }
    case 'tiempo_viento':
      // (V93b) El aviso del viento: un vuuush y, detrás, un brillo muy suave. Provisional.
      return { id, dura: 1.8, premio: false, notas: [archivo('vuelo', 0.35, 0.4), archivo('brillo', 1.0, 0.22)] }
    case 'mensaje_suave':
      // (V94b §5) Un mensaje del compañero que SUGIERE y aparece solo en medio del día (calor, atardecer, cerca, historia, reto a punto, ¿cómo vais?, ¿te ha gustado?): un toque y un brillo muy suaves. Provisional: Eric pone el suyo en el estudio.
      return { id, dura: 0.9, premio: false, notas: [sint('toque', 0.08, { vol: 0.22 }), archivo('brillo', 0.28, 0.25)] }
    case 'mensaje_urgente':
      // (V94b §5) Lo urgente (retraso, entrada en peligro, ya no llegas, el vuelo): se nota más, tres toques y un clic. Provisional.
      return { id, dura: 1.1, premio: false, notas: [sint('toque', 0.05, { vol: 0.7 }), sint('toque', 0.27, { vol: 0.7 }), sint('toque', 0.55, { vol: 0.8 }), archivo('clic', 0.8, 0.9)] }
    case 'notificacion':
      // (V94b §6) La notificación con el móvil bloqueado, para la app de las tiendas (la web usa el sonido del móvil): un toque y un brillo. Provisional.
      return { id, dura: 1, premio: false, notas: [sint('toque', 0.08, { vol: 0.5 }), archivo('brillo', 0.35, 0.6)] }
    case 'ventana_pase':
      // (V103j) La ventana del pase: el día que se desenreda (un vuuush) y los minutos que se ganan (un brillo). Provisional: Eric pone el suyo en el estudio.
      return { id, dura: 2, premio: false, notas: [archivo('vuelo', 0.9, 0.5), archivo('brillo', 1.45, 0.6)] }
    case 'dinero':
      // (V106d) El importe que sale de la cartera del presupuesto: UN solo sonido, al salir el número (un toque y un brillo suaves; ya no es el «vuuush» del vuelo). Provisional: Eric pone el suyo en el estudio.
      return { id, dura: 1, premio: false, notas: [sint('toque', 0.02, { vol: 0.35 }), archivo('brillo', 0.1, 0.35)] }
    case 'vuelo':
      return { id, dura: TIEMPOS_DE_VUELO.dura + 0.1, premio: false, notas: [archivo('vuelo', TIEMPOS_DE_VUELO.dura * 0.7)] }
    case 'apertura': {
      // La firma de la app: cae justo cuando la estrella salta sobre la I. En la web NO suena (el navegador no deja sonar antes del primer toque); queda lista para la app de las tiendas.
      const t = tiemposDeLaApertura(DURACION_APERTURA)
      return { id, dura: t.duracion, premio: true, notas: [archivo('vuelo', t.letras[1] - 0.05, 0.6), archivo('apertura', t.estrella)] }
    }
    case 'escena': {
      // (V30) Las escenas de cada sitio (Roma y Lanzarote): la luz estalla a los `fl` s (el golpe del emblema), después entran el emblema y su nombre (un clic y un brillo) y todo se apaga a los `dim`.
      const t = tiemposDeEscena(o.escena)
      return {
        id,
        dura: t.fl + 4,
        premio: true,
        notas: [archivo('redoble', t.fl, 0.55), archivo('emblema', t.fl), archivo('clic', t.x[0], 0.8), archivo('brillo', t.x[2], 0.8)],
      }
    }
    case 'sello_pasaporte': {
      // (V36C) El sello que se estampa en la hoja del pasaporte: baja con un vuuush mientras cae y estampa con un clic y un brillo cuando toca la hoja. (V37) La app la hace sonar de verdad: PasaporteScreen la pide al montar el golpe del sello (la misma partitura que la tarjeta del estudio; el vuelo arranca 0,5 s antes del golpe).
      const t = TIEMPOS_ESTAMPADO
      return { id, dura: e(t.fin), premio: false, notas: [archivo('vuelo', e(t.golpe) - 0.5, 0.7), archivo('clic', e(t.golpe)), archivo('brillo', e(t.golpe) + 0.05, 0.7)] }
    }
    case 'fuegos': {
      // (V30) Los fuegos: un golpe de premio al estallar y brillos que caen detrás.
      return { id, dura: 3.2, premio: false, notas: [archivo('emblema', 0.2, 0.8), archivo('brillo', 1.0, 0.7), archivo('brillo', 1.8, 0.6)] }
    }
    default: {
      const m = /^medalla_(bronce|plata|oro|diamante)$/.exec(id)
      if (!m) return null
      // El sello que sube de grado: el viejo se apaga y se llena de luz y el nuevo entra con «evoNew» a los 3,3 s (redoble hasta que entra); la medalla asienta al acabar la entrada.
      const t = TIEMPOS_SELLO.evolucion
      const asienta = t.nuevo + t.nuevoDura
      return { id, dura: e(asienta) + 0.9, premio: true, notas: [archivo('redoble', e(t.nuevo + 0.4), 0.55), archivo(id, e(asienta))] }
    }
  }
}

/** Todas las animaciones que tienen partitura (para la prueba, la página de sonidos y el repaso). */
export const IDS_DE_PARTITURA: string[] = ['visto', 'aviso', 'pedazo', 'resumen_sitio', 'sello', 'coleccion', 'dorado', 'coleccion_dorados', 'emblema', 'pais', 'destino_nuevo', 'continente', 'maravilla', 'maravilla_nueva', 'patrimonio', 'viajero', 'dia_completo', 'primer_dia', 'vuelo', 'oculto', 'exp', 'dinero', 'vuelta_mundo', 'vuelta_completa', 'tu_mundo', 'llega_destino', 'antes_viaje', 'pasaporte_abre', 'mapa_pins', 'nivel', 'rango', 'oculto_brilla', 'oculto_mas_cerca', 'vuelta_viaje', 'aviso_abajo', 'aviso_arriba', 'hoja_visto', 'sorteo', 'exclusivo_fundador', 'exclusivo_cero', 'exclusivo_huellas', 'exclusivo_anio', 'tiempo_lluvia', 'tiempo_nubes', 'tiempo_viento', 'mensaje_suave', 'mensaje_urgente', 'notificacion', 'ventana_pase', 'apertura', 'escena', 'fuegos', 'sello_pasaporte', ...GRADOS_DE_MEDALLA.map((g) => `medalla_${g}`)]

/** Cada partitura, en palabras (para el repaso y la página de sonidos). */
export const EN_PALABRAS: Record<string, string> = {
  visto: 'El toque de [Visto]: un toque suave y un brillo pequeño.',
  aviso: 'El aviso de la campana: una campanita de dos notas.',
  pedazo: 'La gema que encaja: el «vuuush» del vuelo hasta que encaja, un clic al encajar, un brillo cuando se llena de color y un tic cuando sube el número.',
  resumen_sitio: 'El resumen del sitio («Lo que te ha dado este sitio»): quieto, un brillo suave al entrar (provisional).',
  sello: 'El sello: baja con un vuuush y estampa con un clic y un brillo.',
  coleccion: 'La colección completa: un redoble que sube hasta el golpe del premio, que cae al acabar el giro.',
  emblema: 'El emblema secreto (el suspense): un latido por cada aro de luz (cada vez más seguidos) y, cuando la luz estalla, un estallido suave y corto. El golpe del premio NO suena aquí: suena cuando aparece el emblema (la escena).',
  pais: 'País nuevo: un vuuush hasta que aparece y el golpe del premio al asentarse.',
  destino_nuevo: 'Destino nuevo: igual que país nuevo.',
  continente: 'Continente: igual que país nuevo.',
  maravilla: 'Final de las siete maravillas: latidos cada vez más rápidos, un redoble durante todo el giro de la medalla y el golpe final cuando para.',
  maravilla_nueva: 'Una maravilla nueva (1.ª a 6.ª): el «vuuush» de la moneda que baja girando, un clic al encajar en la medalla y un brillo cuando su emblema se enciende.',
  patrimonio: 'Patrimonio: los números que suben con un tic cada vez y un brillo al acabar.',
  viajero: 'Logro de viajero: igual que patrimonio.',
  dia_completo: 'El resumen del día y del viaje: los números que suben con tics y un brillo al acabar.',
  primer_dia: 'Tu primer día («Hoy empiezas a ganar logros»): el brillo del título al entrar, un clic suave por cada fila que aparece y el brillo del final al acabar.',
  oculto: 'Emblema oculto, al llegar al sitio («¡Aquí se esconde un Emblema Oculto!»): dos latidos suaves y un brillo (provisional).',
  exp: 'La barra de experiencia que se llena («+405 EXP»): tics que suben y un brillo al llenarse (provisional).',
  dinero: 'El importe que sale de la cartera del presupuesto: un toque y un brillo suaves (provisional).',
  ventana_pase: 'La ventana del pase, cuando el día se desenreda: un vuuush y un brillo (provisional).',
  vuelta_completa: 'La meta «La vuelta al mundo» (40.075 km): los tics, un redoble, el golpe grande y un brillo (provisional).',
  tu_mundo: '«Tu mundo», al añadir los países de antes de la app: un vuuush, un brillo y un clic (provisional).',
  llega_destino: 'Un destino que llega a la app: un latido suave y un brillo (provisional).',
  antes_viaje: 'Las colecciones que van saliendo antes del viaje: tics y un brillo (provisional).',
  pasaporte_abre: 'El pasaporte al abrirlo: los sellos caen flojito en la página (provisional).',
  mapa_pins: 'Las chinchetas que caen en el mapa grande del pasaporte (provisional).',
  vuelta_mundo: '«La vuelta al mundo» al abrirla: el número de km que sube hasta el total, con un tic cada vez y un brillo al llegar (provisional).',
  nivel: '«¡Subes de nivel!»: tics mientras la barra se llena, un vuuush cuando la estrella baja y un clic y un brillo cuando entra el nivel nuevo (provisional).',
  rango: '«Ahora eres…» (cambio de rango): tres latidos mientras el marco viejo tiembla, un vuuush al darse la vuelta, un estallido con el fogonazo y un brillo con el marco nuevo (provisional).',
  oculto_brilla: '«Un Dorado anda cerca» (a 300 m): una vez al salir la tarjeta, un latido suave y un brillo pequeño (provisional).',
  oculto_mas_cerca: 'El Dorado «¡Está aquí al lado!»: una vez, dos latidos y un brillo más fuerte (provisional).',
  dorado: 'Un Dorado encontrado: un vuuush mientras baja el escudo, un estallido suave al asentarse y un brillo con el título (provisional).',
  coleccion_dorados: 'La colección oculta de los Dorados: un toque por cada escudo que cae, un redoble hasta el estallido y el golpe del premio, y un brillo con los textos (provisional).',
  vuelta_viaje: '«La vuelta al mundo» al cerrar el viaje: tics mientras suben los km y un brillo al acabar (provisional).',
  aviso_abajo: 'El aviso de abajo con [Deshacer]: un toque suave (provisional; aún no suena en la app).',
  aviso_arriba: 'El aviso de arriba: un brillo pequeño (provisional; aún no suena en la app).',
  hoja_visto: 'La hoja de abajo que sube (Visto, cámara): un vuuush corto (provisional). (V92) Suena al subir cualquier hoja de abajo del Visto y de la cámara.',
  sorteo: 'El billete del sorteo, que gira y brilla: un toque al abrir la página del sorteo y dos brillos (provisional).',
  exclusivo_fundador: 'Viajero fundador: el borde se completa y se enciende la estrella: un vuuush, un toque y un brillo (provisional).',
  exclusivo_cero: 'Edición Cero: el círculo, el 0, «EDICIÓN», «CERO» y la estrella: tres toques y un brillo (provisional).',
  exclusivo_huellas: 'Primeras huellas: la gema se forma por partes y se dibujan los monumentos: toques cortos, un vuuush y un brillo con la chapa del número (provisional).',
  exclusivo_anio: 'La edición del año: las partes del borde, el destino con su año grabado y el icono central: un vuuush, un toque y dos brillos (provisional).',
  tiempo_lluvia: 'El aviso de lluvia: cuatro gotas suaves (provisional).',
  tiempo_nubes: 'El aviso de las nubes: un vuuush muy suave (provisional).',
  tiempo_viento: 'El aviso del viento: un vuuush y un brillo muy suave (provisional).',
  mensaje_suave: 'Un mensaje del compañero que sugiere algo en medio del día: un toque y un brillo muy suaves (provisional).',
  mensaje_urgente: 'Un aviso urgente (retraso, entrada en peligro, ya no llegas, el vuelo): tres toques y un clic, se nota más (provisional).',
  notificacion: 'La notificación con el móvil bloqueado (para la app de las tiendas; la web usa el sonido del móvil): un toque y un brillo (provisional).',
  vuelo: 'Lo ganado que vuela al botón o al Perfil: un vuuush de lo que dura el vuelo.',
  escena: 'Las escenas de cada sitio (Roma y Lanzarote): un redoble que sube y el golpe del premio cuando estalla la luz, y un clic y un brillo cuando entran el emblema y su nombre.',
  fuegos: 'Los fuegos: el golpe del premio al estallar y dos brillos que caen detrás.',
  sello_pasaporte: 'El sello del pasaporte: baja con un vuuush y estampa con un clic y un brillo cuando toca la hoja.',
  apertura: 'La apertura: la firma de la app, que cae cuando la estrella salta sobre la I (en la web no suena: el navegador no deja antes del primer toque).',
  medalla_bronce: 'La medalla de bronce: redoble hasta que entra el sello nuevo y golpe al asentarse (el más suave).',
  medalla_plata: 'La medalla de plata: redoble mientras gira y golpe al parar (suena a más que el bronce).',
  medalla_oro: 'La medalla de oro: redoble mientras gira y golpe al parar (suena a más que la plata).',
  medalla_diamante: 'La medalla de diamante: redoble mientras gira y golpe al parar (el más rico).',
}

/** Las animaciones de la lista de la V29 que NO tienen partitura todavía (se dice en el repaso): sus tiempos viven en CSS dentro de cada escena y habría que sacarlos a `tiempos.ts` uno a uno. */
export const SIN_PARTITURA: string[] = []
