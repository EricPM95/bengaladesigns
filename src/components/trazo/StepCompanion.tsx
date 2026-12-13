import { useEffect, useState } from 'react'
import type { Companion, QuestionnaireAnswers } from '../../lib/types'
import { useRouteStore } from '../../store/useRouteStore'
import { ICONOS_COMPANIA } from '../../lib/iconosCompania'
import { esDestinoDeCoche } from '../../lib/experienceCategoryBank'
import { getCapacityWarning, isCompanionFullyResolved, totalCompanionPeople } from '../../lib/companionFlow'
import { ACCENT, AMBER, Cta, Em, Figures, INK, MONO, SERIF, Sheet, Stepper, Title } from './trazoUi'

// (V103c, Eric) Las siluetas de siempre (como antes de la V102a); solo «Con amigos» lleva, en su lugar, las dos copas brindando.
const GROUPS: { k: Companion; n: string; d: string; f: number[]; gap: number }[] = [
  { k: 'solo', n: 'A mi aire', d: 'Tu ritmo, tus reglas', f: [74], gap: 0 },
  { k: 'couple', n: 'En pareja', d: 'Planes para dos', f: [70, 64], gap: 3 },
  { k: 'group', n: 'Con amigos', d: 'Planes compartidos', f: [60, 70, 56], gap: 7 },
  { k: 'family', n: 'En familia', d: 'Todos a bordo', f: [72, 66, 42, 34], gap: 4 },
]

/** Las dos copas, con el alto de las siluetas del grupo (69 px) y sus mismos tres colores (copa, copa, brillo), su transparencia y su vaivén. */
function Copas({ active }: { active: boolean }) {
  const trazos = ICONOS_COMPANIA.amigos.split(/(?=M18\.2 )|(?=M12 )/)
  const colores = [INK, AMBER, 'oklch(0.78 0.08 230)']
  return (
    <svg data-copas viewBox="1.4 1 21.2 20" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ height: 69, maxHeight: '100%', width: 'auto', aspectRatio: '21.2 / 20', opacity: active ? 1 : 0.55, transition: 'opacity .4s', animation: active ? 'trazo-bob 1.1s ease-in-out infinite' : 'none' }}>
      {trazos.map((d, i) => (
        <path key={i} d={d} stroke={colores[i % colores.length]} />
      ))}
    </svg>
  )
}

interface StepCompanionProps {
  answers: Partial<QuestionnaireAnswers>
  onChange: (partial: Partial<QuestionnaireAnswers>) => void
  /** "Cambiar a Camper": vuelve al paso de transporte para elegir otro vehículo. */
  onChangeVehicle: () => void
  onNext: () => void
}

/**
 * 04 — Compañía, conectado a lo de siempre: solo y en pareja se resuelven al tocar; en familia (adultos +
 * edad de cada niño) y con amigos (cuántos sois) abren una hoja. Con un camper antiguo pequeño, el aviso
 * de siempre (companionFlow.ts); con coche, ninguno (V103a).
 */
