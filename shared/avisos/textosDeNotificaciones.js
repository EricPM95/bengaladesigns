/**
 * LOS TEXTOS DE LAS NOTIFICACIONES CON EL MÓVIL BLOQUEADO (V94a), en UN solo sitio. Salen de `docs/GUIA_DEL_COMPANERO.md` (§1.16: un título con el dato y UNA frase corta que invita a entrar, 100 letras como
 * mucho, sin ganchos; §2 y §3 para cada momento). Aquí no se inventa ninguna frase. Cada momento tiene su versión de una persona y de grupo (`grupo` = hay más personas unidas al viaje).
 * JS puro (sin red ni disco): los nombres de los sitios llegan ya con su artículo. Sin dato, no se dice.
 */

export const MAX_LETRAS = 100
/** Se rellena al mandar el aviso, con el nombre de quien lo recibe; sin nombre, se quita (con su coma). */
export const HUECO_NOMBRE = '{nombre}'

const g = (grupo, plural, singular) => (grupo ? plural : singular)
/** La primera frase que cabe en 100 letras (van de la más completa a la más corta). */
const cabe = (...opciones) => {
  const validas = opciones.filter(Boolean)
  return validas.find((t) => t.length <= MAX_LETRAS) ?? validas[validas.length - 1] ?? ''
}
const unirY = (n) => (n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`)
/** `{ de, a, el, por }` de un sitio: «del Coliseo», «al Coliseo», «el Coliseo». */
const puntual = (grupo) => `Allí son muy puntuales: si ${g(grupo, 'salís', 'sales')} ya, ${g(grupo, 'llegáis', 'llegas')} con calma.`
const salYa = (grupo) => `si ${g(grupo, 'salís', 'sales')} ya, ${g(grupo, 'llegáis', 'llegas')} con calma.`
const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1)

/* ---------------------------------------------------------------- §2.1 Buenos días */
const SALUDOS = [
  (de, a) => `¡Vaya día nos espera! Hoy, ${de} ${a}.`,
  (de, a) => `¡Qué día tenemos por delante! Hoy, ${de} ${a}.`,
  (de, a, destino) => `Hoy ${destino} nos lo pone fácil: ${de} ${a}.`,
]

export const BUENOS_DIAS = {
  titulo: () => `¡Buenos días, ${HUECO_NOMBRE}!`,
  /** El día normal: de la primera a la última parada. `n` = cuántos días normales van antes (para no repetir la frase). */
  normal({ de, a, destino, n }) {
    return cabe(SALUDOS[n % SALUDOS.length](de, a, destino), `Hoy, ${de} ${a}.`, '¡Vaya día nos espera!')
  },
  /** Día tranquilo (3 paradas o menos). `paradas` = los nombres con su artículo; `de`/`a` = primera y última. */
  pocas({ paradas, de, a }) {
    return cabe(`Hoy, sin prisas: ${unirY(paradas)}.`, paradas.length > 1 ? `Hoy, sin prisas: ${de} ${a}.` : null, 'Hoy, sin prisas.')
  },
  primerDia({ destino, primera, por }) {
    return cabe(`¡Primer día en ${destino}! Empezamos ${por ?? `por ${primera}`}.`, `¡Primer día en ${destino}!`)
  },
  /** Lo primero del día es una entrada con hora. */
  reserva(grupo, { sitio, hora, llegada }) {
    return cabe(`Hoy empezamos visitando ${sitio}: tenemos entrada a las ${hora}, así que ${g(grupo, 'llegad', 'llega')} a las ${llegada}.`, `Hoy empezamos visitando ${sitio}: tenemos entrada a las ${hora}.`, `Tenemos entrada a las ${hora}.`)
  },
  excursion(grupo, { lugar, hora }) {
    return cabe(hora ? `Hoy nos vamos a ${lugar}. ${g(grupo, 'Salís', 'Sales')} a las ${hora}.` : null, `Hoy nos vamos a ${lugar}.`, 'Hoy nos vamos de excursión.')
  },
  sinParadas: () => '¡Vaya día nos espera!',
}

/* ---------------------------------------------------------------- §2.2 La llegada */
export const LLEGADA = {
  titulo: (grupo, destino) => `${g(grupo, 'Llegáis', 'Llegas')} a ${destino}`,
  frase(grupo, { destino, primera }) {
    return cabe(primera ? `¡Por fin! ${g(grupo, 'Dejad', 'Deja')} las maletas en el alojamiento y vamos a ver ${primera}.` : null, primera ? `¡Por fin! Vamos a ver ${primera}.` : null, `${g(grupo, 'Os', 'Te')} damos la bienvenida a ${destino}.`)
  },
  /** Aterrizas a las 19:00 o más tarde. */
  tarde: (hayManana) => (hayManana ? 'Hoy toca cenar con calma y recargar pilas: mañana empezamos con fuerza.' : 'Hoy toca cenar con calma y recargar pilas.'),
}

/* ---------------------------------------------------------------- §2.3 La vuelta */
export const VUELTA = {
  titulo: (grupo) => `Hoy ${g(grupo, 'volvéis', 'vuelves')} a casa`,
  frase(grupo, { vuelo, sale, limiteT1, destino }) {
    const tu = g(grupo, 'Vuestro', 'Tu')
    if (vuelo) return cabe(sale ? `${tu} vuelo sale a las ${vuelo}. Si ${g(grupo, 'salís', 'sales')} hacia el aeropuerto a las ${sale}, ${g(grupo, 'llegaréis', 'llegarás')} sin prisas.` : null, `${tu} vuelo sale a las ${vuelo}.`)
    if (limiteT1) return `${g(grupo, 'Devolved', 'Devuelve')} el coche en la T1 antes de las ${limiteT1}.`
    return cabe(`Se acaba el viaje, pero nos llevamos un montón de recuerdos de ${destino}.`, 'Se acaba el viaje, pero nos llevamos un montón de recuerdos.')
  },
  /** Media hora antes de dejar el coche en la T1 (con esa hora) o de salir hacia el aeropuerto. */
  cocheTitulo: (limiteT1) => `El coche, en la T1 antes de las ${limiteT1}`,
  cocheFrase: (grupo) => `En media hora ${g(grupo, 'tenéis', 'tienes')} que dejarlo allí.`,
  salirTitulo: () => 'En media hora, al aeropuerto',
  salirFrase: (grupo, sale) => `Si ${g(grupo, 'salís', 'sales')} a las ${sale}, ${g(grupo, 'llegaréis', 'llegarás')} sin prisas.`,
}

/* ---------------------------------------------------------------- §3.9 Antes de una entrada (o un turno) con hora */
const TRANSPORTE = { ferry: 'ferry', tren: 'tren', bus: 'autobús' }
export const TURNO = {
  /** `clase`: 'entrada' (`aSitio` = «al Coliseo») · 'freetour' · 'ferry'|'tren'|'bus' · 'excursion' · 'otra' (`sitio` = «el Coliseo»). */
  titulo(grupo, { clase, aSitio, sitio, hora }) {
    const tu = g(grupo, 'Vuestr', 'Tu')
    const o = grupo ? 'o' : ''
    const a = grupo ? 'a' : ''
    if (clase === 'entrada' && aSitio) return `${tu}${a} entrada ${aSitio}, a las ${hora}`
    if (clase === 'freetour') return `${tu}${o} Free Tour, a las ${hora}`
    if (TRANSPORTE[clase]) return `${tu}${o} ${TRANSPORTE[clase]}, a las ${hora}`
    if (clase === 'excursion') return `${tu}${a} excursión, a las ${hora}`
    return sitio ? `${mayuscula(sitio)}, a las ${hora}` : `${tu}${o} turno, a las ${hora}`
  },
  /** `estricta` solo si lo dicen los datos de puntualidad; `min` solo si el trayecto es de verdad; `justo` = ya no se puede avisar antes (horas de silencio). */
  frase(grupo, { estricta, min, justo }) {
    if (justo) return `Es hora de salir.`
    if (estricta) return puntual(grupo)
    if (min) return `Está a ${min} min: ${salYa(grupo)}`
    return mayuscula(salYa(grupo))
  },
}

/* ---------------------------------------------------------------- §3.5 El atardecer */
export const ATARDECER = {
  titulo: (hora) => `Hoy el sol se pone a las ${hora}`,
  /** Con el sitio ya en la ruta. `enSitio` = «en la Terraza del Pincio». */
  tituloEnRuta: (grupo, enSitio, hora) => {
    const t = `Hoy ${g(grupo, 'veis', 'ves')} el atardecer ${enSitio}`
    return t.length <= 60 ? t : ATARDECER.titulo(hora)
  },
  fraseEnRuta: (grupo) => `${g(grupo, 'Llegad', 'Llega')} un cuarto de hora antes: es cuando más bonito está.`,
  frase({ sitio, pareja }) {
    if (!sitio) return '¿Lo vemos?'
    return cabe(`¿Lo vemos ${pareja ? 'juntos ' : ''}desde ${sitio}?`, `¿Lo vemos desde ${sitio}?`, '¿Lo vemos?')
  },
}

/* ---------------------------------------------------------------- §3.2 El tiempo */
export const LLUVIA_SEGURA_PCT = 70
export const TIEMPO = {
  /** El título de la noche antes. */
  titulo: ({ tipo, segura, conNubes }) => (tipo === 'lluvia' ? (segura ? 'Mañana, previsión de lluvia' : 'Mañana puede llover') : tipo === 'nubes' ? 'Mañana, muchas nubes' : conNubes ? 'Mañana, viento y nubes' : 'Mañana, mucho viento'),
  /**
   * La frase. `cuando` 'hoy' (va en el buenos días) o 'manana'. `momento`: «por la mañana», «por la tarde» o «durante el día».
   * `a` = { tipo, segura, hayAlternativa, sitio (con artículo), seVe, otro, conNubes }
   */
  frase(grupo, cuando, momento, a) {
    const hoy = cuando === 'hoy'
    const dia = hoy ? 'hoy' : 'mañana'
    if (a.tipo === 'lluvia') {
      const rato = hoy ? (momento === 'por la tarde' ? 'esta tarde' : momento === 'por la mañana' ? 'esta mañana' : 'hoy') : momento === 'durante el día' ? 'mañana' : `mañana ${momento}`
      const paraguas = `${g(grupo, 'Llevad', 'Lleva')} paraguas o chubasquero.`
      if (!a.hayAlternativa) return a.segura ? cabe(`La previsión marca lluvia ${rato}. ${paraguas}`) : cabe(`Es posible que ${rato} llueva. ${paraguas}`)
      return a.segura ? cabe(`La previsión marca lluvia ${rato}. ¿${g(grupo, 'Queréis', 'Quieres')} que busquemos otros planes?`, `La previsión marca lluvia ${rato}.`) : cabe(`Parece que ${rato} puede llover. ¿Miramos un plan a cubierto, por si acaso?`, `Parece que ${rato} puede llover.`)
    }
    const alternativo = a.hayAlternativa ? ' ¿Miramos un plan alternativo?' : ''
    if (a.tipo === 'viento' && a.conNubes) return `Parece que ${dia} va a hacer viento y muchas nubes.${alternativo}`
    if (a.tipo === 'viento') {
      const tienes = `${g(grupo, 'Tenéis', 'Tienes')} ${a.sitio} en ${g(grupo, 'vuestra', 'tu')} ruta`
      if (hoy) return cabe(`Parece que hoy va a hacer mucho viento. ${tienes}.`, 'Parece que hoy va a hacer mucho viento.')
      return cabe(`${tienes} y quizás no se disfrute.${alternativo}`, `${tienes} y quizás no se disfrute.`, 'Parece que mañana va a hacer mucho viento.')
    }
    const queSeVe = `es posible que no se vea ${a.seVe || 'nada'} desde ${a.sitio}`
    if (hoy) return cabe(`Hoy hay muchas nubes y ${queSeVe}.`, `${mayuscula(queSeVe)}.`, 'Hoy hay muchas nubes.')
    const pregunta = a.otro ? ` ¿Lo cambiamos por ${a.otro}?` : alternativo
    return cabe(`${mayuscula(queSeVe)}.${pregunta}`, `${mayuscula(queSeVe)}.`, 'Es posible que no se vea nada desde el mirador.')
  },
}

/* ---------------------------------------------------------------- Guardar y mandar (la tabla `avisos_programados` solo tiene `texto`, sin límite de longitud) */
const unaLinea = (t) => String(t ?? '').replace(/\s*[\r\n]+\s*/g, ' ').trim()

/** «título\nfrase» (una persona) y, si en grupo cambia, detrás «\ntítulo\nfrase» (grupo). Así se elige al mandar, con quien esté unido al viaje en ese momento. */
export function codificarAviso(solo, grupo = solo) {
  const a = [unaLinea(solo.titulo), unaLinea(solo.frase)]
  const b = [unaLinea(grupo.titulo), unaLinea(grupo.frase)]
  return (a[0] === b[0] && a[1] === b[1] ? a : [...a, ...b]).join('\n')
}

/** Mete el nombre en el título; sin nombre, se quita el hueco con su coma («¡Buenos días!»). */
export const ponerNombre = (titulo, nombre) => (nombre ? titulo.split(HUECO_NOMBRE).join(nombre) : titulo.split(`, ${HUECO_NOMBRE}`).join('').split(HUECO_NOMBRE).join('').trim())

export const llevaNombre = (texto) => String(texto ?? '').includes(HUECO_NOMBRE)

/** Lo que se manda: { titulo, cuerpo }. Una fila de antes (sin título) da `titulo: null` y se manda como siempre. */
export function descodificarAviso(texto, { grupo = false, nombre = null } = {}) {
  const partes = String(texto ?? '').split('\n')
  if (partes.length < 2) return { titulo: null, cuerpo: String(texto ?? '') }
  const [titulo, cuerpo] = grupo && partes.length >= 4 ? partes.slice(2, 4) : partes.slice(0, 2)
  return { titulo: ponerNombre(titulo, nombre), cuerpo }
}

/* ---------------------------------------------------------------- §1.16b (V94b) Lo que te espera, SOLO si no lo has visto. Los textos son los de la guía. */
const listaCorta = (n) => (n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`)

