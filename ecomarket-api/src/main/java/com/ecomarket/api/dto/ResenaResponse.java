package com.ecomarket.api.dto;

import java.time.LocalDateTime;

/** autor muestra solo el nombre y la inicial del apellido. */
public record ResenaResponse(
        Integer id,
        String autor,
        Short calificacion,
        String comentario,
        LocalDateTime fecha,
        boolean propia
) {
}
