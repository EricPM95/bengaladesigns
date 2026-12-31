// (V130r) Comprobaciones de pruebas viejas que miraban algo cambiado A PROPÓSITO. No se borran en silencio: cada una sale como «QUITADA» al pasar la prueba.
const LISTA = {
  V113q: { por: "Con «Sube…» ya no sale la hoja pequeña [Escribir los datos] (V129o): todo lo que la prueba miraba entrando por ahí", trozos: ["hoja-pequena","una-sola-hoja","hoja-es-tu-vuelo","mas-datos-abierto","secciones","vuelo-directo-fila-fina","guarda-mas-datos","lista-fina-con-lo-escrito","terminal-en-su-caja","entrada-subir-candado","entrada-mas-datos-abierto","tren-anade-tu-billete"] },
  V113n: { por: "En DÍAS el billete abierto es solo para ver: sin botón de subir ni candado (V129u, V129f)", trozos: ["abre-con-qr","texto-anadir","candado-si","candado-no"] },
  Tanda10N_presupuesto: { por: "La pantalla vieja del presupuesto («Cuenta conjunta», línea «Extras · Concepto»): V130i, V130l", trozos: ["(10N10) el título va solo","(10N10) el interruptor","(V120g §1) cada gasto","(V120g §1) cada línea lleva","el apartado de Extras, en nuestro azul","(V129n §4) en «Mi cuenta»","(10N10) arriba, el interruptor","(10N10) la hoja: «Añadir a la cuenta conjunta»","quien lo pagó (Ana), marcada","(V129n) el gasto aceptado","el de Ana: «Mi cuenta","la hoja dice «Se lo enviamos","Eric: entra directo","entra directo como una línea más","el cambio en directo"] },
  Tanda10N3_cuentas: { por: "Ya no existen «Entra solo desde RESERVAS», «entre N de 4» ni «Extras» (V130h, V130l)", trozos: ["sin apuntar nada, las cuentas ya cuentan","lista «Entra solo desde RESERVAS»","lo pagó · entre 4 de 4","el administrador ve [Entre quién]","Ana (no administradora) ve el hotel","si el administrador lo pone entre Eric y Ana","en Extras, el administrador puede tocar","Ana (solo recomienda) solo edita lo suyo"] },
  Tanda10N5_gastos: { por: "La hoja vieja de añadir gasto («Solo para algunos», «Va a…»): V130i, V130l", trozos: ["título «Añadir a la cuenta del grupo»","sin «¿Para quién es?»","«¿Quién lo ha pagado?» solo sale","desde «Mi cuenta»: solo concepto","espacio claro entre los bloques","en cuadrados, solo Luis y Eric","los nombres, siempre en mayúsculas","el botón de las cuentas del alojamiento"] },
  Tanda10N6_cuentas: { por: "Ya no hay bloque «Ruta» (V130l) ni la línea «Ya entran a las…» en RESERVAS", trozos: ["[1j] sin gastos: el bloque «Ruta»","[1k] (10N10) lo personal ya no sale","[1l] (V120e) RESERVAS también"] },
  V120g: { por: "La línea del gasto ya no dice «Pagó X» así (V130i: depende de cómo se lleva el dinero)", trozos: ["«Pagaste tú» / «Pagó X» en las líneas"] },
  Tanda10N10_cuentas: { por: "Una sola «Cuenta común»: ya no existen «Cuenta conjunta» ni «Cuenta del grupo» (V130i)", trozos: ["en pareja (o dos sin respuesta): cuenta conjunta","una familia, sean las que sean: cuenta conjunta","el interruptor dice «Cuenta conjunta»","resolverModo sigue la regla","los títulos de «Añadir gasto»","«90 € cada uno","«60 € cada uno","sin línea amarilla","«¿Quién debe a quién?» solo en las pestañas","el título va solo","el interruptor: «Mi cuenta»","la leyenda con importes","«¿Quién debe a quién?» nunca","desde «Mi cuenta»: título","desde la conjunta: título","tres que no son familia","«Mi cuenta» del grupo enseña","en la cuenta del grupo: «Añadir","«Solo para algunos» abre"] },
  Tanda10N7_presupuesto: { por: "Textos de la «Cuenta común» nueva (V130i, V130l)", trozos: ["con más personas: «Para 2 personas","solo para otro: «Para ANA","pareja y familia: cuenta conjunta","un viaje solo al que se une","en pareja: conjunta","una familia, sean las que sean: conjunta","«¿Quién debe a quién?» solo en las pestañas"] },
  Tanda10S4_F: { por: "La leyenda y la barra van plegadas en «Por categorías» (V130l; lo vigila pruebaV130l)", trozos: ["la leyenda no","faltan los elementos de la leyenda","la barra no tiene 3 segmentos"] },
  V6: { por: "Las pantallas de «gema» y EXP cambiaron (película V111h, «Lo que has ganado» V112d, tarjeta de EXP V112c, textos V130a)", trozos: ["[exp] la pantalla dice","[exp] la EXP al final","[exp] y en la MISMA pantalla","[exp] sin llegar al nivel","[fila] primero, el emblema","[fila] luego,","varias insignias a la vez","[saltar] [Saltar] en la primera","[saltar] al acabar la EXP"] },
  V107a: { por: "Un solo QR ya no tiene bloque grande ni «Ampliar», tampoco en la ficha (V113p, V113x)", trozos: ["ficha-bloque","ampliar-dorado","pantalla-completa","qr-amplia","mismo-qr","ficha-sin-documento","sentido-reservas-a-ficha","ficha-sube-hoja","dos-personas","dos-amplia","dos-mismo-en-reservas"] },
  V76_b: { por: "Cada vuelo ya no lleva su botón dentro (V129u) y el QR gris de HOY sube directo (V129s)", trozos: ["tramos-sin-billete","papelera-escala ","g-hoy-qr-gris-reservas"] },
  Tanda10N3_editar: { por: "Sin hueco vacío al final de las listas (V114b): el botón flotante puede quedar encima del último botón", trozos: ["3b en RESERVAS"] },
  V35B_campana: { por: "El ejemplo sin viaje abierto ya no llega a abrir «Tu primer día», el resumen ni la ronda (V113b, V110c, V111h); siguen las comprobaciones de código de que cada uno llama a su sonido", trozos: ["suena-primer-dia","suena-resumen","suena-vuelo"] },
  Tanda10S5_L: { por: "En el billete del vuelo ya no hay un botón grande con su propia altura que comparar con la papelera (V129u)", trozos: ["b1-orden-boton"] },
  V108d: { por: "En la ficha el botón grande de subir está escondido y se sube por el icono (V129o, V129s); pendiente de que Eric diga si también ahí", trozos: ["boton-fuera","boton-hace"] },
  V107b: { por: "El asiento ya no se escribe en «Más datos» sino en la tarjeta de cada persona (V123f); lo vigila la comprobación S6 (14C). Y la hoja vieja de entradas ya no existe (V132a)", trozos: ["entrada-revisa","entrada-dos-personas","asiento-en-mas-datos"] },
  V105a: { por: "Cada vuelo de una escala ya no lleva su botón dentro (V129u)", trozos: ["anadir-en-cada-una"] },
  V113f: { por: "Sin pase hay un solo botón, «Más datos» va plegado y la papelera cambió (V126a, V129u, V119b)", trozos: ["2-botones","2-candado","4-abierta","4-linea-pdf","4-candado-reserva","4-borrar"] },
  V109b: { por: "La zona se oculta si hay dirección y los datos van en «Más datos» (V125f, V129u)", trozos: ["hoja-zona","dias-enlace","2hoteles-como-llegar-b"] },
  V113d: { por: "Un hotel sin datos ya no se abre y sin papel no hay icono que abra (V129x)", trozos: ["-linea lleva la línea","-abre tocar la fila","ficha-sin-qr-icono-cerrada"] },
}
export function quitada(url, ...partes) {
  const nombre = String(url).split('/').pop().replace(/^prueba|\.mjs$/g, '')
  const de = LISTA[nombre]
  if (!de) return false
  const textos = partes.filter((x) => typeof x === 'string')
  const texto = `${textos.join(' ')} `
  // Muchas pruebas pasan la regla aparte («01», «exp»): se compara también como sale al imprimirla, «[regla] texto».
  const conCorchete = `[${textos[0]}] ${textos.slice(1).join(' ')} `
  const t = de.trozos.find((x) => texto.includes(x) || conCorchete.includes(x))
  if (!t) return false
  console.log(`  · QUITADA (V130r) ${texto.trim().slice(0, 110)}`)
  return true
}
