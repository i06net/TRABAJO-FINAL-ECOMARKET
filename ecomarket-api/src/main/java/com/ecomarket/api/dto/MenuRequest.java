package com.ecomarket.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record MenuRequest(
        @NotNull Integer establecimientoId,
        @NotBlank @Size(max = 120) String nombre,
        String descripcion,
        @Pattern(regexp = "borrador|activo|archivado") String estado
) {}
