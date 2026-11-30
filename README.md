# EcoMarket

EcoMarket es una plataforma web para encontrar establecimientos y platos según tus preferencias y alérgenos, con mapa, reseñas y recomendaciones. Está hecha con Angular, Spring Boot y PostgreSQL.

## Integrantes

| Apellidos y Nombres | Carrera | Código de Alumno |
|---|---|---|
| Garcia Alcas, Fabrizzio Alessandro | Ingeniería de Sistemas de la Información | U202412109 |
| Micha Canchari, Kiara Ashlee | Ingeniería de Sistemas de la Información | U202311841 |
| Leyva Vega, Angie Milene | Ingeniería de Sistemas de la Información | U20231F107 |
| Ylizarve Reyna, Alejandro Manuel | Ingeniería de Sistemas de la Información | U202411413 |
| Zeballos Mercado, Kyel Gabriel | Ingeniería de Sistemas de la Información | U202410849 |

## Estructura

- `ecomarket-web`: frontend Angular con Angular Material y Leaflet.
- `ecomarket-api`: API REST Java/Spring Boot.
- `bd`: scripts SQL del modelo PostgreSQL.
- `postman`: colección de prueba de la API.

## Base de datos

1. Crea una base vacía llamada `ecomarket`.
2. Ejecuta `bd/ecomarket_script_final.sql`.
3. Carga los datos de ejemplo: `ecomarket_datos_peru.sql`, `ecomarket_datos_demo.sql` y `ecomarket_datos_demo_v2.sql`.

## Ejecutar

Backend (`http://localhost:8080`):

```powershell
cd ecomarket-api
.\mvnw.cmd spring-boot:run
```

Frontend (`http://localhost:4200`):

```powershell
cd ecomarket-web
npm.cmd start
```

## Funcionalidades

- Recuperar contraseña por correo y perfil editable para todos los roles.
- Reseñas y calificaciones de 1 a 5 estrellas en establecimientos y platos.
- Horario semanal y estado "abierto ahora".
- Filtros por etiqueta, alérgeno, precio y "abierto ahora"; orden por distancia, precio o calificación.
- Alertas de alérgenos según las restricciones del usuario.
- Lectura de etiquetas con IA para sugerir etiquetas y alérgenos.
- Ruta a pie en el mapa (OpenStreetMap + OSRM).
- Panel de estadísticas para negocios y administración.
- Modo oscuro.
- Comparador de productos y plan de comidas semanal con IA.
