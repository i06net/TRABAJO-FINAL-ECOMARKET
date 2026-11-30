package com.ecomarket.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record RevisionEstablecimientoRequest(
        @NotBlank
        @Pattern(regexp = "pendiente|cambios|aprobada|rechazada")
        String estado,
        String observaciones
) {
}
