import { useState } from 'react'
import type { Persona } from '../../store/useViajeCompartido'
import { BotonHoja, Hoja } from '../ui/Hoja'
import { HojaOpciones, ICONOS_OPCION, OpcionTarjeta } from '../ui/HojaOpciones'
import { CaraDePersona } from './CarasDelViaje'
import { esDeNino } from '../../lib/ninos'

/**
 * (V113u, V113z; Design «Reservas en grupo · alguien sin móvil» y «Personas del viaje · dos grupos») Las piezas de las personas que aún no tienen cuenta dentro de «Personas del viaje»:
 * el título pequeño de cada parte, las filas de «POR COMPLETAR», «Añadir a alguien» (dos opciones directas) la hoja de un solo campo «Nombre» (añadir) y la de «Nombre y apellidos» (V130b).
 */

/** «Niño · 6 años» (sin edad conocida, nada). */
export const lineaDeEdad = (p: Persona): string => (p.edad == null ? '' : [p.edad <= 17 ? 'Niño' : '', `${p.edad} ${p.edad === 1 ? 'año' : 'años'}`].filter(Boolean).join(' · '))

/** El gris «Niño · 4 años» sobra si el nombre ya lo dice («Niño (4 años)»). */
const edadRepetida = (p: Persona): boolean => /^niñ[oa] \(\d+ años?\)$/i.test((p.nombre ?? '').trim())

export function TituloDeParte({ children }: { children: string }) {
  return (
    <span data-parte-de-personas={children} style={{ display: 'block', margin: '12px 2px 6px', font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase', color: '#8E6820' }}>
      {children}
    </span>
  )
}

const MINI: React.CSSProperties = { height: 30, padding: '0 12px', borderRadius: 999, border: '1px solid rgba(181,138,46,.55)', background: '#fff', color: '#6E5018', font: "600 12.5px 'Geist'", cursor: 'pointer', whiteSpace: 'nowrap' }

/**
 * «POR COMPLETAR» (Design «Personas del viaje · dos grupos»; V113z): inicial, nombre (hasta 2 líneas) y, a la derecha, [Invitar] (no en quien «va sin la app») y la flechita; una persona con nombre genérico («Persona 3») lleva además el lápiz.
 * Al tocar la fila (o el lápiz o la flechita): su menú (V130b). Los únicos grises: «Sus billetes los lleváis vosotros» y la edad si el nombre no la dice. Ponerle nombre NO la mueve de sitio.
 */
export function FilaPorCompletar({ persona, puede, alAbrir, alInvitar, tono }: { persona: Persona; puede: boolean; alAbrir: () => void; alInvitar: () => void; tono: number }) {
  return (
    <div role="listitem" data-persona-fila={persona.id} data-por-completar data-generica={persona.generica ? '' : undefined} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', borderRadius: 18, border: '1px solid rgba(181,138,46,.35)', background: '#fff', color: '#1C2230' }}>
      <button type="button" data-abrir-persona={persona.id} disabled={!puede} onClick={alAbrir} style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0, background: 'transparent', border: 'none', padding: 0, textAlign: 'left', cursor: puede ? 'pointer' : 'default', color: 'inherit' }}>
        <CaraDePersona persona={persona} tam={36} tono={tono} borde="#fff" />
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}>
          <span style={{ font: "700 15px/1.2 'Geist'", display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{persona.nombre}</span>
          {persona.sinApp && <span data-etiqueta-sin-app style={{ padding: '2px 9px', borderRadius: 999, background: '#E4F1E6', color: '#1F6B38', font: "700 10.5px 'Geist'" }}>Va sin la app</span>}
          {lineaDeEdad(persona) && !edadRepetida(persona) && <span data-edad-de-persona style={{ font: "500 12px 'Geist'", color: 'rgba(28,34,48,.6)' }}>{lineaDeEdad(persona)}</span>}
          {persona.sinApp && <span data-sus-billetes style={{ font: "400 12px/1.3 'Geist'", color: 'rgba(28,34,48,.5)' }}>Sus billetes los lleváis vosotros</span>}
        </span>
      </button>
      {puede && persona.generica && (
        <button type="button" data-renombrar-persona={persona.id} aria-label={`Poner nombre a ${persona.nombre ?? ''}`} onClick={alAbrir} style={{ ...MINI, width: 30, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3" />
          </svg>
        </button>
      )}
      {puede && !persona.sinApp && !esDeNino(persona) && (
        <button type="button" data-invitar-persona={persona.id} onClick={alInvitar} style={MINI}>
          Invitar
        </button>
      )}
      {puede && (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(28,34,48,.4)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
          <path d="M9 5l7 7-7 7" />
        </svg>
      )}
    </div>
  )
}

/** «Añadir a alguien»: DOS opciones directas, sin preguntar si tiene la app. */
export function HojaAnadirAAlguien({ alCerrar, alInvitar, alSoloNombre }: { alCerrar: () => void; alInvitar: () => void; alSoloNombre: () => void }) {
  return (
    <HojaOpciones onCerrar={alCerrar} etiqueta="Personas del viaje" titulo="Añadir a alguien" datos="anadir-a-alguien" z={94}>
      <OpcionTarjeta icono={ICONOS_OPCION.mas} titulo="Invitar a JUTRIP" linea="Tendrá el viaje en su móvil." flecha onClick={alInvitar} atributos={{ 'data-anadir-invitar': '' }} />
      <OpcionTarjeta icono="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20a7 7 0 0 1 14 0" titulo="Añadir sin la app" linea="Para quien no usará JUTRIP, como niños o abuelos. Sus billetes y cuentas los lleváis vosotros." flecha onClick={alSoloNombre} atributos={{ 'data-anadir-solo-nombre': '' }} />
    </HojaOpciones>
  )
}

/** Una hoja con SOLO el campo «Nombre» y su botón (añadir a alguien sin Jutrip). */
export function HojaDeNombre({ etiqueta, titulo, inicial = '', boton, alCerrar, alGuardar }: { etiqueta: string; titulo: string; inicial?: string; boton: string; alCerrar: () => void; alGuardar: (nombre: string) => void }) {
  const [nombre, setNombre] = useState(inicial)
  const valido = nombre.trim().length > 0
  return (
    <Hoja onCerrar={alCerrar} etiqueta={etiqueta} titulo={titulo} datos="nombre-de-persona" z={95}>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ font: "600 13px 'Geist'", color: '#1C2230' }}>Nombre</span>
        <input
          data-campo-nombre-persona
          autoFocus
          value={nombre}
          maxLength={40}
          onChange={(e) => setNombre(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && valido) alGuardar(nombre)
          }}
          className="campo-marmol"
          style={{ height: 50, borderRadius: 14, padding: '0 14px', font: "500 16px 'Geist'", border: '1px solid rgba(181,138,46,.4)', background: '#fff', color: '#1C2230' }}
        />
      </label>
      <BotonHoja tipo="principal" onClick={() => valido && alGuardar(nombre)} disabled={!valido} datos="guardar-nombre-persona">
        {boton}
      </BotonHoja>
    </Hoja>
  )
}