export const ESPERA = {
  resumenDia: (loGanado) => ({ titulo: 'Ya tienes el resumen de tu día', cuerpo: cabe(loGanado ? `Hoy has conseguido ${loGanado}. ¿Lo vemos?` : null, 'Hoy has conseguido cosas nuevas. ¿Lo vemos?') }),
  /** (V113k) «📖 Tu resumen del viaje está listo» (una de las 6 notificaciones que salen al móvil). */
  resumenViaje: (grupo, { dias, destino }) => ({
    titulo: `${g(grupo, 'Vuestro', 'Tu')} resumen de ${destino} está listo ✨`,
    cuerpo: cabe(dias > 1 ? `Todo lo que ${g(grupo, 'habéis', 'has')} vivido en ${dias} días, en una sola pantalla.` : null, `Todo lo que ${g(grupo, 'habéis', 'has')} vivido, en una sola pantalla.`),
  }),
  // (V117b §2b) 24 h después del resumen: solo el título.
  libro: (destino) => ({ titulo: `Tu viaje a ${destino} merece un libro 📖`, cuerpo: '' }),
  sorpresas: ({ n, destino, quedan }) => ({
    titulo: n === 1 ? `Te queda 1 sorpresa por reclamar en ${destino}` : `Te quedan ${n} sorpresas por reclamar en ${destino}`,
    cuerpo: `Con tus fotos del viaje, en un momento. Quedan ${quedan} días.`,
  }),
  vispera: (grupo, destino) => ({
    titulo: `Mañana empieza ${g(grupo, 'vuestro', 'tu')} viaje a ${destino}`,
    cuerpo: g(grupo, 'Vuestra ruta, vuestras reservas y vuestro compañero ya están listos.', 'Tu ruta, tus reservas y tu compañero ya están listos.'),
  }),
  /** Vuelo y alojamiento (solo a quien hizo el viaje). */
  vueloYAlojamiento({ vuelo, alojamiento, destino, dias }) {
    if (!vuelo && !alojamiento) return null
    const titulo = vuelo && alojamiento ? 'Aún no has guardado tu vuelo ni tu alojamiento' : vuelo ? 'Aún no has guardado tu vuelo' : 'Aún no has guardado tu alojamiento'
    return { titulo, cuerpo: empiezaEn(destino, dias) }
  },
  /** Las entradas y excursiones de la ruta, todas en una. `faltan` = [{ clase: 'entrada'|'excursion', nombre, a }] (`a` = «al Coliseo», «a La Graciosa»). */
  entradas({ faltan, destino, dias }) {
    if (!faltan.length) return null
    if (faltan.length === 1) {
      const [uno] = faltan
      return { titulo: uno.clase === 'excursion' ? `Aún no has guardado tu excursión ${uno.a}` : `Aún no has guardado tu entrada ${uno.a}`, cuerpo: empiezaEn(destino, dias) }
    }
    const nombres = faltan.map((f) => f.nombre)
    return { titulo: `Aún no has guardado ${faltan.length} entradas`, cuerpo: cabe(`${listaCorta(nombres.slice(0, 3))}.`, `${listaCorta(nombres.slice(0, 2))}.`, empiezaEn(destino, dias)) }
  },
  aniversario: (grupo, destino) => ({ titulo: `Hace un año ${g(grupo, 'estabais', 'estabas')} en ${destino}`, cuerpo: `¿Volvemos a verlo? ${g(grupo, 'Vuestras fotos y lo que conseguisteis', 'Tus fotos y lo que conseguiste')}, aquí.` }),
}

