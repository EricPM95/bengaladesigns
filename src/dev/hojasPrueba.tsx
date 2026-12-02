/**
 * (P2b, 1, solo desarrollo) EL BANCO DE PRUEBAS DE LAS HOJAS: `window.__hojasPrueba.abrir('Hoja')` pone una hoja de cada tipo (las piezas comunes con las que se hacen todas las hojas, diálogos y pantallas de la app) encima
 * de la app, con un botón dentro (`[data-prueba-cerrar]`) que la cierra; `cerrar()` la quita. `pruebaP2b` las abre y las cierra varias veces seguidas de todas las formas (cruz, botón, tocar fuera, arrastrar, Escape)
 * y después toca un botón de debajo: tiene que responder siempre. No toca ninguna base de datos ni la ruta.
 */
import { useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { Hoja } from '../components/ui/Hoja'
import { HojaOpciones } from '../components/ui/HojaOpciones'
import { HojaDeHora } from '../components/ui/HojaDeHora'
import { HojaAbajo } from '../components/route/reservas/HojaAbajo'
import { HojaV2 } from '../components/route/hoy/v2/HojasV2'
import { PickerSheet } from '../components/ui/PickerSheet'
import { Modal } from '../components/ui/Modal'
import { Capa } from '../components/logros/pantallas/Capa'
import { ActualizandoRuta } from '../components/ui/ActualizandoRuta'
import { ExpEnPequeno } from '../components/logros/pantallas/perfil/NivelYBarra'
import type { ExpDelPerfil } from '../components/logros/pantallas/perfil/api'

const Dentro = ({ cerrar }: { cerrar: () => void }) => (
  <button type="button" data-prueba-cerrar onClick={cerrar} style={{ height: 48, border: '1px solid #999', borderRadius: 12 }}>
    Cerrar con el botón
  </button>
)

const HOJAS: Record<string, (c: () => void) => ReactNode> = {
  Hoja: (c) => (
    <Hoja onCerrar={c} titulo="Hoja">
      <Dentro cerrar={c} />
    </Hoja>
  ),
  HojaOpciones: (c) => (
    <HojaOpciones etiqueta="Prueba" titulo="Hoja de opciones" onCerrar={c}>
      <Dentro cerrar={c} />
    </HojaOpciones>
  ),
  HojaDeHora: (c) => <HojaDeHora titulo="Hora" valor={null} onElegir={() => c()} onCerrar={c} />,
  HojaAbajo: (c) => (
    <HojaAbajo titleId="hoja-abajo-prueba" onClose={c}>
      <h2 id="hoja-abajo-prueba">Hoja de abajo</h2>
      <Dentro cerrar={c} />
    </HojaAbajo>
  ),
  HojaV2: (c) => (
    <HojaV2 etiqueta="Hoja de HOY" onCerrar={c}>
      <Dentro cerrar={c} />
    </HojaV2>
  ),
  PickerSheet: (c) => (
    <PickerSheet title="Selector" onClose={c} onDone={c}>
      <Dentro cerrar={c} />
    </PickerSheet>
  ),
  Modal: (c) => (
    <Modal open onClose={c}>
      <Dentro cerrar={c} />
    </Modal>
  ),
  Capa: (c) => (
    <Capa etiqueta="Pantalla de prueba">
      <Dentro cerrar={c} />
    </Capa>
  ),
}

/** Piezas sueltas (no son hojas): para las capturas de `pruebaP2b`. `dev-exp`: la EXP en pequeño del Perfil con los números que se le den (`window.__hojasPrueba.exp = {...}`). */
const OTROS: Record<string, () => ReactNode> = {
  ActualizandoRuta: () => <ActualizandoRuta />,
  ExpEnPequeno: () => (
    <div style={{ position: 'fixed', left: 0, right: 0, top: 120, padding: 20, background: '#FFFDF8', zIndex: 200 }}>
      <ExpEnPequeno exp={(window as unknown as { __hojasPrueba: { exp: ExpDelPerfil } }).__hojasPrueba.exp} />
    </div>
  ),
}

let raiz: Root | null = null
let caja: HTMLElement | null = null
let poner: ((id: string | null) => void) | null = null
let pendiente: string | null = null

function Banco() {
  const [id, setId] = useState<string | null>(pendiente)
  poner = setId
  return id ? <>{HOJAS[id] ? HOJAS[id](() => setId(null)) : OTROS[id]?.()}</> : null
}

function montar() {
  if (raiz) return
  caja = document.createElement('div')
  caja.dataset.hojasPrueba = '1'
  document.body.appendChild(caja)
  raiz = createRoot(caja)
  raiz.render(<Banco />)
}

;(window as unknown as { __hojasPrueba: unknown }).__hojasPrueba = {
  ids: Object.keys(HOJAS),
  abrir: (id: string) => {
    if (poner) poner(id)
    else {
      pendiente = id
      montar()
    }
  },
  cerrar: () => poner?.(null),
}
