package com.ecomarket.api.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Se califica un establecimiento o una publicacion, nunca ambos. */
public record ResenaRequest(
        Integer establecimientoId,
        Integer publicacionId,
        @NotNull(message = "La calificacion es obligatoria")
        @Min(value = 1, message = "La calificacion minima es 1 estrella")
        @Max(value = 5, message = "La calificacion maxima es 5 estrellas")
        Short calificacion,
        @Size(max = 1000, message = "El comentario no puede superar 1000 caracteres")
        String comentario
) {
}
