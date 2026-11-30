package com.ecomarket.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CategoriaRequest(
        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 100, message = "El nombre no puede superar 100 caracteres")
        String nombre,

        @NotBlank(message = "El ambito es obligatorio")
        @Pattern(
                regexp = "establecimiento|producto|plato",
                message = "El ambito debe ser establecimiento, producto o plato"
        )
        String ambito
) {
}
