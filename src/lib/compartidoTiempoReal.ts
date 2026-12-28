/**
 * EL TIEMPO REAL DEL VIAJE COMPARTIDO (Tanda 10N §10): se engancha a Realtime de Supabase y avisa de tres cosas, para el viaje abierto y la cuenta que lo mira:
 *   · `alViaje`   — la fila del viaje cambió (el dueño o quien puede editar la guardó);
 *   · `alGente`   — alguien entró, salió, o le cambiaron el permiso (`trip_members`);
 *   · `alAviso`   — me llegó un aviso nuevo a la campana (`avisos` con mi `user_id`): «ha cambiado el viaje», «te han quitado», «tu permiso»…
 * Sin dependencias de la app: el cliente de Supabase entra por parámetro, así la prueba lo cambia por uno de mentira. Necesita la migración 0036 (pone `trip_members` y `avisos` en la publicación de Realtime) y la 0087 (`trip_cambios`, el aviso pequeño de que el viaje cambió);
 * sin ella el canal se conecta igual pero no llega nada, y la app sigue con el refresco al volver y cada poco.
 */
import { textoDelAviso } from '../../shared/avisos/textos.js'
/* eslint-disable @typescript-eslint/no-explicit-any -- el canal de Supabase tiene muchas sobrecargas; aquí solo se usa `postgres_changes` y la prueba lo cambia por uno de mentira */
export interface ClienteTiempoReal {
  channel(nombre: string): any
  removeChannel(canal: any): unknown
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export interface EscuchasDelViaje {
  alViaje: () => void
  alGente: () => void
  alAviso: (aviso: { tipo: string; payload: Record<string, unknown> }) => void
  alEstado?: (estado: string) => void
  /** (V113t) Alguien subió, cambió o quitó un billete o una entrada del viaje (`documentos_de_entrada`): se piden los cambios al momento, en todos los móviles. */
  alDocumentos?: () => void
}

/** Se engancha; devuelve la función para soltarse. */
export function conectarViaje(nube: ClienteTiempoReal, tripId: string, uid: string | null, escuchas: EscuchasDelViaje): () => void {
  let canal = nube
    .channel(`viaje:${tripId}`)
    // (V26b, migración 0087) Se escucha `trip_cambios` (una fila de ~80 bytes por viaje), NO `trips`: Realtime mandaba la fila entera (la ruta, 70-80 KB) a cada móvil en cada guardado.
    .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_cambios', filter: `trip_id=eq.${tripId}` }, () => escuchas.alViaje())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_members', filter: `trip_id=eq.${tripId}` }, () => escuchas.alGente())
  // (V113t) CADA CUÁNTO: solo cuando alguien cambia un billete (Realtime, sin sondeo). CUÁNTO BAJA: la fila que cambió (≈ 3-8 KB con su QR); después, `sincronizar` pide los sellos (≈ 3 KB) y solo el cuerpo de lo nuevo.
  if (escuchas.alDocumentos) canal = canal.on('postgres_changes', { event: '*', schema: 'public', table: 'documentos_de_entrada', filter: `trip_id=eq.${tripId}` }, () => escuchas.alDocumentos?.())
  // (V129h §4) Los BORRADOS no pasan por el filtro (Supabase no filtra los DELETE): se escuchan aparte y solo cuentan los de este viaje. CADA CUÁNTO: cuando alguien borra un papel; BAJA: la clave de la fila (~100 bytes).
  if (escuchas.alDocumentos) canal = canal.on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'documentos_de_entrada' }, (carga: { old?: { trip_id?: string } }) => {
    if (carga.old?.trip_id === tripId) escuchas.alDocumentos?.()
  })
  if (uid) {
    canal = canal.on('postgres_changes', { event: '*', schema: 'public', table: 'avisos', filter: `user_id=eq.${uid}` }, (carga: { new?: Record<string, unknown> }) => {
      const fila = carga.new ?? {}
      escuchas.alAviso({ tipo: String(fila.tipo ?? ''), payload: (fila.payload ?? {}) as Record<string, unknown> })
    })
  }
  canal.subscribe(escuchas.alEstado)
  return () => {
    void nube.removeChannel(canal)
  }
}

export type AccionPorAviso = { accion: 'refrescar'; linea: string } | { accion: 'quitado'; linea: string } | { accion: 'gente'; linea: null } | { accion: 'ninguna'; linea: null }

/**
 * Pura: qué hacer cuando llega un aviso nuevo con el viaje `tripId` abierto.
 *   · `viaje_cambiado` de ese viaje → volver a pedir la ruta y decir «Eric ha cambiado el viaje.» arriba;
 *   · `quitado` de ese viaje → dejar de enseñarlo y decir «Ya no formas parte del viaje a Roma.»;
 *   · `permiso` de ese viaje → volver a pedir quién está y con qué permiso.
 */
export function accionPorAviso(aviso: { tipo: string; payload: Record<string, unknown> }, tripId: string | null): AccionPorAviso {
  const p = aviso.payload
  if (!tripId || String(p.trip_id ?? '') !== tripId) return { accion: 'ninguna', linea: null }
  if (aviso.tipo === 'viaje_cambiado') {
    // (10N5) La línea de arriba dice lo que ha pasado, igual que la campana: «Eric ha añadido el Free Tour al miércoles 11 y se han reorganizado 2 días.»
    return { accion: 'refrescar', linea: textoDelAviso({ tipo: 'viaje_cambiado', payload: p }) }
  }
  if (aviso.tipo === 'quitado') return { accion: 'quitado', linea: `Ya no formas parte del viaje a ${String(p.destino ?? '')}.`.replace(' a .', '.') }
  // (V115b) Alguien ha entrado: se vuelve a pedir quién está, sin depender solo del Realtime de `trip_members`.
  if (aviso.tipo === 'permiso' || aviso.tipo === 'unido') return { accion: 'gente', linea: null }
  return { accion: 'ninguna', linea: null }
}
