package com.ecomarket.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record NuevaContrasenaRequest(
        @NotBlank(message = "El token es obligatorio")
        String token,

        @NotBlank(message = "La contrasena es obligatoria")
        @Size(min = 8, max = 72)
        String contrasena
) {
}
