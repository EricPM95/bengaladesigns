import { EsperaCompleta } from '../../ui/EsperaCompleta'
import { useEffect, useState, type ReactNode } from 'react'
import { Capa } from './Capa'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { useGanados, useHojasDeLogros } from './todos/api'
import { HojasDeLogros } from './todos/HojasDeLogros'
import { TodosLista } from './todos/TodosLista'
import { Vitrina } from './todos/Vitrina'
import './todos/todos.css'
import { useLogrosPantallas, type PantallaDe } from './useLogrosPantallas'

/**
 * «MI VITRINA» Y «TODOS MIS LOGROS» (8C2, V1 a V3 y T1 a T4): una pantalla con dos pestañas. La vitrina enseña lo que el viajero elige; «Todos mis logros» guarda todo lo que tiene y lo que le falta.
 * Los números y los textos salen de `GET /api/logros/ganados`; aquí solo se pintan. Cada destino abre su página, «Ver todo» abre «Mi colección» y tocar un logro abre su ficha.
 */
const PESTANAS = [
  { id: 'vitrina', nombre: 'Mi vitrina' },
  { id: 'todos', nombre: 'Todos mis logros' },
] as const

export default function TodosMisLogros({ pantalla }: { pantalla: PantallaDe<'todos'> }): ReactNode {
  const [pestana, setPestana] = useState<'vitrina' | 'todos'>(pantalla.pestana ?? 'vitrina')
  const datos = useGanados((s) => s.datos)
  const estado = useGanados((s) => s.estado)
  const cargar = useGanados((s) => s.cargar)
  // Cada vez que se abre se vuelve a pedir (por si se ha ganado algo); mientras llega, se enseña lo último que había.
  useEffect(() => {
    void cargar(true)
    return () => useHojasDeLogros.getState().limpiar()
  }, [cargar])
  const oscura = pestana === 'vitrina'
  // (V102b §4) Mientras carga, solo la pantalla de carga: ni pestañas ni cabecera.
  if (!datos) {
    return (
      <Capa etiqueta="TodosMisLogros" oscura={oscura} fondo={oscura ? '#1C2230' : 'marmol'}>
        <EsperaCompleta tono={oscura ? 'marino' : 'crema'} onCerrar={() => useLogrosPantallas.getState().volver()} onReintentar={estado === 'error' ? () => void cargar(true) : undefined} />
      </Capa>
    )
  }
  return (
    <Capa etiqueta="TodosMisLogros" oscura={oscura} fondo={oscura ? 'radial-gradient(circle at 50% 0%,#1E2648 0%,#0B0E1C 62%)' : 'marmol'}>
      <div className="vt" style={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', color: oscura ? '#FFFDF8' : '#1C2230' }}>
        <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 10, padding: '14px 12px 20px 16px' }} data-cabecera-de-logros>
          <div role="tablist" aria-label="Logros" style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, padding: 4, borderRadius: 999, background: oscura ? 'rgba(255,253,248,.08)' : 'var(--tarjeta-fondo)', boxShadow: oscura ? undefined : 'var(--tarjeta-sombra)' }}>
            {PESTANAS.map((p) => {
              const on = pestana === p.id
              return (
                <button key={p.id} type="button" role="tab" aria-selected={on} onClick={() => setPestana(p.id)} style={{ height: 44, border: 'none', borderRadius: 999, background: on ? (oscura ? '#F3D59A' : '#1C2230') : 'transparent', color: on ? (oscura ? '#17120a' : '#FFFDF8') : oscura ? 'rgba(255,253,248,.7)' : 'rgba(28,34,48,.65)', font: "600 13px 'Geist'", cursor: 'pointer', transition: 'background .25s,color .25s' }}>
                  {p.nombre}
                </button>
              )
            })}
          </div>
          {/* (V93c §1) Se cierra con la X de arriba a la derecha (sin flecha de volver). */}
          <CruzDeHoja enLinea oscura={oscura} onCerrar={() => useLogrosPantallas.getState().volver()} estilo={{ marginRight: 0, marginTop: 0 }} />
        </div>
        {pestana === 'vitrina' ? <Vitrina g={datos} /> : <TodosLista g={datos} />}
        <HojasDeLogros g={datos} />
      </div>
    </Capa>
  )
}
