// (V103k) Lo de _v100_entrada.ts más el horario de las paradas, los avisos de cierre y la zona de Lanzarote.
export * from './_v100_entrada'
export { lineaDeCierre, CERRADO_ESE_DIA, LLEGAS_CERRADO } from '../../src/lib/lineaDeCierre'
export { horarioDeParada } from '../../src/lib/horarioDeParada'
export { revisarCierre } from '../../src/lib/revisarLasHoras'
export { avisarSiCierra, useAvisoDeCierre } from '../../src/lib/avisoDeCierre'
export { adaptarDiasDeCoche } from '../../src/lib/adaptarVuelos'
export { estadoDelPaseParaDocumentos, fijarSinPaseParaDocumentos } from '../../src/lib/pago'
export { fijarServidorDiceSinPase } from '../../src/lib/pago'
