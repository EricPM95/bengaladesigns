/**
 * LA BASE DE DATOS DE LOS LOGROS CON SUPABASE (Tanda 8A): el `repo` que usa server/logros/servicio.js, con el cliente de la clave de servicio.
 * La prueba usa otro `repo` (de PGlite) con la misma forma, así la lógica del servicio se prueba entera sobre las migraciones de verdad.
 * Un error de Postgrest nunca se traga: se lanza (el cliente de Supabase no lanza solo).
 */

const ok = (resultado, donde) => {
  if (resultado.error) throw new Error(`${donde}: ${resultado.error.message}`)
  return resultado.data
}

/** (V26) La última ruta bajada de cada viaje, con su sello (`updated_at`): solo se vuelve a bajar si cambia. Vive en la memoria del servidor (una instancia caliente la conserva entre llamadas). */
const cacheDeViajes = new Map()
/** (V26) Las direcciones firmadas de las fotos de los logros (id de foto → dirección y cuándo caduca). */
const cacheDeFotos = new Map()
const MAXIMO_DE_VIAJES_EN_MEMORIA = 150
/**
 * Por si algo cambió el viaje sin tocar `updated_at`: pasado este tiempo se vuelve a bajar entero.
 * (Finde, paso 5) ANTES 15 minutos: con «cerca de aquí» cada 75 s en HOY (8 h), la ruta ENTERA se bajaba ~32 veces al día por viajero (medido con el reloj avanzando: 6 MB al día con una ruta de 200 KB).
 * Todo guardado del viaje pone `updated_at` (la app lo manda en cada escritura; el sello de la app ya caduca a las 3 h por lo mismo), así que 3 horas basta: ≈ 3 bajadas en 8 h.
 */
const EDAD_MAXIMA_DE_UN_VIAJE_MS = 3 * 60 * 60 * 1000
/** Para las pruebas: vacía la memoria de rutas. */
export const olvidarViajesEnMemoria = () => cacheDeViajes.clear()

