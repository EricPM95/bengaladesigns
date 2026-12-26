// Entrada que empaqueta pruebaV124g: «Mi cuenta», el pago compartido, pagar una parte, quien entra más tarde y el aviso de quitar.
import { construirPresupuesto, lineaCuenta } from '../../src/lib/presupuesto'
import { calcularCuentas, aCentimos } from '../../src/lib/cuentasGrupo'
import { apuntarGente, gruposDePago, marcaDeMiCuenta, ponerPagoCompartido, sinLineaEnLaComun } from '../../src/lib/cuentaPersonal'
import { fraseDeDeuda } from '../../src/lib/frasesDeCuentas'
import { categoriaDeAportacion } from '../../src/lib/lineasDelPresupuesto'
import { textoDelAviso } from '../../shared/avisos/textos.js'
import { suena } from '../../src/lib/politicaDeAvisos'

export { sinLineaEnLaComun, construirPresupuesto, lineaCuenta, calcularCuentas, aCentimos, apuntarGente, gruposDePago, marcaDeMiCuenta, ponerPagoCompartido, fraseDeDeuda, categoriaDeAportacion, textoDelAviso, suena }
