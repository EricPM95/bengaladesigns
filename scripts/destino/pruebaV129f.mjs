// (V129f) Ningún candado al subir o guardar un papel. Del pase solo es LEERLO.
// `node scripts/destino/pruebaV129f.mjs` (solo código) · `APP_URL=http://localhost:5199 node scripts/destino/pruebaV129f.mjs app` (un Chrome, sin Supabase).
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}
const lee = (p) => fs.readFileSync(`src/${p}`, 'utf8')
const R_ = 'components/route/reservas/'

console.log('Código')
debe(!/CandadoRedondo|abrirAvisoPase/.test(lee(`${R_}BotonesDeReserva.tsx`)), 'los botones de añadir y el icono del papel, sin candado')
debe(!/CandadoRedondo/.test(lee(`${R_}BloqueSubirPapel.tsx`)), '«Foto o archivo», sin candado')
for (const f of ['EntradaConBillete', 'ExcursionConBillete', 'useVerEntrada', 'FilasDeBilletesUnidos', 'ReservaDelAlojamiento'])
  debe(!/abrirAvisoPase/.test(lee(`${R_}${f}.tsx`)), `${f}: subir no pide el pase`)
debe(!/abrirAvisoPase/.test(lee('components/route/vuelo/HojaTarjetasDelVuelo.tsx')), 'la lista de tarjetas del vuelo no pide el pase')
debe(/estadoDelPaseParaDocumentos\(\)\)\.catch\(\(\) => null\)\) === 'sin'\) return \{ datos: null, aviso: null \}/.test(lee('lib/billeteLeer.ts')), 'sin pase no se llama a la IA')
debe(/puedeCambiar && hotel && <IconoDeDocumento/.test(lee(`${R_}AlojamientoReservas.tsx`)), '(V129s) el hotel enseña siempre su icono de archivo (gris con «+» si falta)')

if (process.argv[2] === 'app') {
  const { abrir, R } = await import('./_montajeV76_b.mjs')
  for (const lanza of [true, false]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const x = await abrir(lanza)
    const { a, ev, montar } = x
    const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
    const candados = () => ev(`[...document.querySelectorAll('[data-con-candado="1"], [data-candado^="icono-documento"], [data-candado^="documento"], [data-candado="billete-pie"]')].filter((e) => !e.closest('[data-anadir-bloque-pase]')).length`)
    try {
      for (const aMano of [false, true]) {
        for (const pase of ['gratis', 'pago']) {
          const P = `${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'} · ${pase === 'gratis' ? 'sin pase' : 'con pase'}`
          console.log(P)
          for (const modo of ['bookings', 'days']) {
            await montar({ modo, coche: null })
            if (aMano) await ev(`(${R}.setState((q) => ({ route: { ...q.route, planMode: 'manual' } })), true)`)
            await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
            await ev(`(${R}.setState((q) => ({ route: { ...q.route } })), true)`)
            await a.esp(1500)
            const n1 = await candados()
            debe(n1 === 0, `${modo === 'bookings' ? 'RESERVAS' : 'DÍAS'}: ningún candado al subir (${n1})`)
            if (modo === 'bookings') {
              // Un billete sin tarjeta: el QR va directo al selector de archivos, sin hojas.
              await ev(`(() => { window.__pedido = 0; if (!window.__click) { window.__click = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file') { window.__pedido++; return } return window.__click.call(this) } } return true })()`)
              const tocado = await ev(`(() => { const b = document.querySelector('[data-icono-documento="falta"][data-icono-documento-tipo^="vuelo"]'); if (!b) return false; b.click(); return true })()`)
              await a.esp(900)
              if (tocado) {
                debe((await ev('window.__pedido')) === 1 && !(await hay('[data-hoja-anadir-documento]')), `el QR del vuelo abre directamente el selector (${await ev('window.__pedido')})`)
              } else console.log('  (sin billete de vuelo sin tarjeta en este viaje)')
            }
          }
        }
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
