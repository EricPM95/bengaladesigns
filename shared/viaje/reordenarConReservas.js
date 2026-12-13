// (V100e, respuestas 5 y 8 de Eric) Un día que tiene una hora reservada se vuelve a ordenar alrededor de ella: la reserva a su hora, los grupos juntos, el acceso justo antes de su monumento y nada
// desaparece (solo cambian el orden y las horas). Regla común de TODOS los destinos: lo propio de cada uno (grupos, accesos, tiempos a pie o en coche, horarios) llega como dato.
// Puro: sin red, sin React. Minutos desde las 00:00.

const COMIDA_MIN = 75
const REDONDEO = 5
// (V103f, Eric) Una entrada reservada a última hora de la tarde y apartada de lo demás REMATA el día: nada de ir a media tarde y volver a donde se estaba.
const LEJOS_MIN = 10
const VOLVER_COSTE = 400
const arriba = (m) => Math.ceil(m / REDONDEO) * REDONDEO
const cerca = (m) => Math.round(m / REDONDEO) * REDONDEO

/**
 * ¿El día se lee mal tal como está? (horas hacia atrás, una visita que se monta con una hora fija, o el acceso / grupo de una hora fija separado de ella).
 * paradas: [{ id, nombre, t, dur, fija }] en su orden.
 */
export function diaDesordenado(paradas, { grupos = [], accesos = [] } = {}) {
  const conHora = paradas.filter((p) => p.t != null)
  for (let i = 1; i < conHora.length; i++) {
    const a = conHora[i - 1]
    const b = conHora[i]
    if (b.t < a.t) return true
    if ((a.fija || b.fija) && !(a.fija && b.fija) && a.t + a.dur > b.t + REDONDEO) return true
  }
  const indice = new Map(paradas.map((p, i) => [p.nombre, i]))
  for (const [i, p] of paradas.entries()) {
    if (!p.fija) continue
    const suyos = accesos.filter(([, monumento]) => monumento === p.nombre).map(([acceso]) => indice.get(acceso)).filter((x) => x != null && !paradas[x].fija)
    if (suyos.length > 0 && !suyos.includes(i - 1)) return true
    for (const grupo of grupos) {
      if (!grupo.order.includes(p.nombre)) continue
      const sitios = grupo.order.map((n) => indice.get(n)).filter((x) => x != null)
      if (sitios.length > 1 && Math.max(...sitios) - Math.min(...sitios) !== sitios.length - 1) return true
    }
  }
  return false
}

/** Los bloques que se mueven juntos. Cada bloque: { items, fija: índice de la hora fija dentro de él o -1 }. */
function armarBloques(paradas, { grupos, accesos, juntas, distancia, inicio, traslado }) {
  const porNombre = new Map(paradas.map((p) => [p.nombre, p]))
  const usadas = new Set()
  const libre = (p) => p && !p.fija && !p.llegada && !usadas.has(p.id)
  const toma = (p) => { usadas.add(p.id); return p }
  const bloques = []
  for (const p of paradas.filter((x) => x.llegada)) bloques.push({ items: [toma(p)], fija: -1, llegada: true })
  // (Dos reservas a la misma hora: primero la que tiene acceso, y las dos en el mismo bloque para no meterse entre el acceso y su monumento.)
  const conAcceso = (f) => (accesos.some(([a, m]) => m === f.nombre && porNombre.has(a)) ? 0 : 1)
  for (const f of paradas.filter((x) => x.fija && !x.llegada).sort((a, b) => a.t - b.t || conAcceso(a) - conAcceso(b))) {
    toma(f)
    const acceso = accesos.filter(([, m]) => m === f.nombre).map(([a]) => porNombre.get(a)).filter(libre).sort((a, b) => distancia(a, f) - distancia(b, f))[0] ?? null
    if (acceso) toma(acceso)
    const pre = []
    const post = []
    for (const grupo of [...juntas, ...grupos]) {
      if (!grupo.order.includes(f.nombre)) continue
      const orden = f.t >= 14 * 60 && grupo.order_evening ? grupo.order_evening : grupo.order
      const donde = orden.indexOf(f.nombre)
      for (const [i, nombre] of orden.entries()) {
        const p = porNombre.get(nombre)
        if (!libre(p)) continue
        ;(i < donde ? pre : post).push(toma(p))
      }
    }
    // Lo que va antes tiene que caber antes de la hora (los Museos no caben antes de una Basílica reservada a las 9:00): si no, va después. El acceso va siempre justo antes.
    const empieza = () => {
      let t = f.t
      let siguiente = f
      for (const p of [...pre, ...(acceso ? [acceso] : [])].reverse()) { t -= p.dur + traslado(p, siguiente); siguiente = p }
      return t
    }
    while (pre.length > 0 && empieza() < Math.min(inicio, 8 * 60 + 30)) post.unshift(pre.shift())
    const antes = [...pre, ...(acceso ? [acceso] : [])]
    const gemelo = bloques.find((b) => b.fija >= 0 && b.items[b.fija].t === f.t)
    if (gemelo) gemelo.items.splice(gemelo.fija + 1, 0, ...antes, f, ...post)
    else bloques.push({ items: [...antes, f, ...post], fija: antes.length })
  }
  for (const p of paradas) {
    if (usadas.has(p.id)) continue
    const grupo = grupos.find((g) => g.order.includes(p.nombre) && g.order.filter((n) => libre(porNombre.get(n))).length > 1)
    if (grupo) {
      const miembros = grupo.order.map((n) => porNombre.get(n)).filter(libre)
      const indices = miembros.map((m) => paradas.indexOf(m)).sort((a, b) => a - b)
      const yaJuntos = indices[indices.length - 1] - indices[0] === indices.length - 1
      const items = yaJuntos ? indices.map((i) => paradas[i]) : miembros
      items.forEach(toma)
      bloques.push({ items, fija: -1 })
      continue
    }
    // Un acceso que ya iba justo antes de su monumento no se separa de él.
    const i = paradas.indexOf(p)
    const sig = paradas[i + 1]
    if (libre(sig) && accesos.some(([a, m]) => a === p.nombre && m === sig.nombre)) {
      bloques.push({ items: [toma(p), toma(sig)], fija: -1 })
      continue
    }
    bloques.push({ items: [toma(p)], fija: -1 })
  }
  return bloques
}

