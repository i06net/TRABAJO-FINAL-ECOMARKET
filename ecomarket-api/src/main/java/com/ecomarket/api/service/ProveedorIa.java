package com.ecomarket.api.service;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Cliente de un proveedor compatible con el formato "chat completions" (OpenAI y similares).
 * La clave solo vive en el backend. Si no hay clave o el proveedor falla, devuelve vacio y
 * cada funcion usa sus reglas locales.
 */
@Component
public class ProveedorIa {

    private static final Logger LOG = LoggerFactory.getLogger(ProveedorIa.class);

    private final String apiKey;
    private final String apiUrl;
    private final String modelo;
    private final RestClient cliente;

    public ProveedorIa(
            @Value("${ia.api.key:}") String apiKey,
            @Value("${ia.api.url:}") String apiUrl,
            @Value("${ia.api.model:gpt-4o-mini}") String modelo
    ) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.apiUrl = apiUrl == null ? "" : apiUrl.trim();
        this.modelo = modelo;
        SimpleClientHttpRequestFactory fabrica = new SimpleClientHttpRequestFactory();
        fabrica.setConnectTimeout(Duration.ofSeconds(10));
        fabrica.setReadTimeout(Duration.ofSeconds(60));
        this.cliente = RestClient.builder().requestFactory(fabrica).build();
    }

    public boolean configurado() {
        return !apiKey.isBlank() && !apiUrl.isBlank();
    }

    /** Conversacion de texto: un mensaje de sistema y uno de usuario. */
    public Optional<String> completar(String sistema, String usuario, int maxTokens) {
        return enviar(List.of(
                Map.of("role", "system", "content", sistema),
                Map.of("role", "user", "content", usuario)
        ), maxTokens);
    }

    /** Conversacion con una imagen (data URL) para modelos con vision. */
    public Optional<String> completarConImagen(String sistema, String instruccion, String imagenDataUrl, int maxTokens) {
        return enviar(List.of(
                Map.of("role", "system", "content", sistema),
                Map.of("role", "user", "content", List.of(
                        Map.of("type", "text", "text", instruccion),
                        Map.of("type", "image_url", "image_url", Map.of("url", imagenDataUrl))
                ))
        ), maxTokens);
    }

    private Optional<String> enviar(List<Map<String, Object>> mensajes, int maxTokens) {
        if (!configurado()) {
            return Optional.empty();
        }
        try {
            Map<?, ?> respuesta = cliente.post()
                    .uri(apiUrl)
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .body(Map.of("model", modelo, "messages", mensajes, "max_tokens", maxTokens))
                    .retrieve()
                    .body(Map.class);
            if (respuesta == null || !(respuesta.get("choices") instanceof List<?> choices) || choices.isEmpty()) {
                return Optional.empty();
            }
            Object mensaje = ((Map<?, ?>) choices.get(0)).get("message");
            Object contenido = mensaje instanceof Map<?, ?> m ? m.get("content") : null;
            return contenido == null ? Optional.empty() : Optional.of(contenido.toString().trim());
        } catch (RuntimeException exception) {
            LOG.warn("El proveedor de IA no respondio: {}", exception.getMessage());
            return Optional.empty();
        }
    }

    /** Extrae el primer objeto JSON de una respuesta que puede venir envuelta en ```json ... ```. */
    public static String extraerJson(String texto) {
        int inicio = texto.indexOf('{');
        int fin = texto.lastIndexOf('}');
        if (inicio < 0 || fin <= inicio) {
            return "{}";
        }
        return texto.substring(inicio, fin + 1);
    }
}
