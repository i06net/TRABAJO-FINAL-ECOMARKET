# EcoMarket

Proyecto académico con Angular standalone, Spring Boot/JPA y PostgreSQL.

## Estructura

- `ecomarket-web`: frontend Angular con Angular Material y Leaflet.
- `ecomarket-api`: API REST Java/Spring Boot organizada en controller, service, repository y entity.
- `bd/ecomarket_script_final.sql`: fuente de verdad del modelo PostgreSQL.
- `postman`: colección de prueba de la API.

## PostgreSQL

1. Cree una base vacía llamada `ecomarket`.
2. Ejecute una sola vez `bd/ecomarket_script_final.sql` (ya incluye las tablas de la versión 2).
3. Datos de ejemplo, en este orden: `ecomarket_datos_peru.sql`, `ecomarket_datos_demo.sql`, `ecomarket_datos_peru.sql` y `ecomarket_datos_demo_v2.sql` (reseñas, visitas de 30 días y horarios).
4. Si su base se creó con la versión anterior, ejecute solo `bd/ecomarket_migracion_v2.sql`: agrega lo nuevo sin borrar datos y se puede correr más de una vez.
5. No use `ddl-auto=create`, `create-drop`, `db push --force-reset` ni migraciones destructivas.

La API usa `spring.jpa.hibernate.ddl-auto=validate`.

## Variables del backend

```powershell
set DB_URL=jdbc:postgresql://localhost:5432/ecomarket
set DB_USERNAME=postgres
set DB_PASSWORD=TU_CONTRASENA
set JWT_SECRET=secreto-real-de-al-menos-32-caracteres
set IA_API_KEY=
set IA_API_URL=
set IA_API_MODEL=gpt-4o-mini
set ZONA_HORARIA=America/Lima
set MAIL_HOST=smtp.gmail.com
set MAIL_PORT=587
set MAIL_USERNAME=tu-correo@gmail.com
set MAIL_PASSWORD=CONTRASENA_DE_APLICACION
set MAIL_FROM=EcoMarket ^<tu-correo@gmail.com^>
set FRONTEND_URL=http://localhost:4200
```

Si no hay clave de IA, las recomendaciones, la lectura de etiquetas y el plan semanal usan reglas locales (palabras clave). Una clave activa debe pertenecer a un proveedor compatible con el formato de chat completions; para leer fotos de etiquetas, el modelo debe aceptar imágenes. La clave nunca se almacena ni expone en Angular.

Correo: con `MAIL_HOST` configurado, "¿Olvidaste tu contraseña?" envía un correo real con un enlace que vence en 30 minutos y sirve una sola vez. Con Gmail se usa una "contraseña de aplicación" (no la contraseña normal). Si `MAIL_HOST` está vacío, el enlace se escribe en el log de la API para poder probarlo en local.

## Novedades de la versión 2

**Básicas**
- Recuperar contraseña con correo real (`/restablecer`).
- Perfil editable para todos los roles (`/mi-cuenta`): nombre, apellidos, contraseña y foto guardada en la base de datos.
- Reseñas y calificaciones de 1 a 5 estrellas en establecimientos y platos (una por usuario, editable).
- Horario semanal y estado "abierto ahora" en el detalle, en las tarjetas y en el mapa; el negocio gestiona sus horarios desde su perfil.
- Filtros por etiqueta, "sin alérgeno", rango de precio y "abierto ahora"; orden por distancia (con la ubicación del navegador), precio o calificación.
- Pantallas de carga con esqueletos, errores con botón "Reintentar" y avisos al guardar favoritos, reseñas y cambios.

**Avanzadas**
- Alertas de alérgenos personalizadas: los platos que chocan con las restricciones del usuario se marcan en rojo.
- Foto de la etiqueta con IA: el negocio sube la foto, la IA lee los ingredientes y sugiere etiquetas y alérgenos que el negocio revisa antes de guardar.
- Ruta a pie en el mapa hacia el establecimiento (OpenStreetMap + OSRM), con enlace a Google Maps.
- Panel de estadísticas con gráficos para negocios y administración: visitas por día, platos más vistos, origen de las visitas y usuarios por rol (7, 30 o 90 días).
- Modo oscuro con botón en la cabecera; sin elección guardada, sigue al sistema.
- Comparador de dos productos lado a lado con información nutricional (`/comparar`).
- Plan de comidas semanal generado por IA según alérgenos y preferencias (`/plan-semanal`). Si hay pocas opciones con alérgenos declarados, incluye otras que no los declaran y avisa que hay que confirmarlo con el local.

**Diseño (versión 3)**
- Vistas alineadas al diseño de Figma "New ECOMARKET" (capturas en `ecomarket-web/mockups`): inicio con buscador "Centro", filtros rápidos por preferencia y tarjetas con etiquetas, distancia y corazón; búsqueda con casillas de preferencias y alérgenos, distancia máxima, precio $ / $$ / $$$, pestañas con conteo y orden; detalle con galería, pestañas del menú, "Come con tranquilidad" y "Planifica tu visita"; mapa con lista numerada, controles sobre el mapa y tarjeta flotante; catálogo del negocio y panel de estadísticas como en el diseño ("¿Cómo te encuentran?", platos más vistos con su porcentaje).
- Las distancias se miden desde el centro de Lima hasta que el usuario comparte su ubicación.
- La API agrega el origen de las visitas (búsqueda, mapa, recomendados, enlace directo) en las estadísticas de cada negocio.

## Pruebas

```powershell
cd ecomarket-api
.\mvnw.cmd test
```

Las pruebas levantan un PostgreSQL embebido con los scripts de `bd/` (no hace falta instalar PostgreSQL) y recorren los flujos nuevos.

## Ejecutar el backend

```powershell
cd C:\Users\aleja\Downloads\Proyecto\EcomarketPY\ecomarket-api
.\mvnw.cmd spring-boot:run
```

Puerto: `http://localhost:8080`

## Ejecutar el frontend

```powershell
cd C:\Users\aleja\Downloads\Proyecto\EcomarketPY\ecomarket-web
npm.cmd start
```

Puerto: `http://localhost:4200`

## Verificación básica

- API: `http://localhost:8080/api/health`
- Categorías: `GET http://localhost:8080/api/categorias`
- Establecimientos activos: `GET http://localhost:8080/api/establecimientos`
- Publicaciones activas: `GET http://localhost:8080/api/catalogo/publicaciones`
- Mapa: `GET http://localhost:8080/api/mapa/establecimientos?distrito=Miraflores`
