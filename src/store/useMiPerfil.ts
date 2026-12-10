import { create } from 'zustand'
import { useFotoDePerfil } from '../hooks/useFotosDePerfil'
import { cargarMiPerfil, fotoParaMostrar, guardarMiEncuadre, guardarMiNombre, leerEncuadreLocal, nombreDePila, nombreParaMostrar, quitarMiFoto, subirMiFoto } from '../lib/miPerfil'
import type { Encuadre } from '../lib/encuadreFoto'
import { usePortadas } from './usePortadas'
import { cargarMonedaDeLaCuenta } from '../lib/moneda'
import { sincronizarSellosConLaCuenta } from '../lib/selloEstampado'

/**
 * MI PERFIL (cuentas parte 3, punto 6): mi nombre y mi foto, para pintarlos donde toque (el Perfil, «Hola, …», el pie de Compartir). `nombre` es el que puse (o el de Google la primera
 * vez); `fotoGoogle` es la de Google mientras no ponga otra. Lo carga `AvisosHost` al entrar con una cuenta; sin cuenta, todo queda vacío (la inicial «V» y «Viajero»).
 */
interface MiPerfilState {
  uid: string | null
  nombre: string | null
  fotoPath: string | null
  fotoGoogle: string | null
  /** El encuadre de mi foto (Tanda 10N3): qué parte se ve dentro del círculo. null = centrada. */
  fotoEncuadre: Encuadre | null
  cargado: boolean
  cargar: (uid: string, deGoogle?: { nombre?: string | null; foto?: string | null }) => Promise<void>
  poner: (datos: { nombre?: string | null; fotoPath?: string | null; fotoGoogle?: string | null; fotoEncuadre?: Encuadre | null }) => void
  /** Guarda el encuadre en la cuenta (y en el móvil); devuelve 'nube' | 'local' | 'error'. */
  cambiarEncuadre: (encuadre: Encuadre | null) => Promise<'nube' | 'local' | 'error'>
  cambiarNombre: (nombre: string) => Promise<string | null>
  cambiarFoto: (archivo: Blob) => Promise<string | null>
  borrarFoto: () => Promise<string | null>
}

export const useMiPerfil = create<MiPerfilState>((set, get) => ({
  uid: null,
  nombre: null,
  fotoPath: null,
  fotoGoogle: null,
  fotoEncuadre: leerEncuadreLocal(null),
  cargado: false,
  cambiarEncuadre: async (encuadre) => {
    const { uid } = get()
    set({ fotoEncuadre: encuadre })
    return guardarMiEncuadre(uid, encuadre)
  },
  cargar: async (uid, deGoogle) => {
    window.setTimeout(() => void cargarMonedaDeLaCuenta(uid), 4000) // (10N7) la moneda de la cuenta, un poco después del perfil (así no se cruza con el inicio de sesión)
    void sincronizarSellosConLaCuenta(uid).catch(() => undefined) // (V15) los sellos ya estampados: de la cuenta al móvil y del móvil a la cuenta
    const datos = await cargarMiPerfil(uid)
    let nombre = datos?.nombre ?? null
    // La primera vez, el nombre de pila de Google (si entra con Google); con el email, «Viajero» hasta que ponga uno.
    if (!nombre && deGoogle?.nombre) {
      nombre = nombreDePila(deGoogle.nombre)
      if (nombre) void guardarMiNombre(uid, nombre)
    }
    usePortadas.getState().iniciar(uid, datos?.portadas ?? null)
    // El encuadre de la cuenta; si la nube no lo tiene (sin migración 0044 o aún sin guardar), el que quedó en este móvil.
    set({ uid, nombre, fotoPath: datos?.fotoPath ?? null, fotoGoogle: deGoogle?.foto ?? null, fotoEncuadre: datos?.encuadre ?? leerEncuadreLocal(uid) ?? leerEncuadreLocal(null), cargado: true })
  },
  poner: (datos) => set((s) => ({ ...s, ...datos, cargado: true })),
  cambiarNombre: async (texto) => {
    const { uid, nombre: antes } = get()
    if (!uid) return 'Entra en tu cuenta para cambiarlo.'
    // (V99) Se ve en el toque; si no se puede guardar, vuelve el de antes.
    set({ nombre: nombreDePila(texto) })
    const error = await guardarMiNombre(uid, texto)
    if (error) set({ nombre: antes })
    return error
  },
  cambiarFoto: async (archivo) => {
    const { uid, fotoPath } = get()
    if (!uid) return 'Entra en tu cuenta para cambiarla.'
    const r = await subirMiFoto(uid, archivo, fotoPath)
    // Una foto nueva empieza centrada.
    if (r.ruta) {
      set({ fotoPath: r.ruta, fotoEncuadre: null })
      void guardarMiEncuadre(uid, null)
    }
    return r.error
  },
  borrarFoto: async () => {
    const { uid, fotoPath } = get()
    if (!uid) return 'Entra en tu cuenta para cambiarla.'
    const error = await quitarMiFoto(uid, fotoPath)
    if (!error) {
      set({ fotoPath: null, fotoEncuadre: null })
      void guardarMiEncuadre(uid, null)
    }
    return error
  },
}))

/** Lo que se pinta: el nombre (o «Viajero») y la dirección de la foto (la propia, la de Google o ninguna). */
export function useMiNombreYFoto(): { nombre: string; tieneNombre: boolean; foto: string | null; encuadre: Encuadre | null } {
  const nombre = useMiPerfil((s) => s.nombre)
  const fotoPath = useMiPerfil((s) => s.fotoPath)
  const fotoGoogle = useMiPerfil((s) => s.fotoGoogle)
  const encuadre = useMiPerfil((s) => s.fotoEncuadre)
  const enlace = useFotoDePerfil(fotoPath)
  return { nombre: nombreParaMostrar(nombre), tieneNombre: Boolean(nombre?.trim()), foto: fotoParaMostrar(enlace, fotoGoogle), encuadre }
}

if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __miPerfil: typeof useMiPerfil }).__miPerfil = useMiPerfil