const CAMPO: React.CSSProperties = { height: 50, borderRadius: 14, padding: '0 14px', font: "500 16px 'Geist'", border: '1px solid rgba(181,138,46,.4)', background: '#fff', color: '#1C2230' }
const AYUDA: React.CSSProperties = { font: "400 12px/1.4 'Geist'", color: 'rgba(28,34,48,.5)' }

/**
 * (V130b; Design «Va sin la app · nombre y apellidos») Las dos cosas en UNA hoja: cómo se le llama (lo que se ve en la app) y su nombre y apellidos (privado, para reconocer sus billetes).
 * A quien sigue con el nombre genérico («Adulto 2») se le puede guardar solo el nombre y apellidos.
 */
export function HojaNombreYApellidos({ persona, alCerrar, alGuardar }: { persona: Persona; alCerrar: () => void; alGuardar: (nombre: string, completo: string) => void }) {
  const [nombre, setNombre] = useState(persona.generica ? '' : (persona.nombre ?? ''))
  const [completo, setCompleto] = useState(persona.completo ?? '')
  const valido = nombre.trim().length > 0 || (Boolean(persona.generica) && completo.trim().length > 0)
  const guardar = () => {
    if (valido) alGuardar(nombre, completo)
  }
  const campo = (rotulo: string, ayuda: string, dato: string, valor: string, poner: (v: string) => void, ejemplo: string, max: number) => (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ font: "600 13px 'Geist'", color: '#1C2230' }}>{rotulo}</span>
      <input
        {...{ [dato]: '' }}
        value={valor}
        maxLength={max}
        placeholder={ejemplo}
        autoCapitalize="characters"
        onChange={(e) => poner(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') guardar()
        }}
        className="campo-marmol"
        style={CAMPO}
      />
      <span style={AYUDA}>{ayuda}</span>
    </label>
  )
  return (
    <Hoja onCerrar={alCerrar} etiqueta={`${persona.sinApp ? 'Va sin la app' : 'Por completar'} · ${persona.nombre ?? ''}`} titulo="Nombre y apellidos" datos="nombre-y-apellidos" z={95}>
      {campo('Cómo lo llamáis', 'El nombre que se ve en la app', 'data-campo-como-lo-llamais', nombre, setNombre, 'p. ej. ABUELO', 40)}
      {campo('Nombre y apellidos', 'El de su DNI o pasaporte', 'data-campo-nombre-completo', completo, setCompleto, 'p. ej. PEPE LÓPEZ', 80)}
      <span style={{ font: "400 13px/1.4 'Geist'", color: 'rgba(28,34,48,.6)' }}>Para reconocer sus billetes y entradas.</span>
      <BotonHoja tipo="principal" onClick={guardar} disabled={!valido} datos="guardar-nombre-persona">
        Guardar
      </BotonHoja>
    </Hoja>
  )
}