/* ---------------------------------------------------------------- (V113j) El regalo del día de prueba: la ventana (R1/R2), la campana (R3) y la notificación (R4). UN solo sitio para los textos.
   El nombre del día va con su número («viernes 1»). Sin palabras con género. */
export const REGALO = {
  /** «🎁 Te regalamos tu primer día con HOY» / «🎁 Te regalamos un día con HOY». Es el título de la campana y de la notificación (esta, SOLO el título). */
  titulo: (primerDia) => `🎁 Te regalamos ${primerDia ? 'tu primer día' : 'un día'} con HOY`,
  /** La línea gris de la campana: «Viernes 1, gratis y completo». `dia` = «viernes 1». */
  campana: (dia) => `${String(dia).charAt(0).toUpperCase()}${String(dia).slice(1)}, gratis y completo`,
  ventana: {
    etiqueta: 'UN REGALO PARA TU VIAJE',
    /** Lo de antes de «HOY, gratis»: «Tu primer día con» / «Un día con». */
    antesDeHoy: (primerDia) => (primerDia ? 'Tu primer día con' : 'Un día con'),
    /** Las partes de «El viernes 1 tienes HOY completo y gratis para que lo pruebes: tu guía del día, parada a parada.» (el día va en negrita y HOY en dorado). */
    cuerpoAntes: 'El',
    cuerpoMedio: 'tienes',
    cuerpoDespues: 'completo y gratis para que lo pruebes: tu guía del día, parada a parada.',
    suave: 'Es tu único día de prueba: úsalo para descubrir cómo funciona HOY y sus recompensas.',
    boton: 'Ver HOY',
  },
}