export function repoSupabase(admin, { destinosConPionero = [] } = {}) {
  let sinFuncionDeTres = false // (V97a) la migración V97a aún no está aplicada
  // (V97b) Los ids de las cuentas de administrador: `LOGROS_ADMIN_IDS` tal cual + los correos de `LOGROS_ADMIN_EMAILS` convertidos a id con Supabase Auth.
  // CADA CUÁNTO: solo si hay correos en la variable, y la respuesta se guarda en la memoria del servidor 10 minutos (≈ 6 consultas por hora y instancia, y solo cuando alguien abre su lista de logros con Primeras huellas por mirar).
  // CUÁNTO BAJA: 1 página de Auth (hasta 1.000 cuentas, ~0,3 KB cada una en la respuesta del servicio, entre servidor y Supabase; hasta 3 páginas, y se para en cuanto aparecen todos los correos). Al móvil no llega nada.
  // Sin variables, no consulta nada; si Auth falla, usa solo los ids (y no rompe nada).
  let adminsEnMemoria = null
  const idsDeAdministradores = async () => {
    const env = process.env
    const ids = String(env.LOGROS_ADMIN_IDS ?? '').split(',').map((x) => x.trim()).filter(Boolean)
    const correos = String(env.LOGROS_ADMIN_EMAILS ?? '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean)
    if (correos.length === 0) return ids
    const clave = correos.join(',')
    if (adminsEnMemoria && adminsEnMemoria.clave === clave && Date.now() - adminsEnMemoria.en < 10 * 60 * 1000) return [...new Set([...ids, ...adminsEnMemoria.ids])]
    const deCorreos = new Set()
    try {
      for (let pagina = 1; pagina <= 3 && deCorreos.size < correos.length; pagina++) {
        const { data, error } = await admin.auth.admin.listUsers({ page: pagina, perPage: 1000 })
        if (error) throw new Error(error.message)
        for (const u of data?.users ?? []) if (correos.includes(String(u.email ?? '').toLowerCase()) && u.is_anonymous !== true) deCorreos.add(u.id)
        if ((data?.users ?? []).length < 1000) break
      }
      adminsEnMemoria = { clave, en: Date.now(), ids: [...deCorreos] }
    } catch {
      return ids // Auth no contesta: solo los ids, y se vuelve a intentar la próxima vez
    }
    return [...new Set([...ids, ...deCorreos])]
  }
  return {
    async hechosDe(userId) {
      return ok(await admin.from('logro_hechos').select('*').eq('user_id', userId).is('deshecho_en', null), 'hechosDe')
    },
    /** (V7) Los miembros de un viaje compartido (el dueño y los invitados), con cuándo se unieron. */
    async miembrosDe(tripId) {
      // (V15b) `trips` NO tiene `created_at` (solo `updated_at`): pedirla daba «column trips.created_at does not exist» y TODA llamada de «Yo también estaba» acababa en 500 desde la V7. El dueño no lleva fecha de entrada.
      const viaje = ok(await admin.from('trips').select('traveler_id').eq('id', tripId).maybeSingle(), 'miembrosDe(viaje)')
      const otros = ok(await admin.from('trip_members').select('user_id, created_at').eq('trip_id', tripId), 'miembrosDe(miembros)')
      return [...(viaje ? [{ user_id: viaje.traveler_id, desde: null }] : []), ...otros.map((m) => ({ user_id: m.user_id, desde: m.created_at }))]
    },
    /** (V7) El nombre del perfil de cada persona: Map id → nombre. */
    async nombresDe(ids) {
      const filas = ok(await admin.from('travelers').select('id, nombre').in('id', ids), 'nombresDe')
      return new Map(filas.map((f) => [f.id, f.nombre ?? null]))
    },
    /** (V7) Una dirección firmada (1 hora) de una foto del compañero, o null. */
    async fotoUrl(fotoId) {
      // (V26) ANTES se firmaba la foto GRANDE, nueva cada vez, para un cuadrito de 52-150 px: cada vez que se abría una colección, el móvil bajaba entera cada foto de cada sitio. Ahora: la MINIATURA (si la hay),
      // con una firma que dura 6 días y se guarda en memoria (la misma dirección = el móvil no la vuelve a bajar).
      const guardada = cacheDeFotos.get(fotoId)
      if (guardada && guardada.hasta > Date.now() + 24 * 3600 * 1000) return guardada.url
      const f = ok(await admin.from('trip_photos').select('storage_path').eq('id', fotoId).maybeSingle(), 'fotoUrl')
      if (!f?.storage_path) return null
      const mini = f.storage_path.replace(/\.jpe?g$/i, '_min.jpg')
      const r = await admin.storage.from('fotos-viaje').createSignedUrls(mini !== f.storage_path ? [mini, f.storage_path] : [f.storage_path], 6 * 24 * 3600)
      const firmadas = r.data ?? []
      const elegida = firmadas.find((x) => x.path === mini && x.signedUrl && !x.error) ?? firmadas.find((x) => x.path === f.storage_path && x.signedUrl && !x.error)
      const url = elegida?.signedUrl ?? null
      if (url) cacheDeFotos.set(fotoId, { url, hasta: Date.now() + 6 * 24 * 3600 * 1000 })
      if (cacheDeFotos.size > 500) for (const k of [...cacheDeFotos.keys()].slice(0, 100)) cacheDeFotos.delete(k)
      return url
    },
    /** (V16) Los hechos con foto de esta persona que aún NO tienen su foto unida (`foto_id` vacío): { id, instante }. */
    async hechosConFotoSinUnir(userId) {
      return ok(await admin.from('logro_hechos').select('id, instante').eq('user_id', userId).eq('tipo', 'foto').is('foto_id', null).is('deshecho_en', null), 'hechosConFotoSinUnir')
    },
    /** (V16) Las fotos de esta persona con la fecha y hora de cámara que se leyó al subirlas (`trip_photo_meta`): { photo_id, taken_at }. */
    async fotosConFecha(userId) {
      return ok(await admin.from('trip_photo_meta').select('photo_id, taken_at').eq('user_id', userId).not('taken_at', 'is', null), 'fotosConFecha')
    },
    /**
     * (V90 §4) Las fotos de esta persona de unos viajes, con su fecha y su sitio (lo que se leyó al subirlas o la ubicación del móvil al hacerla con la cámara de la app: `trip_photo_meta`): { photo_id, trip_id, taken_at, lat, lng }.
     * Consultas a Supabase: UNA vez por destino nuevo y persona (cuando llega a la app un destino que la persona visitó en una excursión; después queda apuntado y no se vuelve a pedir). Baja unas decenas de filas pequeñas (~100 bytes cada una).
     */
    async fotosDeViajes(userId, tripIds) {
      if (!tripIds?.length) return []
      const fotos = ok(await admin.from('trip_photos').select('id, trip_id').eq('user_id', userId).in('trip_id', tripIds), 'fotosDeViajes')
      if (!fotos.length) return []
      const metas = ok(await admin.from('trip_photo_meta').select('photo_id, taken_at, lat, lng').eq('user_id', userId).in('photo_id', fotos.map((f) => f.id)), 'fotosDeViajes')
      const viaje = new Map(fotos.map((f) => [f.id, f.trip_id]))
      return metas.map((m) => ({ ...m, trip_id: viaje.get(m.photo_id) }))
    },
    /** (V16) Une una foto a unos hechos de esta persona (solo los que aún no tienen): devuelve cuántos. */
    async unirFoto(userId, hechoIds, fotoId) {
      const r = ok(await admin.from('logro_hechos').update({ foto_id: fotoId }).eq('user_id', userId).in('id', hechoIds).is('foto_id', null).select('id'), 'unirFoto')
      return r.length
    },
    async insertarHecho(fila) {
      return ok(await admin.from('logro_hechos').insert(fila).select().single(), 'insertarHecho')
    },
    async deshacerHecho(id, cuando) {
      ok(await admin.from('logro_hechos').update({ deshecho_en: cuando }).eq('id', id), 'deshacerHecho')
    },
    async viajesDe(userId) {
      // (V26) ANTES esto bajaba la RUTA ENTERA de cada viaje de la persona (cientos de KB cada uno) en CADA llamada de logros (HOY pregunta cada 45 s: «cerca de aquí», la hoja, las fotos…): era lo que más salía de Supabase.
      // AHORA se pregunta primero solo por lo ligero (id y updated_at: unos 100 bytes por viaje) y la ruta solo se baja si ese viaje cambió (o no se tenía) desde la última vez; el servidor guarda la última en memoria.
      const [propiosR, miembrosR] = await Promise.all([admin.from('trips').select('id, traveler_id, updated_at').eq('traveler_id', userId), admin.from('trip_members').select('trip_id').eq('user_id', userId)])
      const propios = ok(propiosR, 'viajesDe')
      const miembros = ok(miembrosR, 'viajesDe(miembro)')
      const idsAjenos = miembros.map((m) => m.trip_id).filter((id) => !propios.some((p) => p.id === id))
      if (propios.length === 0 && miembros.length === 0) return []
      // Con el Pase Dúo, el viaje es «en pareja» para los dos: hay una invitación con un pase Dúo en ese viaje.
      const [ajenosR, invitacionesR] = await Promise.all([
        idsAjenos.length > 0 ? admin.from('trips').select('id, traveler_id, updated_at').in('id', idsAjenos) : Promise.resolve({ data: [], error: null }),
        admin.from('trip_invitations').select('trip_id, pass_id').in('trip_id', [...propios.map((t) => t.id), ...idsAjenos]).not('pass_id', 'is', null),
      ])
      const ajenos = idsAjenos.length > 0 ? ok(ajenosR, 'viajesDe(ajenos)') : []
      const ligeros = [...propios, ...ajenos]
      if (ligeros.length === 0) return []
      const ahoraMs = Date.now()
      const faltan = ligeros.filter((t) => {
        const c = cacheDeViajes.get(t.id)
        return !c || c.sello !== `${t.updated_at ?? ''}|${t.traveler_id}` || ahoraMs - c.en > EDAD_MAXIMA_DE_UN_VIAJE_MS
      })
      if (faltan.length > 0) {
        const completas = ok(await admin.from('trips').select('id, route, traveler_id, updated_at').in('id', faltan.map((t) => t.id)), 'viajesDe(rutas)')
        for (const t of completas) cacheDeViajes.set(t.id, { sello: `${t.updated_at ?? ''}|${t.traveler_id}`, en: ahoraMs, fila: { id: t.id, route: t.route, traveler_id: t.traveler_id } })
        if (cacheDeViajes.size > MAXIMO_DE_VIAJES_EN_MEMORIA) for (const clave of [...cacheDeViajes.keys()].slice(0, cacheDeViajes.size - MAXIMO_DE_VIAJES_EN_MEMORIA)) cacheDeViajes.delete(clave)
      }
      const todos = ligeros.map((t) => cacheDeViajes.get(t.id)?.fila).filter(Boolean)
      if (todos.length === 0) return []
      const invitaciones = ok(invitacionesR, 'viajesDe(invitaciones)')
      let duo = new Set()
      if (invitaciones.length > 0) {
        const pases = ok(await admin.from('passes').select('id, tipo').in('id', invitaciones.map((i) => i.pass_id)), 'viajesDe(pases)')
        const duos = new Set(pases.filter((p) => p.tipo === 'duo').map((p) => p.id))
        duo = new Set(invitaciones.filter((i) => duos.has(i.pass_id)).map((i) => i.trip_id))
      }
      return todos.map((t) => ({ ...t, es_duo: duo.has(t.id) }))
    },
    async logrosDe(userId, { ligero = false } = {}) {
      // (Finde, paso 5) La lectura ligera (la de «cerca de aquí», cada 75 s en HOY) solo usa estas 6 columnas (`aItems` y el alias de viajes compartidos); sin `frase`, `detalle`… la fila pesa la mitad.
      // CADA CUÁNTO: con la lectura ligera, cada vez que «cerca» no la tiene guardada (30 s). CUÁNTO BAJA: ≈ 0,1 KB por logro ganado (90 logros ≈ 10 KB; antes ≈ 28 KB).
      const columnas = ligero ? 'logro, escalon, destino, trip_id, ganado_en, animacion_vista' : '*'
      return ok(await admin.from('achievements').select(columnas).eq('user_id', userId), 'logrosDe')
    },
    async insertarLogros(userId, filas) {
      const dedup = [...new Map(filas.map((f) => [`${f.destino}|${f.logro}|${f.escalon}`, f])).values()]
      const datos = ok(
        await admin.from('achievements').upsert(dedup.map((f) => ({ user_id: userId, ...f, escalon: String(f.escalon) })), { onConflict: 'user_id,destino,logro,escalon', ignoreDuplicates: true }).select(),
        'insertarLogros',
      )
      return datos ?? []
    },
    async borrarLogros(userId, claves) {
      for (const c of claves) ok(await admin.from('achievements').delete().eq('user_id', userId).eq('destino', c.destino).eq('logro', c.logro).eq('escalon', String(c.escalon)), 'borrarLogros')
    },
    /**
     * (V39) El país que la persona CONTESTÓ en «¿En qué país vives?» (2 letras, mayúsculas) o null (no contestó, o la 0091 sin aplicar). Para saber qué destinos son «de su país» (la serie «Tu país»).
     * Se hace con cada lectura completa de logros (al recibir un Visto o una foto, o al abrir la pestaña Logros; NO con la de «cerca de aquí» de HOY): 1 fila de ~40 bytes.
     */
    async paisViveDe(userId) {
      const r = await admin.from('viajero_primera_vez').select('pais_vive').eq('user_id', userId).maybeSingle()
      if (r.error) return null // sin la tabla o sin la columna (migración sin aplicar): como si no hubiera contestado
      return /^[A-Z]{2}$/.test(String(r.data?.pais_vive ?? '')) ? r.data.pais_vive : null
    },
    async cuentaDe(userId) {
      // (V117c) Con los sellos estampados (0081; unos 100 bytes por destino). Sin la columna, como antes.
      const conSellos = await admin.from('travelers').select('alta_cuenta, sellos_estampados').eq('id', userId).maybeSingle()
      const viajero = conSellos.error ? ok(await admin.from('travelers').select('alta_cuenta').eq('id', userId).maybeSingle(), 'cuentaDe') : conSellos.data
      const conf = ok(await admin.from('app_config').select('value').eq('key', 'salida_app').maybeSingle(), 'cuentaDe(salida)')
      return { alta_cuenta: viajero?.alta_cuenta ?? null, sellos_estampados: viajero?.sellos_estampados ?? null, salida: conf?.value ? String(conf.value).slice(0, 10) : null }
    },
    /** (V117c) Apunta un sello estampado. Cuándo: una vez por destino en la vida. Baja: 1 fila de 1 columna (~300 bytes). Sin la columna, avisa y sigue. */
    async guardarSello(userId, tripId, entrada) {
      const r = await admin.from('travelers').select('sellos_estampados').eq('id', userId).maybeSingle()
      if (r.error) return console.warn('[logros] sello sin guardar:', r.error.message)
      ok(await admin.from('travelers').update({ sellos_estampados: { ...(r.data?.sellos_estampados ?? {}), [tripId]: entrada } }).eq('id', userId), 'guardarSello')
    },
    async ordenPionero(userId) {
      const salida = {}
      // (V97a) Las cuentas de administrador no ocupan número. Con la migración V97a aplicada, la función acepta la lista de administradores; sin ella (no encuentra `logro_orden_pionero_sin_admins`) se usa la de siempre.
      // El resultado es el mismo para quien no es administrador salvo en el puesto exacto: antes de aplicarla, un administrador delante cuenta; después, no.
      // (V97b) La lista sale de `LOGROS_ADMIN_EMAILS` (la de `rutas.js`, convertida a ids) y, si existe, de `LOGROS_ADMIN_IDS`; sin ninguna de las dos no se excluye a nadie.
      const admins = await idsDeAdministradores()
      for (const d of destinosConPionero) {
        let r = admins.length > 0 && !sinFuncionDeTres ? await admin.rpc('logro_orden_pionero_sin_admins', { p_user: userId, p_destino: d, p_excluir: admins }) : null
        if (r?.error) {
          sinFuncionDeTres = true
          r = null
        }
        r ??= await admin.rpc('logro_orden_pionero', { p_user: userId, p_destino: d })
        if (r.error) throw new Error(`ordenPionero: ${r.error.message}`)
        if (r.data != null) salida[d] = r.data
      }
      return salida
    },
    async probadorDe(userId) {
      const fila = ok(await admin.from('achievements').select('ganado_en').eq('user_id', userId).eq('logro', 'viajero:probador').maybeSingle(), 'probadorDe')
      return fila?.ganado_en ?? null
    },
    /** (V96) El número de Edición Cero de esta persona: su puesto entre las que lo tienen, por el orden en que se dio (la hora; el empate, por id). Sin tabla nueva. Cuándo: al abrir «Todos mis logros» de quien lo tiene y al ganarlo. Baja ≤ 50 filas de 2 columnas (~3 KB). */
    async ordenProbador(userId) {
      const filas = ok(await admin.from('achievements').select('user_id,ganado_en').eq('logro', 'viajero:probador').order('ganado_en', { ascending: true }).order('user_id', { ascending: true }).limit(500), 'ordenProbador')
      const i = (filas ?? []).findIndex((f) => f.user_id === userId)
      return i < 0 ? null : i + 1
    },
    /**
     * (V96) Los exclusivos apagados («Se puede ganar» en el Panel): una fila de `app_config` (key `exclusivos_apagados`, un JSON con los ids apagados). Sin migración (la tabla ya existe desde la 0020).
     * Cuándo: el servidor la guarda en memoria 5 minutos (la lee `cargar` de cada cuenta), así que son ~1 lectura cada 5 min por instancia. Baja 1 fila de ~60 bytes.
     */
    /**
     * (V96b) Las dos de arriba en UNA sola consulta (la primera vuelta de una cuenta no gasta una más): app_config, keys `exclusivos_apagados` y `edicion_del_anio`.
     * Cuándo: ≈ 1 vez cada 5 min por instancia (memoria del servidor). Baja 2 filas de ~100 bytes en total.
     */
    async ajustesDeExclusivos() {
      const filas = ok(await admin.from('app_config').select('key,value').in('key', ['exclusivos_apagados', 'edicion_del_anio']), 'ajustesDeExclusivos') ?? []
      const v = (k) => filas.find((f) => f.key === k)?.value
      return {
        apagados: Array.isArray(v('exclusivos_apagados')) ? v('exclusivos_apagados').map(String) : [],
        ediciones: v('edicion_del_anio') && typeof v('edicion_del_anio') === 'object' && !Array.isArray(v('edicion_del_anio')) ? v('edicion_del_anio') : {},
      }
    },
    async exclusivosApagados() {
      const fila = ok(await admin.from('app_config').select('value').eq('key', 'exclusivos_apagados').maybeSingle(), 'exclusivosApagados')
      return Array.isArray(fila?.value) ? fila.value.map(String) : []
    },
    /**
     * (V96b) El destino de la edición de cada año (Panel › Exclusivos): una fila de `app_config` (key `edicion_del_anio`, JSON { "2027": "roma" }). Sin migración.
     * Cuándo: junto a la de los apagados (memoria del servidor, 5 minutos): ≈ 1 lectura cada 5 min por instancia. Baja 1 fila de ~40 bytes.
     */
    async edicionesDelAnio() {
      const fila = ok(await admin.from('app_config').select('value').eq('key', 'edicion_del_anio').maybeSingle(), 'edicionesDelAnio')
      return fila?.value && typeof fila.value === 'object' && !Array.isArray(fila.value) ? fila.value : {}
    },
    /** (V96b) Guarda el destino de la edición de cada año. Solo la llama el Panel (administradores). */
    async ponerEdicionesDelAnio(mapa) {
      ok(await admin.from('app_config').upsert({ key: 'edicion_del_anio', value: mapa, updated_at: new Date().toISOString() }, { onConflict: 'key' }), 'ponerEdicionesDelAnio')
    },
    /** (V96) Guarda cuáles están apagados. Solo la llama el Panel (administradores). */
    async ponerExclusivosApagados(lista) {
      ok(await admin.from('app_config').upsert({ key: 'exclusivos_apagados', value: [...new Set(lista.map(String))], updated_at: new Date().toISOString() }, { onConflict: 'key' }), 'ponerExclusivosApagados')
    },
    /**
     * (V96) Quién tiene cada exclusivo, por orden. Cuándo: SOLO al abrir la pestaña «Exclusivos» del Panel (un administrador, a mano). Baja como mucho 200 filas de 4 columnas por exclusivo
     * (4 consultas, ~800 filas, ~60 KB en el peor caso; hoy unas decenas) y el total exacto de cada uno. Nada en bucle.
     */
    async exclusivosGanados(logros, maximo) {
      const salida = {}
      for (const e of logros) {
        const r = await admin.from('achievements').select('user_id,destino,escalon,ganado_en', { count: 'exact' }).eq('logro', e.logro).order('ganado_en', { ascending: true }).order('user_id', { ascending: true }).limit(maximo)
        if (r.error) throw new Error(`exclusivosGanados: ${r.error.message}`)
        salida[e.id] = { filas: r.data ?? [], total: r.count ?? (r.data ?? []).length }
      }
      return salida
    },
    /** (V96) Nombre y correo de unas personas (las que salen en la pestaña). Cuándo: al abrir la pestaña. Baja ≤ 1 consulta de `travelers` (≤ 300 filas) y hasta 5 páginas de 1.000 cuentas de Auth (solo las que hacen falta). */
    async personasDe(ids) {
      const unicos = [...new Set(ids.filter(Boolean))].slice(0, 300)
      if (!unicos.length) return []
      const nombres = new Map((ok(await admin.from('travelers').select('id,nombre').in('id', unicos), 'personasDe(nombres)') ?? []).map((t) => [t.id, String(t.nombre ?? '').trim()]))
      const correos = new Map()
      for (let pagina = 1; pagina <= 5 && correos.size < unicos.length; pagina++) {
        const { data, error } = await admin.auth.admin.listUsers({ page: pagina, perPage: 1000 })
        if (error) break
        for (const u of data?.users ?? []) if (unicos.includes(u.id)) correos.set(u.id, u.email ?? '')
        if ((data?.users ?? []).length < 1000) break
      }
      return unicos.map((id) => ({ id, nombre: nombres.get(id) ?? '', email: correos.get(id) ?? '' }))
    },
    /** (V96) Cuántas personas tienen Edición Cero (para el límite de 50 al darla por correo). Cuándo: solo al pulsar el botón del Panel. Baja 0 filas (solo el contador). */
    async contarProbadores() {
      const r = await admin.from('achievements').select('user_id', { count: 'exact', head: true }).eq('logro', 'viajero:probador')
      if (r.error) throw new Error(`contarProbadores: ${r.error.message}`)
      return r.count ?? 0
    },
    async ultimaFrase(userId) {
      const fila = ok(await admin.from('achievements').select('frase').eq('user_id', userId).not('frase', 'is', null).order('ganado_en', { ascending: false }).limit(1).maybeSingle(), 'ultimaFrase')
      return fila?.frase ?? null
    },
    async pasesDe(userId) {
      // Los pases anulados (pago devuelto, migración 0026) ya no valen. Sin la migración aplicada no existe la columna `estado` y valen todos, como antes.
      const traer = async (filtrar, donde) => {
        const conEstado = filtrar(admin.from('passes').select('id, destino, tipo').eq('estado', 'activo'))
        const r = await conEstado
        if (r.error && /estado/.test(r.error.message)) return ok(await filtrar(admin.from('passes').select('id, destino, tipo')), donde)
        return ok(r, donde)
      }
      const propios = await traer((c) => c.or(`comprador_id.eq.${userId},para_id.eq.${userId}`), 'pasesDe')
      const unidos = ok(await admin.from('pass_members').select('pass_id').eq('user_id', userId), 'pasesDe(miembro)')
      let ajenos = []
      if (unidos.length > 0) ajenos = await traer((c) => c.in('id', unidos.map((u) => u.pass_id)), 'pasesDe(ajenos)')
      return [...propios, ...ajenos]
    },
    async pruebaDe(userId) {
      return ok(await admin.from('hoy_prueba').select('*').eq('user_id', userId).maybeSingle(), 'pruebaDe')
    },
    async guardarPrueba(userId, fila) {
      ok(await admin.from('hoy_prueba').upsert({ user_id: userId, ...fila, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }), 'guardarPrueba')
    },
    /** «Verme como viajero sin pase» (0030, Tanda 10B): solo lo escribe la ruta de administrador. Sin la tabla (migración sin aplicar), siempre apagado. */
    async sinPaseDe(userId) {
      const r = await admin.from('admin_sin_pase').select('activo').eq('user_id', userId).maybeSingle()
      return r.error ? false : Boolean(r.data?.activo)
    },
    async ponerSinPase(userId, activo) {
      const r = await admin.from('admin_sin_pase').upsert({ user_id: userId, activo: Boolean(activo), updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
      return r.error ? { ok: false, error: r.error.message } : { ok: true }
    },
    async perfilDe(userId) {
      // `exp_max` (0025): la mayor EXP que ha tenido; sin la migración aplicada, 0 (la EXP se calcula igual, solo que no se guarda el máximo).
      let fila = null
      const r = await admin.from('logro_perfil').select('previos, vitrina, exp_max').eq('user_id', userId).maybeSingle()
      if (r.error && /exp_max/.test(r.error.message)) fila = ok(await admin.from('logro_perfil').select('previos, vitrina').eq('user_id', userId).maybeSingle(), 'perfilDe')
      else fila = ok(r, 'perfilDe')
      return { previos: fila?.previos ?? { paises: [], dias: 0 }, vitrina: fila?.vitrina ?? { baldas: {}, titulo: null }, exp_max: fila?.exp_max ?? 0 }
    },
    async guardarPerfil(userId, parcial) {
      ok(await admin.from('logro_perfil').upsert({ user_id: userId, ...parcial, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }), 'guardarPerfil')
    },
    /** Los amigos que ha invitado esta persona (0025): [{ invitado, creado_en, viaje_acabado_en }]. Sin la migración, ninguno. */
    async referidosDe(userId) {
      const r = await admin.from('logro_referidos').select('invitado_id, creado_en, viaje_acabado_en').eq('invitador_id', userId)
      if (r.error) return []
      return (r.data ?? []).map((x) => ({ invitado: x.invitado_id, creado_en: x.creado_en, viaje_acabado_en: x.viaje_acabado_en }))
    },
    /** Quién invitó a esta persona (0025), o null. */
    async invitadorDe(userId) {
      const r = await admin.from('logro_referidos').select('invitador_id, viaje_acabado_en').eq('invitado_id', userId).maybeSingle()
      return r.error ? null : r.data
    },
    /** Apunta que `invitador` invitó a `invitado` (solo el primero; nadie se invita a sí mismo). */
    async apuntarInvitacion(invitadorId, invitadoId) {
      if (invitadorId === invitadoId) return false
      ok(await admin.from('logro_referidos').upsert({ invitador_id: invitadorId, invitado_id: invitadoId }, { onConflict: 'invitado_id', ignoreDuplicates: true }), 'apuntarInvitacion')
      return true
    },
    async marcarInvitacionCumplida(invitadoId, cuando) {
      ok(await admin.from('logro_referidos').update({ viaje_acabado_en: cuando }).eq('invitado_id', invitadoId).is('viaje_acabado_en', null), 'marcarInvitacionCumplida')
    },
    /** El nombre de pila de una cuenta (`travelers.nombre`), o null si no ha puesto uno. Solo para el texto de un aviso («Ana ha hecho su primer viaje con HOY»). */
    async nombreDe(userId) {
      const r = await admin.from('travelers').select('nombre').eq('id', userId).maybeSingle()
      if (r.error) return null
      const n = String(r.data?.nombre ?? '').trim().split(/\s+/)[0]
      return n || null
    },
    /**
     * Un aviso en la campana de la cuenta (tabla `avisos`, función `crear_aviso` de la 0026): UNA sola vez por `clave`. Devuelve true si se ha creado ahora, false si ya estaba y null si no se ha podido
     * (por ejemplo, antes de aplicar la 0034, que añade los tipos `sorteo` y `amigo_viaje`: nunca rompe nada, solo se queda sin aviso).
     */
    async crearAvisoCampana(userId, tipo, clave, payload = {}) {
      const { data, error } = await admin.rpc('crear_aviso', { p_uid: userId, p_tipo: tipo, p_clave: clave, p_payload: payload })
      if (error) {
        console.warn('[logros] no se ha podido crear el aviso de la campana (¿falta la migración 0034?):', error.message)
        return null
      }
      return data === true
    },
    /** Las cuentas con algún hecho (para el sorteo): sus ids. */
    async cuentasConHechos() {
      const filas = ok(await admin.from('logro_hechos').select('user_id').is('deshecho_en', null), 'cuentasConHechos')
      return [...new Set((filas ?? []).map((f) => f.user_id))]
    },
    async marcarAnimacion(userId, claves, vista) {
      for (const c of claves) ok(await admin.from('achievements').update({ animacion_vista: vista }).eq('user_id', userId).eq('destino', c.destino).eq('logro', c.logro).eq('escalon', String(c.escalon)), 'marcarAnimacion')
    },
    async encolarAvisos(filas) {
      if (filas.length === 0) return []
      return ok(await admin.from('logro_avisos').upsert(filas, { onConflict: 'user_id,trip_id,tipo', ignoreDuplicates: true }).select(), 'encolarAvisos') ?? []
    },
    async avisosPendientes(ahoraIso) {
      return ok(await admin.from('logro_avisos').select('*').is('enviado_en', null).lte('enviar_en', ahoraIso).order('enviar_en'), 'avisosPendientes')
    },
    async marcarAvisoEnviado(id, cuando) {
      ok(await admin.from('logro_avisos').update({ enviado_en: cuando }).eq('id', id), 'marcarAvisoEnviado')
    },
    async suscripcionesDe(userId) {
      return ok(await admin.from('push_suscripciones').select('endpoint, claves').eq('user_id', userId), 'suscripcionesDe')
    },
    async guardarSuscripcion(userId, endpoint, claves) {
      ok(await admin.from('push_suscripciones').upsert({ user_id: userId, endpoint, claves }, { onConflict: 'endpoint' }), 'guardarSuscripcion')
    },
    async contarLogros() {
      const { data, error } = await admin.rpc('logro_contar')
      if (error) throw new Error(`contarLogros: ${error.message}`)
      return data ?? []
    },
    async usuarioPorEmail(email) {
      const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
      if (error) throw new Error(`usuarioPorEmail: ${error.message}`)
      return (data?.users ?? []).find((u) => String(u.email ?? '').toLowerCase() === String(email).toLowerCase()) ?? null
    },
    async darProbador(userId, cuando) {
      return ok(await admin.from('achievements').upsert({ user_id: userId, logro: 'viajero:probador', escalon: '', destino: '*', ganado_en: cuando }, { onConflict: 'user_id,destino,logro,escalon', ignoreDuplicates: true }).select(), 'darProbador')
    },
  }
}
