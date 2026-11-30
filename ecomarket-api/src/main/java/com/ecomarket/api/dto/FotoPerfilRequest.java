package com.ecomarket.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Foto como data URL (image/jpeg, image/png o image/webp en base64). */
public record FotoPerfilRequest(
        @NotBlank(message = "La foto es obligatoria")
        @Size(max = 400_000, message = "La foto es demasiado grande; usa una imagen mas pequena")
        String foto
) {
}
