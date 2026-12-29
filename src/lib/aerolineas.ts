/** (V125e §3) LAS AEROLÍNEAS POR SU CÓDIGO. Una sola lista (la leen la hoja del vuelo y el lector de tarjetas). Sin consultas. */
export const COMPANIAS: Record<string, string> = {
  VY: 'Vueling', IB: 'Iberia', I2: 'Iberia Express', UX: 'Air Europa', FR: 'Ryanair', U2: 'easyJet', BA: 'British Airways', AF: 'Air France', KL: 'KLM', LH: 'Lufthansa', AZ: 'ITA Airways',
  TP: 'TAP Air Portugal', W6: 'Wizz Air', LX: 'Swiss', OS: 'Austrian', SN: 'Brussels Airlines', TK: 'Turkish Airlines', EK: 'Emirates', QR: 'Qatar Airways', DL: 'Delta', UA: 'United',
  AA: 'American Airlines', V7: 'Volotea', EW: 'Eurowings', DY: 'Norwegian', SK: 'SAS', AY: 'Finnair', LO: 'LOT', EI: 'Aer Lingus', TO: 'Transavia', HV: 'Transavia', AV: 'Avianca', LA: 'LATAM',
  AR: 'Aerolíneas Argentinas', AM: 'Aeroméxico', IT: 'Tigerair', KM: 'Air Malta', A3: 'Aegean', JU: 'Air Serbia', RO: 'Tarom', OU: 'Croatia Airlines', FI: 'Icelandair', BT: 'airBaltic',
  // (V130g §3) Las que faltaban a Roma, Lanzarote, Madrid y Tenerife desde España, Europa y Latinoamérica.
  NT: 'Binter', YW: 'Air Nostrum', LS: 'Jet2', W4: 'Wizz Air Malta', W9: 'Wizz Air UK', PC: 'Pegasus', DE: 'Condor', X3: 'TUIfly', BY: 'TUI Airways', OR: 'TUI fly Netherlands', TB: 'TUI fly Belgium',
  '3O': 'Air Arabia', AT: 'Royal Air Maroc', PU: 'Plus Ultra', '2W': 'World2Fly', E9: 'Iberojet', EB: 'Wamos Air', WK: 'Edelweiss', LG: 'Luxair', EN: 'Air Dolomiti', XZ: 'Aeroitalia', NO: 'Neos',
  QS: 'Smartwings', XR: 'Corendon', CY: 'Cyprus Airways', RK: 'Ryanair', EC: 'easyJet', DS: 'easyJet', D8: 'Norwegian', CM: 'Copa Airlines', AD: 'Azul', G3: 'GOL', H2: 'Sky Airline', JA: 'JetSMART',
  DM: 'Arajet', OB: 'Boliviana de Aviación', CU: 'Cubana', V0: 'Conviasa',
  // El código de pruebas.
  ZZ: 'Aerolínea de Prueba',
}

/** «VY 3063» → «Vueling». null si no es un número de vuelo o la compañía no está en la lista. */
export function companiaDeCodigoDeVuelo(codigo: string | null | undefined): string | null {
  const m = (codigo ?? '').trim().toUpperCase().match(/^([A-Z0-9]{2})\s*\d{1,4}[A-Z]?$/)
  return m ? (COMPANIAS[m[1]] ?? null) : null
}

const plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** Lo que se sugiere al escribir («Vuel» → Vueling), como mucho 3; nada si ya está escrito entero. */
export function sugerirAerolineas(texto: string): string[] {
  const t = plano(texto)
  if (t.length < 2) return []
  const nombres = [...new Set(Object.values(COMPANIAS))]
  if (nombres.some((n) => plano(n) === t)) return []
  return nombres.filter((n) => plano(n).startsWith(t)).slice(0, 3)
}

/** La aerolínea bien escrita: la del número si se reconoce («Vuelin» con VY1802 → Vueling); si no, la escrita. */
export const aerolineaDe = (escrita: string, codigo: string): string => companiaDeCodigoDeVuelo(codigo) ?? escrita

/** (V131a §11) La compañía en cuanto se escriben sus 2 caracteres, sin esperar a la cifra («V7», «VY 1»). null si no coincide. */
export function companiaDelPrefijo(codigo: string | null | undefined): string | null {
  const m = (codigo ?? '').trim().toUpperCase().match(/^([A-Z0-9]{2})(\s*\d{1,4}[A-Z]?)?$/)
  return m ? (COMPANIAS[m[1]] ?? null) : null
}

/** (V131a §11) Con un solo carácter («V»): las compañías cuyo código empieza así, para tocar una (como mucho 5). */
export function companiasQueEmpiezan(codigo: string | null | undefined): { codigo: string; nombre: string }[] {
  const t = (codigo ?? '').trim().toUpperCase()
  if (!/^[A-Z0-9]$/.test(t)) return []
  const vistas = new Set<string>()
  return Object.entries(COMPANIAS)
    .filter(([c, n]) => c.startsWith(t) && c !== 'ZZ' && !vistas.has(n) && Boolean(vistas.add(n)))
    .slice(0, 5)
    .map(([c, nombre]) => ({ codigo: c, nombre }))
}

/** (V131a §11) Lo que queda en «Aerolínea» al cambiar el número: la del código nuevo; si deja de coincidir, se quita la que se había puesto sola (una escrita a mano se respeta). */
export function companiaAlEscribirElNumero(antes: { compania: string; codigo: string }, codigo: string): string {
  const nueva = companiaDelPrefijo(codigo)
  if (nueva) return nueva
  const deAntes = companiaDelPrefijo(antes.codigo)
  return deAntes && antes.compania === deAntes ? '' : antes.compania
}
