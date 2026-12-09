# DECISIONES V97f (9-dic): pantallas, carga, Alojamiento, el ⚠ y el crédito de las fotos

## 1. La carga que sobra
- La animación de entrada (`#apertura`, `index.html`) se queda en su FINAL (`animation … both`) hasta que la app dice que la pantalla de después ya está bajada: `App.tsx` pone `data-app-lista="1"` en `<html>` cuando `cargaInicialHecha` y ya se ha bajado `RouteScreen` (las 5 pestañas) o `TrazoFlow` (formulario). `main.tsx` espera a esa marca antes de quitarla (comprueba cada 100 ms; tope de 8 s por si la app no contesta). Nunca «CARGANDO…» justo detrás de la animación. En desarrollo se quita al momento, como antes.
- Con la app abierta y quieta, en reposo (`requestIdleCallback`, tope 3 s), se bajan por detrás `RouteScreen` (Hoy, Ruta, Días, Explorar, Reservas) y `TrazoFlow`. El Perfil ya se bajaba solo en reposo (`precargarPerfil`). Son archivos de la app: 0 peticiones a Supabase.
- Causa del «CARGANDO…» al ir a Reservas la primera vez tras subir versión: se pasaba del Perfil a la ruta, y el archivo de `RouteScreen` aún no estaba bajado (cada versión nueva estrena nombres de archivo y la caché del navegador no los tiene).

## 2. Alojamiento en {destino}
- `PantallaAlojamiento.tsx`: fuera la cruz y el título (el buscador de alojamientos ya trae su cabecera). Se queda el mapa/buscador tal cual y «¿Ya tienes alojamiento? Añádelo». Debajo, `BottomBar` (Hoy, Ruta, Días, Explorar, Reservas) con la pestaña de donde se abrió marcada (Reservas, al venir de Reservas); tocar una pestaña cierra la pantalla y pasa a ella. Escape sigue cerrando. El diálogo conserva `aria-label="Alojamiento en {destino}"`.
- Otras pantallas abiertas desde Reservas (revisadas, SIN cambiar): «¿Dónde te alojas?» (`MapaDelAlojamiento`, nuestro propio mapa con su título encima, no hay otra cabecera detrás); «Todas las actividades» (`TodasLasActividades`, página nuestra con cruz y título, sin cabecera ajena); la hoja `OtraReservaBuscador` y `AddReservationSheet` (hojas de abajo, no pantallas con otra cabecera). El caso de «doble cabecera» era solo el del buscador de alojamientos (Stay22 dentro de un iframe).

## 3. El ⚠ en la pestaña oscura
- Faltaba SOLO en la página del destino (la de «Roma · Actividades en Roma · Alojamientos en Roma»): `BotonCuentanos` se escondía con `[data-pagina-destino]` desde la V28b. Quitada esa regla; ahora solo se esconde mientras el propio reporte está abierto. Medalla y cámara ya salían siempre (no tienen condición de pantalla). Resto de pantallas del viaje (Hoy, Ruta, Días, Explorar, Reservas, Presupuesto, Cuentas, Alojamiento, Todas las actividades): ya llevaban los tres. Fuera del viaje (Perfil sin viaje, página de destino sin viaje) no hay pestaña, como antes.

## 4. El crédito de la foto de Mis viajes
- ¿Obligatorio? Las portadas de destino que no son nuestras vienen de Unsplash por su API (`fetchPlacePhotoDetail`) y se enseñan directamente desde Unsplash: las condiciones de la API piden citar al autor y a Unsplash con enlace. La licencia de Unsplash en sí no lo exige, pero para la API sí; además la app ya lo hace en la ficha de la parada (`FotoCredito`) y lo cuenta en «Créditos». Por eso se MANTIENE, pero pequeño, discreto y sin pisar nada: una línea de 9 px, gris, DEBAJO de la foto y dentro de la tarjeta (`TarjetaDeViaje`, `data-credito-portada`), con puntos suspensivos si es larga. Las portadas de Eric (`propia`) siguen sin crédito (regla 6z6e).
- `pruebaV12` pedía el crédito arriba y pequeño sobre la foto: ahora pide que esté debajo de la foto, dentro de la tarjeta y sin tapar las fechas.
- Si Eric prefiere no enseñarlo en la tarjeta y dejarlo solo en «Créditos», es borrar ese `<p>`: queda su texto genérico en «Créditos».

## 5. `pruebaTanda10N5_perfil`
- Fallaba solo la comprobación «el [+] no tapa lo último»: el [+] flota (V96c) y la prueba medía con el Perfil sin bajar. Ahora baja del todo antes de medir. El botón no se ha tocado.

## Pruebas
- `pruebaV97f` (código, pestañas sin carga, Alojamiento, pestaña con tres botones, crédito), a 390 px.
