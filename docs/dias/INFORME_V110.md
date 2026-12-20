# INFORME V110 (a–e) · resumen de la cadena del 20-dic

- **V110a** · La zona del alojamiento de Roma sí cambia el día 1 con vuelo (arreglada la propuesta guardada 30 s, que ignoraba la zona). V108d y V109b completadas. Los logros de viajero ya no salen durante el viaje: salen al final.
- **V110b** · Ficha «Tu alojamiento» con «+ Otro hotel» (sin «Buscar alojamiento», línea de noches sin hotel); asteriscos y «opcional» en las fichas de añadir a mano; zona con candado hasta saber el pase; tarjeta del hotel sin cuadro de cama; el mapa «¿Dónde te alojas?» tapa todo con el teclado (**probar en un iPhone de verdad**).
- **V110c** · Resumen del día y del viaje con el diseño nuevo (medalla clara con su grado, mosaico, cifras, Emblemas con la maravilla, Dorados en una tarjeta, Gemas por colección, día flojo con «Mañana», «Roma, ya es tuya»); sin logros de viajero; nunca «tu destino».
- **V110d** · «¡Tu colección crece!» (filas con barras que suben y sello «NUEVO», vuelta al mundo la última) y la vuelta al mundo cuenta solo las idas (Barcelona → Roma ≈860 km).
- **V110e** · Lo del pase no se cuela sin pase: `pagoActivo()` es el pase de verdad («Sin pase (prueba)» manda); el día de prueba solo abre HOY (`pagoActivoEnHoy()`); arreglada una carrera al cambiar de HOY.

**Migraciones pendientes:** ninguna en toda la cadena. **Pendiente de decidir (Eric):** punto 4 de la V110e (día de la vuelta que no recibe sitios), qué filas lleva «¡Tu colección crece!» y si se quita la pantalla de los km previa al resumen (V110d). Detalle en cada `INFORME_V110x.md` y `DECISIONES_V110x.md`.