/* ---------------------------------------------------------------- (V113k) Las otras notificaciones nuevas: exclusivo ganado, plazo de reclamar y «sal ya» a una entrada. UN solo sitio para los textos. Sin palabras con género. */
export const EXCLUSIVO = {
  /** «🏅 Has ganado un emblema exclusivo»: un poco antes de la hora del resumen del día, solo si hay uno por ver. */
  titulo: (n = 1) => (n > 1 ? `🏅 Has ganado ${n} emblemas exclusivos` : '🏅 Has ganado un emblema exclusivo'),
  cuerpo: (grupo) => g(grupo, 'Entrad y miradlo: os está esperando.', 'Entra y míralo: te está esperando.'),
}
export const PLAZO = {
  /** «⏳ Te quedan 15 días para reclamar tus recompensas de Roma» y, a los 5, «⏳ Últimos 5 días para reclamar tus recompensas de Roma». */
  titulo: ({ destino, quedan, ultimos }) => (ultimos ? `⏳ Últimos ${quedan} días para reclamar tus recompensas de ${destino}` : `⏳ Te quedan ${quedan} días para reclamar tus recompensas de ${destino}`),
  cuerpo: 'Con las fotos de tu viaje, en un momento.',
}
/* ---------------------------------------------------------------- (V113t) La 7.ª notificación al móvil: el día antes de un tramo con billete, si falta alguno del viaje. «Mañana vuelas · Falta el billete de Marta». Sin palabras con género. */
export const BILLETE = {
  /** El título según el medio del tramo. */
  titulo: (medio) => (medio === 'tren' ? '🚆 Mañana viajas en tren' : medio === 'bus' ? '🚌 Mañana viajas en autobús' : medio === 'ferry' ? '⛴️ Mañana navegas' : 'Mañana vuelas ✈️'),
  /** «Falta el billete de Marta» / «Faltan los billetes de Marta y Luis» (los nombres de pila). */
  cuerpo: (nombres) => {
    const l = (nombres ?? []).filter(Boolean)
    if (l.length === 0) return ''
    if (l.length === 1) return `Falta el billete de ${l[0]}`
    return `Faltan los billetes de ${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`
  },
  /** La campana, cuando alguien sube el billete de otra persona: «Luis ha subido tu billete · Revísalo». */
  subido: (quien) => `${quien} ha subido tu billete`,
  subidoLinea: 'Revísalo',
}
export const SAL_YA = {
  /** «🎟️ Sal ya para llegar a tu entrada de las 17:00 en el Coliseo». `enSitio` = «en el Coliseo» (con su artículo). */
  titulo: (grupo, { hora, enSitio }) => `🎟️ ${g(grupo, 'Salid ya para llegar a vuestra', 'Sal ya para llegar a tu')} entrada de las ${hora}${enSitio ? ` ${enSitio}` : ''}`,
  /** `estricta` solo si lo dicen los datos de puntualidad; `min` solo si el trayecto es de verdad; `justo` = ya no se puede avisar antes (horas de silencio). */
  frase(grupo, { estricta, min, justo }) {
    if (justo) return 'Es hora de salir.'
    if (estricta) return puntual(grupo)
    if (min) return `Está a ${min} min: ${salYa(grupo)}`
    return mayuscula(salYa(grupo))
  },
}

