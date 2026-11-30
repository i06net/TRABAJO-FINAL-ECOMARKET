package com.ecomarket.api.dto;

import jakarta.validation.constraints.Size;

/** imagen: data URL de la foto de la etiqueta. texto: ingredientes escritos a mano (opcional). */
public record LecturaEtiquetaRequest(
        @Size(max = 3_000_000, message = "La imagen es demasiado grande")
        String imagen,
        @Size(max = 4000, message = "El texto no puede superar 4000 caracteres")
        String texto
) {
}
