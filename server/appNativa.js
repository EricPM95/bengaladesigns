// (V134a) La app de las tiendas (Capacitor) llama a /api desde su propio origen. Solo esos dos reciben permiso; la web es del mismo sitio y no cambia nada.
//   Android: https://localhost · iPhone: capacitor://localhost. La sesión va en Authorization (sin cookies).
export const ORIGENES_DE_LA_APP = new Set(['https://localhost', 'capacitor://localhost'])

export function permitirLaApp(req, res, next) {
  const origen = String(req.headers?.origin ?? '')
  if (!ORIGENES_DE_LA_APP.has(origen)) return next()
  res.setHeader('Access-Control-Allow-Origin', origen)
  res.setHeader('Vary', 'Origin')
  if (req.method !== 'OPTIONS') return next()
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', String(req.headers['access-control-request-headers'] ?? 'Authorization,Content-Type'))
  res.setHeader('Access-Control-Max-Age', '86400')
  return res.status(204).end()
}
