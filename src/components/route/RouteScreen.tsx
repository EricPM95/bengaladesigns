import { PreguntaMismaCompra } from './reservas/PreguntaMismaCompra'
import { AdaptarDiasDeCoche } from './AdaptarDiasDeCoche'
import { motion } from 'framer-motion'
import { HuecoDeExcursionDirecta } from './reservas/HuecoDeExcursionDirecta'
import { RouteView } from './RouteView'
import { AvisoSolape } from './reservas/AvisoSolape'
import { AlojamientoHost } from './alojamiento/AlojamientoHost'
import { RelecturaConElPase } from './reservas/RelecturaConElPase'
import { BotonFlotanteLogros } from '../logros/momentos/BotonFlotanteLogros'
import { CamaraDeViajeGlobal } from './CamaraDeViajeGlobal'
import { VentanaDeUbicacion } from './ubicacion/VentanaDeUbicacion'
import { HojaPorFueraPrimeraVez } from './dayDetail/HojaPorFueraPrimeraVez'
import { BotonCuentanos } from '../cuentanos/BotonCuentanos'
import { PiezaSegura } from '../PiezaSegura'
import { ReorganizarHost } from '../reorganizar/ReorganizarHost'
import { PestanaFlotante } from '../flotantes/PestanaFlotante'
import { PantallaPresupuesto } from './presupuesto/PantallaPresupuesto'

/**
 * La pantalla de la ruta (RUTA, DÍAS, EXPLORAR, RESERVAS, HOY, el mapa, las fichas…). Está en su propio archivo para que la app cargue esto solo cuando se abre (Tanda 8A3):
 * al abrir, el móvil solo lee lo de la primera pantalla. Mientras llega, App.tsx pone un fondo vacío del mismo tamaño.
 */
export default function RouteScreen() {
  return (
    <motion.div key="route" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, ease: 'easeOut' }} className="h-dvh">
      <RouteView />
      <AvisoSolape />
      <AlojamientoHost />
      <PiezaSegura nombre="RelecturaConElPase">
        <RelecturaConElPase />
      </PiezaSegura>
      <HuecoDeExcursionDirecta />
      <PreguntaMismaCompra />
      <AdaptarDiasDeCoche />
      <PantallaPresupuesto />
      <BotonFlotanteLogros />
      <CamaraDeViajeGlobal />
      {/* (V118b) «Tu viaje, en su sitio»: una vez por viaje, de 10 días antes al primer día, en cualquier pestaña. */}
      <PiezaSegura nombre="HojaPorFueraPrimeraVez">
        <HojaPorFueraPrimeraVez />
      </PiezaSegura>
      <PiezaSegura nombre="VentanaDeUbicacion">
        <VentanaDeUbicacion />
      </PiezaSegura>
      <PiezaSegura nombre="BotonCuentanos">
        <BotonCuentanos />
      </PiezaSegura>
      <ReorganizarHost />
      {/* (V97c) La pestaña oscura de los botones flotantes: pone los huecos; cada botón se dibuja dentro del suyo. */}
      <PestanaFlotante />
    </motion.div>
  )
}
