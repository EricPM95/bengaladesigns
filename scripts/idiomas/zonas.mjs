// (V130a) Las zonas de la app para los idiomas. `pasada: true` = sus textos ya están en shared/textos y la prueba no admite frases sueltas.
import fs from 'node:fs'
import path from 'node:path'

const C = 'src/components/'
export const ZONAS = {
  perfil: {
    pasada: true,
    rutas: [C + 'layout/PerfilSheet.tsx', C + 'layout/BarraDelPerfil.tsx', C + 'perfil', C + 'ajustes', C + 'logros/pantallas/perfil', C + 'logros/pantallas/PasaporteScreen.tsx', C + 'logros/pantallas/ViajeGuardado.tsx', C + 'logros/pantallas/mundo/SelloPasaporte.tsx', 'src/lib/momentoDelViaje.ts'],
  },
  crear_viaje: { rutas: [C + 'trazo', C + 'questionnaire', C + 'primeraVez', C + 'loading', C + 'destination'] },
  cuenta_y_compartir: { rutas: [C + 'cuenta', C + 'compartir', C + 'propuesta'] },
  hoy: { rutas: [C + 'route/hoy', C + 'descanso'] },
  dias_y_ruta: { rutas: [C + 'route/dayDetail', C + 'route/excursions', C + 'route/freeDay', C + 'route/fechas', C + 'route/regalo', C + 'route/ubicacion', C + 'reorganizar'] },
  explorar_y_fichas: { rutas: [C + 'route/placeExplorer', C + 'route/fotos', C + 'map', C + 'viaje'] },
  logros_y_resumenes: { rutas: [C + 'logros/momentos', C + 'logros/pantallas', C + 'logros/dorados', C + 'logros/visto', C + 'logros/reclamar', C + 'logros/companero', C + 'logros/ficha', C + 'logros/mapa', 'src/lib/textosCompanero.ts'] },
  pase_y_libro: { rutas: [C + 'pase', C + 'libro'] },
  presupuesto: { rutas: [C + 'presupuesto', C + 'route/presupuesto', C + 'moneda'] },
  piezas_comunes_y_avisos: { rutas: [C + 'ui', C + 'layout', C + 'avisos', C + 'cuentanos', C + 'flotantes', 'shared/avisos'] },
  panel_interno: { rutas: [C + 'panel', C + 'dev'] },
  lo_demas: { rutas: [C + 'route'] },
  reservas: { rutas: [C + 'route/reservas'] },
}

const recorrer = (p) => (!fs.existsSync(p) ? [] : fs.statSync(p).isDirectory() ? fs.readdirSync(p).flatMap((n) => recorrer(path.posix.join(p, n))) : /\.(tsx?|js)$/.test(p) && !p.endsWith('.d.ts') ? [p] : [])
export const ficherosDeZona = (zona) => zona.rutas.flatMap(recorrer)