/** Pone horas a una secuencia de bloques y dice cuánto «cuesta». */
function simular(secuencia, { traslado, inicio, comida, fin, base }) {
  let t = inicio
  let previa = null
  let coste = 0
  let andado = 0
  let cerradas = 0
  let retraso = 0
  let comido = !comida
  let comidaT = null
  const horas = new Map()
  const comer = (desde, hasta = null) => {
    comidaT = Math.max(desde, comida.t)
    if (hasta != null) comidaT = Math.max(desde, Math.min(comidaT, hasta - COMIDA_MIN))
    comidaT = arriba(comidaT)
    comido = true
    return comidaT + COMIDA_MIN
  }
  /** La hora a la que hay que estar ya en el bloque de la siguiente reserva. */
  const necesidad = (bloque) => {
    let n = bloque.items[bloque.fija].t
    for (let i = bloque.fija - 1; i >= 0; i--) n -= bloque.items[i].dur + traslado(bloque.items[i], bloque.items[i + 1])
    return cerca(n)
  }
  const poner = (p, leg) => {
    let empieza = arriba(t + leg)
    if (p.abre != null && empieza < p.abre) { coste += (p.abre - empieza) * 0.5; empieza = p.abre }
    // (V103f) Con el horario partido (una iglesia que cierra a mediodía), la visita cabe entera en uno de sus tramos: se espera al siguiente.
    if (p.tramos?.length > 1) {
      const tramo = p.tramos.find((x) => Math.max(empieza, x.abre) + p.dur <= x.cierra)
      if (!tramo) cerradas++, coste += 3000
      else if (tramo.abre > empieza) { coste += (tramo.abre - empieza) * 0.5; empieza = tramo.abre }
    }
    if (p.cierra != null && empieza + p.dur > p.cierra) { cerradas++; coste += 3000 + (empieza + p.dur - p.cierra) * 10 }
    // De noche, mejor nada de lo que se visita de día.
    coste += Math.max(0, empieza + p.dur - (20 * 60 + 30)) * 4
    horas.set(p.id, empieza)
    t = empieza + p.dur
  }
  for (const [n, bloque] of secuencia.entries()) {
    const primera = bloque.items[0]
    // (Tras una reserva, al menos 10 min para salir: como al ponerle la hora.)
    const leg = previa ? Math.max(traslado(previa, primera), previa.fija ? 10 : 0) : 0
    andado += leg
    if (bloque.fija >= 0) {
      const f = bloque.items[bloque.fija]
      const necesita = necesidad(bloque)
      if (!comido && necesita >= 13 * 60 && necesita - (comida.t - 30) >= COMIDA_MIN && necesita - (t + leg) >= COMIDA_MIN) t = comer(t, necesita - leg)
      const llega = t + leg
      let cursor = necesita
      if (llega > necesita + REDONDEO) {
        // No se llega: la hora reservada no se mueve; lo de delante se lee antes y cuesta mucho.
        if (previa) retraso += llega - necesita
        coste += (llega - necesita) * 100
      // (También si la hora reservada abre el día: si no, ponerla la primera salía gratis y lo que cabía por la mañana se iba a la tarde.)
      } else coste += Math.max(0, necesita - llega) * 0.3
      for (let i = 0; i < bloque.fija; i++) {
        const p = bloque.items[i]
        if (i > 0) cursor += traslado(bloque.items[i - 1], p)
        horas.set(p.id, cerca(cursor))
        cursor += p.dur
      }
      horas.set(f.id, f.t)
      // Dos reservas que se montan: ninguna se pierde ni cambia de hora.
      if (t > f.t && bloque.fija === 0) coste += (t - f.t) * 100
      t = Math.max(t, f.t + f.dur)
      for (let i = bloque.fija + 1; i < bloque.items.length; i++) {
        const tramo = Math.max(traslado(bloque.items[i - 1], bloque.items[i]), bloque.items[i - 1].fija ? 10 : 0)
        andado += tramo
        const p = bloque.items[i]
        if (p.fija) { horas.set(p.id, p.t); t = Math.max(t, p.t + p.dur) } else poner(p, tramo)
      }
    } else {
      const dura = bloque.items.reduce((n, p) => n + p.dur, 0)
      // Se come antes de este bloque si ya es la hora, si con él se pasaría de las 15:00 o si después ya no quedaría hueco antes de la siguiente reserva.
      const reserva = secuencia.slice(n + 1).find((b) => b.fija >= 0)
      const sinHueco = reserva && necesidad(reserva) >= 14 * 60 && t + leg + dura + COMIDA_MIN > necesidad(reserva)
      if (!comido && t >= 11 * 60 + 45 && (t + leg >= comida.t - 15 || t + leg + dura > 15 * 60 || sinHueco)) t = comer(t)
      for (const [i, p] of bloque.items.entries()) {
        const tramo = i === 0 ? leg : traslado(bloque.items[i - 1], p)
        if (i > 0) andado += tramo
        if (bloque.llegada) { horas.set(p.id, p.t); t = Math.max(t, p.t + p.dur) } else poner(p, tramo)
      }
    }
    previa = bloque.items[bloque.items.length - 1]
  }
  if (!comido) comer(t)
  // (V103f) Lo que, después de la reserva que remata el día, obliga a volver a la zona de antes (a LEJOS_MIN o más de la reserva y más cerca de algo ya visto que de ella).
  let vueltas = 0
  const seguidas = secuencia.flatMap((b) => b.items)
  for (const [i, f] of seguidas.entries()) {
    if (!f.remata) continue
    for (const p of seguidas.slice(i + 1)) {
      const hasta = traslado(f, p)
      // (El atardecer va a la hora del sol: ese no se puede adelantar.)
      if (!p.fija && !p.sol && hasta >= LEJOS_MIN && seguidas.slice(0, i).some((antes) => !antes.fija && traslado(antes, p) < hasta)) vueltas++
    }
  }
  coste += vueltas * VOLVER_COSTE
  if (comida) coste += Math.max(0, comidaT - (15 * 60)) * 15 + Math.max(0, 12 * 60 - comidaT) * 5
  coste += andado * 3 + Math.max(0, t - fin) * 20
  // Lo que ya estaba en un orden se queda en ese orden si da igual.
  const orden = secuencia.flatMap((b) => b.items.map((p) => base.get(p.id)))
  for (let i = 0; i < orden.length; i++) for (let j = i + 1; j < orden.length; j++) if (orden[i] > orden[j]) coste += 1
  return { coste, horas, comidaT, acaba: t, cerradas, retraso, vueltas }
}

