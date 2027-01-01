// (V134a) Dentro de la app de las tiendas, la dirección de `/api` se pone ANTES de cargar nada más (por si un módulo pregunta al cargarse). En la web no hace nada.
import { enAppNativa } from './direccionDeLaApp'
import { instalarFetchConCuenta } from './fetchConCuenta'

if (enAppNativa()) instalarFetchConCuenta()
