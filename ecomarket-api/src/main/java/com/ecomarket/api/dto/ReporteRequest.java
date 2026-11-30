package com.ecomarket.api.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record ReporteRequest(
        @NotNull Integer publicacionId,
        @Pattern(regexp = "alergenos|ingredientes|etiqueta|imagen|descripcion|otro")
        String motivo,
        String descripcion
) {}