/**
 * Reordena un día alrededor de sus horas fijas.
 * paradas: [{ id, nombre, t, dur, fija, abre, cierra, llegada, punto }] en el orden que tenía el día; `t` de una fija es su hora reservada.
 * traslado(a, b): minutos de una parada a la siguiente (a pie o en coche, según el destino).
 * `remata` en una fija (V103f): el día acaba ahí; lo que obligaría a volver a la zona de antes va delante de ella.
 * juntas: sitios que cubre una misma entrada ([{ order: [nombres] }]).
 * Devuelve { orden: [ids], horas: Map(id → min), comidaT } o null si no hay ninguna hora fija.
 */
export function reordenarAlrededorDeReservas(datos) {
  const { paradas, fin = 21 * 60 } = datos
  if (!paradas.some((p) => p.fija)) return null
  const sueltas = paradas.filter((p) => !p.fija && p.t != null).map((p) => p.t)
  const inicio = datos.inicio ?? (sueltas.length > 0 ? Math.min(...sueltas) : Math.min(9 * 60, ...paradas.filter((p) => p.fija).map((p) => p.t)))
  // Si con las visitas enteras el día no cabe (acaba tarde o algo cierra antes), se acortan (nunca la reservada); no se quita ninguna.
  let mejor = null
  for (const factor of [1, 0.85, 0.7, 0.55, 0.45]) {
    const cortas = paradas.map((p) => (p.fija || p.llegada || factor === 1 ? p : { ...p, dur: Math.max(Math.min(p.dur, 15), Math.round((p.dur * factor) / 5) * 5) }))
    const plan = ordenar({ ...datos, paradas: cortas, inicio, fin })
    const ultimaFija = Math.max(...paradas.filter((p) => p.fija).map((p) => p.t + p.dur))
    const sobra = Math.max(0, plan.acaba - Math.max(20 * 60 + 45, ultimaFija, (datos.acababa ?? 0) + 30))
    // (V103f) Si con las visitas enteras no cabe todo antes de la reserva que remata el día, también se prueba acortando.
    const nota = plan.cerradas * 100000 + plan.retraso * 100 + plan.vueltas * VOLVER_COSTE + sobra
    if (!mejor || nota < mejor.nota) mejor = { ...plan, nota, duraciones: new Map(cortas.map((p) => [p.id, p.dur])) }
    if (nota === 0) break
  }
  return mejor
}

