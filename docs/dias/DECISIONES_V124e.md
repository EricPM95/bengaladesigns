# V124e · decisiones

- **La portada se compone en el móvil, no en el servidor.** Las condiciones de Mapbox no dejan guardar sus imágenes de mapa en nuestro servidor ni en el proyecto. Se compone la primera vez (imagen de calles de Mapbox + nuestras fotos), se guarda en el móvil 30 días y desde entonces sale al momento. La primera vez tarda un segundo o dos. Sin conexión salen calles dibujadas y no se guarda.
- **Las líneas de la portada** son de adorno (hasta 4, de oeste a este), con los colores de los días; las fotos, las de los sitios más conocidos del destino que tienen foto propia.
- **`/api/pool-photos` admite `soloPropias`:** la portada no hace que el servidor mire la caché ni busque fotos fuera.
- **Se quita [Ver otra vez]** (lo pide el punto 2). La animación sigue saliendo la primera vez (y con cada día nuevo, solo ese día), como en la V115b.
- **El «+1» de un pin** pasa a contar las fotos de más de esa parada (antes contaba los pins juntados encima). Los juntados son el círculo dorado.
- **La miniatura sin calles (`MiniMapa`)** ya no se usa en el bloque; queda para cuando no hay mapa dentro.
- **La lista de paradas de un día** sigue bajo el resumen (con su propio desplazamiento, como mucho un 26 % del alto).
- **No había en la carpeta el dibujo de Design «La animación al abrir · 4 momentos»:** se ha hecho con la descripción del prompt y el dibujo de la V115b (3 momentos).
