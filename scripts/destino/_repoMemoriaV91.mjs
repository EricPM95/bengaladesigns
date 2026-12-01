// V91: el repo en memoria de las pruebas del servicio de logros (copia del de pruebaV90, con `fotoUrl`).
export function repoEnMemoria() {
  const e = { hechos: [], logros: [], viajes: [], avisos: [], fotos: [], perfil: new Map() }
  let n = 0
  return {
    e,
    hechosDe: async (u) => e.hechos.filter((h) => h.user_id === u && !h.deshecho_en),
    insertarHecho: async (f) => {
      const fila = { id: `h${++n}`, deshecho_en: null, motivo: null, origen: null, foto_id: null, stop_id: null, ...f }
      e.hechos.push(fila)
      return fila
    },
    deshacerHecho: async () => {},
    viajesDe: async (u) => e.viajes.filter((v) => v.traveler_id === u),
    logrosDe: async (u) => e.logros.filter((l) => l.user_id === u),
    insertarLogros: async (u, filas) => {
      const dentro = []
      for (const f of filas) {
        if (e.logros.some((l) => l.user_id === u && l.destino === f.destino && l.logro === f.logro && String(l.escalon) === String(f.escalon))) continue
        const fila = { user_id: u, animacion_vista: false, frase: null, ...f, escalon: String(f.escalon) }
        e.logros.push(fila)
        dentro.push(fila)
      }
      return dentro
    },
    borrarLogros: async () => {},
    cuentaDe: async () => ({ alta_cuenta: '2026-01-01T00:00:00Z', salida: '2026-01-01' }),
    ordenPionero: async () => ({}),
    probadorDe: async () => null,
    ultimaFrase: async () => null,
    perfilDe: async (u) => e.perfil.get(u) ?? { previos: { paises: [], dias: 0 }, vitrina: { baldas: {}, titulo: null }, exp_max: 0 },
    guardarPerfil: async (u, p) => e.perfil.set(u, { ...(e.perfil.get(u) ?? { previos: { paises: [], dias: 0 }, vitrina: { baldas: {}, titulo: null }, exp_max: 0 }), ...p }),
    referidosDe: async () => [],
    invitadorDe: async () => null,
    sinPaseDe: async () => false,
    pasesDe: async () => [],
    pruebaDe: async () => null,
    crearAvisoCampana: async (u, tipo, k, payload) => {
      if (e.avisos.some((a) => a.user_id === u && a.tipo === tipo && a.clave === k)) return false
      e.avisos.push({ user_id: u, tipo, clave: k, payload })
      return true
    },
    fotoUrl: async (id) => `https://fotos.test/${id}.jpg`,
    fotosDeViajes: async (u, ids) => e.fotos.filter((f) => f.user_id === u && ids.includes(f.trip_id)),
  }
}
