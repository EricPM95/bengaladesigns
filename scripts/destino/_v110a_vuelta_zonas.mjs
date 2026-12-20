import { planViajeVuelta, VIAJES_VUELTA } from './viajes20Lib.mjs'
for (const v of VIAJES_VUELTA) {
  const r = {}
  for (const zona of ['centro', 'plaza_de_espana', 'trastevere', 'prati', 'monti']) {
    const p = planViajeVuelta(v, {}, { zona })
    const u = p.days.at(-1)
    r[zona] = `${u.curatedDay?.id ?? '-'}:${(u.escritoRows ?? []).filter((x) => x.lugar).length}`
  }
  console.log(v.n, v.vuelo, new Set(Object.values(r)).size > 1 ? 'CAMBIA' : 'igual', JSON.stringify(r))
}