function ordenar({ paradas, grupos = [], accesos = [], juntas = [], traslado, distancia = traslado, comida = null, fin, inicio }) {
  const base = new Map(paradas.map((p, i) => [p.id, i]))
  const bloques = armarBloques(paradas, { grupos, accesos, juntas, distancia, inicio, traslado })
  const ctx = { traslado, inicio, comida, fin, base }
  const llegada = bloques.filter((b) => b.llegada)
  const fijos = bloques.filter((b) => !b.llegada && b.fija >= 0)
  const libres = bloques.filter((b) => !b.llegada && b.fija < 0).sort((a, b) => base.get(a.items[0].id) - base.get(b.items[0].id))
  const coste = (secuencia) => simular([...llegada, ...secuencia], ctx).coste
  // Las libres en su orden y cada hora fija donde mejor entra; después se prueba a mover o cambiar bloques mientras mejore.
  let secuencia = [...libres]
  for (const f of fijos) {
    let mejor = null
    for (let i = 0; i <= secuencia.length; i++) {
      const prueba = [...secuencia.slice(0, i), f, ...secuencia.slice(i)]
      const c = coste(prueba)
      if (!mejor || c < mejor.c) mejor = { c, prueba }
    }
    secuencia = mejor.prueba
  }
  let actual = coste(secuencia)
  const probar = (prueba) => {
    const c = coste(prueba)
    if (c >= actual - 0.5) return false
    actual = c
    secuencia = prueba
    return true
  }
  for (let vuelta = 0; vuelta < 12; vuelta++) {
    let cambiado = false
    // Mover un trozo de 1 a 4 bloques (derecho o del revés) y cambiar dos entre sí.
    for (let largo = 1; largo <= 4; largo++) {
      for (let i = 0; i + largo <= secuencia.length; i++) {
        for (let j = 0; j <= secuencia.length - largo; j++) {
          const resto = [...secuencia]
          const trozo = resto.splice(i, largo)
          if (probar([...resto.slice(0, j), ...trozo, ...resto.slice(j)])) cambiado = true
          else if (largo > 1 && probar([...resto.slice(0, j), ...trozo.reverse(), ...resto.slice(j)])) cambiado = true
        }
      }
    }
    for (let i = 0; i < secuencia.length; i++) {
      for (let j = i + 1; j < secuencia.length; j++) {
        const cambiada = [...secuencia]
        ;[cambiada[i], cambiada[j]] = [cambiada[j], cambiada[i]]
        if (probar(cambiada)) cambiado = true
      }
    }
    if (!cambiado) break
  }
  const final = simular([...llegada, ...secuencia], ctx)
  // Dos horas fijas que se montan: se leen por orden de hora.
  const orden = [...llegada, ...secuencia].flatMap((b) => b.items.map((p) => p.id)).sort((a, b) => final.horas.get(a) - final.horas.get(b))
  return { orden, horas: final.horas, comidaT: final.comidaT, acaba: final.acaba, cerradas: final.cerradas, retraso: final.retraso, vueltas: final.vueltas }
}
