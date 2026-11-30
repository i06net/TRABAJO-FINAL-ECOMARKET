package com.ecomarket.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.ecomarket.api.service.CorreoService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;

/**
 * Levanta la API completa contra un PostgreSQL embebido creado con bd/ecomarket_script_final.sql
 * y los datos de demostracion. Comprueba que Hibernate valida el esquema v2 y recorre los flujos nuevos.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class FuncionesV2IntegrationTest {

    private static final String CLAVE = "Clave-segura-123";
    private static EmbeddedPostgres postgres;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private JdbcTemplate jdbc;

    @MockitoSpyBean
    private CorreoService correoService;

    @BeforeAll
    static void iniciarBase() throws IOException {
        postgres = EmbeddedPostgres.builder().start();
        JdbcTemplate plantilla = new JdbcTemplate(postgres.getPostgresDatabase());
        Path bd = Path.of("..", "bd");
        for (String archivo : new String[] {
                "ecomarket_script_final.sql",
                "ecomarket_migracion_v2.sql",
                // Peru crea los usuarios demo; demo crea categorias; Peru otra vez completa sus platos.
                "ecomarket_datos_peru.sql",
                "ecomarket_datos_demo.sql",
                "ecomarket_datos_peru.sql",
                "ecomarket_datos_demo_v2.sql"}) {
            plantilla.execute(Files.readString(bd.resolve(archivo), StandardCharsets.UTF_8));
        }
        String hash = new BCryptPasswordEncoder().encode(CLAVE);
        plantilla.update("update usuarios set contrasena_hash = ?", hash);
        plantilla.update("insert into usuarios (nombre, correo, contrasena_hash, rol, estado) "
                + "values ('Admin', 'admin@ecomarket.test', ?, 'administrador', 'activo')", hash);
    }

    @AfterAll
    static void detenerBase() throws IOException {
        if (postgres != null) postgres.close();
    }

    @DynamicPropertySource
    static void propiedades(DynamicPropertyRegistry registro) {
        registro.add("spring.datasource.url", () -> postgres.getJdbcUrl("postgres", "postgres"));
        registro.add("spring.datasource.username", () -> "postgres");
        registro.add("spring.datasource.password", () -> "postgres");
        registro.add("ia.api.key", () -> "");
        registro.add("spring.mail.host", () -> "");
    }

    private String login(String correo, String clave) throws Exception {
        String cuerpo = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correo\":\"" + correo + "\",\"contrasena\":\"" + clave + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + json.readTree(cuerpo).get("token").asText();
    }

    private ResultActions conToken(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder peticion,
                                   String token, Object cuerpo) throws Exception {
        peticion.header("Authorization", token);
        if (cuerpo != null) {
            peticion.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(cuerpo));
        }
        return mvc.perform(peticion);
    }

    private String registrarConsumidor(String correo) throws Exception {
        mvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombre\":\"Lucia\",\"apellidos\":\"Mendoza Paz\",\"correo\":\"" + correo
                                + "\",\"contrasena\":\"" + CLAVE + "\",\"rol\":\"consumidor\"}"))
                .andExpect(status().isCreated());
        return login(correo, CLAVE);
    }

    private int idEstablecimiento(String nombre) {
        return jdbc.queryForObject("select establecimiento_id from establecimientos where nombre = ?", Integer.class, nombre);
    }

    private int idPublicacion(String nombre) {
        return jdbc.queryForObject("select publicacion_id from publicaciones where nombre = ?", Integer.class, nombre);
    }

    @Test
    @Order(1)
    void establecimientosIncluyenHorariosAbiertoAhoraYCalificacion() throws Exception {
        String cuerpo = mvc.perform(get("/api/establecimientos/" + idEstablecimiento("Restaurante Raiz")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.horarios.length()").value(6))
                .andReturn().getResponse().getContentAsString();
        JsonNode establecimiento = json.readTree(cuerpo);
        assertThat(establecimiento.get("abiertoAhora").isBoolean()).isTrue();
        assertThat(establecimiento.get("totalResenas").asLong()).isGreaterThan(0);

        mvc.perform(get("/api/establecimientos/" + idEstablecimiento("Restaurante Raiz") + "/horarios"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].diaSemana").value(1));
        mvc.perform(get("/api/alergenos")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(4));
        mvc.perform(get("/api/catalogo/publicaciones"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.nombre == 'Granola integral')].alergenos[0].nombre").value("Gluten"));
    }

    @Test
    @Order(2)
    void perfilGuardaNombreFotoYContrasenaEnLaBase() throws Exception {
        String token = registrarConsumidor("lucia@ecomarket.test");
        conToken(put("/api/perfil"), token, java.util.Map.of("nombre", "Lucía", "apellidos", "Mendoza"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Lucía"));
        conToken(put("/api/perfil/foto"), token, java.util.Map.of("foto", "data:image/svg+xml;base64,PHN2Zz4="))
                .andExpect(status().isBadRequest());
        conToken(put("/api/perfil/foto"), token, java.util.Map.of("foto", "data:image/jpeg;base64,/9j/4AAQ"))
                .andExpect(status().isOk());
        assertThat(jdbc.queryForObject("select foto_perfil from usuarios where correo = 'lucia@ecomarket.test'", String.class))
                .startsWith("data:image/jpeg");

        conToken(put("/api/perfil/contrasena"), token, java.util.Map.of("actual", "otra-clave-1", "nueva", "Nueva-clave-456"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensaje").value("La contrasena actual no es correcta"));
        conToken(put("/api/perfil/contrasena"), token, java.util.Map.of("actual", CLAVE, "nueva", "Nueva-clave-456"))
                .andExpect(status().isNoContent());
        login("lucia@ecomarket.test", "Nueva-clave-456");
    }

    @Test
    @Order(3)
    void recuperacionEnviaCorreoConEnlaceDeUnSoloUso() throws Exception {
        registrarConsumidor("olvido@ecomarket.test");
        mvc.perform(post("/api/auth/recuperacion").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correo\":\"olvido@ecomarket.test\"}"))
                .andExpect(status().isOk());

        ArgumentCaptor<String> texto = ArgumentCaptor.forClass(String.class);
        verify(correoService).enviar(eq("olvido@ecomarket.test"), anyString(), texto.capture());
        Matcher enlace = Pattern.compile("/restablecer\\?token=([A-Za-z0-9_-]+)").matcher(texto.getValue());
        assertThat(enlace.find()).isTrue();
        String token = enlace.group(1);

        String cuerpo = "{\"token\":\"" + token + "\",\"contrasena\":\"Recuperada-789\"}";
        mvc.perform(post("/api/auth/restablecer").contentType(MediaType.APPLICATION_JSON).content(cuerpo))
                .andExpect(status().isOk());
        mvc.perform(post("/api/auth/restablecer").contentType(MediaType.APPLICATION_JSON).content(cuerpo))
                .andExpect(status().isBadRequest());
        login("olvido@ecomarket.test", "Recuperada-789");
    }

    @Test
    @Order(4)
    void resenasRestriccionesYPlanSemanal() throws Exception {
        String token = registrarConsumidor("resenas@ecomarket.test");
        int restaurante = idEstablecimiento("Restaurante Raiz");

        conToken(post("/api/resenas"), token, java.util.Map.of(
                        "establecimientoId", restaurante, "calificacion", 6))
                .andExpect(status().isBadRequest());
        conToken(post("/api/resenas"), token, java.util.Map.of(
                        "establecimientoId", restaurante, "calificacion", 4, "comentario", "Muy rico"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.autor").value("Lucia M."))
                .andExpect(jsonPath("$.propia").value(true));
        // La segunda resena del mismo usuario actualiza la primera.
        String resena = conToken(post("/api/resenas"), token, java.util.Map.of(
                        "establecimientoId", restaurante, "calificacion", 5))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(jdbc.queryForObject("select count(*) from resenas r join usuarios u on u.usuario_id = r.usuario_id "
                + "where u.correo = 'resenas@ecomarket.test'", Integer.class)).isEqualTo(1);
        conToken(delete("/api/resenas/" + json.readTree(resena).get("id").asInt()), token, null)
                .andExpect(status().isNoContent());

        int gluten = jdbc.queryForObject("select alergeno_id from alergenos where nombre = 'Gluten'", Integer.class);
        conToken(put("/api/perfil/restricciones"), token, java.util.Map.of("restricciones",
                        java.util.List.of(java.util.Map.of("alergenoId", gluten, "tipo", "alergia"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].nombre").value("Gluten"));

        String plan = conToken(post("/api/ia/plan-semanal"), token, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.origen").value("reglas"))
                .andExpect(jsonPath("$.dias.length()").value(7))
                .andReturn().getResponse().getContentAsString();
        int granola = idPublicacion("Granola integral");
        assertThat(plan).doesNotContain("\"publicacionId\":" + granola + ",");
        conToken(get("/api/ia/plan-semanal"), token, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dias[0].comidas.length()").value(3));

        // Con gluten y leche restringidos casi nada declara alergenos compatibles: el plan se arma igual,
        // sin ninguna opcion que declare gluten o leche, y avisa que hay que confirmar con el local.
        int leche = jdbc.queryForObject("select alergeno_id from alergenos where nombre = 'Leche'", Integer.class);
        conToken(put("/api/perfil/restricciones"), token, java.util.Map.of("restricciones", java.util.List.of(
                        java.util.Map.of("alergenoId", gluten, "tipo", "alergia"),
                        java.util.Map.of("alergenoId", leche, "tipo", "intolerancia"))))
                .andExpect(status().isOk());
        String ampliado = conToken(post("/api/ia/plan-semanal"), token, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dias.length()").value(7))
                .andExpect(jsonPath("$.dias[0].nota").value(org.hamcrest.Matchers.containsString("Confirma con el local")))
                .andReturn().getResponse().getContentAsString();
        for (Integer conflicto : jdbc.queryForList("select distinct publicacion_id from publicacion_alergeno "
                + "where alergeno_id in (?, ?)", Integer.class, gluten, leche)) {
            assertThat(ampliado).doesNotContain("\"publicacionId\":" + conflicto + ",");
        }
    }

    @Test
    @Order(5)
    void lecturaDeEtiquetaSinIaUsaReglasYSeAplica() throws Exception {
        String token = login("demo.comerciante@ecomarket.example", CLAVE);
        String lectura = conToken(post("/api/ia/etiquetas/lectura"), token, java.util.Map.of(
                        "texto", "Avena integral, leche entera, almendras tostadas. Sin azúcar añadida."))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.origen").value("reglas"))
                .andReturn().getResponse().getContentAsString();
        JsonNode respuesta = json.readTree(lectura);
        assertThat(respuesta.get("alergenos").findValuesAsText("nombre"))
                .containsExactlyInAnyOrder("Gluten", "Leche", "Frutos secos");
        assertThat(respuesta.get("etiquetas").findValuesAsText("nombre")).contains("Integral", "Bajo en azucar");

        conToken(post("/api/ia/etiquetas/lectura"), token, java.util.Map.of("imagen", "data:image/jpeg;base64,/9j/4AAQ"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.origen").value("sin_ia"));

        int canasta = idPublicacion("Canasta de verduras de temporada");
        int sesamo = jdbc.queryForObject("select alergeno_id from alergenos where nombre = 'Sesamo'", Integer.class);
        conToken(post("/api/ia/publicaciones/" + canasta + "/aplicar"), token, java.util.Map.of(
                        "etiquetaIds", java.util.List.of(),
                        "alergenos", java.util.List.of(java.util.Map.of("alergenoId", sesamo, "relacion", "puede_contener"))))
                .andExpect(status().isNoContent());
        assertThat(jdbc.queryForObject("select relacion from publicacion_alergeno where publicacion_id = ? and alergeno_id = ?",
                String.class, canasta, sesamo)).isEqualTo("puede_contener");
    }

    @Test
    @Order(6)
    void panelesDeEstadisticasRespetanPermisos() throws Exception {
        int tienda = idEstablecimiento("Tienda Verde");
        mvc.perform(post("/api/estadisticas/vistas").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"publicacionId\":" + idPublicacion("Granola integral") + ",\"origen\":\"directo\"}"))
                .andExpect(status().isNoContent());

        String duenio = login("demo.comerciante@ecomarket.example", CLAVE);
        String panel = conToken(get("/api/estadisticas/negocio?establecimientoId=" + tienda + "&dias=7"), duenio, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visitasPorDia.length()").value(7))
                .andReturn().getResponse().getContentAsString();
        assertThat(json.readTree(panel).get("totalVisitas").asLong()).isGreaterThan(0);
        assertThat(json.readTree(panel).get("publicacionesMasVistas").get(0).get("nombre").asText()).isNotBlank();
        // "¿Como te encuentran?": los origenes del negocio suman exactamente sus visitas del periodo.
        long porOrigen = 0;
        for (JsonNode valor : json.readTree(panel).get("visitasPorOrigen")) porOrigen += valor.asLong();
        assertThat(porOrigen).isEqualTo(json.readTree(panel).get("totalVisitas").asLong());

        String otro = registrarConsumidor("curioso@ecomarket.test");
        conToken(get("/api/estadisticas/negocio?establecimientoId=" + tienda + "&dias=7"), otro, null)
                .andExpect(status().isBadRequest());
        conToken(get("/api/estadisticas/plataforma?dias=30"), otro, null).andExpect(status().isBadRequest());

        String admin = login("admin@ecomarket.test", CLAVE);
        conToken(get("/api/estadisticas/plataforma?dias=30"), admin, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visitasPorDia.length()").value(30))
                .andExpect(jsonPath("$.usuariosPorRol.consumidor").exists());
        conToken(get("/api/estadisticas/plataforma?dias=12"), admin, null).andExpect(status().isBadRequest());
    }

    @Test
    @Order(7)
    void horariosSeConsultanYSeQuitanPorDia() throws Exception {
        int tienda = idEstablecimiento("Tienda Verde");
        String duenio = login("demo.comerciante@ecomarket.example", CLAVE);
        conToken(put("/api/establecimientos/" + tienda + "/horarios"), duenio, java.util.Map.of(
                        "diaSemana", 7, "horaApertura", "10:00", "horaCierre", "14:00"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/establecimientos/" + tienda + "/horarios"))
                .andExpect(jsonPath("$.length()").value(7));
        conToken(delete("/api/establecimientos/" + tienda + "/horarios/7"), duenio, null)
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/establecimientos/" + tienda + "/horarios"))
                .andExpect(jsonPath("$.length()").value(6));
        // Un consumidor no puede tocar horarios ajenos.
        String consumidor = login("lucia@ecomarket.test", "Nueva-clave-456");
        conToken(delete("/api/establecimientos/" + tienda + "/horarios/1"), consumidor, null)
                .andExpect(status().isBadRequest());
        conToken(patch("/api/establecimientos/" + tienda + "/revision"), consumidor,
                java.util.Map.of("estado", "aprobada")).andExpect(status().isBadRequest());
    }
}
