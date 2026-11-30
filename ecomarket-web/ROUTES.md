# Rutas de EcoMarket Web

## Público y consumidor

- `/`: portada sin galería de mockups; la cabecera muestra solo “Iniciar sesión” y “Registrarse”.
- Tras iniciar sesión, la app redirige al panel correspondiente al rol: `/app`, `/negocio/comerciante`, `/negocio/restaurante` o `/admin`.
- Los paneles y sus atajos están protegidos por rol; en las vistas compartidas, la barra muestra atajos según el rol autenticado y, sin sesión, solo acceso y registro.
- El buscador de la portada abre `/buscar` con el texto consultado.
- `/login`, `/registro`, `/negocio/login` y `/negocio/registro`: autenticación y registro mediante la API. Los enlaces entre formularios usan estas rutas canónicas.
- Los cinco accesos principales del consumidor llevan a pantallas con el diseño de EcoMarket: `/app`, `/productos`, `/restaurantes`, `/establecimientos` y `/mapa`. `/buscar` muestra todos los tipos de resultado.
- `/restaurantes/:id`, `/establecimientos/:id` y `/productos/:id`: detalles cargados desde la API. El detalle del restaurante raíz sigue disponible en `/restaurantes/restaurante-raiz`.
- `/mis-guardados` y `/mi-cuenta`: pantallas del consumidor protegidas por rol; los favoritos se cargan y eliminan mediante la API.
- Guardar favoritos y comprobar compatibilidad requieren iniciar sesión.
- `/mapa`: mapa con resultados reales de establecimientos, selección de marcadores, geolocalización y búsqueda por distrito. `/mapa-interactivo` y `/mockups/mapa` redirigen a esta pantalla.
- `/publicaciones` redirige a `/productos`.
- `/recomendaciones`: recomendaciones funcionales existentes.

## Negocio

- `/negocio/comerciante` y `/negocio/restaurante`: paneles con publicaciones disponibles del establecimiento propio.
- `/negocio/comerciante/productos` y `/negocio/restaurante/menus`: listados y acción para ocultar publicaciones propias.
- `/negocio/comerciante/perfil` y `/negocio/restaurante/perfil`: consulta y guardado de datos del establecimiento mediante la API.
- El cliente frontend no tiene conectada creación de publicaciones ni consulta de estadísticas históricas; la interfaz lo informa y no simula esas operaciones.

## Administración

- `/admin/establecimientos`: consulta y revisión de solicitudes.
- `/admin/moderacion`: publicaciones visibles y acción de ocultar.
- `/admin` y `/admin/estadisticas`: resumen únicamente de los datos disponibles, sin métricas ficticias.
- `/admin/usuarios`: informa que el frontend aún no integra operaciones de gestión de usuarios.
- `/administracion/categorias`: gestión de categorías existente.

Las pantallas requieren que la API Spring Boot esté disponible en `http://localhost:8080`. La persistencia permanece en PostgreSQL; estas vistas no modifican el esquema.
