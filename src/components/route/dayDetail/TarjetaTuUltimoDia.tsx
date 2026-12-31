import { useBotonDelPase } from '../../../lib/botonDelPase'
import { clasesBotonBorde } from '../hoy/piezas'
import type { MedioDeLaVuelta, TextosDelDiaDeVuelta } from '../../../lib/diaDeVuelta'
import { usePasePintable } from '../../../lib/pago'
import { AZUL_PASE, CandadoRedondo, LineaConPase, SOMBRA_PASE } from '../../pase/Candado'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { Icono } from '../../ui/Icono'
import { CirculoMarmol, ESTILO_TARJETA } from '../../ui/marmol'
import { nombreDelPase } from '../../../lib/nombrePase'

/**
 * (V113o, Design «Tu último día, a tu manera» A y B) SIN PASE: «TU ÚLTIMO DÍA, A TU MANERA · ¿Te queda algo por ver?» con [Añadir lugares] y [Explorar] en dos tarjetas grandes (con la hora del vuelo, [Añadir lugares] es el dorado)
 * y, debajo, el bloque azul noche «Con el Pase … · Tu último día, preparado» con sus dos líneas y [Ver el Pase …]. Las líneas salen de `diaDeVuelta.ts`; el nombre del pase y de la ciudad, del viaje.
 */