function empiezaEn(destino, dias) {
  return dias === 1 ? `Tu viaje a ${destino} empieza mañana.` : `Tu viaje a ${destino} empieza en ${dias} días.`
}

/* ---------------------------------------------------------------- §3.11 (V104e) «¿Qué te ha parecido…?» con la app CERRADA
   Como mucho 1 al día (dentro de las 3 preguntas del día), unos 10 minutos después de [He terminado], solo si la app está cerrada y el corazón aún no está lleno. Lleva el botón «❤ Me ha gustado», que da el «me gusta» sin abrir la app
   (Android y ordenador; el iPhone no enseña botones en las notificaciones: el toque abre la app con la tarjeta). El texto de la tarjeta de HOY es el de `src/lib/textosCompanero.ts` › ME_GUSTA; aquí, el de la notificación. */
export const ME_GUSTA = {
  boton: '❤ Me ha gustado',
  accion: 'megusta',
  /** `sitio` ya con su artículo («el Coliseo»); `restaurante` = una comida. `plural`: «los Jameos». Una persona o grupo. */
  titulo: (grupo, sitio, { restaurante = false, plural = false } = {}) => (restaurante ? `¿Qué tal en ${sitio}?` : `¿Qué ${g(grupo, 'os', 'te')} ${plural ? 'han' : 'ha'} parecido ${sitio}?`),
  cuerpo: 'Tu corazón ayuda a otros viajeros a elegir.',
}

/** Lo que manda el servidor: título, frase, el botón y a qué sitio va el «me gusta». Nunca más de `MAX_LETRAS` en la frase. */
export function avisoDeMeGusta(grupo, { sitio, destino, nombre, restaurante = false, plural = false }) {
  return {
    titulo: ME_GUSTA.titulo(grupo, sitio, { restaurante, plural }),
    cuerpo: ME_GUSTA.cuerpo,
    tag: `gusta:${destino}:${nombre}`,
    acciones: [{ action: ME_GUSTA.accion, title: ME_GUSTA.boton }],
    megusta: { destino, sitio: nombre },
  }
}
