# DECISIONES V96 · Los exclusivos (parte 1: nombres, números, dibujos, fichas, estudio)

## Migraciones de Supabase que harían falta
**Ninguna para esta parte.** No se ha creado ninguna.
- El número de Edición Cero (Nº 07 / 50) sale del orden en que se dio (`achievements`, `logro = 'viajero:probador'`, por `ganado_en`): `repo.ordenProbador`, ≤ 50 filas de 2 columnas (~3 KB), solo cuando alguien que lo tiene abre «Todos mis logros» o lo gana. Si algún día pesara, haría falta una columna con el número guardado (migración): no hace falta hoy.
- El número de Primeras huellas ya lo da `logro_orden_pionero` (existente).
- **Parte 2 (Panel): tampoco hace falta migración.** El interruptor «Se puede ganar» se guarda en `app_config` (tabla de la 0020, clave `exclusivos_apagados`, un JSON con los ids apagados), solo escribe el servidor. No se ha creado ninguna tabla (así que no toca `empezar_de_cero`). Nada queda sin guardar.

## Decisiones
- **Dibujo copiado:** «Emblemas Exclusivos»: piezas `Piezas/Exclusivo Fundador`, `Cero`, `Roma Gira`, `Roma Siluetas`, `Lanza Siluetas`. Cristal, Holo y Montaje son pruebas de Design: no se usan.
- **`Piezas/Exclusivo Roma Gira.dc.html` llega cortado** (sin `</script>` al final): `dc2tsx.mjs` ahora lo tolera.
- Las piezas de Design traían «37 / 100» y «ROMA 2027» escritos a mano: se han hecho propiedades (`n`/`de`, `rotulo`). Sin número, la silueta no pinta cifra.
- **Edición Cero:** Design no pone «Nº» en F2 (dice «el número va grande en la ficha»); el prompt manda: fila «Nº» con «07 / 50» en grande.
- **Edición del año de Lanzarote (y otros):** Design solo dibuja Roma 2027; los demás destinos usan la pieza anterior (`ExclusivoHolo`, con su paisaje). Hace falta dibujo de Design.
- **Primeras huellas de un destino sin silueta:** sale la de Roma (apuntado en CLAUDE.md que un destino nuevo añade la suya). Lanzarote tiene `pionero.activo = false`: la ficha F5 se comprueba con datos de ejemplo.
- **Ya no salen los exclusivos «por conseguir»** (silueta con «Hasta el 31 dic») ni en «Todos mis logros» ni en la ficha: Eric, «la ficha solo la ve quien ya lo tiene». El campo `exclusivos_abiertos` se queda vacío para no romper lo guardado en el móvil.
- **Sin «Usar como mi título»** en los exclusivos (en la ficha; el servidor sigue marcándolos `titulable`).
- **Estudio de sonidos:** 4 tarjetas nuevas; `exclusivo_holo` ya no tiene tarjeta (su partitura se queda en el código por si hay algo guardado). Lo guardado de Eric bajo ese id sigue en su navegador; si quiere reutilizarlo, hay que reasignarlo a una de las cuatro.
- Resumen del día/viaje y vitrina pequeña dibujan los exclusivos sin número (cabe poco); la ficha, la pantalla de ganarlo y «Todos mis logros» sí lo llevan.

## Parte 2 (Panel › Exclusivos)
- **Interruptor:** `app_config`, leído por el servidor con memoria de 5 minutos (1 fila, ~60 bytes); al pulsar el interruptor la memoria se refresca al momento (en otras instancias de Vercel puede tardar hasta 5 min). Solo bloquea lo NUEVO.
- **Dar Edición Cero por correo:** se rechaza con el interruptor apagado y al llegar a 50 (el límite de `ajustes.json`). Darla a quien ya la tiene no cambia su número. El número es el puesto por hora en que se dio.
- **Lista y clasificación:** como mucho 200 filas por exclusivo (se enseñan 100 por tarjeta); la clasificación cuenta esas filas (si hay más de 200 de uno, lo dice). Número de Primeras huellas en la lista = puesto por hora dentro de su destino (el que gana cada persona sale del primer Visto; pueden diferir en un empate de horas).
- **DUDA PARA ERIC:** «La edición del año» de Lanzarote usa el `ExclusivoHolo` de siempre porque Design solo dibuja Roma 2027. Hace falta dibujo de Design para los demás destinos.
- **pruebaV36_cliente:** ver el informe final (comprobada contra el código anterior).