function BloqueATuManera({ texto, esTextoDelVuelo = false, dorado, onAnadirLugares, onLoQueQuedo }: { texto: string | null; esTextoDelVuelo?: boolean; dorado: boolean; onAnadirLugares: () => void; onLoQueQuedo: () => void }) {
  const caja = 'zona-toque flex min-h-[104px] flex-1 flex-col items-start gap-2 rounded-[18px] p-3 text-left transition-transform active:scale-[.98]'
  return (
    <div data-ultimo-dia-manera className="flex flex-col gap-3 rounded-[22px] p-4 text-[#1C2230]" style={ESTILO_TARJETA}>
      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[.16em] text-[#B58A2E]">Tu último día, a tu manera</span>
      <h3 data-ultimo-dia-titulo-manera className="font-display text-[26px] leading-[1.05]">¿Te queda algo por ver?</h3>
      {texto && <p {...(esTextoDelVuelo ? { 'data-ultimo-dia-texto': '' } : { 'data-ultimo-dia-invitacion': '' })} className="text-[14px] leading-[1.35] text-[#5F6470]">{texto}</p>}
      <div className="flex gap-2.5">
        <button type="button" onClick={onAnadirLugares} data-ultimo-dia="lugares" className={caja} style={dorado ? BOTON_ORO : { background: '#FFFFFF', boxShadow: 'var(--tarjeta-sombra)', border: '1px solid rgba(181,138,46,.35)' }}>
          <CirculoMarmol lado={38}>
            <Icono nombre="anadir" size={18} />
          </CirculoMarmol>
          <span className="text-[16px] font-bold leading-none">Añadir lugares</span>
          <span className="text-[12px] font-medium leading-[1.25] opacity-70">Busca un sitio y ponlo en tu día</span>
        </button>
        <button type="button" onClick={onLoQueQuedo} data-ultimo-dia="quedo" className={caja} style={{ background: '#FFFFFF', boxShadow: 'var(--tarjeta-sombra)', border: '1px solid rgba(181,138,46,.35)' }}>
          <CirculoMarmol lado={38}>
            <Icono nombre="marcador" size={18} />
          </CirculoMarmol>
          <span className="text-[16px] font-bold leading-[1.1]">Lo que te quedó por ver</span>
          <span className="text-[12px] font-medium leading-[1.25] text-[#5F6470]">Lo que dejaste pendiente</span>
        </button>
      </div>
    </div>
  )
}

function BloqueDelPaseNoche({ destino, lineas, onVerPase }: { destino: string; lineas: string[]; onVerPase: () => void }) {
  const botonPase = useBotonDelPase(destino)
  return (
    <div data-ultimo-dia-pase-bloque className="relative flex flex-col gap-3 overflow-hidden rounded-[24px] p-4" style={{ background: AZUL_PASE, boxShadow: SOMBRA_PASE, color: '#FBF3E2' }}>
      <div className="flex items-center gap-3">
        <CandadoRedondo diametro={38} datos="dia-de-vuelta" />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[.16em] text-[#F3D88F]">{`Con el ${nombreDelPase(destino)}`}</span>
          <span className="font-display text-[24px] leading-[1.05]">Tu último día, preparado</span>
        </span>
      </div>
      <ul className="flex flex-col gap-1.5">
        {lineas.map((l) => (
          <li key={l} className="flex items-start gap-2 text-[13.5px] leading-[1.3] text-[#FBF3E2]/90">
            <span className="mt-0.5 flex-none text-[#F3D88F]"><Icono nombre="hecho" size={14} grosor={2.2} /></span>
            {l}
          </li>
        ))}
      </ul>
      <button type="button" onClick={botonPase.visto ? botonPase.abrir : onVerPase} data-ultimo-dia-pase="sin-pase" className="zona-toque flex h-[46px] w-full items-center justify-center gap-1.5 rounded-[16px] text-[15px] font-bold text-[#F3D88F]" style={{ background: 'rgba(255,255,255,.06)', boxShadow: 'inset 0 0 0 1.3px rgba(233,199,122,.6)' }}>
        {botonPase.texto}
        <Icono nombre="adelante" size={16} />
      </button>
    </div>
  )
}

/**
 * LA TARJETA DEL DÍA DE VUELTA DE DÍAS (10S11 §4; V103e, Design «Día de vuelta»). Los textos salen de `src/lib/diaDeVuelta.ts`. Dos formas:
 *  · SIN la hora del vuelo (tren, autobús, barco): el bloque «Falta tu vuelo de vuelta» con [Añadir tu vuelo] (el único dorado), «¿Aún te queda algo por ver?» con [+ Añadir lugares] y [Explorar] y, solo sin pase,
 *    la tarjeta azul noche del pase (abre la lista del pase). Con el cobro apagado nadie está sin pase: no sale.
 *  · CON la hora (o en coche): la tarjeta de siempre (hasta qué hora es suyo el día, la invitación y los dos botones).
 * Conserva `data-tarjeta-ultimo-dia` (con-pase / sin-pase), el mismo gancho de siempre.
 */
export function TarjetaTuUltimoDia({ textos, conPase, destino, modo, onAnadirVuelo, onAnadirLugares, onLoQueQuedo, onVerPase, sinTitulo = false }: { /** (V103k) La cabecera del día ya dice «Vuelves a casa»: la tarjeta no lo repite. */ sinTitulo?: boolean; textos: TextosDelDiaDeVuelta; conPase: boolean; destino: string; modo: MedioDeLaVuelta; onAnadirVuelo: () => void; onAnadirLugares: () => void; onLoQueQuedo: () => void; onVerPase: () => void }) {
  const pase = usePasePintable()
  const sinVuelo = Boolean(textos.botonAnadirVuelo)
  // (V130d §2) Con algo que ver, el diseño «a tu manera» con y sin pase; el bloque azul noche del pase, solo sin él.
  const aTuManera = textos.conLugares && pase !== 'pendiente'
  const conBloqueDelPase = !conPase && pase === 'sin' && Boolean(textos.lineasDelPase)
  const icono = modo === 'tren' ? 'tren' : modo === 'bus' ? 'bus' : modo === 'ferry' ? 'barco' : 'avion'
  // Sin el vuelo, el botón claro de toda la app; con él, el de borde de siempre.
  const claseDeBoton = `zona-toque flex h-[46px] flex-1 items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold transition-transform active:scale-[.98] ${sinVuelo ? '' : clasesBotonBorde()}`
  const estiloDeBoton = sinVuelo ? BOTON_CLARO : undefined
  const botones = textos.conLugares && (
    <div className="flex gap-2.5">
      <button type="button" onClick={onAnadirLugares} data-ultimo-dia="lugares" className={claseDeBoton} style={estiloDeBoton}>
        + Añadir lugares
      </button>
      <button type="button" onClick={onLoQueQuedo} data-ultimo-dia="quedo" className={claseDeBoton} style={estiloDeBoton}>
        Lo que te quedó por ver
      </button>
    </div>
  )

  if (sinVuelo) {
    return (
      <div data-tarjeta-ultimo-dia={conPase ? 'con-pase' : 'sin-pase'} data-falta-vuelo className="flex flex-col gap-[18px] text-[#1C2230]">
        <div className="flex flex-col gap-3.5 rounded-[20px] border-[1.5px] border-dashed border-[rgba(28,90,150,.45)] p-3.5" style={{ background: 'linear-gradient(180deg,#EEF5FB,#F7FAFD)' }}>
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full border border-dashed border-[rgba(28,90,150,.55)] bg-white text-[#1C5A96]">
              <Icono nombre={icono} size={20} />
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <h3 data-ultimo-dia-titulo className="font-display text-[22px] leading-[1.05]">{textos.titulo}</h3>
              <p data-ultimo-dia-texto className="text-[13.5px] leading-[1.3] text-[#5F6470]">{textos.texto}</p>
            </span>
          </div>
          <button type="button" onClick={onAnadirVuelo} data-ultimo-dia="anadir-vuelo" className="zona-toque flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl text-[15.5px] font-bold transition-transform active:scale-[.98]" style={BOTON_ORO}>
            <Icono nombre={icono} size={18} />
            {textos.botonAnadirVuelo}
          </button>
        </div>
        {aTuManera ? (
          <>
            <BloqueATuManera texto={null} /* (V131d §1) sin vuelo, ninguna frase bajo el título */ dorado={false} onAnadirLugares={onAnadirLugares} onLoQueQuedo={onLoQueQuedo} />
            {conBloqueDelPase && <BloqueDelPaseNoche destino={destino} lineas={textos.lineasDelPase!} onVerPase={onVerPase} />}
          </>
        ) : (
          <>
            <div className="flex flex-col gap-2.5">
              {textos.invitacion && <p data-ultimo-dia-invitacion className="text-[14px] font-medium leading-[1.35] text-[#5F6470]">{textos.invitacion}</p>}
              {botones}
            </div>
            {textos.lineaPase && pase === 'sin' && (
              <button type="button" onClick={onVerPase} data-ultimo-dia-pase="sin-pase" className="relative flex w-full items-center gap-3 overflow-hidden rounded-[20px] py-3 pl-3.5 pr-3 text-left" style={{ background: AZUL_PASE, boxShadow: SOMBRA_PASE, color: '#FBF3E2' }}>
                <CandadoRedondo diametro={34} datos="dia-de-vuelta" />
                <span className="min-w-0 flex-1 text-[13px] leading-[1.35] text-[#FBF3E2]/85">
                  <LineaConPase texto={textos.lineaPase} destino={destino} />
                </span>
                <span className="flex-none text-[#F3D88F]">
                  <Icono nombre="adelante" size={16} />
                </span>
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: 'inherit' }}>
                  <span className="absolute" style={{ top: '-20%', bottom: '-20%', left: 0, width: '22%', background: 'linear-gradient(90deg,transparent,rgba(255,236,170,.2),transparent)', animation: 'pase-brillo 5.5s ease-in-out infinite' }} />
                </span>
              </button>
            )}
          </>
        )}
      </div>
    )
  }

  if (aTuManera) {
    return (
      <div data-tarjeta-ultimo-dia={conPase ? 'con-pase' : 'sin-pase'} className="mt-2 flex flex-col gap-3.5">
        <BloqueATuManera texto={textos.texto} esTextoDelVuelo dorado onAnadirLugares={onAnadirLugares} onLoQueQuedo={onLoQueQuedo} />
        {conBloqueDelPase && <BloqueDelPaseNoche destino={destino} lineas={textos.lineasDelPase!} onVerPase={onVerPase} />}
      </div>
    )
  }

  return (
    <div data-tarjeta-ultimo-dia={conPase ? 'con-pase' : 'sin-pase'} className="mt-2 flex flex-col gap-3 rounded-2xl border border-[rgba(166,124,82,.22)] bg-[#FFFDF8] p-4 text-[#1C2230]">
      {!sinTitulo && <h3 data-ultimo-dia-titulo className="font-display text-[24px] leading-[1.1]">{textos.titulo}</h3>}
      <p data-ultimo-dia-texto className="text-[14.5px] leading-[1.45] text-[#1C2230]">{textos.texto}</p>
      {textos.invitacion && (
        <p data-ultimo-dia-invitacion className="text-[14.5px] leading-[1.45] text-[#1C2230]">{textos.invitacion}</p>
      )}
      {botones}
      {textos.lineaPase &&
        (conPase ? (
          <p data-ultimo-dia-pase="con-pase" className="text-[13px] leading-[1.4] text-[#1C2230]/70">{textos.lineaPase}</p>
        ) : (
          <button type="button" onClick={onVerPase} data-ultimo-dia-pase="sin-pase" className="flex w-full items-center gap-3 text-left" style={{ background: AZUL_PASE, boxShadow: SOMBRA_PASE, borderRadius: 20, padding: '13px 14px' }}>
            <CandadoRedondo diametro={30} datos="dia-de-vuelta" />
            <span className="min-w-0 flex-1 text-[13px] leading-[1.35] text-[#FBF3E2]/85"><LineaConPase texto={textos.lineaPase} destino={destino} /></span>
          </button>
        ))}
    </div>
  )
}
