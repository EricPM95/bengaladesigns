import { useId } from 'react'

/**
 * (V102a) EL LOGO JUTRIP EN DIBUJO (SVG), no en letras: el traductor del navegador no puede cambiarlo. Calcado de la misma letra (Italiana) y con las mismas medidas que `shared/marca/logoJutrip.js`:
 * 1000 unidades = 1 cuerpo, separación .28, alto de línea 1.25 y la estrella sobre la I. `tam` es el cuerpo en px, como en `PalabraJutrip`.
 */
const LETRAS: { d: string; x: number }[] = [{"d":"M45 -699L223 -699L223 -122L221 -94L217 -72L210 -52L199 -34L191 -26L183 -20L163 -10L141 -4L110 0L79 0L49 -3L21 -7L-17 -18L-20 -19L-17 -26L20 -15L41 -11L70 -8L87 -8L99 -10L107 -13L115 -18L124 -29L131 -46L136 -72L138 -93L139 -130L139 -689L46 -690Z","x":280},{"d":"M70 -699L153 -699L153 -299L154 -250L158 -199L163 -166L170 -135L179 -107L189 -85L201 -66L216 -50L238 -32L259 -20L279 -13L304 -8L332 -6L365 -7L398 -13L428 -24L454 -39L478 -59L499 -83L514 -107L529 -141L537 -168L543 -196L547 -223L550 -257L551 -299L551 -699L564 -700L564 -690L564 -278L562 -243L556 -196L549 -164L540 -136L523 -99L503 -70L480 -46L453 -26L426 -12L396 -2L365 3L325 4L287 2L243 -5L212 -14L181 -29L150 -50L131 -67L112 -93L101 -114L95 -128L85 -159L78 -192L74 -220L71 -255L70 -299Z","x":853},{"d":"M30 -699L460 -699L460 -690L286 -689L286 -174L286 0L203 0L203 -689L31 -690Z","x":1762},{"d":"M229 -699L291 -700L341 -697L383 -690L406 -684L426 -677L456 -662L469 -653L482 -641L494 -627L503 -614L510 -600L516 -583L520 -564L522 -545L522 -521L520 -499L514 -469L509 -453L497 -425L488 -409L478 -395L468 -384L455 -373L442 -364L428 -356L410 -348L371 -336L571 0L478 0L387 -154L282 -330L154 -331L153 0L70 0L70 -691L131 -696ZM247 -690L194 -687L153 -682L153 -341L302 -341L317 -342L342 -348L363 -355L376 -362L388 -371L398 -381L408 -393L415 -404L423 -420L434 -453L438 -474L441 -500L442 -546L440 -566L436 -586L426 -613L419 -626L411 -637L398 -652L376 -668L364 -674L348 -680L319 -687L283 -690Z","x":2532},{"d":"M70 -699L248 -699L248 -690L199 -689L199 -10L248 -10L248 -3L248 0L70 0L71 -10L116 -10L116 -689L71 -690Z","x":3413},{"d":"M228 -699L276 -700L315 -699L346 -696L370 -692L396 -686L425 -676L447 -665L464 -654L481 -638L493 -624L506 -602L514 -583L519 -562L522 -536L522 -511L519 -482L512 -449L506 -432L498 -413L480 -382L468 -367L456 -356L444 -347L423 -335L401 -326L378 -319L358 -315L333 -312L303 -311L154 -311L153 -211L153 0L70 0L70 -691L131 -696ZM247 -690L194 -687L153 -682L153 -321L302 -321L324 -323L342 -328L355 -332L371 -340L384 -349L393 -357L401 -366L411 -380L419 -395L426 -411L436 -448L441 -488L442 -511L441 -541L440 -558L436 -579L426 -608L411 -633L395 -652L375 -667L349 -679L323 -686L286 -690Z","x":4011}]

export function LogoJutripSvg({ tam = 46, tono = 'claro' }: { tam?: number; tono?: 'claro' | 'oscuro' }) {
  const id = `jl${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const paradas = tono === 'oscuro' ? ['#FFF6DC', '#E9C77A', '#9A7228', '.48'] : ['#C99A44', '#8E6820', '#5A4010', '.55']
  return (
    <svg data-palabra-jutrip data-logo-jutrip role="img" aria-label="JUTRIP" {...({ translate: 'no' } as object)} className="notranslate" width={(4863 * tam) / 1000} height={1.25 * tam} viewBox="0 0 4863 1250" style={{ display: 'block', overflow: 'visible', filter: tono === 'oscuro' ? 'none' : 'drop-shadow(0 2px 3px rgba(110,80,24,.25))' }}>
      <defs>
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF6DC" />
          <stop offset=".3" stopColor="#F3D88F" />
          <stop offset=".55" stopColor="#C99A44" />
          <stop offset=".8" stopColor="#8E6820" />
          <stop offset="1" stopColor="#E9C77A" />
        </linearGradient>
      </defs>
      {LETRAS.map((l, i) => (
        <path key={i} transform={`translate(${l.x} 964)`} d={l.d} fill={`url(#${id}v)`} fillRule="evenodd" />
      ))}
      <linearGradient id={`${id}v`} gradientUnits="userSpaceOnUse" x1="0" y1="-964" x2="0" y2="286">
        <stop offset="0" stopColor={paradas[0]} />
        <stop offset={paradas[3]} stopColor={paradas[1]} />
        <stop offset="1" stopColor={paradas[2]} />
      </linearGradient>
      {/* La estrella, como grupo (no otro <svg> dentro): 260 de lado sobre su dibujo de 120. */}
      <g transform="translate(3442 -200) scale(2.1667)">
        <path d="M60 4L71 49L116 60L71 71L60 116L49 71L4 60L49 49Z" fill={`url(#${id}e)`} stroke="#6E5018" strokeWidth="3" />
      </g>
    </svg>
  )
}