export function StepCompanion({ answers, onChange, onChangeVehicle, onNext }: StepCompanionProps) {
  const archetype = useRouteStore((state) => state.archetype)
  const vehicleType = useRouteStore((state) => state.vehicle_type)
  const destino = useRouteStore((state) => state.destination)
  const setVehicleOwnership = useRouteStore((state) => state.setVehicleOwnership)
  const setVehicleType = useRouteStore((state) => state.setVehicleType)
  // (LZ2a §4 → LZ2b1) Lanzarote: ya no se pregunta por el coche en esta pantalla.
  const pideCoche = esDestinoDeCoche(destino)
  // (LZ2b1, Eric 4-nov) Ya no se pregunta: en Lanzarote se da por hecho que hay coche y la ruta es siempre la misma. «Coche de alquiler | Mi coche» es un interruptor de RESERVAS.
  // (V102d) Quien llega «En coche» va con SU coche; en avión o ferry, de alquiler (como hasta ahora). Se vuelve a mirar si se cambia el transporte al volver atrás.
  const llegaEnSuCoche = useRouteStore((state) => state.transport_option?.id === 'own_vehicle')
  useEffect(() => {
    if (!pideCoche) return
    const coche = llegaEnSuCoche ? 'propio' : 'alquiler'
    if (answers.coche !== coche) onChange({ coche })
    setVehicleType('car')
    setVehicleOwnership(llegaEnSuCoche ? 'own' : 'rental')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pideCoche, llegaEnSuCoche])

  const [sheet, setSheet] = useState<'family' | 'group' | null>(null)
  const [adults, setAdults] = useState(answers.companionAdults ?? 2)
  const [ages, setAges] = useState<number[]>(answers.companionChildrenAges ?? [])
  const [groupSize, setGroupSize] = useState(answers.companionGroupSize ?? 4)

  const pick = (k: Companion) => {
    if (k === 'solo' || k === 'couple') {
      onChange({ companion: k, companionAdults: undefined, companionChildrenAges: undefined, companionGroupSize: undefined })
      return
    }
    onChange({ companion: k, companionAdults: undefined, companionChildrenAges: undefined, companionGroupSize: undefined })
    setSheet(k)
  }

  const resolved = isCompanionFullyResolved(answers.companion, answers.companionAdults, answers.companionChildrenAges, answers.companionGroupSize)
  const total = totalCompanionPeople(answers.companion, answers.companionAdults, answers.companionChildrenAges, answers.companionGroupSize)
  const warning = getCapacityWarning(archetype, vehicleType, total)

  const summaryOf = (k: Companion) => {
    if (answers.companion !== k) return null
    if (k === 'family' && answers.companionAdults !== undefined && answers.companionChildrenAges) {
      const kids = answers.companionChildrenAges.length
      return `${answers.companionAdults} adulto${answers.companionAdults === 1 ? '' : 's'}${kids ? ` + ${kids} niño${kids === 1 ? '' : 's'}` : ''}`
    }
    if (k === 'group' && answers.companionGroupSize !== undefined) return `${answers.companionGroupSize} personas`
    return null
  }

  return (
    <>
      <div style={{ font: `500 11px/1 ${MONO}`, letterSpacing: '.14em', color: ACCENT, textTransform: 'uppercase' }}>04 — Compañía</div>
      <Title>
        ¿Con quién <Em>viajas?</Em>
      </Title>
      <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gridAutoRows: 'minmax(0,1fr)', gap: 10, margin: '22px 0 12px' }}>
        {GROUPS.map((g) => {
          const active = answers.companion === g.k
          const summary = summaryOf(g.k)
          return (
            <button
              key={g.k}
              type="button"
              className="trazo-press"
              onClick={() => pick(g.k)}
              style={{
                minHeight: 0,
                borderRadius: 24,
                border: `1px solid ${active ? AMBER : 'rgba(28,34,48,.1)'}`,
                background: active ? 'rgba(166,124,82,.12)' : 'rgba(255,255,255,0.80)',
                backdropFilter: 'blur(14px)',
                WebkitBackdropFilter: 'blur(14px)',
                display: 'flex',
                flexDirection: 'column',
                padding: 16,
                cursor: 'pointer',
                textAlign: 'left',
                color: INK,
                transition: 'border-color .3s,background .3s,transform .2s',
              }}
            >
              <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 12 }}>
                {g.k === 'group' ? <Copas active={active} /> : <Figures heights={g.f} gap={g.gap} active={active} together={g.k === 'couple'} />}
              </div>
              <div style={{ font: `400 26px/1 ${SERIF}` }}>{g.n}</div>
              <div style={{ marginTop: 5, font: "400 12.5px/1.3 'Geist'", color: 'rgba(28,34,48,.68)' }}>{summary ?? g.d}</div>
            </button>
          )
        })}
      </div>
      {warning?.level === 'camper_recommend' && (
        <p style={{ margin: '0 4px 10px', font: "400 13px/1.4 'Geist'", color: INK }}>Sois {total} — os recomendamos {warning.unitsRecommended} autocaravanas para ir cómodos.</p>
      )}
      {warning?.level === 'camper_over' && (
        <p style={{ margin: '0 4px 10px', font: "400 13px/1.4 'Geist'", color: INK }}>
          Sois {total} — es un grupo grande para este tipo de vehículo.{' '}
          <button type="button" onClick={onChangeVehicle} style={{ border: 'none', background: 'transparent', color: ACCENT, textDecoration: 'underline', cursor: 'pointer', font: "500 13px 'Geist'" }}>
            Cambiar vehículo
          </button>
        </p>
      )}
      {/* (V103a) Sin aviso de «las personas y el coche» (alquiler o propio): cada uno reserva los coches que quiera, como cualquier reserva. */}
      <Cta onClick={onNext} enabled={resolved}>
        Continuar
      </Cta>

      <Sheet open={sheet !== null} onClose={() => setSheet(null)}>
        <div style={{ font: `500 11px/1 ${MONO}`, letterSpacing: '.14em', color: ACCENT, textTransform: 'uppercase' }}>{sheet === 'family' ? 'En familia' : 'Con amigos'}</div>
        <h2 style={{ margin: '10px 0 8px', font: `400 32px/1.02 ${SERIF}` }}>{sheet === 'family' ? '¿Quiénes vais?' : '¿Cuántos sois?'}</h2>
        {sheet === 'family' && (
          <>
            <Stepper label="Adultos" value={adults} min={1} max={12} onChange={setAdults} />
            <Stepper
              label="Niños"
              value={ages.length}
              min={0}
              max={8}
              onChange={(count) => setAges((prev) => (count > prev.length ? [...prev, ...Array(count - prev.length).fill(8)] : prev.slice(0, count)))}
            />
            {ages.map((age, index) => (
              <Stepper key={index} label={`Edad del niño ${index + 1}`} value={age} min={0} max={17} onChange={(value) => setAges((prev) => prev.map((a, i) => (i === index ? value : a)))} />
            ))}
          </>
        )}
        {sheet === 'group' && <Stepper label="En total" value={groupSize} min={2} max={30} onChange={setGroupSize} />}
        <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
          <Cta
            style={{ flex: 1, height: 56 }}
            onClick={() => {
              if (sheet === 'family') onChange({ companion: 'family', companionAdults: adults, companionChildrenAges: ages })
              if (sheet === 'group') onChange({ companion: 'group', companionGroupSize: groupSize })
              setSheet(null)
            }}
          >
            Confirmar
          </Cta>
        </div>
      </Sheet>
    </>
  )
}
