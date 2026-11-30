package com.ecomarket.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CambioContrasenaRequest(
        @NotBlank(message = "Escribe tu contrasena actual")
        String actual,
        @NotBlank(message = "Escribe la nueva contrasena")
        @Size(min = 8, max = 72, message = "La nueva contrasena debe tener entre 8 y 72 caracteres")
        String nueva
) {
}
